import os from 'node:os';
import { spawnSync } from 'node:child_process';

export type AcceleratorKind = 'metal' | 'cuda' | 'cpu';
export type ModelFitTier = 'comfortable' | 'tight' | 'exceeds';

export interface HardwareProfile {
  platform: NodeJS.Platform;
  arch: string;
  chip: string;
  cpuCores: number;
  accelerator: AcceleratorKind;
  acceleratorLabel: string;
  totalMemoryMb: number;
  freeMemoryMb: number;
  gpuVramMb: number | null;
  gpuUsedMb: number | null;
  recommendedBudgetMb: number;
}

interface StaticHardwareCache {
  chip: string;
  accelerator: AcceleratorKind;
  acceleratorLabel: string;
  gpuName: string | null;
  gpuTotalMb: number | null;
}

interface GpuDynamicCache {
  at: number;
  totalMb: number | null;
  usedMb: number | null;
  name: string | null;
}

let staticCache: StaticHardwareCache | null = null;
let gpuCache: GpuDynamicCache | null = null;

function readSysctlString(key: string): string | null {
  if (process.platform !== 'darwin') return null;
  try {
    const r = spawnSync('sysctl', ['-n', key], {
      encoding: 'utf8',
      timeout: 1500,
    });
    if (r.status === 0) {
      const val = (r.stdout || '').trim();
      return val || null;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function probeNvidiaGpu(): GpuDynamicCache {
  const now = Date.now();
  if (gpuCache && now - gpuCache.at < 15_000) {
    return gpuCache;
  }
  if (process.platform === 'darwin') {
    gpuCache = { at: now, totalMb: null, usedMb: null, name: null };
    return gpuCache;
  }
  try {
    const r = spawnSync(
      'nvidia-smi',
      [
        '--query-gpu=name,memory.total,memory.used',
        '--format=csv,noheader,nounits',
      ],
      { encoding: 'utf8', timeout: 2000 },
    );
    if (r.status === 0 && r.stdout) {
      const lines = r.stdout
        .trim()
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length > 0) {
        let totalMb = 0;
        let usedMb = 0;
        const names: string[] = [];
        for (const line of lines) {
          const parts = line.split(',').map((p) => p.trim());
          if (parts[0]) names.push(parts[0]);
          const t = Number(parts[1]);
          const u = Number(parts[2]);
          if (Number.isFinite(t) && t > 0) totalMb += Math.round(t);
          if (Number.isFinite(u) && u >= 0) usedMb += Math.round(u);
        }
        if (totalMb > 0) {
          gpuCache = {
            at: now,
            totalMb,
            usedMb,
            name: names[0] || 'NVIDIA GPU',
          };
          return gpuCache;
        }
      }
    }
  } catch {
    /* ignore */
  }
  gpuCache = { at: now, totalMb: null, usedMb: null, name: null };
  return gpuCache;
}

function getStaticHardware(): StaticHardwareCache {
  if (staticCache) return staticCache;
  const cpuModel =
    readSysctlString('machdep.cpu.brand_string') ||
    os.cpus()[0]?.model?.trim() ||
    `${process.platform}-${process.arch}`;

  if (process.platform === 'darwin' && process.arch === 'arm64') {
    staticCache = {
      chip: cpuModel,
      accelerator: 'metal',
      acceleratorLabel: `${cpuModel} · Unified Memory (Metal)`,
      gpuName: cpuModel,
      gpuTotalMb: null,
    };
    return staticCache;
  }

  const nv = probeNvidiaGpu();
  if (nv.totalMb && nv.totalMb > 0) {
    staticCache = {
      chip: cpuModel,
      accelerator: 'cuda',
      acceleratorLabel: `${nv.name || 'NVIDIA GPU'} (CUDA)`,
      gpuName: nv.name,
      gpuTotalMb: nv.totalMb,
    };
    return staticCache;
  }

  staticCache = {
    chip: cpuModel,
    accelerator: 'cpu',
    acceleratorLabel: `${cpuModel} (CPU / System RAM)`,
    gpuName: null,
    gpuTotalMb: null,
  };
  return staticCache;
}

export function assessModelFit(
  vramMb: number,
  budgetMb: number,
): ModelFitTier {
  const need = Math.max(0, Number(vramMb) || 0);
  const cap = Math.max(512, Number(budgetMb) || 24_000);
  if (need <= 0 || need <= cap * 0.72) return 'comfortable';
  if (need <= cap) return 'tight';
  return 'exceeds';
}

export class HardwareService {
  getProfile(): HardwareProfile {
    const st = getStaticHardware();
    const totalMemoryMb = Math.round(os.totalmem() / (1024 * 1024));
    const freeMemoryMb = Math.round(os.freemem() / (1024 * 1024));
    const nv = st.accelerator === 'cuda' ? probeNvidiaGpu() : null;

    let recommendedBudgetMb = 24_000;
    const envBudget = Number(process.env.OMNI_VRAM_MB);
    if (Number.isFinite(envBudget) && envBudget > 0) {
      recommendedBudgetMb = Math.round(envBudget);
    } else if (nv?.totalMb && nv.totalMb > 0) {
      recommendedBudgetMb = Math.max(1024, Math.round(nv.totalMb * 0.9));
    } else if (st.accelerator === 'metal') {
      // Apple Silicon Unified Memory: ~75% safe working set, quantized to 512 MB
      recommendedBudgetMb = Math.max(
        2048,
        Math.round((totalMemoryMb * 0.75) / 512) * 512,
      );
    } else {
      recommendedBudgetMb = Math.max(
        2048,
        Math.round((totalMemoryMb * 0.6) / 512) * 512,
      );
    }

    return {
      platform: process.platform,
      arch: process.arch,
      chip: st.chip,
      cpuCores: os.cpus().length || 1,
      accelerator: st.accelerator,
      acceleratorLabel: st.acceleratorLabel,
      totalMemoryMb,
      freeMemoryMb,
      gpuVramMb: nv?.totalMb ?? (st.accelerator === 'metal' ? totalMemoryMb : null),
      gpuUsedMb:
        nv?.usedMb ??
        (st.accelerator === 'metal'
          ? Math.max(0, totalMemoryMb - freeMemoryMb)
          : null),
      recommendedBudgetMb,
    };
  }
}

export const hardwareService = new HardwareService();
