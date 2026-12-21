import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  commandErrorDetail,
  defaultNpmCacheDir,
  formatNpmCommandFailure,
  isNpmCachePermissionError,
  isNpmCliCommand,
  isNpmPackageInstallFailure,
  npmCachePermissionProblem,
  resolveUpdateNpmEnv,
  runNpmCliCommand,
} from '../../src/services/update-npm-cache';

const SCREENSHOT_NPM_ERROR = `
npm error code EEXIST
npm error syscall rename
npm error path /Users/yanshekki/.npm/_cacache/tmp/***
npm error dest /Users/yanshekki/.npm/_cacache/content-v2/sha512/8e/c2/7aabfa6a3fc004aa094648afb261a1ecf0852f9369b2685b1a6ea9f9372ba9dee4306409a088e271157454ca597c19af5c3e7c3a23a3c21fe1485c860da8
npm error errno -17
npm error EEXIST: file already exists, rename ...
npm error Invalid response body while trying to fetch https://registry.npmjs.org/prisma: EACCES: permission denied, rename ...
npm error File exists: ...
npm error Remove the existing file and try again, or run npm
npm error with --force to overwrite files recklessly.
`.trim();

const skipUnwritable =
  process.platform === 'win32' || process.getuid?.() === 0;

const tmpDirs: string[] = [];
const chmodRestore: Array<{ path: string; mode: number }> = [];

function tmpDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

function chmodTracked(p: string, mode: number): void {
  const prev = fs.statSync(p).mode & 0o777;
  chmodRestore.push({ path: p, mode: prev });
  fs.chmodSync(p, mode);
}

afterEach(() => {
  for (const item of chmodRestore.reverse()) {
    try {
      fs.chmodSync(item.path, item.mode);
    } catch {
      /* ignore */
    }
  }
  chmodRestore.length = 0;
  for (const dir of tmpDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('isNpmCliCommand', () => {
  it('matches npm and npx only', () => {
    expect(isNpmCliCommand('npm install -g ysk-omni@latest')).toBe(true);
    expect(isNpmCliCommand('npx --yes prisma@6.19.3 generate')).toBe(true);
    expect(isNpmCliCommand('git pull --ff-only')).toBe(false);
    expect(isNpmCliCommand('node prisma generate')).toBe(false);
  });
});

describe('defaultNpmCacheDir', () => {
  it('honors npm_config_cache', () => {
    const dir = tmpDir('ysk-omni-npm-env-');
    expect(defaultNpmCacheDir({ npm_config_cache: dir })).toBe(path.resolve(dir));
  });
});

describe('npm cache permission probe', () => {
  it('treats a writable empty cache as healthy', () => {
    const cache = tmpDir('ysk-omni-npm-ok-');
    expect(npmCachePermissionProblem(cache)).toBeNull();
    const resolved = resolveUpdateNpmEnv({
      defaultCacheDir: cache,
      fallbackCacheDir: tmpDir('ysk-omni-npm-fb-'),
    });
    expect(resolved.usedFallback).toBe(false);
    expect(resolved.cacheDir).toBe(cache);
    expect(resolved.env.npm_config_cache).toBe(cache);
  });

  it.skipIf(skipUnwritable)('falls back when the cache root is not writable', () => {
    const broken = tmpDir('ysk-omni-npm-ro-');
    const fallback = tmpDir('ysk-omni-npm-fb-');
    chmodTracked(broken, 0o555);
    const problem = npmCachePermissionProblem(broken);
    expect(problem).toMatch(/cannot create or write npm cache/i);
    const resolved = resolveUpdateNpmEnv({
      defaultCacheDir: broken,
      fallbackCacheDir: fallback,
    });
    expect(resolved.usedFallback).toBe(true);
    expect(resolved.cacheDir).toBe(fallback);
    expect(resolved.env.npm_config_cache).toBe(fallback);
    expect(resolved.note).toMatch(/writable fallback/);
  });

  it.skipIf(skipUnwritable)(
    'falls back when a nested _cacache content dir is not writable',
    () => {
      const cache = tmpDir('ysk-omni-npm-nested-');
      const nested = path.join(
        cache,
        '_cacache',
        'content-v2',
        'sha512',
        '8e',
        'c2',
      );
      fs.mkdirSync(nested, { recursive: true });
      chmodTracked(nested, 0o555);
      const problem = npmCachePermissionProblem(cache);
      expect(problem).toContain(nested);
      const fallback = tmpDir('ysk-omni-npm-fb-');
      const resolved = resolveUpdateNpmEnv({
        defaultCacheDir: cache,
        fallbackCacheDir: fallback,
      });
      expect(resolved.usedFallback).toBe(true);
      expect(resolved.cacheDir).toBe(fallback);
    },
  );
});

describe('npm cache permission error copy', () => {
  it('recognizes the owner EEXIST/EACCES screenshot text', () => {
    expect(isNpmCachePermissionError(SCREENSHOT_NPM_ERROR)).toBe(true);
    expect(isNpmCachePermissionError('ENOTFOUND registry.npmjs.org')).toBe(
      false,
    );
  });

  it('says the package was not updated and does not look successful', () => {
    const msg = formatNpmCommandFailure({
      command: 'npm install -g ysk-omni@latest',
      detail: SCREENSHOT_NPM_ERROR,
      cacheDir: '/tmp/ysk-omni-npm-cache',
      usedFallback: true,
      defaultCacheDir: '/Users/yanshekki/.npm',
      problem: 'npm cache has a non-writable path',
    });
    expect(msg).toContain('Could not install ysk-omni@latest from npm');
    expect(msg).toMatch(/could not write to its download cache/i);
    expect(msg).toContain('was not updated');
    expect(msg).toContain('gateway was not restarted');
    expect(msg).not.toMatch(/update complete/i);
    expect(msg).not.toMatch(/successfully/i);
    expect(isNpmPackageInstallFailure(new Error(`Update failed: ${msg}`))).toBe(
      true,
    );
  });

  it('joins exec stderr onto the error detail', () => {
    const err = new Error('Command failed: npm view prisma version');
    (err as { stderr?: string }).stderr = SCREENSHOT_NPM_ERROR;
    expect(commandErrorDetail(err)).toContain('EACCES');
    expect(commandErrorDetail(err)).toContain('_cacache');
  });
});

describe('runNpmCliCommand', () => {
  it.skipIf(skipUnwritable)(
    'points npm at a fallback cache when the default cache is broken',
    () => {
      const broken = tmpDir('ysk-omni-npm-run-');
      const fallback = tmpDir('ysk-omni-npm-run-fb-');
      const nested = path.join(
        broken,
        '_cacache',
        'content-v2',
        'sha512',
        '8e',
        'c2',
      );
      fs.mkdirSync(nested, { recursive: true });
      chmodTracked(nested, 0o555);
      const log: string[] = [];
      const caches: string[] = [];
      runNpmCliCommand({
        command: 'npm install -g ysk-omni@latest',
        log,
        resolve: () =>
          resolveUpdateNpmEnv({
            defaultCacheDir: broken,
            fallbackCacheDir: fallback,
          }),
        exec: (_cmd, env) => {
          caches.push(String(env.npm_config_cache));
        },
      });
      expect(caches).toEqual([fallback]);
      expect(log.some((line) => line.includes('writable fallback'))).toBe(true);
    },
  );

  it('retries with a fallback cache after a cache permission failure', () => {
    const healthy = tmpDir('ysk-omni-npm-retry-ok-');
    const fallback = tmpDir('ysk-omni-npm-retry-fb-');
    const log: string[] = [];
    const caches: string[] = [];
    runNpmCliCommand({
      command: 'npm install -g ysk-omni@latest',
      log,
      resolve: () =>
        resolveUpdateNpmEnv({
          defaultCacheDir: healthy,
          fallbackCacheDir: fallback,
        }),
      exec: (_cmd, env) => {
        caches.push(String(env.npm_config_cache));
        if (caches.length === 1) {
          const err = new Error(
            'Command failed (exit 1): npm install -g ysk-omni@latest',
          );
          (err as { stderr?: string }).stderr = SCREENSHOT_NPM_ERROR;
          throw err;
        }
      },
    });
    expect(caches).toEqual([healthy, fallback]);
    expect(log.some((line) => /retry with writable fallback/i.test(line))).toBe(
      true,
    );
  });

  it.skipIf(skipUnwritable)(
    'throws plain-language failure copy and does not retry a fallback cache',
    () => {
      const broken = tmpDir('ysk-omni-npm-fail-');
      const fallback = tmpDir('ysk-omni-npm-fail-fb-');
      chmodTracked(broken, 0o555);
      const log: string[] = [];
      let calls = 0;
      expect(() =>
        runNpmCliCommand({
          command: 'npm install -g ysk-omni@latest',
          log,
          resolve: () =>
            resolveUpdateNpmEnv({
              defaultCacheDir: broken,
              fallbackCacheDir: fallback,
            }),
          exec: () => {
            calls += 1;
            throw new Error(
              'Command failed (exit 1): npm install -g ysk-omni@latest',
            );
          },
        }),
      ).toThrow(/Could not install ysk-omni@latest from npm/);
      expect(calls).toBe(1);
    },
  );
});

describe('real npm with an isolated cache', () => {
  it.skipIf(skipUnwritable)(
    'npm view ysk-omni succeeds with the fallback cache when the default cache is not writable',
    () => {
      const broken = tmpDir('ysk-omni-npm-view-ro-');
      const fallback = tmpDir('ysk-omni-npm-view-fb-');
      chmodTracked(broken, 0o555);
      const resolved = resolveUpdateNpmEnv({
        defaultCacheDir: broken,
        fallbackCacheDir: fallback,
      });
      expect(resolved.usedFallback).toBe(true);

      expect(() =>
        execSync('npm view ysk-omni version', {
          encoding: 'utf8',
          env: { ...process.env, npm_config_cache: broken },
          timeout: 20_000,
          stdio: ['ignore', 'pipe', 'pipe'],
        }),
      ).toThrow();

      const version = execSync('npm view ysk-omni version', {
        encoding: 'utf8',
        env: { ...process.env, ...resolved.env },
        timeout: 20_000,
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim();
      expect(version).toMatch(/^\d+\.\d+\.\d+/);
    },
  );
});
