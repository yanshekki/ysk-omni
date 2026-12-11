/** Mirrors admin media.handlers.ts JSON */

export type MediaAssetRow = {
  id: string;
  kind: string;
  mime: string;
  bytes: number;
  filename?: string | null;
  originalName?: string | null;
  source?: string | null;
  provider?: string | null;
  prompt?: string | null;
  created_at: string;
  apiKeyId?: string | null;
  apiKeyName?: string | null;
  apiKeyPrefix?: string | null;
};

export type MediaJobRow = {
  id: string;
  status: string;
  prompt?: string | null;
  result_asset_id?: string | null;
  created_at: string;
  error?: string | null;
};

export type MediaAssetsList = {
  object: 'list';
  total: number;
  limit: number;
  offset: number;
  data: MediaAssetRow[];
};

export type MediaJobsList = {
  object?: string;
  total?: number;
  data: MediaJobRow[];
};

export type MediaWorkerStatus = {
  port: number;
  host: string;
  url: string;
  configuredUrl?: string | null;
  listening: boolean;
  pids: number[];
  ours: boolean;
  conflict: boolean;
  health: {
    ok: boolean;
    ours: boolean;
    service: string | null;
    fake: boolean | null;
    diffusion: string | null;
    error: string | null;
  };
  venv: {
    path: string;
    present: boolean;
    python: string | null;
    hint: string;
  };
  weights: {
    present: boolean;
    source: string;
    localPath: string | null;
  };
  managed: {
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
  canStart: boolean;
  canStop: boolean;
};

export type MediaWorkerEnvelope = {
  object?: string;
  data: MediaWorkerStatus;
};
