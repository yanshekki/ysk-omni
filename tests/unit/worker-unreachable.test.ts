import { describe, expect, it } from 'vitest';
import { HttpException } from '../../src/exceptions/http.exception';
import {
  isWorkerUnreachableError,
  mediaWorkerUnreachableException,
} from '../../src/services/media/worker-unreachable';

describe('isWorkerUnreachableError', () => {
  it('detects ECONNREFUSED on the error and nested cause', () => {
    expect(
      isWorkerUnreachableError({ code: 'ECONNREFUSED', message: 'connect' }),
    ).toBe(true);
    const wrapped = new TypeError('fetch failed');
    (wrapped as Error & { cause: { code: string } }).cause = {
      code: 'ECONNREFUSED',
    };
    expect(isWorkerUnreachableError(wrapped)).toBe(true);
    expect(isWorkerUnreachableError(new Error('nope'))).toBe(false);
  });
});

describe('mediaWorkerUnreachableException', () => {
  it('is 503 media_provider_unavailable with worker_not_running', () => {
    const err = mediaWorkerUnreachableException('http://127.0.0.1:3870');
    expect(err).toBeInstanceOf(HttpException);
    expect(err.statusCode).toBe(503);
    expect(err.code).toBe('media_provider_unavailable');
    expect(err.details).toMatchObject({
      reason: 'worker_not_running',
      url: 'http://127.0.0.1:3870',
    });
    expect(err.message).toMatch(/ysk-omni media start/);
  });
});
