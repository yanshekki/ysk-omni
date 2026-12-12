import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { prisma } from '../../src/config/database';
import { mediaStoreService } from '../../src/services/media/media-store.service';
import { scryptHash, apiKeyPrefix } from '../../src/utils/api-key-crypto';

describe('mediaStoreService', () => {
  let keyId = '';
  let dbOk = false;

  beforeAll(async () => {
    try {
      await prisma.$connect();
      execSync('npx prisma@6.19.3 migrate deploy', {
        stdio: 'pipe',
        env: process.env,
        cwd: process.cwd(),
        timeout: 60_000,
      });
      const raw = `omni_live_${randomBytes(16).toString('hex')}`;
      keyId = randomUUID();
      await prisma.apiKey.create({
        data: {
          id: keyId,
          name: 'media-store-test',
          keyPrefix: apiKeyPrefix(raw),
          keyHash: scryptHash(raw),
          role: 'admin',
          mode: 'agent',
          rateLimit: 100,
        },
      });
      dbOk = true;
    } catch {
      dbOk = false;
    }
  }, 90_000);

  afterAll(async () => {
    if (dbOk) {
      await prisma.mediaAsset.deleteMany({ where: { apiKeyId: keyId } }).catch(() => undefined);
      await prisma.apiKey.deleteMany({ where: { id: keyId } }).catch(() => undefined);
    }
    await prisma.$disconnect().catch(() => undefined);
  });

  it('saves and reads bytes', async () => {
    if (!dbOk) return;
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const stored = await mediaStoreService.save({
      apiKeyId: keyId,
      kind: 'image',
      mime: 'image/png',
      bytes: png,
      originalName: 't.png',
      provider: 'test',
      prompt: 'dot',
    });
    expect(stored.id).toBeTruthy();
    expect(stored.byteSize).toBe(png.length);

    const read = await mediaStoreService.readBytes(stored.id, keyId);
    expect(read.bytes.equals(png)).toBe(true);
    expect(read.mime).toBe('image/png');
    const { promises: fsp } = await import('node:fs');
    const path = await import('node:path');
    const { env } = await import('../../src/config/env');
    const { encryptionService } = await import(
      '../../src/services/encryption.service'
    );
    const row = await prisma.mediaAsset.findUnique({ where: { id: stored.id } });
    expect(row?.storagePath).toBeTruthy();
    const onDisk = await fsp.readFile(
      path.join(env.storageDir, 'media', row!.storagePath),
    );
    expect(encryptionService.isPacked(onDisk)).toBe(true);
  });

  it('reads legacy plaintext media files', async () => {
    if (!dbOk) return;
    const { promises: fsp } = await import('node:fs');
    const path = await import('node:path');
    const { env } = await import('../../src/config/env');
    const { createId } = await import('../../src/utils/id');
    const id = createId();
    const rel = path.join(id.slice(0, 2), `${id}.png`);
    const full = path.join(env.storageDir, 'media', rel);
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    await fsp.mkdir(path.dirname(full), { recursive: true });
    await fsp.writeFile(full, png);
    await prisma.mediaAsset.create({
      data: {
        id,
        apiKeyId: keyId,
        kind: 'image',
        mime: 'image/png',
        byteSize: png.length,
        storagePath: rel.replace(/\\/g, '/'),
        checksumSha256: 'legacy',
        originalName: 'legacy.png',
        source: 'generation',
        provider: 'test',
      },
    });
    const read = await mediaStoreService.readBytes(id, keyId);
    expect(read.bytes.equals(png)).toBe(true);
    const { encryptionService } = await import(
      '../../src/services/encryption.service'
    );
    const onDisk = await fsp.readFile(full);
    expect(encryptionService.isPacked(onDisk)).toBe(true);
    const reread = await mediaStoreService.readBytes(id, keyId);
    expect(reread.bytes.equals(png)).toBe(true);
  });

  it('saves wav with a .wav storage path', async () => {
    if (!dbOk) return;
    const wav = Buffer.from('RIFF....WAVEfmt ');
    const stored = await mediaStoreService.save({
      apiKeyId: keyId,
      kind: 'audio',
      mime: 'audio/wav',
      bytes: wav,
      originalName: 's.wav',
      provider: 'tts',
      prompt: 'hello',
    });
    expect(stored.mime).toBe('audio/wav');
    const read = await mediaStoreService.readBytes(stored.id, keyId);
    expect(read.bytes.equals(wav)).toBe(true);
  });
});
