import crypto from 'node:crypto';
import type { AuthenticatedApiKey } from '../interfaces';
import type { CreateEmbeddingsDto } from '../dto/embeddings.dto';
import { assertModelAllowed } from '../utils/model-allowlist';
import { ECHO_MODEL_ID, isEchoModel } from './runtimes/echo';
import { engineManager } from './runtimes/engine-manager';
import { ollamaAvailable, ollamaBaseUrl, stripOllamaPrefix } from './runtimes/ollama';

function deterministicEchoVector(
  text: string,
  dims: number,
  encoding: 'float' | 'base64',
): number[] | string {
  const vec = new Float32Array(dims);
  let seed = crypto.createHash('sha256').update(text || ' ').digest();
  let sumSq = 0;
  for (let i = 0; i < dims; i += 1) {
    if (i > 0 && i % 16 === 0) {
      seed = crypto.createHash('sha256').update(seed).digest();
    }
    const raw = seed.readInt16LE((i % 16) * 2) / 32768;
    vec[i] = raw;
    sumSq += raw * raw;
  }
  const norm = Math.sqrt(sumSq) || 1;
  for (let i = 0; i < dims; i += 1) {
    vec[i] = Number((vec[i] / norm).toFixed(6));
  }
  if (encoding === 'base64') {
    return Buffer.from(vec.buffer, vec.byteOffset, vec.byteLength).toString(
      'base64',
    );
  }
  return Array.from(vec);
}

function approxTokens(texts: string[]): number {
  const chars = texts.reduce((acc, s) => acc + s.length, 0);
  return Math.max(1, Math.ceil(chars / 4));
}

export class EmbeddingsService {
  async create(dto: CreateEmbeddingsDto, apiKey: AuthenticatedApiKey) {
    const model = dto.model || ECHO_MODEL_ID;
    assertModelAllowed(apiKey, model);

    const inputs = Array.isArray(dto.input) ? dto.input : [dto.input];
    const dims = dto.dimensions || 128;
    const encoding = dto.encoding_format || 'float';

    if (isEchoModel(model)) {
      const promptTokens = approxTokens(inputs);
      return {
        object: 'list' as const,
        data: inputs.map((text, index) => ({
          object: 'embedding' as const,
          index,
          embedding: deterministicEchoVector(text, dims, encoding),
        })),
        model,
        usage: {
          prompt_tokens: promptTokens,
          total_tokens: promptTokens,
        },
      };
    }

    const externalUrl = process.env.OMNI_EMBEDDINGS_URL?.trim();
    if (externalUrl) {
      const res = await fetch(
        `${externalUrl.replace(/\/+$/, '')}/v1/embeddings`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            input: dto.input,
            encoding_format: encoding,
            ...(dto.dimensions ? { dimensions: dto.dimensions } : {}),
          }),
        },
      );
      if (!res.ok) {
        throw new Error(`embeddings worker HTTP ${res.status}`);
      }
      return (await res.json()) as Record<string, unknown>;
    }

    if (/^ollama\//i.test(model) && ollamaAvailable()) {
      const res = await fetch(`${ollamaBaseUrl()}/v1/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: stripOllamaPrefix(model),
          input: dto.input,
        }),
      });
      if (!res.ok) {
        throw new Error(`ollama embeddings HTTP ${res.status}`);
      }
      return (await res.json()) as Record<string, unknown>;
    }

    return engineManager.embeddings(model, dto.input, {
      encoding_format: encoding,
      dimensions: dto.dimensions,
    });
  }
}

export const embeddingsService = new EmbeddingsService();
