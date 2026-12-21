import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { parseHfSpec, pickPullFiles, listQuants, maxBytesForPullFile } from './spec';

export type HubFile = { path: string; size?: number };

const HF_JSON_TIMEOUT_MS = 30_000;
const HF_JSON_MAX_BYTES = 8 * 1024 * 1024;
const HF_REDIRECT_MAX = 8;

function pullTimeoutMs(): number {
  const n = Number(process.env.OMNI_PULL_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 600_000;
}

/** Wall-clock cap so a trickle of bytes cannot run forever. Default 24h. */
export const DEFAULT_PULL_MAX_DURATION_MS = 24 * 60 * 60 * 1000;

export function pullMaxDurationMs(): number {
  const n = Number(process.env.OMNI_PULL_MAX_DURATION_MS);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : DEFAULT_PULL_MAX_DURATION_MS;
}

export function pullDeadlineExceeded(
  startedAt: number,
  now = Date.now(),
  maxDurationMs = pullMaxDurationMs(),
): boolean {
  return now - startedAt > maxDurationMs;
}

function pullMaxBytes(dest: string): number {
  return maxBytesForPullFile(dest);
}

export function isHuggingFaceHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/\.$/, '');
  return (
    h === 'huggingface.co' ||
    h.endsWith('.huggingface.co') ||
    h === 'hf.co' ||
    h.endsWith('.hf.co')
  );
}

/** Authorization is only sent to huggingface.co / hf.co — never to redirect CDNs. */
export function hfHeadersForUrl(url: string): Record<string, string> {
  const h: Record<string, string> = { 'User-Agent': 'ysk-omni' };
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {
    return h;
  }
  const token = process.env.HF_TOKEN?.trim();
  if (token && isHuggingFaceHost(host)) {
    h.Authorization = `Bearer ${token}`;
  }
  return h;
}

export function resolveUnderDestRoot(destRoot: string, relPath: string): string {
  const root = path.resolve(destRoot);
  const normalized = String(relPath || '').replace(/\\/g, '/');
  if (
    !normalized ||
    normalized.includes('\0') ||
    /(^|\/)\.\.(\/|$)/.test(normalized)
  ) {
    throw new Error('unsafe Hugging Face file path');
  }
  const full = path.resolve(root, normalized);
  const rel = path.relative(root, full);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('unsafe Hugging Face file path');
  }
  return full;
}

function getJson(url: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: hfHeadersForUrl(url) }, (res) => {
      const chunks: Buffer[] = [];
      let n = 0;
      res.on('data', (c: Buffer) => {
        n += c.length;
        if (n > HF_JSON_MAX_BYTES) {
          req.destroy();
          reject(new Error('HF JSON too large'));
          return;
        }
        chunks.push(c);
      });
      res.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        if ((res.statusCode || 0) >= 400) {
          reject(new Error(`HF ${res.statusCode}: ${body.slice(0, 200)}`));
          return;
        }
        try {
          resolve(JSON.parse(body));
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(HF_JSON_TIMEOUT_MS, () => {
      req.destroy();
      reject(new Error('Hugging Face request timed out'));
    });
  });
}

export function encodeRepoId(repoId: string): string {
  return repoId
    .split('/')
    .map((p) => encodeURIComponent(p))
    .join('/');
}

export async function listHubFiles(repoId: string): Promise<HubFile[]> {
  const treeUrl = `https://huggingface.co/api/models/${encodeRepoId(repoId)}/tree/main?recursive=1`;
  try {
    const data = await getJson(treeUrl);
    if (Array.isArray(data)) {
      return data
        .filter((n) => n && typeof n === 'object' && (n as { type?: string }).type === 'file')
        .map((n) => {
          const o = n as { path?: string; size?: number };
          return { path: String(o.path || ''), size: o.size };
        })
        .filter((f) => f.path);
    }
  } catch {
    /* fallback */
  }
  const infoUrl = `https://huggingface.co/api/models/${encodeRepoId(repoId)}`;
  const info = (await getJson(infoUrl)) as { siblings?: Array<{ rfilename?: string; size?: number }> };
  return (info.siblings || [])
    .map((s) => ({ path: String(s.rfilename || ''), size: s.size }))
    .filter((f) => f.path);
}

export async function listRepoQuants(specRaw: string): Promise<string[]> {
  const spec = parseHfSpec(specRaw);
  const files = await listHubFiles(spec.repoId);
  return listQuants(files);
}

export type PullProgress = {
  status: 'starting' | 'downloading' | 'done' | 'skipped' | 'error';
  model: string;
  file?: string;
  bytes?: number;
  total?: number;
  path?: string;
  reason?: string;
};

export async function pullModel(
  specRaw: string,
  destDir: string,
  onProgress?: (p: PullProgress) => void,
): Promise<PullProgress> {
  const spec = parseHfSpec(specRaw);
  const emit = (p: PullProgress) => onProgress?.(p);
  emit({ status: 'starting', model: specRaw });
  let files: HubFile[];
  try {
    files = await listHubFiles(spec.repoId);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    const skipped: PullProgress = {
      status: 'skipped',
      model: specRaw,
      reason: `Hugging Face list failed: ${reason}`,
    };
    emit(skipped);
    return skipped;
  }
  const picked = pickPullFiles(files, spec.quant);
  if (!picked.length) {
    const skipped: PullProgress = {
      status: 'skipped',
      model: specRaw,
      reason: 'no GGUF, whisper, or diffusion weights in repo (or files exceed size cap)',
    };
    emit(skipped);
    return skipped;
  }
  const snapshot = picked.length > 1 || !picked[0].path.toLowerCase().endsWith('.gguf');
  const destRoot = snapshot
    ? path.join(destDir, spec.repoId.replace(/\//g, '__'))
    : destDir;
  fs.mkdirSync(destRoot, { recursive: true });
  let lastDest = destRoot;
  let downloaded = 0;
  const totalAll = picked.reduce((s, f) => s + (f.size || 0), 0) || undefined;
  for (const file of picked) {
    const url = `https://huggingface.co/${encodeRepoId(spec.repoId)}/resolve/main/${file.path
      .split('/')
      .map((p) => encodeURIComponent(p))
      .join('/')}`;
    let dest: string;
    try {
      dest = snapshot
        ? resolveUnderDestRoot(destRoot, file.path)
        : path.join(destRoot, path.basename(file.path));
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      const skipped: PullProgress = {
        status: 'skipped',
        model: specRaw,
        file: file.path,
        reason,
      };
      emit(skipped);
      return skipped;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    try {
      await downloadResume(url, dest, (bytes, total) => {
        emit({
          status: 'downloading',
          model: specRaw,
          file: file.path,
          bytes: downloaded + bytes,
          total: totalAll || total,
        });
      });
      downloaded += fs.existsSync(dest) ? fs.statSync(dest).size : 0;
      lastDest = dest;
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      const skipped: PullProgress = {
        status: 'skipped',
        model: specRaw,
        file: file.path,
        reason: `download failed: ${reason}`,
      };
      emit(skipped);
      return skipped;
    }
  }
  const donePath = snapshot ? destRoot : lastDest;
  const done: PullProgress = {
    status: 'done',
    model: specRaw,
    file: picked[0].path,
    path: donePath,
  };
  emit(done);
  return done;
}

function unlinkQuiet(dest: string): void {
  try {
    fs.unlinkSync(dest);
  } catch {
    /* ignore */
  }
}

export function downloadResume(
  url: string,
  dest: string,
  onBytes: (bytes: number, total?: number) => void,
  hops = 0,
  startedAt = Date.now(),
): Promise<void> {
  const maxBytes = pullMaxBytes(dest);
  const timeoutMs = pullTimeoutMs();
  const remainingMs = pullMaxDurationMs() - (Date.now() - startedAt);
  if (remainingMs <= 0 || pullDeadlineExceeded(startedAt)) {
    unlinkQuiet(dest);
    return Promise.reject(new Error('download exceeded total time limit'));
  }
  const socketTimeoutMs = Math.max(1, Math.min(timeoutMs, remainingMs));
  return new Promise((resolve, reject) => {
    let existing = fs.existsSync(dest) ? fs.statSync(dest).size : 0;
    if (existing > maxBytes) {
      unlinkQuiet(dest);
      reject(new Error('existing partial file exceeds size cap'));
      return;
    }
    const headers = hfHeadersForUrl(url);
    if (existing > 0) headers.Range = `bytes=${existing}-`;
    const req = https.get(url, { headers }, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (hops >= HF_REDIRECT_MAX) {
          reject(new Error('too many redirects'));
          return;
        }
        let next: URL;
        try {
          next = new URL(res.headers.location, url);
        } catch {
          reject(new Error('invalid redirect'));
          return;
        }
        if (next.protocol !== 'https:') {
          reject(new Error('redirect not https'));
          return;
        }
        downloadResume(next.toString(), dest, onBytes, hops + 1, startedAt).then(resolve, reject);
        return;
      }
      if (res.statusCode === 416) {
        res.resume();
        unlinkQuiet(dest);
        downloadResume(url, dest, onBytes, hops, startedAt).then(resolve, reject);
        return;
      }
      if ((res.statusCode || 0) >= 400) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      const totalHeader = res.headers['content-length'];
      const extra = totalHeader ? Number(totalHeader) : undefined;
      const total = extra != null ? extra + (res.statusCode === 206 ? existing : 0) : undefined;
      if (total != null && total > maxBytes) {
        res.resume();
        unlinkQuiet(dest);
        reject(new Error('download exceeds size cap'));
        return;
      }
      const flags = res.statusCode === 206 ? 'a' : 'w';
      if (res.statusCode !== 206) existing = 0;
      const out = fs.createWriteStream(dest, { flags });
      let bytes = existing;
      let aborted = false;
      const fail = (err: Error) => {
        if (aborted) return;
        aborted = true;
        res.destroy();
        out.destroy();
        unlinkQuiet(dest);
        reject(err);
      };
      res.on('data', (c: Buffer) => {
        bytes += c.length;
        if (bytes > maxBytes) {
          fail(new Error('download exceeds size cap'));
          return;
        }
        if (pullDeadlineExceeded(startedAt)) {
          fail(new Error('download exceeded total time limit'));
          return;
        }
        onBytes(bytes, total);
      });
      res.pipe(out);
      out.on('finish', () => {
        if (!aborted) resolve();
      });
      out.on('error', (err) => fail(err instanceof Error ? err : new Error(String(err))));
    });
    req.on('error', reject);
    req.setTimeout(socketTimeoutMs, () => {
      req.destroy();
      unlinkQuiet(dest);
      reject(new Error('download timed out'));
    });
  });
}
