import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpWorkerMediaProvider } from '../../src/services/media/providers/http-worker.provider';
import { HttpException } from '../../src/exceptions/http.exception';

const origFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = origFetch;
  vi.unstubAllGlobals();
});

describe('HttpWorkerMediaProvider unreachable worker', () => {
  it('maps connection refused to worker_not_running instead of a generic 500', async () => {
    const err = Object.assign(new TypeError('fetch failed'), {
      cause: Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:3870'), {
        code: 'ECONNREFUSED',
      }),
    });
    globalThis.fetch = vi.fn(async () => {
      throw err;
    }) as unknown as typeof fetch;

    const provider = new HttpWorkerMediaProvider('http://127.0.0.1:3870');
    try {
      await provider.generateImage({
        prompt: 'a cat',
        apiKeyId: 'k',
      } as never);
      expect.fail('expected throw');
    } catch (e) {
      expect(e).toBeInstanceOf(HttpException);
      const http = e as HttpException;
      expect(http.statusCode).toBe(503);
      expect(http.code).toBe('media_provider_unavailable');
      expect(http.details).toMatchObject({ reason: 'worker_not_running' });
    }
  });
});
