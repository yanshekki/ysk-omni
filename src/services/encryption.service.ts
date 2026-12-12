import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { env } from '../config/env';
import type { EncryptedPayload } from '../entities/encrypted-payload.entity';
import { ExceptionFactory } from '../exceptions/exception.factory';

const ALGO = 'aes-256-gcm';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
/** Magic so existing plaintext media files can still be read. */
export const MEDIA_ENC_MAGIC = Buffer.from('OMN1');

export class EncryptionService {
  encrypt(plaintext: string | Buffer): EncryptedPayload {
    const data = typeof plaintext === 'string' ? Buffer.from(plaintext, 'utf8') : plaintext;
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGO, env.encryptionKey, iv);
    const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
    const tag = cipher.getAuthTag();
    return { ciphertext, iv, tag };
  }

  decrypt(payload: EncryptedPayload): Buffer {
    try {
      const decipher = createDecipheriv(ALGO, env.encryptionKey, payload.iv);
      decipher.setAuthTag(payload.tag);
      return Buffer.concat([decipher.update(payload.ciphertext), decipher.final()]);
    } catch {
      throw ExceptionFactory.internal('Failed to decrypt data');
    }
  }

  decryptToString(payload: EncryptedPayload): string {
    return this.decrypt(payload).toString('utf8');
  }

  pack(payload: EncryptedPayload): Buffer {
    return Buffer.concat([MEDIA_ENC_MAGIC, payload.iv, payload.tag, payload.ciphertext]);
  }

  encryptToPacked(data: Buffer): Buffer {
    return this.pack(this.encrypt(data));
  }

  isPacked(buf: Buffer): boolean {
    return (
      buf.length >= MEDIA_ENC_MAGIC.length + IV_LENGTH + TAG_LENGTH &&
      buf.subarray(0, MEDIA_ENC_MAGIC.length).equals(MEDIA_ENC_MAGIC)
    );
  }

  /** Decrypt packed blobs; return existing plaintext media unchanged. */
  decryptPackedOrPlain(buf: Buffer): Buffer {
    if (!this.isPacked(buf)) return buf;
    const off = MEDIA_ENC_MAGIC.length;
    return this.decrypt({
      iv: buf.subarray(off, off + IV_LENGTH),
      tag: buf.subarray(off + IV_LENGTH, off + IV_LENGTH + TAG_LENGTH),
      ciphertext: buf.subarray(off + IV_LENGTH + TAG_LENGTH),
    });
  }
}

export const encryptionService = new EncryptionService();
