import fs from 'node:fs';
import path from 'node:path';
import { omniHome } from '../../config/omni-home';
import { env } from '../../config/env';
import type { ChildProcess } from 'node:child_process';
import { findEntry, type RegistryEntry } from '../hf/registry';
import { ExceptionFactory } from '../../exceptions/exception.factory';
import { logger } from '../../utils/logger';
import { vramScheduler } from '../vram-scheduler';
import {
  llamaServerBin,
  proxyLlamaEmbeddings,
  proxyLlamaJson,
  proxyLlamaStream,
  spawnLlamaServer,
  type LlamaProxyExtra,
} from './llama-server';
import { spawnVllmServe, vllmAvailable } from './vllm';
import { mlxAvailable, spawnMlxServer } from './mlx';
import {
  ollamaAvailable,
  proxyOllamaJson,
  proxyOllamaStream,
  stripOllamaPrefix,
} from './ollama';
import type { OpenAiChatCompletion } from '../../interfaces/open-ai-chat-completion.interface';

export type LoadedEngineKind = 'llamacpp' | 'vllm' | 'mlx' | 'ollama';

export type LoadedEngine = {
  id: string;
  kind: LoadedEngineKind;
  port: number;
  modelPath: string;
  vramMb: number;
  child: ChildProcess | null;
};

export type EngineStateRow = {
  id: string;
  kind: LoadedEngineKind;
  port: number;
  modelPath: string;
  vramMb: number;
  pid: number | null;
};

export function enginesStatePath(): string {
  return path.join(omniHome(), 'engines.json');
}

function pidAlive(pid: number | null | undefined): boolean {
  if (!pid || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function readEnginesState(): {
  loaded: EngineStateRow[];
  usedMb: number;
  budgetMb: number;
} {
  try {
    const raw = JSON.parse(fs.readFileSync(enginesStatePath(), 'utf8')) as {
      loaded?: EngineStateRow[];
      usedMb?: number;
      budgetMb?: number;
    };
    const loaded = (raw.loaded || []).filter(
      (e) => e.kind === 'ollama' || pidAlive(e.pid),
    );
    return {
      loaded,
      usedMb: loaded.reduce((s, e) => s + (e.vramMb || 0), 0),
      budgetMb: raw.budgetMb || vramScheduler.budgetMb || 24_000,
    };
  } catch {
    return {
      loaded: [],
      usedMb: 0,
      budgetMb: vramScheduler.budgetMb || 24_000,
    };
  }
}

export class EngineManager {
  private engines = new Map<string, LoadedEngine>();

  list(): Array<Omit<LoadedEngine, 'child'>> {
    return [...this.engines.values()].map(({ child: _c, ...rest }) => rest);
  }

  get(id: string): LoadedEngine | undefined {
    return (
      this.engines.get(id) ||
      [...this.engines.values()].find((e) => e.id === id || e.id.startsWith(`${id}:`))
    );
  }

  async unload(id: string): Promise<boolean> {
    const eng = this.get(id);
    if (!eng) {
      vramScheduler.unload(id);
      this.persist();
      return false;
    }
    try {
      eng.child?.kill('SIGTERM');
    } catch {
      /* ignore */
    }
    this.engines.delete(eng.id);
    vramScheduler.unload(eng.id);
    this.persist();
    return true;
  }

  async unloadAll(): Promise<string[]> {
    const ids = [...this.engines.keys()];
    for (const id of ids) {
      await this.unload(id);
    }
    return ids;
  }

  async loadGguf(
    entry: RegistryEntry,
    opts?: { embeddings?: boolean },
  ): Promise<LoadedEngine> {
    const existing = this.engines.get(entry.id);
    if (existing) return existing;
    if (!llamaServerBin()) {
      throw ExceptionFactory.engineUnconfigured(
        `llama-server is not on PATH; install llama.cpp and retry load of ${entry.id}`,
      );
    }
    if (!entry.path || !fs.existsSync(entry.path)) {
      throw ExceptionFactory.engineUnconfigured(
        `GGUF file missing for ${entry.id}; pull the model first`,
      );
    }
    const plan = vramScheduler.load({
      id: entry.id,
      vramMb: entry.vramMb || 4096,
    });
    if (!plan.accept) {
      throw ExceptionFactory.validation(
        `model ${entry.id} needs ${entry.vramMb} MB and does not fit VRAM budget`,
      );
    }
    for (const id of plan.unload) {
      if (id !== entry.id) await this.unload(id);
    }
    const spawned = await spawnLlamaServer(entry.path, {
      embeddings: opts?.embeddings || entry.modality === 'embedding',
    });
    const eng: LoadedEngine = {
      id: entry.id,
      kind: 'llamacpp',
      port: spawned.port,
      modelPath: entry.path,
      vramMb: entry.vramMb || 4096,
      child: spawned.child,
    };
    this.engines.set(entry.id, eng);
    this.persist();
    return eng;
  }

  async loadVllm(entry: RegistryEntry): Promise<LoadedEngine> {
    const existing = this.engines.get(entry.id);
    if (existing) return existing;
    if (!vllmAvailable()) {
      throw ExceptionFactory.engineUnconfigured(
        `vllm is not on PATH (no vllm CLI and no python -m vllm.entrypoints.openai.api_server); install vLLM and retry load of ${entry.id}`,
      );
    }
    const plan = vramScheduler.load({
      id: entry.id,
      vramMb: entry.vramMb || 16_000,
    });
    if (!plan.accept) {
      throw ExceptionFactory.validation(
        `model ${entry.id} needs ${entry.vramMb} MB and does not fit VRAM budget`,
      );
    }
    for (const id of plan.unload) {
      if (id !== entry.id) await this.unload(id);
    }
    const spawned = await spawnVllmServe(entry.repoId);
    const eng: LoadedEngine = {
      id: entry.id,
      kind: 'vllm',
      port: spawned.port,
      modelPath: entry.repoId,
      vramMb: entry.vramMb || 16_000,
      child: spawned.child,
    };
    this.engines.set(entry.id, eng);
    this.persist();
    return eng;
  }

  async loadMlx(entry: RegistryEntry): Promise<LoadedEngine> {
    const existing = this.engines.get(entry.id);
    if (existing) return existing;
    if (!mlxAvailable()) {
      throw ExceptionFactory.engineUnconfigured(
        `mlx_lm.server is not on PATH; install mlx-lm (brew install mlx-lm) and retry load of ${entry.id}`,
      );
    }
    const plan = vramScheduler.load({
      id: entry.id,
      vramMb: entry.vramMb || 4096,
    });
    if (!plan.accept) {
      throw ExceptionFactory.validation(
        `model ${entry.id} needs ${entry.vramMb} MB and does not fit VRAM budget`,
      );
    }
    for (const id of plan.unload) {
      if (id !== entry.id) await this.unload(id);
    }
    const modelTarget = entry.path && fs.existsSync(entry.path) ? entry.path : entry.repoId;
    const spawned = await spawnMlxServer(modelTarget);
    const eng: LoadedEngine = {
      id: entry.id,
      kind: 'mlx',
      port: spawned.port,
      modelPath: modelTarget,
      vramMb: entry.vramMb || 4096,
      child: spawned.child,
    };
    this.engines.set(entry.id, eng);
    this.persist();
    return eng;
  }

  async loadOllama(id: string, vramMb = 4096): Promise<LoadedEngine> {
    const existing = this.engines.get(id);
    if (existing) return existing;
    if (!ollamaAvailable()) {
      throw ExceptionFactory.engineUnconfigured(
        `Ollama is not configured or installed; install Ollama or set OMNI_OLLAMA_URL`,
      );
    }
    const plan = vramScheduler.load({ id, vramMb });
    if (!plan.accept) {
      throw ExceptionFactory.validation(
        `model ${id} needs ${vramMb} MB and does not fit VRAM budget`,
      );
    }
    for (const victim of plan.unload) {
      if (victim !== id) await this.unload(victim);
    }
    const eng: LoadedEngine = {
      id,
      kind: 'ollama',
      port: 11434,
      modelPath: stripOllamaPrefix(id),
      vramMb,
      child: null,
    };
    this.engines.set(id, eng);
    this.persist();
    return eng;
  }

  persist(): void {
    const snap = vramScheduler.snapshot();
    const loaded: EngineStateRow[] = [...this.engines.values()].map((e) => ({
      id: e.id,
      kind: e.kind,
      port: e.port,
      modelPath: e.modelPath,
      vramMb: e.vramMb,
      pid: e.child?.pid ?? null,
    }));
    const file = enginesStatePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
      file,
      JSON.stringify(
        {
          loaded,
          usedMb: snap.usedMb,
          budgetMb: snap.budgetMb,
          updatedAt: new Date().toISOString(),
        },
        null,
        2,
      ) + '\n',
    );
  }

  async ensureLlama(model: string): Promise<LoadedEngine> {
    return this.ensureEngine(model);
  }

  async ensureEngine(model: string): Promise<LoadedEngine> {
    const loaded = this.get(model);
    if (loaded) {
      vramScheduler.touch(loaded.id);
      return loaded;
    }
    if (!env.OMNI_AUTO_LOAD_ENGINE) {
      throw ExceptionFactory.engineUnconfigured(
        `model ${model} is not loaded; load it from Admin or set OMNI_AUTO_LOAD_ENGINE=true`,
      );
    }
    logger.info({ model }, 'Auto-loading registered engine for /v1 request');
    if (/^ollama\//i.test(model)) {
      return this.loadOllama(model);
    }
    const entry = findEntry(model);
    if (!entry) {
      if (/^mlx-community\//i.test(model) && mlxAvailable()) {
        return this.loadMlx({
          id: model,
          repoId: model,
          filename: '',
          path: '',
          quant: '',
          modality: 'text',
          runtime: 'mlx',
          vramMb: 4096,
          pulledAt: new Date().toISOString(),
          sha256: '',
        });
      }
      throw ExceptionFactory.engineUnconfigured(
        `unknown model ${model}; pull a GGUF or use model=echo`,
      );
    }
    if (entry.runtime === 'mlx') {
      return this.loadMlx(entry);
    }
    if (entry.runtime === 'ollama') {
      return this.loadOllama(entry.id, entry.vramMb || 4096);
    }
    const isGguf = Boolean(entry.path?.toLowerCase().endsWith('.gguf'));
    if (isGguf || entry.runtime === 'llamacpp') {
      return this.loadGguf(entry);
    }
    return this.loadVllm(entry);
  }

  async chatJson(
    model: string,
    messages: Array<{ role?: string; content?: unknown }>,
    extra?: LlamaProxyExtra,
  ): Promise<OpenAiChatCompletion> {
    const eng = await this.ensureEngine(model);
    if (eng.kind === 'ollama') {
      return proxyOllamaJson({
        model,
        messages,
        extra: extra as Record<string, unknown> | undefined,
      });
    }
    return proxyLlamaJson(eng.port, { model, messages, extra });
  }

  async chatStream(
    model: string,
    messages: Array<{ role?: string; content?: unknown }>,
    extra?: LlamaProxyExtra,
  ): Promise<Response> {
    const eng = await this.ensureEngine(model);
    if (eng.kind === 'ollama') {
      return proxyOllamaStream({
        model,
        messages,
        extra: extra as Record<string, unknown> | undefined,
      });
    }
    return proxyLlamaStream(eng.port, { model, messages, extra });
  }

  async embeddings(
    model: string,
    input: string | string[],
    opts?: { encoding_format?: 'float' | 'base64'; dimensions?: number },
  ): Promise<Record<string, unknown>> {
    const loaded = this.get(model);
    if (loaded && loaded.kind !== 'ollama') {
      return proxyLlamaEmbeddings(loaded.port, { model, input, ...opts });
    }
    const entry = findEntry(model);
    if (entry) {
      if (!env.OMNI_AUTO_LOAD_ENGINE) {
        throw ExceptionFactory.engineUnconfigured(
          `model ${model} is not loaded; load it from Admin or set OMNI_AUTO_LOAD_ENGINE=true`,
        );
      }
      const eng =
        entry.runtime === 'mlx'
          ? await this.loadMlx(entry)
          : await this.loadGguf(entry, { embeddings: true });
      return proxyLlamaEmbeddings(eng.port, { model, input, ...opts });
    }
    const eng = await this.ensureEngine(model);
    return proxyLlamaEmbeddings(eng.port, { model, input, ...opts });
  }
}

export const engineManager = new EngineManager();
