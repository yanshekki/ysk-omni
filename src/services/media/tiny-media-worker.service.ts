import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { URL } from 'node:url';
import { omniHome } from '../../config/omni-home';
import {
  DEFAULT_PORT,
  resolveRuntimePaths,
  type RuntimePaths,
} from '../../cli/lib/paths';
import { readEnvFile } from '../../cli/lib/env-file';
import {
  clearPid,
  findPidsOnPort,
  isProcessRunning,
  killPid,
  readPid,
  writePid,
} from '../../cli/lib/process-mgr';
import { detectRunner, type RunnerKind } from '../../cli/lib/runner-info';

export const TINY_MEDIA_PM2_NAME = 'ysk-omni-media';
export const TINY_MEDIA_SERVICE_NAME = 'ysk-omni-tiny-media';
export const DEFAULT_TINY_MEDIA_PORT = 3870;
export const DEFAULT_DIFFUSION_HUB_ID = 'stabilityai/sdxl-turbo';

export type TinyMediaHealth = {
  ok: boolean;
  ours: boolean;
  service: string | null;
  fake: boolean | null;
  diffusion: string | null;
  error: string | null;
};

export type TinyMediaWeights = {
  present: boolean;
  source: string;
  localPath: string | null;
};

export type TinyMediaVenv = {
  path: string;
  present: boolean;
  python: string | null;
  hint: string;
};

export type TinyMediaManaged = {
  pidFile: string;
  pid: number | null;
  running: boolean;
  pm2: {
    available: boolean;
    online: boolean;
    status: string | null;
    pid: number | null;
    name: string;
  };
};

export type TinyMediaWorkerStatus = {
  port: number;
  host: string;
  url: string;
  configuredUrl: string | null;
  listening: boolean;
  pids: number[];
  ours: boolean;
  conflict: boolean;
  health: TinyMediaHealth;
  venv: TinyMediaVenv;
  weights: TinyMediaWeights;
  managed: TinyMediaManaged;
  gatewayRunner: RunnerKind;
  scriptPath: string;
  scriptPresent: boolean;
  home: string;
  cacheDir: string;
  canStart: boolean;
  canStop: boolean;
};

export type TinyMediaActionCode =
  | 'started'
  | 'already_running'
  | 'stopped'
  | 'not_running'
  | 'venv_missing'
  | 'script_missing'
  | 'port_conflict'
  | 'start_failed'
  | 'stop_failed';

export type TinyMediaStartResult = {
  ok: boolean;
  code: TinyMediaActionCode;
  message: string;
  runner: 'pm2' | 'detached' | null;
  status: TinyMediaWorkerStatus;
};

export type TinyMediaStopResult = {
  ok: boolean;
  code: TinyMediaActionCode;
  message: string;
  status: TinyMediaWorkerStatus;
};

export type TinyMediaIo = {
  getJson?: (
    url: string,
    timeoutMs?: number,
  ) => Promise<{ status: number; json: unknown }>;
  findPidsOnPort?: (port: number) => number[];
  isProcessRunning?: (pid: number) => boolean;
  killPid?: (pid: number, timeoutMs?: number) => Promise<boolean>;
  whichPm2?: () => string | null;
  pm2Jlist?: () => Array<{
    name?: string;
    pid?: number;
    pm2_env?: { status?: string; pm_pid?: number };
  }>;
  pm2Start?: (args: string[], env: NodeJS.ProcessEnv, cwd: string) => void;
  pm2StopDelete?: (name: string) => boolean;
  spawnDetached?: (opts: {
    script: string;
    cwd: string;
    env: NodeJS.ProcessEnv;
    outLog: string;
    errLog: string;
  }) => number;
  detectGatewayRunner?: (paths: RuntimePaths, gatewayPort: number) => RunnerKind;
  sleep?: (ms: number) => Promise<void>;
};

export function parseLoopbackHttpPort(raw: string): number | null {
  const s = String(raw || '').trim();
  if (!s) return null;
  try {
    const u = new URL(s);
    const host = (u.hostname || '').toLowerCase();
    if (!['127.0.0.1', 'localhost', '::1'].includes(host)) return null;
    const p = u.port
      ? Number(u.port)
      : u.protocol === 'https:'
        ? 443
        : 80;
    if (!Number.isFinite(p) || p <= 0 || p > 65535) return null;
    return Math.floor(p);
  } catch {
    return null;
  }
}

export function resolveTinyMediaPort(
  env: NodeJS.ProcessEnv | Record<string, string | undefined>,
): number {
  const tiny = Number(env.TINY_WORKER_PORT);
  if (Number.isFinite(tiny) && tiny > 0 && tiny < 65536) {
    return Math.floor(tiny);
  }
  for (const key of [
    'OMNI_IMAGE_URL',
    'OMNI_TTS_URL',
    'OMNI_STT_URL',
    'OMNI_VIDEO_URL',
  ] as const) {
    const parsed = parseLoopbackHttpPort(String(env[key] || ''));
    if (parsed) return parsed;
  }
  return DEFAULT_TINY_MEDIA_PORT;
}

export function resolveConfiguredMediaUrl(
  env: NodeJS.ProcessEnv | Record<string, string | undefined>,
): string | null {
  for (const key of [
    'OMNI_IMAGE_URL',
    'OMNI_TTS_URL',
    'OMNI_STT_URL',
    'OMNI_VIDEO_URL',
  ] as const) {
    const v = String(env[key] || '').trim();
    if (v) return v.replace(/\/$/, '');
  }
  return null;
}

export function venvPythonPath(venvDir: string): string | null {
  const unix = path.join(venvDir, 'bin', 'python');
  const win = path.join(venvDir, 'Scripts', 'python.exe');
  if (fs.existsSync(unix)) return unix;
  if (fs.existsSync(win)) return win;
  return null;
}

export function formatVenvCreateCommand(venvDir: string): string {
  const pip = path.join(venvDir, 'bin', 'pip');
  return `python3.12 -m venv ${venvDir} && ${pip} install faster-whisper piper-tts pillow`;
}

export function tinyMediaScriptPath(packageRoot: string): string {
  return path.join(packageRoot, 'scripts', 'start-tiny-media-worker.sh');
}

export function findLocalDiffusionWeights(modelsRoot: string): TinyMediaWeights {
  const sdModel = (process.env.SD_MODEL || '').trim();
  if (sdModel) {
    try {
      if (fs.existsSync(sdModel) && fs.statSync(sdModel).isDirectory()) {
        return { present: true, source: sdModel, localPath: sdModel };
      }
    } catch {
      /* hub id or missing path */
    }
    return { present: false, source: sdModel, localPath: null };
  }
  try {
    if (!fs.existsSync(modelsRoot) || !fs.statSync(modelsRoot).isDirectory()) {
      return {
        present: false,
        source: DEFAULT_DIFFUSION_HUB_ID,
        localPath: null,
      };
    }
    const dirs = fs
      .readdirSync(modelsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => path.join(modelsRoot, d.name))
      .filter((p) => {
        try {
          return (
            fs.existsSync(path.join(p, 'model_index.json')) &&
            fs.existsSync(path.join(p, 'unet')) &&
            fs.statSync(path.join(p, 'unet')).isDirectory()
          );
        } catch {
          return false;
        }
      });
    const sdxl = dirs.find((p) =>
      path.basename(p).toLowerCase().includes('sdxl'),
    );
    const chosen =
      sdxl ||
      [...dirs].sort((a, b) =>
        path.basename(a).localeCompare(path.basename(b)),
      ).at(-1);
    if (chosen) {
      return { present: true, source: chosen, localPath: chosen };
    }
  } catch {
    /* ignore */
  }
  return {
    present: false,
    source: DEFAULT_DIFFUSION_HUB_ID,
    localPath: null,
  };
}

export function classifyHealthBody(body: unknown): TinyMediaHealth {
  const rec =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const service = typeof rec.service === 'string' ? rec.service : null;
  return {
    ok: true,
    ours: service === TINY_MEDIA_SERVICE_NAME,
    service,
    fake: typeof rec.fake === 'boolean' ? rec.fake : null,
    diffusion: typeof rec.diffusion === 'string' ? rec.diffusion : null,
    error: null,
  };
}

export function getJsonHttp(
  url: string,
  timeoutMs = 2500,
): Promise<{ status: number; json: unknown }> {
  return new Promise((resolve, reject) => {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch (err) {
      reject(err);
      return;
    }
    const lib = parsed.protocol === 'https:' ? https : http;
    const req = lib.get(parsed, { timeout: timeoutMs }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c) => chunks.push(c as Buffer));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let json: unknown = null;
        try {
          json = raw ? JSON.parse(raw) : null;
        } catch {
          json = raw;
        }
        resolve({ status: res.statusCode || 0, json });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('timeout'));
    });
  });
}

function uniqueHomes(paths: RuntimePaths): string[] {
  const explicit = process.env.OMNI_HOME?.trim();
  const raw = explicit
    ? [explicit, paths.home]
    : [paths.home, omniHome()];
  const out: string[] = [];
  for (const h of raw) {
    if (!h || !String(h).trim()) continue;
    const abs = path.resolve(h);
    if (!out.includes(abs)) out.push(abs);
  }
  return out;
}

/** Home whose venvs/tiny-media exists, else OMNI_HOME / ~/.ysk-omni. */
export function resolveTinyMediaHome(paths: RuntimePaths): string {
  const explicit = process.env.OMNI_HOME?.trim();
  if (explicit) return path.resolve(explicit);
  const homes = uniqueHomes(paths);
  for (const home of homes) {
    if (venvPythonPath(path.join(home, 'venvs', 'tiny-media'))) return home;
  }
  return omniHome();
}

function whichPm2Default(): string | null {
  try {
    return execFileSync('which', ['pm2'], { encoding: 'utf8' }).trim() || null;
  } catch {
    return null;
  }
}

function pm2JlistDefault(
  bin: string,
  cwd: string,
): Array<{
  name?: string;
  pid?: number;
  pm2_env?: { status?: string; pm_pid?: number };
}> {
  try {
    const jlist = execFileSync(bin, ['jlist'], {
      encoding: 'utf8',
      cwd,
      timeout: 8_000,
    });
    return JSON.parse(jlist || '[]') as Array<{
      name?: string;
      pid?: number;
      pm2_env?: { status?: string; pm_pid?: number };
    }>;
  } catch {
    return [];
  }
}

function readPm2Named(
  list: Array<{
    name?: string;
    pid?: number;
    pm2_env?: { status?: string; pm_pid?: number };
  }>,
  name: string,
  available: boolean,
): TinyMediaManaged['pm2'] {
  const app = list.find((a) => a.name === name);
  if (!app) {
    return {
      available,
      online: false,
      status: available ? 'not in list' : null,
      pid: null,
      name,
    };
  }
  const status = app.pm2_env?.status || 'unknown';
  const pid = app.pm2_env?.pm_pid || app.pid || null;
  const online =
    (status === 'online' || status === 'launching') && Boolean(pid && pid > 0);
  return { available, online, status, pid, name };
}

function defaultSpawnDetached(opts: {
  script: string;
  cwd: string;
  env: NodeJS.ProcessEnv;
  outLog: string;
  errLog: string;
}): number {
  fs.mkdirSync(path.dirname(opts.outLog), { recursive: true });
  const outFd = fs.openSync(opts.outLog, 'a');
  const errFd = fs.openSync(opts.errLog, 'a');
  const child = spawn('/bin/bash', [opts.script], {
    detached: true,
    stdio: ['ignore', outFd, errFd],
    env: opts.env,
    cwd: opts.cwd,
  });
  try {
    fs.closeSync(outFd);
  } catch {
    /* ignore */
  }
  try {
    fs.closeSync(errFd);
  } catch {
    /* ignore */
  }
  child.unref();
  if (!child.pid) {
    throw new Error('Failed to spawn tiny media worker');
  }
  return child.pid;
}

function childEnv(
  mediaHome: string,
  port: number,
  fileEnv: Record<string, string | undefined>,
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    ...fileEnv,
    OMNI_HOME: mediaHome,
    TINY_WORKER_PORT: String(port),
    TINY_MEDIA_CACHE:
      fileEnv.TINY_MEDIA_CACHE || path.join(mediaHome, 'models', 'tiny'),
  };
  // Never enable synthetic images from this controller.
  delete env.TINY_MEDIA_FAKE;
  env.PORT = fileEnv.PORT || process.env.PORT || String(DEFAULT_PORT);
  env.DATABASE_URL = fileEnv.DATABASE_URL || process.env.DATABASE_URL;
  return env;
}

function shouldUsePm2(runner: RunnerKind, whichPm2: () => string | null): boolean {
  const bin = whichPm2();
  if (!bin) return false;
  if (process.env.pm_id != null && String(process.env.pm_id) !== '') return true;
  return runner === 'pm2' || runner === 'mixed';
}

async function probeHealth(
  url: string,
  getJson: NonNullable<TinyMediaIo['getJson']>,
): Promise<TinyMediaHealth> {
  try {
    const { status, json } = await getJson(`${url.replace(/\/$/, '')}/health`, 2500);
    if (status < 200 || status >= 300) {
      return {
        ok: false,
        ours: false,
        service: null,
        fake: null,
        diffusion: null,
        error: `HTTP ${status}`,
      };
    }
    return classifyHealthBody(json);
  } catch (err) {
    return {
      ok: false,
      ours: false,
      service: null,
      fake: null,
      diffusion: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Paths + env the CLI and Admin share for the tiny media worker. */
export function mediaRuntimeFromProcess(): {
  paths: RuntimePaths;
  env: NodeJS.ProcessEnv;
} {
  const paths = resolveRuntimePaths({
    home: process.env.OMNI_HOME,
    forceHome: Boolean(process.env.OMNI_HOME?.trim()),
  });
  const file = readEnvFile(paths.envFile);
  return { paths, env: { ...file, ...process.env } };
}

export async function inspectTinyMediaWorker(
  paths: RuntimePaths,
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
  io: TinyMediaIo = {},
): Promise<TinyMediaWorkerStatus> {
  const getJson = io.getJson || getJsonHttp;
  const findPids = io.findPidsOnPort || findPidsOnPort;
  const running = io.isProcessRunning || isProcessRunning;
  const whichPm2 = io.whichPm2 || whichPm2Default;
  const detect =
    io.detectGatewayRunner ||
    ((p: RuntimePaths, gatewayPort: number) => detectRunner(p, gatewayPort).runner);

  const mediaHome = resolveTinyMediaHome(paths);
  const port = resolveTinyMediaPort(env);
  const configuredUrl = resolveConfiguredMediaUrl(env);
  const url = `http://127.0.0.1:${port}`;
  const venvDir = path.join(mediaHome, 'venvs', 'tiny-media');
  const python = venvPythonPath(venvDir);
  const scriptPath = tinyMediaScriptPath(paths.packageRoot);
  const pidFile = path.join(mediaHome, 'ysk-omni-media.pid');
  const pid = readPid(pidFile);
  const pidRunning = Boolean(pid && running(pid));
  if (pid && !pidRunning) clearPid(pidFile);

  const gatewayPort = Number(env.PORT || DEFAULT_PORT) || DEFAULT_PORT;
  const gatewayRunner = detect(paths, gatewayPort);

  const pm2Bin = whichPm2();
  const list = io.pm2Jlist
    ? io.pm2Jlist()
    : pm2Bin
      ? pm2JlistDefault(pm2Bin, paths.packageRoot)
      : [];
  const pm2 = readPm2Named(list, TINY_MEDIA_PM2_NAME, Boolean(pm2Bin));

  const pids = findPids(port);
  const listening = pids.length > 0;
  const health = listening
    ? await probeHealth(url, getJson)
    : {
        ok: false,
        ours: false,
        service: null,
        fake: null,
        diffusion: null,
        error: 'not listening',
      };
  const ours = health.ours;
  const conflict = listening && !ours;
  const weights = findLocalDiffusionWeights(path.join(mediaHome, 'models'));
  const venv: TinyMediaVenv = {
    path: venvDir,
    present: Boolean(python),
    python,
    hint: formatVenvCreateCommand(venvDir),
  };
  const managed: TinyMediaManaged = {
    pidFile,
    pid: pidRunning ? pid : null,
    running: pidRunning,
    pm2,
  };
  const scriptPresent = fs.existsSync(scriptPath);
  const canStop = ours || pidRunning || pm2.online;
  const canStart =
    scriptPresent &&
    venv.present &&
    !conflict &&
    !ours;

  return {
    port,
    host: '127.0.0.1',
    url,
    configuredUrl,
    listening,
    pids,
    ours,
    conflict,
    health,
    venv,
    weights,
    managed,
    gatewayRunner,
    scriptPath,
    scriptPresent,
    home: mediaHome,
    cacheDir:
      String(env.TINY_MEDIA_CACHE || '').trim() ||
      path.join(mediaHome, 'models', 'tiny'),
    canStart,
    canStop,
  };
}

export async function startTinyMediaWorker(
  paths: RuntimePaths,
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
  io: TinyMediaIo = {},
): Promise<TinyMediaStartResult> {
  const sleep = io.sleep || ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const whichPm2 = io.whichPm2 || whichPm2Default;
  let status = await inspectTinyMediaWorker(paths, env, io);

  if (status.ours) {
    return {
      ok: true,
      code: 'already_running',
      message: `Media worker already running on ${status.url} (service ${TINY_MEDIA_SERVICE_NAME})`,
      runner: status.managed.pm2.online ? 'pm2' : 'detached',
      status,
    };
  }
  if (status.conflict) {
    return {
      ok: false,
      code: 'port_conflict',
      message: `Port ${status.port} is already in use (pid ${status.pids.join(', ') || 'unknown'}). Not killing the other process.`,
      runner: null,
      status,
    };
  }
  if (!status.venv.present) {
    return {
      ok: false,
      code: 'venv_missing',
      message: `Python venv missing at ${status.venv.path}. Create it first (torch is not installed automatically): ${status.venv.hint}`,
      runner: null,
      status,
    };
  }
  if (!status.scriptPresent) {
    return {
      ok: false,
      code: 'script_missing',
      message: `Start script missing: ${status.scriptPath}`,
      runner: null,
      status,
    };
  }
  if (
    process.env.NODE_ENV === 'test' &&
    process.env.OMNI_MEDIA_WORKER_ALLOW_START !== '1'
  ) {
    return {
      ok: false,
      code: 'start_failed',
      message:
        'Refusing to spawn the media worker while NODE_ENV=test (set OMNI_MEDIA_WORKER_ALLOW_START=1 to override).',
      runner: null,
      status,
    };
  }

  const mediaHome = status.home;
  const port = status.port;
  const envForChild = childEnv(mediaHome, port, env);
  const logsDir = path.join(mediaHome, 'logs');
  fs.mkdirSync(logsDir, { recursive: true });
  const outLog = path.join(logsDir, 'ysk-omni-media.out.log');
  const errLog = path.join(logsDir, 'ysk-omni-media.err.log');
  const usePm2 = shouldUsePm2(status.gatewayRunner, whichPm2);
  let runner: 'pm2' | 'detached' = 'detached';

  try {
    if (usePm2) {
      runner = 'pm2';
      const start =
        io.pm2Start ||
        ((args: string[], childEnvMap: NodeJS.ProcessEnv, cwd: string) => {
          const bin = whichPm2();
          if (!bin) throw new Error('pm2 not found on PATH');
          try {
            execFileSync(bin, ['delete', TINY_MEDIA_PM2_NAME], {
              cwd,
              stdio: 'ignore',
              timeout: 20_000,
              env: childEnvMap,
            });
          } catch {
            /* not in list */
          }
          execFileSync(bin, args, {
            cwd,
            stdio: 'ignore',
            timeout: 60_000,
            env: childEnvMap,
          });
        });
      start(
        [
          'start',
          status.scriptPath,
          '--name',
          TINY_MEDIA_PM2_NAME,
          '--interpreter',
          'bash',
          '--cwd',
          paths.packageRoot,
        ],
        envForChild,
        paths.packageRoot,
      );
    } else {
      const spawnFn = io.spawnDetached || defaultSpawnDetached;
      const pid = spawnFn({
        script: status.scriptPath,
        cwd: paths.packageRoot,
        env: envForChild,
        outLog,
        errLog,
      });
      writePid(status.managed.pidFile, pid);
    }
  } catch (err) {
    status = await inspectTinyMediaWorker(paths, env, io);
    return {
      ok: false,
      code: 'start_failed',
      message: `Failed to start media worker: ${err instanceof Error ? err.message : String(err)}`,
      runner,
      status,
    };
  }

  const deadline = Date.now() + 8_000;
  while (Date.now() < deadline) {
    status = await inspectTinyMediaWorker(paths, env, io);
    if (status.ours) {
      const extra = status.weights.present
        ? ''
        : ' Local diffusion weights were not found; the first real image generation may download stabilityai/sdxl-turbo.';
      return {
        ok: true,
        code: 'started',
        message: `Media worker started on ${status.url} (${runner}).${extra}`,
        runner,
        status,
      };
    }
    if (status.conflict) {
      return {
        ok: false,
        code: 'port_conflict',
        message: `Port ${status.port} is already in use (pid ${status.pids.join(', ') || 'unknown'}). Not killing the other process.`,
        runner,
        status,
      };
    }
    const pid = readPid(status.managed.pidFile);
    if (pid && !(io.isProcessRunning || isProcessRunning)(pid) && runner === 'detached') {
      break;
    }
    await sleep(250);
  }

  status = await inspectTinyMediaWorker(paths, env, io);
  if (status.ours) {
    return {
      ok: true,
      code: 'started',
      message: `Media worker started on ${status.url} (${runner}).`,
      runner,
      status,
    };
  }
  return {
    ok: false,
    code: 'start_failed',
    message: `Media worker did not answer GET /health on ${status.url}. Check ${errLog}`,
    runner,
    status,
  };
}

export async function stopTinyMediaWorker(
  paths: RuntimePaths,
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
  io: TinyMediaIo = {},
): Promise<TinyMediaStopResult> {
  const kill = io.killPid || killPid;
  const running = io.isProcessRunning || isProcessRunning;
  let status = await inspectTinyMediaWorker(paths, env, io);

  if (status.conflict && !status.managed.running && !status.managed.pm2.online) {
    return {
      ok: false,
      code: 'port_conflict',
      message: `Port ${status.port} is in use by another process (pid ${status.pids.join(', ') || 'unknown'}). Not killing it.`,
      status,
    };
  }

  if (!status.ours && !status.managed.running && !status.managed.pm2.online) {
    return {
      ok: true,
      code: 'not_running',
      message: 'Media worker is not running',
      status,
    };
  }

  let stopped = false;
  try {
    if (status.managed.pm2.available) {
      const stopDelete =
        io.pm2StopDelete ||
        ((name: string) => {
          const bin = (io.whichPm2 || whichPm2Default)();
          if (!bin) return false;
          let did = false;
          try {
            execFileSync(bin, ['stop', name], {
              cwd: paths.packageRoot,
              stdio: 'ignore',
              timeout: 20_000,
            });
            did = true;
          } catch {
            /* not running */
          }
          try {
            execFileSync(bin, ['delete', name], {
              cwd: paths.packageRoot,
              stdio: 'ignore',
              timeout: 20_000,
            });
            did = true;
          } catch {
            /* not in list */
          }
          return did;
        });
      if (stopDelete(TINY_MEDIA_PM2_NAME)) stopped = true;
    }

    const pid = readPid(status.managed.pidFile);
    if (pid && running(pid)) {
      const okKill = await kill(pid);
      if (okKill) stopped = true;
    }
    clearPid(status.managed.pidFile);

    status = await inspectTinyMediaWorker(paths, env, io);
    if (status.ours) {
      for (const p of status.pids) {
        const okKill = await kill(p);
        if (okKill) stopped = true;
      }
    }
  } catch (err) {
    status = await inspectTinyMediaWorker(paths, env, io);
    return {
      ok: false,
      code: 'stop_failed',
      message: `Failed to stop media worker: ${err instanceof Error ? err.message : String(err)}`,
      status,
    };
  }

  status = await inspectTinyMediaWorker(paths, env, io);
  if (status.conflict) {
    return {
      ok: false,
      code: 'port_conflict',
      message: `Port ${status.port} is still held by another process (pid ${status.pids.join(', ') || 'unknown'}). Not killing it.`,
      status,
    };
  }
  if (status.ours) {
    return {
      ok: false,
      code: 'stop_failed',
      message: `Media worker still answering on ${status.url}`,
      status,
    };
  }
  return {
    ok: true,
    code: stopped ? 'stopped' : 'not_running',
    message: stopped ? 'Media worker stopped' : 'Media worker is not running',
    status,
  };
}
