import { randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * Replace `target` with `contents` without truncating the existing file
 * in place. Write + fsync a sibling temp file, then rename over the target
 * (atomic on the same filesystem). A crash or failed write leaves the
 * original file intact.
 */
export async function replaceFileAtomic(
  target: string,
  contents: Buffer,
  mode = 0o600,
): Promise<void> {
  const dir = path.dirname(target);
  const tmp = path.join(
    dir,
    `.${path.basename(target)}.${randomBytes(8).toString('hex')}.tmp`,
  );
  try {
    const fh = await fs.open(tmp, 'wx', mode);
    try {
      await fh.writeFile(contents);
      await fh.sync();
    } finally {
      await fh.close();
    }
    await fs.rename(tmp, target);
    await fs.chmod(target, mode).catch(() => undefined);
  } catch (err) {
    await fs.unlink(tmp).catch(() => undefined);
    throw err;
  }
}
