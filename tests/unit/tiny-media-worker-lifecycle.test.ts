import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { RuntimePaths } from '../../src/cli/lib/paths';
import { formatTinyMediaStatusLines } from '../../src/cli/commands/media';
import {
  classifyHealthBody,
  findLocalDiffusionWeights,
  formatVenvCreateCommand,
  inspectTinyMediaWorker,
  parseLoopbackHttpPort,
  resolveTinyMediaPort,
  startTinyMediaWorker,
  stopTinyMediaWorker,
  TINY_MEDIA_SERVICE_NAME,
} from '../../src/services/media/tiny-media-worker.service';

function tmpHome(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ysk-omni-media-'));
}

function fakePaths(home: string): RuntimePaths {
  const packageRoot = path.join(home, 'pkg');
  fs.mkdirSync(path.join(packageRoot, 'scripts'), { recursive: true });
  fs.writeFileSync(
    path.join(packageRoot, 'scripts', 'start-tiny-media-worker.sh'),
    '#!/bin/bash\nexit 0\n',
  );
  return {
    mode: 'home',
    home,
    packageRoot,
    envFile: path.join(home, '.env'),
    dataDir: path.join(home, 'data'),
    storageDir: path.join(home, 'storage'),
    logsDir: path.join(home, 'logs'),
    pidFile: path.join(home, 'ysk-omni.pid'),
    databaseUrl: `file:${path.join(home, 'data', 'gateway.db')}`,
  };
}

const homes: string[] = [];
const origOmniHome = process.env.OMNI_HOME;
const origFake = process.env.TINY_MEDIA_FAKE;
afterEach(() => {
  delete process.env.OMNI_MEDIA_WORKER_ALLOW_START;
  delete process.env.SD_MODEL;
  if (origOmniHome === undefined) delete process.env.OMNI_HOME;
  else process.env.OMNI_HOME = origOmniHome;
  if (origFake === undefined) delete process.env.TINY_MEDIA_FAKE;
  else process.env.TINY_MEDIA_FAKE = origFake;
  for (const h of homes.splice(0)) {
    fs.rmSync(h, { recursive: true, force: true });
  }
});

function isolatedPaths(): { home: string; paths: RuntimePaths } {
  const home = tmpHome();
  homes.push(home);
  process.env.OMNI_HOME = home;
  return { home, paths: fakePaths(home) };
}

describe('tiny media worker helpers', () => {
  it('parses loopback media URLs and ignores remote hosts', () => {
    expect(parseLoopbackHttpPort('http://127.0.0.1:3870')).toBe(3870);
    expect(parseLoopbackHttpPort('http://localhost:3901/v1')).toBe(3901);
    expect(parseLoopbackHttpPort('http://example.com:3870')).toBeNull();
    expect(parseLoopbackHttpPort('')).toBeNull();
  });

  it('resolves port from TINY_WORKER_PORT then OMNI_IMAGE_URL', () => {
    expect(resolveTinyMediaPort({})).toBe(3870);
    expect(resolveTinyMediaPort({ TINY_WORKER_PORT: '3901' })).toBe(3901);
    expect(
      resolveTinyMediaPort({ OMNI_IMAGE_URL: 'http://127.0.0.1:3888' }),
    ).toBe(3888);
  });

  it('classifies our health body', () => {
    const h = classifyHealthBody({
      status: 'ok',
      service: TINY_MEDIA_SERVICE_NAME,
      fake: false,
      diffusion: 'stabilityai/sdxl-turbo',
    });
    expect(h.ours).toBe(true);
    expect(classifyHealthBody({ service: 'nginx' }).ours).toBe(false);
  });

  it('detects local diffusion dirs and reports hub id when missing', () => {
    const home = tmpHome();
    homes.push(home);
    const models = path.join(home, 'models');
    expect(findLocalDiffusionWeights(models).present).toBe(false);
    expect(findLocalDiffusionWeights(models).source).toBe(
      'stabilityai/sdxl-turbo',
    );
    const sdxl = path.join(models, 'sdxl-turbo');
    fs.mkdirSync(path.join(sdxl, 'unet'), { recursive: true });
    fs.writeFileSync(path.join(sdxl, 'model_index.json'), '{}');
    const found = findLocalDiffusionWeights(models);
    expect(found.present).toBe(true);
    expect(found.localPath).toBe(sdxl);
  });

  it('prints the venv create command without installing torch', () => {
    const hint = formatVenvCreateCommand('/tmp/v');
    expect(hint).toContain('python3.12 -m venv /tmp/v');
    expect(hint).not.toContain('torch');
  });
});

describe('inspectTinyMediaWorker', () => {
  it('reports not listening, missing venv, missing weights', async () => {
    const { paths } = isolatedPaths();
    const status = await inspectTinyMediaWorker(paths, {}, {
      findPidsOnPort: () => [],
      whichPm2: () => null,
      detectGatewayRunner: () => 'none',
    });
    expect(status.listening).toBe(false);
    expect(status.ours).toBe(false);
    expect(status.conflict).toBe(false);
    expect(status.venv.present).toBe(false);
    expect(status.weights.present).toBe(false);
    expect(status.canStart).toBe(false);
  });

  it('treats a foreign listener as a conflict and does not offer start/stop', async () => {
    const { paths } = isolatedPaths();
    const status = await inspectTinyMediaWorker(
      paths,
      { TINY_WORKER_PORT: '3870' },
      {
        findPidsOnPort: () => [4242],
        getJson: async () => ({
          status: 200,
          json: { service: 'something-else' },
        }),
        whichPm2: () => null,
        detectGatewayRunner: () => 'none',
      },
    );
    expect(status.listening).toBe(true);
    expect(status.ours).toBe(false);
    expect(status.conflict).toBe(true);
    expect(status.canStart).toBe(false);
    expect(status.canStop).toBe(false);
  });

  it('recognizes our worker via GET /health', async () => {
    const { paths } = isolatedPaths();
    const status = await inspectTinyMediaWorker(paths, {}, {
      findPidsOnPort: () => [99],
      getJson: async () => ({
        status: 200,
        json: { status: 'ok', service: TINY_MEDIA_SERVICE_NAME, fake: false },
      }),
      whichPm2: () => null,
      detectGatewayRunner: () => 'ysk-omni',
    });
    expect(status.ours).toBe(true);
    expect(status.conflict).toBe(false);
    expect(status.canStop).toBe(true);
  });
});

describe('startTinyMediaWorker / stopTinyMediaWorker', () => {
  it('refuses to start when the venv is missing', async () => {
    const { paths } = isolatedPaths();
    const result = await startTinyMediaWorker(paths, {}, {
      findPidsOnPort: () => [],
      whichPm2: () => null,
      detectGatewayRunner: () => 'none',
      spawnDetached: () => {
        throw new Error('should not spawn');
      },
    });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('venv_missing');
    expect(result.message).toContain('python3.12 -m venv');
    expect(result.message.toLowerCase()).not.toContain('pip install torch');
  });

  it('refuses to start when another process holds the port', async () => {
    const { paths } = isolatedPaths();
    const result = await startTinyMediaWorker(paths, {}, {
      findPidsOnPort: () => [7],
      getJson: async () => ({ status: 200, json: { service: 'nginx' } }),
      whichPm2: () => null,
      detectGatewayRunner: () => 'none',
      spawnDetached: () => {
        throw new Error('should not spawn');
      },
    });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('port_conflict');
    expect(result.message).toMatch(/Not killing/i);
  });

  it('starts detached when allowed and health becomes ours', async () => {
    process.env.OMNI_MEDIA_WORKER_ALLOW_START = '1';
    process.env.TINY_MEDIA_FAKE = '1';
    const { home, paths } = isolatedPaths();
    const venv = path.join(home, 'venvs', 'tiny-media', 'bin');
    fs.mkdirSync(venv, { recursive: true });
    fs.writeFileSync(path.join(venv, 'python'), '');
    let spawned = 0;
    let listening = false;
    let spawnedEnv: NodeJS.ProcessEnv | undefined;
    const result = await startTinyMediaWorker(paths, {}, {
      findPidsOnPort: () => (listening ? [321] : []),
      getJson: async () =>
        listening
          ? {
              status: 200,
              json: { service: TINY_MEDIA_SERVICE_NAME, fake: false },
            }
          : Promise.reject(new Error('ECONNREFUSED')),
      whichPm2: () => null,
      detectGatewayRunner: () => 'ysk-omni',
      spawnDetached: (opts) => {
        spawned += 1;
        spawnedEnv = opts.env;
        listening = true;
        return 321;
      },
      isProcessRunning: () => true,
      sleep: async () => undefined,
    });
    expect(spawned).toBe(1);
    expect(spawnedEnv?.TINY_MEDIA_FAKE).toBeUndefined();
    expect(spawnedEnv?.TINY_WORKER_PORT).toBe('3870');
    expect(result.ok).toBe(true);
    expect(result.runner).toBe('detached');
    expect(result.status.ours).toBe(true);
  });

  it('refuses to spawn under NODE_ENV=test without OMNI_MEDIA_WORKER_ALLOW_START', async () => {
    const { home, paths } = isolatedPaths();
    const venv = path.join(home, 'venvs', 'tiny-media', 'bin');
    fs.mkdirSync(venv, { recursive: true });
    fs.writeFileSync(path.join(venv, 'python'), '');
    const result = await startTinyMediaWorker(paths, {}, {
      findPidsOnPort: () => [],
      whichPm2: () => null,
      detectGatewayRunner: () => 'none',
      spawnDetached: () => {
        throw new Error('should not spawn');
      },
    });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('start_failed');
    expect(result.message).toMatch(/NODE_ENV=test/);
  });

  it('uses PM2 as ysk-omni-media when the gateway runner is pm2', async () => {
    process.env.OMNI_MEDIA_WORKER_ALLOW_START = '1';
    const { home, paths } = isolatedPaths();
    const venv = path.join(home, 'venvs', 'tiny-media', 'bin');
    fs.mkdirSync(venv, { recursive: true });
    fs.writeFileSync(path.join(venv, 'python'), '');
    let pm2Args: string[] = [];
    let listening = false;
    const result = await startTinyMediaWorker(paths, {}, {
      findPidsOnPort: () => (listening ? [11] : []),
      getJson: async () =>
        listening
          ? { status: 200, json: { service: TINY_MEDIA_SERVICE_NAME } }
          : Promise.reject(new Error('down')),
      whichPm2: () => '/usr/bin/pm2',
      detectGatewayRunner: () => 'pm2',
      pm2Jlist: () =>
        listening
          ? [
              {
                name: 'ysk-omni-media',
                pm2_env: { status: 'online', pm_pid: 11 },
              },
            ]
          : [],
      pm2Start: (args) => {
        pm2Args = args;
        listening = true;
      },
      spawnDetached: () => {
        throw new Error('should use pm2');
      },
      sleep: async () => undefined,
    });
    expect(result.ok).toBe(true);
    expect(result.runner).toBe('pm2');
    expect(pm2Args).toContain('ysk-omni-media');
    expect(pm2Args).toContain('bash');
  });

  it('does not kill a foreign process on stop', async () => {
    const { paths } = isolatedPaths();
    const killed: number[] = [];
    const result = await stopTinyMediaWorker(paths, {}, {
      findPidsOnPort: () => [88],
      getJson: async () => ({ status: 200, json: { service: 'other' } }),
      whichPm2: () => null,
      detectGatewayRunner: () => 'none',
      killPid: async (pid) => {
        killed.push(pid);
        return true;
      },
    });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('port_conflict');
    expect(killed).toEqual([]);
  });
});

describe('formatTinyMediaStatusLines', () => {
  it('prints listen / ours / weights and does not claim the worker is running', async () => {
    const { paths } = isolatedPaths();
    const status = await inspectTinyMediaWorker(paths, {}, {
      findPidsOnPort: () => [],
      whichPm2: () => null,
      detectGatewayRunner: () => 'none',
    });
    const text = formatTinyMediaStatusLines(status).join('\n');
    expect(text).toMatch(/not running/i);
    expect(text).toMatch(/Listening:\s+no/);
    expect(text).toMatch(/Our worker:\s+no/);
    expect(text).toMatch(/Weights:\s+missing/);
    expect(text).toContain('stabilityai/sdxl-turbo');
    expect(text).toMatch(/Create venv:/);
  });
});
