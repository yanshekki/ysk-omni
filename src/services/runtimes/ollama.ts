import type { OpenAiChatCompletion } from '../../interfaces/open-ai-chat-completion.interface';
import { whichBin } from './runtime-catalog';

export function ollamaBaseUrl(): string {
  const raw = process.env.OMNI_OLLAMA_URL?.trim() || 'http://127.0.0.1:11434';
  return raw.replace(/\/+$/, '');
}

export function ollamaBin(): string | null {
  return whichBin('ollama');
}

export function ollamaAvailable(): boolean {
  return Boolean(process.env.OMNI_OLLAMA_URL?.trim() || ollamaBin());
}

export function stripOllamaPrefix(model: string): string {
  return model.replace(/^ollama\//i, '');
}

export async function listOllamaModels(timeoutMs = 1200): Promise<string[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${ollamaBaseUrl()}/api/tags`, {
      signal: ctrl.signal,
    });
    if (!res.ok) return [];
    const body = (await res.json()) as {
      models?: Array<{ name?: string; model?: string }>;
    };
    return (body.models || [])
      .map((m) => String(m.name || m.model || '').trim())
      .filter(Boolean);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function proxyOllamaJson(opts: {
  model: string;
  messages: Array<{ role?: string; content?: unknown }>;
  extra?: Record<string, unknown>;
}): Promise<OpenAiChatCompletion> {
  const targetModel = stripOllamaPrefix(opts.model);
  const res = await fetch(`${ollamaBaseUrl()}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(opts.extra || {}),
      model: targetModel,
      messages: opts.messages,
      stream: false,
    }),
  });
  if (!res.ok) {
    throw new Error(`ollama chat HTTP ${res.status}`);
  }
  const body = (await res.json()) as OpenAiChatCompletion;
  if (!body || body.object !== 'chat.completion') {
    throw new Error('ollama returned a non-chat completion');
  }
  return body;
}

export async function proxyOllamaStream(opts: {
  model: string;
  messages: Array<{ role?: string; content?: unknown }>;
  extra?: Record<string, unknown>;
}): Promise<Response> {
  const targetModel = stripOllamaPrefix(opts.model);
  const res = await fetch(`${ollamaBaseUrl()}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(opts.extra || {}),
      model: targetModel,
      messages: opts.messages,
      stream: true,
    }),
  });
  if (!res.ok || !res.body) {
    throw new Error(`ollama stream HTTP ${res.status}`);
  }
  return res;
}
