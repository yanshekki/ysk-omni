# YSK Omni

Local Hugging Face models behind an OpenAI- and Anthropic-compatible HTTP gateway. Text & embeddings: llama-server / Apple MLX / vLLM / Ollama / echo. Image, speech, transcription, and video: separate workers.

Language: [中文](README.zh.md) · English

| | |
|---|---|
| **Company** | [YSK Limited](https://ysk.hk/) |
| **Website** | [https://ysk.hk/](https://ysk.hk/) |
| **Product** | [https://ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |
| **Contact** | [email@ysk.hk](mailto:email@ysk.hk) |
| **Version** | 1.2.0 |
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

### 1.2.0 — 2026-12-21

### Features

- **YSK.hk architectural Obsidian layout:** Fixed `66px` top mega-navbar with 5-column slide-down group panels, persistent 5-column hairline grid guides, Obsidian dark default (`#131314` / `#1d1d1d` / `#212020` / `#000000`) with `#e1dfe9` stone light counterpart, solid Cobalt `#2563eb` accents, razor-sharp `0px` geometry, and `.btn-wipe` buttons. The disabled-admin page keeps CSP-compliant external `/admin/disabled.css` and `/admin/disabled.js`.
- **Tiny media worker CLI and Admin controls:** `ysk-omni media status|start|stop` start `scripts/start-tiny-media-worker.sh` (PM2 app `ysk-omni-media` when the gateway uses PM2). Admin → Media shows listen / our-worker / weights and Start/Stop. Connection refused is **503** `worker_not_running`.

### Internal/CI

- Bump the package version to 1.2.0, update Admin fixtures, and rebuild the Admin bundle so the footer and menu show v1.2.0.

### 1.1.5 — 2026-12-20

### Security

- **Vision SSRF (F-08):** Hex IPv4-compatible addresses such as `::7f00:1` (WHATWG/Node form of `[::127.0.0.1]`) unwrap to IPv4 and are blocked when they map to loopback, private, link-local, or metadata space. Expanded forms (`0:0:0:0:0:0:7f00:1`) and other compatible encodings of private space are blocked too. Public IPv4-compatible such as `::808:808` stays allowed.
- Production hosts on Node 26 should run **26.15.1** (2026-12-17: CVE-2026-143945). 22.24.0 and 24.24.0 are unchanged and not affected. Package `engines` stay `>=20`. CI stays on Node 24.
- Override transitive `semver` **7.8.5 → 7.8.6** (GHSA-rfgr-cjwv-66j6). Prisma 7/8 are held.

### Dependency upgrades

- `typescript-eslint` 8.75.0 → 8.76.0. `semver` override 7.8.5 → 7.8.6. helmet 9, Prisma 7/8, vitest 4/5, zod 4, and other majors are held.

### Internal/CI

- Bump the package version to 1.1.5, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.1.5.

### 1.1.4 — 2026-12-13

### Fixes

- **llama-server Flash Attention argv:** `OMNI_LLAMA_FLASH_ATTN=1` now passes `--flash-attn on`. llama.cpp v1.1.1 (and current nightlies) take `on|off|auto`; a bare `--flash-attn` consumed the next argument (for example `--embeddings`).

### Security

- **PM2 config (F-07):** Admin form save keeps already-saved `NODE_OPTIONS` and other process-injection env keys (HTTP still cannot set or clear them). Already-saved absolute log paths are kept; HTTP cannot set a new absolute path. App name, script, cwd, and watch stay locked on HTTP PUT and are read-only in Admin.
- **Vision SSRF (F-08):** Public IPv6 literal image URLs (including Node 26 hostnames with brackets) fetch without DNS. Hex IPv4-mapped addresses such as `::ffff:7f00:1` are treated as IPv4 and blocked when they map to loopback, private, link-local, or metadata space.
- **Model pull (F-03):** Downloads still honour the idle socket timeout and now also abort after a 24h wall-clock cap (`OMNI_PULL_MAX_DURATION_MS`) so a trickle of bytes cannot run forever.
- **Media at rest (F-09):** Reading a legacy plaintext media file rewrites it as AES-256-GCM via a temp file + rename (the original is not truncated in place). The bytes returned to the caller are the plaintext already read. Chat prompts were already encrypted. Media and job `prompt` columns stay plaintext so Admin search (`contains`) keeps working.
- **CSP (F-18):** `style-src-elem` is `'self'` only. The disabled-admin page loads `/admin/disabled.css` and `/admin/disabled.js` (no inline `<style>` / `<script>`). Admin element `style=""` attributes still need `style-src-attr 'unsafe-inline'`.
- Production hosts should run Node ≥22.24.0, ≥24.24.0, or ≥26.15.0 (2026-12-09 security releases). Package `engines` stay `>=20`. CI stays on Node 24.
- Override transitive `effect` **3.21.0 → 3.22.6** (GHSA-7589-6fvf-x4pw). Prisma 7/8 are held.

### Dependency upgrades

- `typescript-eslint` 8.74.0 → 8.75.0. `helmet` 8.3.0 → 8.3.1 (helmet 9 held). `tsx` 4.23.15 → 4.23.16. `@types/node` 22.20.7 → 22.20.8. `qs` override 6.17.1 → 6.17.2. `effect` override 3.21.0 → 3.22.6.

### Internal/CI

- Bump the package version to 1.1.4, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.1.4.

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
