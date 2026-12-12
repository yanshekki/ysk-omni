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

The package `engines` field is Node.js 20 or later. Node 20 is end of life (final release 20.20.2) and has no fix for the Brotli out-of-bounds write (CVE-2026-111497) or the 2026-11-11 runtime issues. Production hosts should run at least **22.23.5**, **24.22.3**, or **26.13.1** (2026-11-11 security releases: CVE-2026-123863, CVE-2026-123864 and siblings). As of 2026-12-06 the current builds on those lines are 22.23.5, 24.23.0, and 26.14.0. 24.23.0 and 26.14.0 (2026-11-30) are LTS feature releases, not security. No newer 22/24/26 security release after 2026-11-11.

GitHub Actions CI (`.github/workflows/ci.yml`) runs the suite on Node 24. The release workflow publishes on Node 24 as well.

## Process manager

```bash
ysk-omni start --pm2
ysk-omni restart --pm2
ysk-omni logs -n 80
ysk-omni logs clear
```

Admin → PM2 can inspect the same process (`ysk-omni`). Changing port there rewrites config and restarts.

## Reverse proxy

Set `TRUST_PROXY` to the hop count (Cloudflare → nginx → app = `2`). `PROXY_IP_SOURCE` selects how the client IP is read so bans and audit use the real address.

## Updates

```bash
ysk-omni update --check
ysk-omni update
```

Admin → System → Package can check npm/GitHub and one-click update (brief API downtime). HTTP update stays on by default (`OMNI_HTTP_UPDATE=true`); set `false` to require the CLI. Failed HTTP updates no longer return command logs in the JSON body. If the default npm cache (`~/.npm`) has permission errors (root-owned `_cacache` files, EEXIST/EACCES), update uses a writable cache under the data home instead of sudo or repairing `~/.npm`. A failed install does not restart the gateway.

Admin → PM2 can still manage the **ysk-omni** app (restart, instances, memory, port, safe extra env). HTTP cannot set `script`, `cwd`, or `name`, and it drops `NODE_OPTIONS` / `LD_PRELOAD` / secret env keys.

## Port in use

`doctor` reports EADDRINUSE. Stop the extra runner (`ysk-omni stop` or PM2 stop) so only one process holds :3850.
