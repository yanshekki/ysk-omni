import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import { waitForHttp } from './llama-server';
import { whichBin } from './runtime-catalog';

export function mlxServerBin(): string | null {
  const override = process.env.OMNI_MLX_SERVER?.trim();
  if (override && fs.existsSync(override)) return override;
  return whichBin('mlx_lm.server');
}

export function mlxAvailable(): boolean {
  return Boolean(mlxServerBin());
}

function pickPort(): number {
  return 21000 + Math.floor(Math.random() * 1000);
}

export function mlxServerArgs(modelId: string, port: number): string[] {
  return ['--model', modelId, '--host', '127.0.0.1', '--port', String(port)];
}

export async function spawnMlxServer(modelId: string): Promise<{
  child: ChildProcess;
  port: number;
}> {
  const bin = mlxServerBin();
  if (!bin) {
    throw new Error('mlx_lm.server is not on PATH');
  }
  const port = pickPort();
  const child = spawn(bin, mlxServerArgs(modelId, port), {
    stdio: 'ignore',
    detached: true,
  });
  child.unref();
  try {
    await waitForHttp(`http://127.0.0.1:${port}/v1/models`, 90_000);
    return { child, port };
  } catch (err) {
    try {
      child.kill('SIGTERM');
    } catch {
      /* ignore */
    }
    throw err;
  }
}
