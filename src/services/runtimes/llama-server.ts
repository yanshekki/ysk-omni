import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import type { OpenAiChatCompletion } from '../../interfaces/open-ai-chat-completion.interface';

export type LlamaSpawnOpts = {
  ctxSize?: number;
  flashAttn?: boolean;
  embeddings?: boolean;
};

export type LlamaProxyExtra = {
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  stop?: string | string[];
  tools?: unknown[];
  tool_choice?: unknown;
  response_format?: unknown;
};

export function llamaServerBin(): string | null {
  const override = process.env.OMNI_LLAMA_SERVER?.trim();
  if (override && fs.existsSync(override)) return override;
  const r = spawnSync('which', ['llama-server'], { encoding: 'utf8' });
  const p = (r.stdout || '').trim();
  return r.status === 0 && p ? p : null;
}

/** llama.cpp --n-gpu-layers. Default -1 (all layers). Set OMNI_LLAMA_N_GPU_LAYERS=0 for CPU. */
export function llamaGpuLayers(): number {
  const raw = process.env.OMNI_LLAMA_N_GPU_LAYERS?.trim();
  if (!raw) return -1;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.trunc(n) : -1;
}

export function llamaServerArgs(
  modelPath: string,
  port: number,
  opts?: LlamaSpawnOpts,
): string[] {
  const args = [
    '-m',
    modelPath,
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
    '--n-gpu-layers',
    String(llamaGpuLayers()),
  ];
  const ctxEnv = Number(process.env.OMNI_LLAMA_CTX_SIZE);
  const ctx = opts?.ctxSize || (Number.isFinite(ctxEnv) && ctxEnv > 0 ? Math.trunc(ctxEnv) : 0);
  if (ctx > 0) {
    args.push('--ctx-size', String(ctx));
  }
  const flashEnv = process.env.OMNI_LLAMA_FLASH_ATTN?.trim();
  if (opts?.flashAttn || flashEnv === '1' || flashEnv === 'true') {
    // llama.cpp v1.1.1+ takes on|off|auto. A bare --flash-attn consumes the next argv token.
    args.push('--flash-attn', 'on');
  }
  if (opts?.embeddings || process.env.OMNI_LLAMA_EMBEDDINGS?.trim() === '1') {
    args.push('--embeddings');
  }
  return args;
}

export function healthTimeoutMs(filePath: string): number {
  try {
    const mb = fs.statSync(filePath).size / (1024 * 1024);
    return Math.min(180_000, Math.max(15_000, 15_000 + mb * 150));
  } catch {
    return 30_000;
  }
}

export async function waitForHttp(url: string, timeoutMs: number): Promise<void> {
  const start = Date.now();
  let last = '';
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404) return;
      last = `HTTP ${res.status}`;
    } catch (err) {
      last = err instanceof Error ? err.message : String(err);
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`llama-server did not become ready: ${last}`);
}

function pickPort(): number {
  return 19000 + Math.floor(Math.random() * 1000);
}

export type SpawnedLlama = {
  child: ChildProcess;
  port: number;
};

export async function spawnLlamaServer(
  modelPath: string,
  opts?: LlamaSpawnOpts,
): Promise<SpawnedLlama> {
  const bin = llamaServerBin();
  if (!bin) {
    throw new Error('llama-server is not on PATH');
  }
  const port = pickPort();
  const child: ChildProcess = spawn(bin, llamaServerArgs(modelPath, port, opts), {
    stdio: 'ignore',
    detached: true,
  });
  child.unref();
  try {
    await waitForHttp(`http://127.0.0.1:${port}/health`, healthTimeoutMs(modelPath));
    return { child, port };
  } catch (err) {
    try {
      child.kill('SIGTERM');
    } catch {
      /* ignore */
    }
    throw err;
  }
}

function cleanExtra(extra?: LlamaProxyExtra): Record<string, unknown> {
  if (!extra) return {};
  const out: Record<string, unknown> = {};
  if (extra.temperature !== undefined) out.temperature = extra.temperature;
  if (extra.top_p !== undefined) out.top_p = extra.top_p;
  if (extra.max_tokens !== undefined) out.max_tokens = extra.max_tokens;
  if (extra.stop !== undefined) out.stop = extra.stop;
  if (extra.tools !== undefined) out.tools = extra.tools;
  if (extra.tool_choice !== undefined) out.tool_choice = extra.tool_choice;
  if (extra.response_format !== undefined) out.response_format = extra.response_format;
  return out;
}

export async function proxyLlamaJson(
  port: number,
  opts: {
    model: string;
    messages: Array<{ role?: string; content?: unknown }>;
    extra?: LlamaProxyExtra;
  },
): Promise<OpenAiChatCompletion> {
  const res = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...cleanExtra(opts.extra),
      model: opts.model,
      messages: opts.messages,
      stream: false,
    }),
  });
  if (!res.ok) {
    throw new Error(`llama-server chat HTTP ${res.status}`);
  }
  const body = (await res.json()) as OpenAiChatCompletion;
  if (!body || body.object !== 'chat.completion') {
    throw new Error('llama-server returned a non-chat completion');
  }
  return body;
}

export async function proxyLlamaStream(
  port: number,
  opts: {
    model: string;
    messages: Array<{ role?: string; content?: unknown }>;
    extra?: LlamaProxyExtra;
  },
): Promise<Response> {
  const res = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...cleanExtra(opts.extra),
      model: opts.model,
      messages: opts.messages,
      stream: true,
    }),
  });
  if (!res.ok || !res.body) {
    throw new Error(`llama-server stream HTTP ${res.status}`);
  }
  return res;
}

export async function proxyLlamaEmbeddings(
  port: number,
  opts: {
    model: string;
    input: string | string[];
    encoding_format?: 'float' | 'base64';
    dimensions?: number;
  },
): Promise<Record<string, unknown>> {
  const payload: Record<string, unknown> = {
    model: opts.model,
    input: opts.input,
  };
  if (opts.encoding_format) payload.encoding_format = opts.encoding_format;
  if (opts.dimensions) payload.dimensions = opts.dimensions;
  const res = await fetch(`http://127.0.0.1:${port}/v1/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`llama-server embeddings HTTP ${res.status}`);
  }
  return (await res.json()) as Record<string, unknown>;
}

/** @deprecated one-shot spawn used by older tests; prefer EngineManager */
export async function chatLlamaServer(opts: {
  modelPath: string;
  messages: Array<{ role?: string; content?: unknown }>;
  model: string;
}): Promise<OpenAiChatCompletion | null> {
  if (!llamaServerBin()) return null;
  const spawned = await spawnLlamaServer(opts.modelPath);
  try {
    return await proxyLlamaJson(spawned.port, {
      model: opts.model,
      messages: opts.messages,
    });
  } finally {
    try {
      spawned.child.kill('SIGTERM');
    } catch {
      /* ignore */
    }
  }
}
