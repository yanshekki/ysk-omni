# Operations

## Health

```bash
ysk-omni doctor
ysk-omni status
curl -sS http://127.0.0.1:3850/health
curl -sS http://127.0.0.1:3850/ready
```

`/ready` returns **200** or **503** with `{ status, timestamp }` only (no named dependency fields). Readiness is SQLite. `/health` stays `{ status: "ok" }`.

The default bind is still `HOST=0.0.0.0` so LAN installs keep working. Do not expose TCP **3850** to the public internet without a TLS reverse proxy. For loopback-only: `HOST=127.0.0.1`. Binding all interfaces logs a warning at startup.

## Node.js runtime

The package `engines` field is Node.js 20 or later. Node 20 is end of life (final release 20.20.2) and has no fix for the Brotli out-of-bounds write (CVE-2026-111497) or later runtime issues. Production hosts should run at least **22.24.0**, **24.24.0**, or **26.15.1**. 22.24.0 and 24.24.0 are the 2026-12-09 security releases (CVE-2026-143941, CVE-2026-143942, CVE-2026-143943, CVE-2026-143948 and siblings). Node **26.15.1** (2026-12-17) is a security update on top of 26.15.0 for CVE-2026-143945 (`JSON.parse` memory corruption / RCE on 26.x only; 22 and 24 are not affected). As of 2026-12-27 those are still the current builds on those lines.

GitHub Actions CI (`.github/workflows/ci.yml`) runs the suite on Node 24. The release workflow publishes on Node 24 as well.

## Process manager

```bash
ysk-omni start --pm2
ysk-omni restart --pm2
ysk-omni logs -n 80
ysk-omni logs clear
```

Admin → PM2 can inspect the same process (`ysk-omni`). Changing port there rewrites config and restarts.

The tiny media worker is separate. If the gateway is under PM2, `ysk-omni media start` registers **ysk-omni-media**. `ysk-omni start` never starts it. `doctor` reports listen / our-worker / weights and does not fail when the worker is simply not running.

## Reverse proxy

Set `TRUST_PROXY` to the hop count (Cloudflare → nginx → app = `2`). `PROXY_IP_SOURCE` selects how the client IP is read so bans and audit use the real address.

## Updates

```bash
ysk-omni update --check
ysk-omni update
```

Admin → System → Package can check npm/GitHub and one-click update (brief API downtime). HTTP update stays on by default (`OMNI_HTTP_UPDATE=true`); set `false` to require the CLI. Failed HTTP updates no longer return command logs in the JSON body. If the default npm cache (`~/.npm`) has permission errors (root-owned `_cacache` files, EEXIST/EACCES), update uses a writable cache under the data home instead of sudo or repairing `~/.npm`. A failed install does not restart the gateway.

Admin → PM2 can still manage the **ysk-omni** app (restart, instances, memory, port, safe extra env). HTTP cannot set `script`, `cwd`, `name`, or `watch`. HTTP cannot set or clear `NODE_OPTIONS` / `LD_PRELOAD` / secret env keys; already-saved values are kept. Already-saved absolute log paths are kept; HTTP cannot set a new absolute path.

## Port in use

`doctor` reports EADDRINUSE. Stop the extra runner (`ysk-omni stop` or PM2 stop) so only one process holds :3850.
