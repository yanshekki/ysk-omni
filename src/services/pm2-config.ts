import fs from 'node:fs';
import path from 'node:path';
import type { Pm2RuntimeConfig } from '../interfaces/pm2-runtime-config.interface';


export const PM2_APP_NAME_DEFAULT = 'ysk-omni';

export function packageRoot(): string {
  return path.resolve(__dirname, '../..');
}

export function pm2RuntimeConfigPath(): string {
  return path.join(packageRoot(), 'pm2.runtime.json');
}

export function defaultPm2Config(): Pm2RuntimeConfig {
  return {
    name: PM2_APP_NAME_DEFAULT,
    script: 'dist/server.js',
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,
    max_memory_restart: '512M',
    max_restarts: 10,
    min_uptime: '5s',
    restart_delay: 2000,
    exp_backoff_restart_delay: 1000,
    merge_logs: true,
    time: true,
    error_file: 'logs/pm2-error.log',
    out_file: 'logs/pm2-out.log',
    env_extra: {},
    preferred_runner: 'ysk-omni',
  };
}

function asString(v: unknown, fallback: string): string {
  if (v == null || v === '') return fallback;
  return String(v);
}

function asBool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v;
  if (v === 'true' || v === '1') return true;
  if (v === 'false' || v === '0') return false;
  return fallback;
}

function asNumber(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asInstances(v: unknown, fallback: number | string): number | string {
  if (v === 'max' || v === 'Max') return 'max';
  if (typeof v === 'string' && v.trim() === 'max') return 'max';
  const n = Number(v);
  if (Number.isFinite(n) && n >= 1) return Math.floor(n);
  return fallback;
}

function asExecMode(v: unknown): 'fork' | 'cluster' {
  return v === 'cluster' ? 'cluster' : 'fork';
}

/** Env keys that must never be injected via PM2 HTTP/config (RCE / secret swap). */
export const FORBIDDEN_PM2_ENV_KEYS = new Set(
  [
    'NODE_OPTIONS',
    'NODE_OPTION',
    'NODE_DEBUG',
    'LD_PRELOAD',
    'LD_LIBRARY_PATH',
    'DYLD_INSERT_LIBRARIES',
    'DYLD_LIBRARY_PATH',
    'DYLD_FORCE_FLAT_NAMESPACE',
    'OPENSSL_CONF',
    'OPENSSL_ENGINES',
    'BASH_ENV',
    'ENV',
    'SHELLOPTS',
    'GCONV_PATH',
    'GETCONF_DIR',
    'IFS',
    'HOSTALIASES',
    'PERL5OPT',
    'PERL5LIB',
    'RUBYOPT',
    'RUBYLIB',
    'PYTHONPATH',
    'PYTHONHOME',
    'PYTHONSTARTUP',
    'PHP_INI_SCAN_DIR',
    'JAVA_TOOL_OPTIONS',
    '_JAVA_OPTIONS',
    'JDK_JAVA_OPTIONS',
    'DOTNET_STARTUP_HOOKS',
    'ENCRYPTION_KEY',
    'ADMIN_BOOTSTRAP_KEY',
    'DATABASE_URL',
    'HF_TOKEN',
    'PATH',
    'PATHEXT',
    'COMSPEC',
    'PSMODULEPATH',
  ].map((k) => k.toUpperCase()),
);

export function isForbiddenPm2EnvKey(key: string): boolean {
  const k = key.trim().toUpperCase();
  if (!k || FORBIDDEN_PM2_ENV_KEYS.has(k)) return true;
  if (k.startsWith('LD_') || k.startsWith('DYLD_') || k.startsWith('NODE_OPTION')) {
    return true;
  }
  return false;
}

/** Keep already-saved keys (including NODE_OPTIONS) when reading pm2.runtime.json. */
function asEnvExtra(v: unknown): Record<string, string> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (!k || val == null) continue;
    out[k] = String(val);
  }
  return out;
}

function asHttpEnvExtra(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(asEnvExtra(v))) {
    if (isForbiddenPm2EnvKey(k)) continue;
    out[k] = val;
  }
  return out;
}

/**
 * HTTP may keep an already-saved absolute log path (round-trip from Admin).
 * It may not set a *new* absolute path or `..`.
 */
function asHttpLogPath(v: unknown, current: string, fallback: string): string {
  const keep = current || fallback;
  if (v == null || v === '') return keep;
  const s = String(v).replace(/\\/g, '/').trim() || keep;
  if (s === current) return current;
  if (s.includes('..') || s.includes('\0') || path.isAbsolute(s)) return keep;
  return s;
}

/**
 * HTTP cannot add, change, or delete process-injection / secret env keys.
 * Allowed keys from the Admin form replace the previous allowed set.
 */
export function mergeHttpEnvExtra(
  incoming: unknown,
  current: Record<string, string>,
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [k, v] of Object.entries(current)) {
    if (isForbiddenPm2EnvKey(k)) next[k] = v;
  }
  if (incoming === undefined) {
    for (const [k, v] of Object.entries(current)) {
      if (!isForbiddenPm2EnvKey(k)) next[k] = v;
    }
    return next;
  }
  for (const [k, v] of Object.entries(asHttpEnvExtra(incoming))) {
    next[k] = v;
  }
  return next;
}

/**
 * HTTP Admin PM2 PUT: drop identity fields so they cannot be attacker-set.
 * Do not replace them with defaults here — merge with the saved config so an
 * operator save of instances/memory does not rewrite script/cwd/name/watch.
 */
export function sanitizeHttpPm2Input(
  input: Partial<Pm2RuntimeConfig> | Record<string, unknown> | null | undefined,
  current?: Pm2RuntimeConfig,
): Record<string, unknown> {
  const raw = { ...(input || {}) } as Record<string, unknown>;
  const defaults = defaultPm2Config();
  delete raw.script;
  delete raw.cwd;
  delete raw.name;
  delete raw.watch;
  if (raw.env_extra != null) raw.env_extra = asHttpEnvExtra(raw.env_extra);
  if (raw.error_file != null) {
    raw.error_file = asHttpLogPath(
      raw.error_file,
      current?.error_file || defaults.error_file,
      defaults.error_file,
    );
  }
  if (raw.out_file != null) {
    raw.out_file = asHttpLogPath(
      raw.out_file,
      current?.out_file || defaults.out_file,
      defaults.out_file,
    );
  }
  return raw;
}

/** Apply an HTTP PUT onto already-saved config (Pm2Service.saveConfig). */
export function mergeHttpPm2Config(
  input: Partial<Pm2RuntimeConfig> | Record<string, unknown> | null | undefined,
  current: Pm2RuntimeConfig,
): Pm2RuntimeConfig {
  const merged = normalizePm2Config(sanitizeHttpPm2Input(input, current), current);
  const incomingExtra =
    input && typeof input === 'object' && input !== null && 'env_extra' in input
      ? (input as { env_extra?: unknown }).env_extra
      : undefined;
  merged.env_extra = mergeHttpEnvExtra(incomingExtra, current.env_extra);
  return merged;
}

/** Normalize partial user input into a full config */
export function normalizePm2Config(
  input: Partial<Pm2RuntimeConfig> | Record<string, unknown> | null | undefined,
  base?: Pm2RuntimeConfig,
): Pm2RuntimeConfig {
  const d = base || defaultPm2Config();
  const raw = (input || {}) as Record<string, unknown>;
  return {
    name: asString(raw.name, d.name).trim() || d.name,
    script: asString(raw.script, d.script).trim() || d.script,
    cwd: raw.cwd != null && String(raw.cwd).trim() ? String(raw.cwd).trim() : d.cwd,
    instances: asInstances(raw.instances, d.instances),
    exec_mode: asExecMode(raw.exec_mode ?? d.exec_mode),
    autorestart: asBool(raw.autorestart, d.autorestart),
    watch: asBool(raw.watch, d.watch),
    max_memory_restart: asString(raw.max_memory_restart, d.max_memory_restart),
    max_restarts: Math.max(0, asNumber(raw.max_restarts, d.max_restarts)),
    min_uptime: raw.min_uptime != null ? raw.min_uptime as string | number : d.min_uptime,
    restart_delay: Math.max(0, asNumber(raw.restart_delay, d.restart_delay)),
    exp_backoff_restart_delay: Math.max(
      0,
      asNumber(raw.exp_backoff_restart_delay, d.exp_backoff_restart_delay),
    ),
    merge_logs: asBool(raw.merge_logs, d.merge_logs),
    time: asBool(raw.time, d.time),
    error_file: asString(raw.error_file, d.error_file),
    out_file: asString(raw.out_file, d.out_file),
    env_extra: asEnvExtra(raw.env_extra ?? d.env_extra),
    preferred_runner:
      raw.preferred_runner === 'pm2' ? 'pm2' : 'ysk-omni',
  };
}

export function readPm2Config(): Pm2RuntimeConfig {
  const file = pm2RuntimeConfigPath();
  try {
    if (fs.existsSync(file)) {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
      return normalizePm2Config(raw);
    }
  } catch {
    /* fall through */
  }
  return defaultPm2Config();
}

export function writePm2Config(cfg: Pm2RuntimeConfig): Pm2RuntimeConfig {
  const normalized = normalizePm2Config(cfg);
  const file = pm2RuntimeConfigPath();
  fs.writeFileSync(file, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  return normalized;
}

/** Shape expected by PM2 ecosystem apps[] entry (minus env from .env loader) */
export function toPm2AppOptions(
  cfg: Pm2RuntimeConfig,
  root: string,
  fileEnv: Record<string, string>,
): Record<string, unknown> {
  return {
    name: cfg.name,
    script: cfg.script,
    cwd: cfg.cwd || root,
    instances: cfg.instances,
    exec_mode: cfg.exec_mode,
    autorestart: cfg.autorestart,
    watch: cfg.watch,
    max_memory_restart: cfg.max_memory_restart,
    max_restarts: cfg.max_restarts,
    min_uptime: cfg.min_uptime,
    restart_delay: cfg.restart_delay,
    exp_backoff_restart_delay: cfg.exp_backoff_restart_delay,
    merge_logs: cfg.merge_logs,
    time: cfg.time,
    error_file: cfg.error_file,
    out_file: cfg.out_file,
    env: {
      NODE_ENV: fileEnv.NODE_ENV || 'production',
      ...fileEnv,
      ...cfg.env_extra,
    },
  };
}
