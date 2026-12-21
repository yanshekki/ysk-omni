/**
 * API key secret generation + hashing (shared by HTTP API + CLI).
 * Prefer scrypt for new keys; SHA-256 remains verifiable for legacy rows.
 */
import {
  createHash,
  randomBytes,
  scrypt as scryptCb,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { API_KEY_PREFIX } from '../config/constants';

const scryptAsyncFn = promisify(scryptCb);

/** Cap concurrent scrypt on the auth path so failed logins cannot stall the event loop. */
const SCRYPT_MAX_PARALLEL = 2;
let scryptActive = 0;
const scryptWaiters: Array<() => void> = [];

async function withScryptSlot<T>(fn: () => Promise<T>): Promise<T> {
  while (scryptActive >= SCRYPT_MAX_PARALLEL) {
    await new Promise<void>((resolve) => {
      scryptWaiters.push(resolve);
    });
  }
  scryptActive += 1;
  try {
    return await fn();
  } finally {
    scryptActive -= 1;
    const next = scryptWaiters.shift();
    if (next) next();
  }
}

export function createApiKeySecret(): string {
  return `${API_KEY_PREFIX}${randomBytes(24).toString('base64url')}`;
}

export function apiKeyPrefix(rawKey: string): string {
  return rawKey.slice(0, 16);
}

/** Legacy: plain SHA-256 hex (64 chars). */
export function hashApiKeySha256(rawKey: string): string {
  return createHash('sha256').update(rawKey, 'utf8').digest('hex');
}

/** Preferred: scrypt$saltHex$hashHex */
export function scryptHash(rawKey: string, salt = randomBytes(16)): string {
  const hash = scryptSync(rawKey, salt, 32);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

/** New keys: scrypt. */
export function hashApiKey(rawKey: string): string {
  return scryptHash(rawKey);
}

function verifySha256Hash(rawKey: string, keyHash: string): boolean {
  const computed = hashApiKeySha256(rawKey);
  return timingSafeEqual(
    Buffer.from(computed, 'hex'),
    Buffer.from(keyHash, 'hex'),
  );
}

/** Sync verify for CLI/tests. Auth HTTP path should use verifyApiKeyAsync. */
export function verifyApiKey(rawKey: string, keyHash: string): boolean {
  try {
    if (keyHash.startsWith('scrypt$')) {
      const parts = keyHash.split('$');
      if (parts.length !== 3) return false;
      const salt = Buffer.from(parts[1]!, 'hex');
      const expected = Buffer.from(parts[2]!, 'hex');
      const actual = scryptSync(rawKey, salt, expected.length);
      return timingSafeEqual(actual, expected);
    }
    return verifySha256Hash(rawKey, keyHash);
  } catch {
    return false;
  }
}

/** Non-blocking scrypt with a small parallel cap (request-path auth). */
export async function verifyApiKeyAsync(
  rawKey: string,
  keyHash: string,
): Promise<boolean> {
  try {
    if (keyHash.startsWith('scrypt$')) {
      const parts = keyHash.split('$');
      if (parts.length !== 3) return false;
      const salt = Buffer.from(parts[1]!, 'hex');
      const expected = Buffer.from(parts[2]!, 'hex');
      const actual = (await withScryptSlot(() =>
        scryptAsyncFn(rawKey, salt, expected.length),
      )) as Buffer;
      return timingSafeEqual(actual, expected);
    }
    return verifySha256Hash(rawKey, keyHash);
  } catch {
    return false;
  }
}

export async function scryptVerifyAsync(
  plaintext: string,
  stored: string,
): Promise<boolean> {
  try {
    const parts = stored.split('$');
    if (parts[0] !== 'scrypt' || parts.length !== 3) return false;
    const salt = Buffer.from(parts[1]!, 'hex');
    const expected = Buffer.from(parts[2]!, 'hex');
    const actual = (await withScryptSlot(() =>
      scryptAsyncFn(plaintext, salt, expected.length),
    )) as Buffer;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
