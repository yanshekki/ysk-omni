import http from 'node:http';
import https from 'node:https';
import { isIP } from 'node:net';
import {
  parsePublicHttpUrl,
  resolvePublicConnectIp,
} from './ssrf';

/** Same cap as vision-remote (keep local to avoid a circular import). */
const PINNED_FETCH_MAX_BYTES = 8 * 1024 * 1024;

export type PinnedFetchResult = {
  ok: boolean;
  status: number;
  headers: { get(name: string): string | null };
  arrayBuffer(): Promise<ArrayBuffer>;
  body?: ReadableStream<Uint8Array> | null;
};

function headerBag(res: http.IncomingMessage) {
  return {
    get(name: string) {
      const v = res.headers[name.toLowerCase()];
      if (v == null) return null;
      return Array.isArray(v) ? v[0]! : String(v);
    },
  };
}

/**
 * Fetch that connects to a DNS-resolved public IP (Host/SNI keep the hostname)
 * so a later rebinding cannot steer the TCP connection at localhost.
 */
export async function pinnedHttpFetch(
  url: string,
  init: { signal?: AbortSignal; redirect?: 'follow' | 'error' | 'manual' },
): Promise<PinnedFetchResult> {
  const parsed = parsePublicHttpUrl(url);
  const u = new URL(parsed.href);
  const pinned = await resolvePublicConnectIp(u.hostname);
  const lib = u.protocol === 'https:' ? https : http;
  const port = u.port
    ? Number(u.port)
    : u.protocol === 'https:'
      ? 443
      : 80;

  return new Promise((resolve, reject) => {
    const opts: https.RequestOptions = {
      protocol: u.protocol,
      hostname: pinned.address,
      port,
      path: `${u.pathname}${u.search}`,
      method: 'GET',
      headers: {
        Host: u.host,
        'User-Agent': 'ysk-omni',
      },
      family: pinned.family,
      signal: init.signal,
    };
    if (u.protocol === 'https:' && !isIP(u.hostname)) {
      opts.servername = u.hostname;
    }
    const req = lib.request(opts, (res) => {
      const headers = headerBag(res);
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400) {
        res.resume();
        resolve({
          ok: false,
          status,
          headers,
          arrayBuffer: async () => new ArrayBuffer(0),
        });
        return;
      }
      const cl = Number(res.headers['content-length']);
      if (Number.isFinite(cl) && cl > PINNED_FETCH_MAX_BYTES) {
        res.destroy();
        reject(new Error('body too large'));
        return;
      }
      const chunks: Buffer[] = [];
      let n = 0;
      res.on('data', (c: Buffer) => {
        n += c.length;
        if (n > PINNED_FETCH_MAX_BYTES) {
          res.destroy();
          reject(new Error('body too large'));
          return;
        }
        chunks.push(c);
      });
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        resolve({
          ok: status >= 200 && status < 300,
          status,
          headers,
          arrayBuffer: async () =>
            buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
}
