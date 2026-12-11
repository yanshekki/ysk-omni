import { ExceptionFactory } from '../../exceptions/exception.factory';
import type { HttpException } from '../../exceptions/http.exception';

const UNREACHABLE_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EPIPE',
  'UND_ERR_SOCKET',
  'UND_ERR_CONNECT_TIMEOUT',
]);

/**
 * True when a fetch/HTTP client failed because nothing accepted the connection
 * (typical: media worker not listening on 127.0.0.1:3870).
 */
export function isWorkerUnreachableError(err: unknown, depth = 0): boolean {
  if (!err || depth > 6) return false;
  if (typeof err !== 'object') {
    return typeof err === 'string' && /ECONNREFUSED|fetch failed/i.test(err);
  }
  const rec = err as {
    code?: unknown;
    cause?: unknown;
    message?: unknown;
    errors?: unknown;
    name?: unknown;
  };
  if (typeof rec.code === 'string' && UNREACHABLE_CODES.has(rec.code)) {
    return true;
  }
  if (typeof rec.message === 'string') {
    if (
      /ECONNREFUSED|ENOTFOUND|EHOSTUNREACH|fetch failed|connect timeout/i.test(
        rec.message,
      )
    ) {
      return true;
    }
  }
  if (isWorkerUnreachableError(rec.cause, depth + 1)) return true;
  if (Array.isArray(rec.errors)) {
    return rec.errors.some((inner) =>
      isWorkerUnreachableError(inner, depth + 1),
    );
  }
  return false;
}

export function mediaWorkerUnreachableException(
  url?: string | null,
): HttpException {
  return ExceptionFactory.mediaProviderUnavailable(
    'Media worker is not running. Start it from Admin → Media, or run: ysk-omni media start',
    { reason: 'worker_not_running', url: url || null },
  );
}
