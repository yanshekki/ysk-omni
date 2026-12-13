# YSK Omni

Local Hugging Face models behind an OpenAI- and Anthropic-compatible HTTP gateway. Text & embeddings: llama-server / Apple MLX / vLLM / Ollama / echo. Image, speech, transcription, and video: separate workers.

Language: [中文](README.zh.md) · English

| | |
|---|---|
| **Company** | [YSK Limited](https://ysk.hk/) |
| **Website** | [https://ysk.hk/](https://ysk.hk/) |
| **Product** | [https://ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |
| **Contact** | [email@ysk.hk](mailto:email@ysk.hk) |
| **Version** | 1.1.3 |
| **License** | MIT |
| **CLI** | `ysk-omni` · alias `ysko` |
| **Default port** | **3850** |
| **Docs** | [docs/en](./docs/en/README.md) |

[![CI](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml/badge.svg)](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/ysk-omni.svg)](https://www.npmjs.com/package/ysk-omni)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org/)

## Quick start

```bash
npm install -g ysk-omni
ysk-omni setup
ysk-omni admin otp
ysk-omni start
```

Open `http://127.0.0.1:3850/admin/` with the one-time code. Pull a GGUF in Catalog, Load it, then:

```bash
curl -sS http://127.0.0.1:3850/v1/models \
  -H "Authorization: Bearer omni_live_…"
```

## Changelog

### Unreleased

### Security

- **PM2 config (F-07):** Admin form save keeps already-saved `NODE_OPTIONS` and other process-injection env keys (HTTP still cannot set or clear them). Already-saved absolute log paths are kept; HTTP cannot set a new absolute path. App name, script, cwd, and watch stay locked on HTTP PUT and are read-only in Admin.
- **Vision SSRF (F-08):** Public IPv6 literal image URLs (including Node 26 hostnames with brackets) fetch without DNS. Hex IPv4-mapped addresses such as `::ffff:7f00:1` are treated as IPv4 and blocked when they map to loopback, private, link-local, or metadata space.
- **Model pull (F-03):** Downloads still honour the idle socket timeout and now also abort after a 24h wall-clock cap (`OMNI_PULL_MAX_DURATION_MS`) so a trickle of bytes cannot run forever.
- **Media at rest (F-09):** Reading a legacy plaintext media file rewrites it as AES-256-GCM via a temp file + rename (the original is not truncated in place). The bytes returned to the caller are the plaintext already read. Chat prompts were already encrypted. Media and job `prompt` columns stay plaintext so Admin search (`contains`) keeps working.
- **CSP (F-18):** `style-src-elem` is `'self'` only. The disabled-admin page loads `/admin/disabled.css` and `/admin/disabled.js` (no inline `<style>` / `<script>`). Admin element `style=""` attributes still need `style-src-attr 'unsafe-inline'`.

### 1.1.3 — 2026-12-13

### Security

- **Model pull (F-01 / F-03 / F-04 / F-17):** `POST /v1/models/pull` stays available to client keys by default. Pulls are audited, honor a non-empty `allowedModels` list, cap non-GGUF snapshot files at 8 GiB (`OMNI_PULL_MAX_BYTES`) and GGUF at 128 GiB (`OMNI_PULL_MAX_GGUF_BYTES`) so 32B/70B single-file quants still pull, abort oversized or timed-out downloads, strip `HF_TOKEN` on non-Hugging-Face redirects, and reject `..` snapshot paths. Set `OMNI_CLIENT_MODEL_PULL=false` to require an admin key.
- **Engine autoload (F-02):** Chat and embeddings still auto-load an already registered model (default `OMNI_AUTO_LOAD_ENGINE=true`). Set `false` to require Admin load first; an already loaded engine still serves.
- **Bind / Admin panel (F-05):** Default `HOST=0.0.0.0` and `ADMIN_PANEL_ENABLED=true` are unchanged. Binding all interfaces now logs a warning to put TLS in front and not expose TCP 3850.
- **HTTP update (F-06):** Admin one-click update stays enabled (`OMNI_HTTP_UPDATE=true`). Failed updates no longer return command logs in JSON. Set `OMNI_HTTP_UPDATE=false` to CLI-only.
- **PM2 config (F-07):** HTTP PUT still updates the `ysk-omni` app (instances, memory, restart, safe `env_extra`). HTTP cannot set `script`, `cwd`, `name`, or `watch` to a new value; already-saved identity fields are kept on both read and save. `NODE_OPTIONS` / `LD_PRELOAD` / secret env keys are stripped from HTTP input.
- **Vision SSRF (F-08):** Remote image fetch pins the resolved public IP and blocks NAT64, 6to4, ULA, and extra IPv6 prefixes.
- **Media at rest (F-09):** New media files are AES-256-GCM with mode `0600`. Existing plaintext media still reads.
- **Admin sessions (F-10):** TTL stays 12 hours and the token stays in `sessionStorage`. IP mismatches are audited; optional `OMNI_ADMIN_SESSION_BIND_IP=true` rejects them.
- **Auth CPU (F-11):** API key and OTP scrypt verification is async with a parallel cap. OTP login has a dedicated limiter.
- **Kokoro install (F-12):** Docker publishes `127.0.0.1:8880:8880`.
- **Documents (F-13):** Client keys stay owner-scoped. Admin keys on `/v1` can still read any document; those reads are audited. `OMNI_V1_ADMIN_OWNER_SCOPE=true` makes admin keys owner-scoped too. Do not give admin keys to apps.
- **Shared catalog (F-14):** Empty `allowedModels` still means all models. `OMNI_REQUIRE_CLIENT_ALLOWLIST=true` requires a list on new client keys.
- **Admin system (F-15):** `GET /admin/api/system` no longer returns the absolute `storageDir`.
- **`/ready` (F-16):** Unauthenticated ready returns only `status` and `timestamp` (200/503).
- **CSP (F-18):** Google Fonts origins removed. `'unsafe-inline'` remains for Admin element styles.

### Internal/CI

- Bump the package version to 1.1.3, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.1.3.

### 1.1.2 — 2026-12-12

### Fixes

- **Self-update when the user npm cache is not writable:** `ysk-omni update` (CLI and Admin one-click, which share `UpdateService`) no longer requires a writable default npm cache. If `~/.npm` (or `npm_config_cache`) has non-writable `_cacache` paths — for example root-owned directories that make `npm install -g ysk-omni@latest` fail with EEXIST/EACCES — the updater switches to a cache under the data home (`~/.ysk-omni/npm-cache`, or `os.tmpdir()` if that is not writable) and retries. It does not use sudo and does not repair `~/.npm`. A failed package install prints that ysk-omni was not updated, skips the extra Prisma migrate that previously looked like success, and Admin one-click does not restart the gateway.

### Internal/CI

- Bump the package version to 1.1.2, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.1.2.
- Unit tests for the npm-cache probe, fallback, retry, and failure copy, plus a real `npm view ysk-omni` check against an unwritable isolated cache.

### 1.1.1 — 2026-12-11

### Fixes

- **Admin dark-theme contrast and thinking scroll:** Footer, focused inputs, and the queue dead-letter banner stay readable in Obsidian Dark (dedicated `--footer-*` and `--input-bg-focus` tokens instead of treating `--text-main` as a background). The thinking pane keeps `overflow-y: auto` / `overscroll-behavior: contain` and stays stuck to the latest line while streaming unless the user scrolls up.
- **Ship curated catalog JSON with the published package:** `tsc` emits `dist/catalog/curated.json` (value-import plus `scripts/copy-catalog-json.cjs` after `tsc` in `npm run build` and `prepare.cjs`). Admin `GET /admin/api/catalog` no longer 500s with `ENOENT` on an npm install that has `dist/` but no `src/`.
- **Admin table overflow:** Long table and list-row values (chat request ids, model ids, JSON previews, keys, catalog, media, audit, usage) stay on one line with CSS `text-overflow: ellipsis`. The full string is on a native `title` tooltip. Chat transcripts, thinking panes, and detail `.pre` blocks are not truncated.

### Internal/CI

- Bump the package version to 1.1.1, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.1.1.
- Add packaging tests that fail if `dist/catalog/curated.json` is missing from the build or from `npm pack`, and Admin tests for table ellipsis plus hover titles.

Full changelog: [CHANGELOG.md](./CHANGELOG.md).

## Documentation

Full CLI, API, Admin, Catalog, Runtimes, keys, and operations: **[Documentation](./docs/en/README.md)**.

## License

MIT — see [LICENSE](./LICENSE).

## Author

**Ki (yanshekki)** — [YSK Limited](https://ysk.hk/). [linktr.ee/yanshekki](https://linktr.ee/yanshekki)

### Support / Sponsor

If YSK Omni helps you, you are welcome to sponsor development.

| Network | Address |
| --- | --- |
| **EVM** (ETH/BSC/AVAX) | `yanshekki.eth` |
| **NEAR** | `yanshekki.near` |
| **ADA** (Cardano) | `$yanshekki` |

---

[YSK Limited](https://ysk.hk/) · [https://ysk.hk/](https://ysk.hk/) · [email@ysk.hk](mailto:email@ysk.hk)

Copyright © 2026 YSK Limited.
