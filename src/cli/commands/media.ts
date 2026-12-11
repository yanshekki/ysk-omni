import { emitJson, type CliOpts } from '../lib/runtime-context';
import { fail, info, ok, warn } from '../lib/print';
import {
  inspectTinyMediaWorker,
  startTinyMediaWorker,
  stopTinyMediaWorker,
  type TinyMediaWorkerStatus,
} from '../../services/media/tiny-media-worker.service';
import { resolveRuntimePaths } from '../lib/paths';
import { readEnvFile } from '../lib/env-file';

function mergedEnv(opts: CliOpts): {
  paths: ReturnType<typeof resolveRuntimePaths>;
  env: NodeJS.ProcessEnv;
} {
  const paths = resolveRuntimePaths({
    home: opts.home,
    forceHome: opts.forceHome ?? Boolean(opts.home),
  });
  const file = readEnvFile(paths.envFile);
  return { paths, env: { ...file, ...process.env } };
}

export function formatTinyMediaStatusLines(
  status: TinyMediaWorkerStatus,
): string[] {
  const lines: string[] = [];
  const state = status.ours
    ? 'running (ysk-omni-tiny-media)'
    : status.conflict
      ? 'port conflict (not our worker)'
      : 'not running';
  lines.push(`Media worker: ${state}`);
  lines.push(`  Port:        ${status.port} (${status.host})`);
  lines.push(`  URL:         ${status.url}`);
  if (status.configuredUrl && status.configuredUrl !== status.url) {
    lines.push(`  Configured:  ${status.configuredUrl}`);
  }
  lines.push(
    `  Listening:   ${status.listening ? `yes (pid ${status.pids.join(', ') || '—'})` : 'no'}`,
  );
  lines.push(
    `  Our worker:  ${status.ours ? 'yes' : 'no'}  (GET /health service=${status.health.service || '—'})`,
  );
  if (status.health.fake) {
    lines.push('  Fake mode:   yes (TINY_MEDIA_FAKE — synthetic images)');
  }
  lines.push(
    `  Venv:        ${status.venv.present ? `ok  ${status.venv.path}` : `missing  ${status.venv.path}`}`,
  );
  if (!status.venv.present) {
    lines.push(`  Create venv: ${status.venv.hint}`);
  }
  if (status.weights.present) {
    lines.push(`  Weights:     local  ${status.weights.localPath}`);
  } else {
    lines.push(
      `  Weights:     missing  (first real generation may download ${status.weights.source})`,
    );
  }
  if (status.managed.pm2.online) {
    lines.push(
      `  PM2:         ${status.managed.pm2.name} ${status.managed.pm2.status}${status.managed.pm2.pid ? ` (pid ${status.managed.pm2.pid})` : ''}`,
    );
  } else if (status.managed.running) {
    lines.push(`  Process:     detached pid ${status.managed.pid}`);
  }
  lines.push(`  Gateway:     ${status.gatewayRunner}`);
  return lines;
}

function printStatus(status: TinyMediaWorkerStatus): void {
  for (const line of formatTinyMediaStatusLines(status)) {
    if (line.includes('port conflict')) warn(line);
    else if (line.startsWith('Media worker: running')) ok(line);
    else info(line);
  }
}

export async function cmdMediaStatus(opts: CliOpts): Promise<void> {
  const { paths, env } = mergedEnv(opts);
  const status = await inspectTinyMediaWorker(paths, env);
  if (opts.json) {
    emitJson(status);
  } else {
    printStatus(status);
    if (!status.ours && !status.conflict) {
      info('  Start:       ysk-omni media start');
    }
  }
  process.exit(status.conflict ? 1 : 0);
}

export async function cmdMediaStart(opts: CliOpts): Promise<void> {
  const { paths, env } = mergedEnv(opts);
  const result = await startTinyMediaWorker(paths, env);
  if (opts.json) {
    emitJson(result);
    process.exit(result.ok ? 0 : 1);
    return;
  }
  if (result.ok) {
    ok(result.message);
    printStatus(result.status);
  } else {
    fail(result.message);
    printStatus(result.status);
  }
  process.exit(result.ok ? 0 : 1);
}

export async function cmdMediaStop(opts: CliOpts): Promise<void> {
  const { paths, env } = mergedEnv(opts);
  const result = await stopTinyMediaWorker(paths, env);
  if (opts.json) {
    emitJson(result);
    process.exit(result.ok ? 0 : 1);
    return;
  }
  if (result.ok) {
    if (result.code === 'not_running') info(result.message);
    else ok(result.message);
  } else {
    fail(result.message);
  }
  printStatus(result.status);
  process.exit(result.ok ? 0 : 1);
}
