import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { omniHome } from '../config/omni-home';

const WALK_LIMIT = 20_000;

export type ResolvedNpmCache = {
  env: NodeJS.ProcessEnv;
  cacheDir: string;
  defaultCacheDir: string;
  fallbackCacheDir: string;
  usedFallback: boolean;
  problem: string | null;
  note: string;
};

/** True for `npm …` / `npx …` (not `git`, `node`, prisma-via-node). */
export function isNpmCliCommand(cmd: string): boolean {
  return /^(npm|npx)(\s|$)/.test(cmd.trim());
}

export function defaultNpmCacheDir(env: NodeJS.ProcessEnv = process.env): string {
  const fromEnv = (env.npm_config_cache || env.NPM_CONFIG_CACHE || '').trim();
  if (fromEnv) return path.resolve(fromEnv);
  try {
    const out = execSync('npm config get cache', {
      encoding: 'utf8',
      env,
      timeout: 8000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (out && out !== 'undefined' && out !== 'null') return out;
  } catch {
    /* ignore */
  }
  if (process.platform === 'win32') {
    const appData =
      env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(appData, 'npm-cache');
  }
  return path.join(os.homedir(), '.npm');
}

/** Persistent per-user cache under the product data home. */
export function fallbackNpmCacheDir(): string {
  return path.join(omniHome(), 'npm-cache');
}

function tmpFallbackNpmCacheDir(): string {
  return path.join(os.tmpdir(), 'ysk-omni-npm-cache');
}

function ensureWritableDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
  const probe = path.join(dir, `.ysk-omni-write-probe-${process.pid}`);
  try {
    fs.writeFileSync(probe, 'ok');
  } finally {
    try {
      fs.unlinkSync(probe);
    } catch {
      /* ignore */
    }
  }
}

function pickWritableFallback(preferred: string): string {
  try {
    ensureWritableDir(preferred);
    return preferred;
  } catch {
    const tmp = tmpFallbackNpmCacheDir();
    ensureWritableDir(tmp);
    return tmp;
  }
}

/**
 * Walk `_cacache` for directories (and files) the current user cannot write.
 * Mixed ownership (root-owned 755 dirs inside a user-owned `~/.npm`) is the
 * failure mode that makes `npm install` throw EEXIST/EACCES on rename.
 */
export function findUnwritableNpmCachePath(
  root: string,
  maxEntries = WALK_LIMIT,
): string | null {
  if (!fs.existsSync(root)) return null;
  const dirs: string[] = [root];
  let n = 0;
  while (dirs.length && n < maxEntries) {
    const dir = dirs.shift()!;
    n += 1;
    try {
      fs.accessSync(dir, fs.constants.W_OK);
    } catch {
      return dir;
    }
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return dir;
    }
    for (const ent of entries) {
      if (ent.isSymbolicLink()) continue;
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        dirs.push(p);
        continue;
      }
      if (ent.isFile()) {
        n += 1;
        try {
          fs.accessSync(p, fs.constants.W_OK);
        } catch {
          return p;
        }
      }
    }
  }
  return null;
}

export function npmCachePermissionProblem(cacheDir: string): string | null {
  try {
    ensureWritableDir(cacheDir);
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    return `cannot create or write npm cache directory ${cacheDir}: ${detail}`;
  }
  const cacache = path.join(cacheDir, '_cacache');
  if (!fs.existsSync(cacache)) return null;
  const bad = findUnwritableNpmCachePath(cacache);
  if (bad) {
    return `npm cache has a non-writable path: ${bad}`;
  }
  return null;
}

export function resolveUpdateNpmEnv(options?: {
  env?: NodeJS.ProcessEnv;
  defaultCacheDir?: string;
  fallbackCacheDir?: string;
}): ResolvedNpmCache {
  const env = options?.env ?? process.env;
  const defaultCacheDir = options?.defaultCacheDir ?? defaultNpmCacheDir(env);
  const preferredFallback = options?.fallbackCacheDir ?? fallbackNpmCacheDir();
  const problem = npmCachePermissionProblem(defaultCacheDir);

  if (!problem) {
    return {
      env: { npm_config_cache: defaultCacheDir },
      cacheDir: defaultCacheDir,
      defaultCacheDir,
      fallbackCacheDir: preferredFallback,
      usedFallback: false,
      problem: null,
      note: `npm cache: ${defaultCacheDir}`,
    };
  }

  const cacheDir = pickWritableFallback(preferredFallback);
  return {
    env: { npm_config_cache: cacheDir },
    cacheDir,
    defaultCacheDir,
    fallbackCacheDir: cacheDir,
    usedFallback: true,
    problem,
    note:
      `npm cache: ${cacheDir} (writable fallback; default ${defaultCacheDir} ` +
      `is not usable: ${problem})`,
  };
}

export function forceFallbackNpmCache(base?: ResolvedNpmCache): ResolvedNpmCache {
  const defaultCacheDir = base?.defaultCacheDir ?? defaultNpmCacheDir();
  const preferred = base?.fallbackCacheDir ?? fallbackNpmCacheDir();
  const cacheDir = pickWritableFallback(preferred);
  return {
    env: { npm_config_cache: cacheDir },
    cacheDir,
    defaultCacheDir,
    fallbackCacheDir: cacheDir,
    usedFallback: true,
    problem: base?.problem ?? 'retry after npm cache write failure',
    note: `npm cache: ${cacheDir} (retry with writable fallback)`,
  };
}

export function isNpmCachePermissionError(text: string): boolean {
  const t = text.toLowerCase();
  const perm =
    t.includes('eacces') ||
    t.includes('eexist') ||
    t.includes('permission denied') ||
    t.includes('file already exists');
  const cache =
    t.includes('_cacache') ||
    t.includes('npm cache') ||
    t.includes('rename') ||
    t.includes('invalid response body');
  return perm && cache;
}

export function commandErrorDetail(err: unknown): string {
  if (err == null) return '';
  if (typeof err !== 'object') return String(err);
  const e = err as { stderr?: Buffer | string; message?: string };
  const stderr = e.stderr != null ? String(e.stderr).trim() : '';
  const message = typeof e.message === 'string' ? e.message : String(err);
  if (stderr && message.includes(stderr)) return message;
  return [message, stderr].filter(Boolean).join('\n');
}

export function formatNpmCommandFailure(opts: {
  command: string;
  detail: string;
  cacheDir: string;
  usedFallback: boolean;
  defaultCacheDir: string;
  problem?: string | null;
}): string {
  const isYskInstall =
    /ysk-omni/.test(opts.command) && /npm install/.test(opts.command);
  const lines: string[] = [];
  if (isYskInstall) {
    lines.push(`Could not install ysk-omni@latest from npm (${opts.command}).`);
  } else {
    lines.push(`npm command failed: ${opts.command}`);
  }

  const detail = opts.detail.trim();
  const cachePerm = isNpmCachePermissionError(detail);
  if (cachePerm) {
    lines.push(
      'npm could not write to its download cache (permission denied, or a cached file already exists and is not writable).',
    );
  } else if (detail) {
    lines.push(detail.length > 1200 ? `${detail.slice(0, 1200)}…` : detail);
  }

  lines.push(
    `Cache used: ${opts.cacheDir}${opts.usedFallback ? ' (writable fallback)' : ''}.`,
  );
  if (opts.usedFallback) {
    const why = opts.problem ? ` (${opts.problem})` : '';
    lines.push(`Default cache skipped: ${opts.defaultCacheDir}${why}.`);
  }
  if (isYskInstall) {
    lines.push(
      'The installed ysk-omni package was not updated. The running gateway was not restarted.',
    );
  } else {
    lines.push('The command did not complete successfully.');
  }
  return lines.join('\n');
}

export function isNpmPackageInstallFailure(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /Could not install ysk-omni/i.test(msg);
}

/**
 * Run an npm/npx command with a cache the current user can write.
 * If the default cache looks unusable, switch first. If the default was
 * selected and the command still fails, retry once with a fallback cache.
 */
export function runNpmCliCommand(opts: {
  command: string;
  log: string[];
  exec: (command: string, npmCacheEnv: NodeJS.ProcessEnv) => void;
  onNote?: (note: string) => void;
  resolve?: () => ResolvedNpmCache;
}): void {
  const resolved = (opts.resolve ?? resolveUpdateNpmEnv)();
  opts.log.push(resolved.note);
  opts.onNote?.(resolved.note);

  const cacheEnv = (cacheDir: string): NodeJS.ProcessEnv => ({
    npm_config_cache: cacheDir,
  });

  try {
    opts.exec(opts.command, cacheEnv(resolved.cacheDir));
  } catch (first) {
    if (resolved.usedFallback) {
      throw new Error(
        formatNpmCommandFailure({
          command: opts.command,
          detail: commandErrorDetail(first),
          cacheDir: resolved.cacheDir,
          usedFallback: true,
          defaultCacheDir: resolved.defaultCacheDir,
          problem: resolved.problem,
        }),
      );
    }
    const fallback = forceFallbackNpmCache(resolved);
    opts.log.push(fallback.note);
    opts.onNote?.(fallback.note);
    try {
      opts.exec(opts.command, cacheEnv(fallback.cacheDir));
    } catch (second) {
      throw new Error(
        formatNpmCommandFailure({
          command: opts.command,
          detail: commandErrorDetail(second),
          cacheDir: fallback.cacheDir,
          usedFallback: true,
          defaultCacheDir: fallback.defaultCacheDir,
          problem: fallback.problem,
        }),
      );
    }
  }
}
