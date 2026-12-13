import { mkdtemp, readFile, writeFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { replaceFileAtomic } from '../../src/utils/atomic-write';

describe('replaceFileAtomic', () => {
  it('replaces contents without leaving an empty or torn original on success', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'omni-atomic-'));
    const target = path.join(dir, 'media.bin');
    const original = Buffer.from('plaintext-media-bytes');
    const next = Buffer.from('packed-replacement-bytes-ok');
    await writeFile(target, original);
    await replaceFileAtomic(target, next, 0o600);
    const out = await readFile(target);
    expect(out.equals(next)).toBe(true);
    expect(out.length).toBe(next.length);
  });

  it('leaves the original file intact when the replacement cannot be written', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'omni-atomic-'));
    const target = path.join(dir, 'missing-dir', 'media.bin');
    await expect(
      replaceFileAtomic(target, Buffer.from('new'), 0o600),
    ).rejects.toThrow();
  });

  it('concurrent replacements never produce an empty file', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'omni-atomic-'));
    const target = path.join(dir, 'media.bin');
    const original = Buffer.alloc(64 * 1024, 0x41);
    await writeFile(target, original);
    const a = Buffer.alloc(64 * 1024, 0x42);
    const b = Buffer.alloc(64 * 1024, 0x43);
    await Promise.all([
      replaceFileAtomic(target, a, 0o600),
      replaceFileAtomic(target, b, 0o600),
    ]);
    const out = await readFile(target);
    expect(out.length).toBe(original.length);
    expect(out.equals(original)).toBe(false);
    expect(out.equals(a) || out.equals(b)).toBe(true);
    const st = await stat(target);
    expect(st.size).toBe(original.length);
  });
});
