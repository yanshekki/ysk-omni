# YSK Omni

Local Hugging Face models behind an OpenAI- and Anthropic-compatible HTTP gateway. Text & embeddings: llama-server / Apple MLX / vLLM / Ollama / echo. Image, speech, transcription, and video: separate workers.

Language: [中文](README.zh.md) · English

| | |
|---|---|
| **Company** | [YSK Limited](https://ysk.hk/) |
| **Website** | [https://ysk.hk/](https://ysk.hk/) |
| **Product** | [https://ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |
| **Contact** | [email@ysk.hk](mailto:email@ysk.hk) |
| **Version** | 1.2.1 |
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

## Screenshots

Admin panel, v1.2.1 — English and 繁體中文 interfaces.

| Screen | English | 繁體中文 |
|---|---|---|
| Login | ![Admin login — English](screenshots/ysk-omni-v1.2.1-admin-login-en.png) | ![Admin login — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-login-zh-Hant.png) |
| Dashboard | ![Dashboard — English](screenshots/ysk-omni-v1.2.1-admin-dashboard-en.png) | ![Dashboard — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-dashboard-zh-Hant.png) |
| Catalog | ![Catalog — English](screenshots/ysk-omni-v1.2.1-admin-catalog-en.png) | ![Catalog — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-catalog-zh-Hant.png) |
| Chat | ![Chat — English](screenshots/ysk-omni-v1.2.1-admin-chat-en.png) | ![Chat — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-chat-zh-Hant.png) |
| Runtimes | ![Runtimes — English](screenshots/ysk-omni-v1.2.1-admin-runtimes-en.png) | ![Runtimes — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-runtimes-zh-Hant.png) |
| API Keys | ![API Keys — English](screenshots/ysk-omni-v1.2.1-admin-keys-en.png) | ![API Keys — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-keys-zh-Hant.png) |

## Changelog

### 1.2.1 — 2026-12-21

### Fixes

- **Admin visual audit (P1 + P2):** Fixed mobile `.dash-hero` alignment and mobile drawer Quick Jump label + language switcher, side-by-side Dashboard ring KPIs, dark DDoS preset badge contrast, WCAG AA light-mode `.badge` colors, API Keys 10-column widths at `1440px`, Support wallet table borders, Chats timestamp width, symmetric 3-column Settings safe fields, light-mode `logo.svg` backing, Chat toolbar spacing, and global `Escape` closing for Command Palette.

### Internal/CI

- Bump the package version to 1.2.1, update Admin fixtures, and rebuild the Admin bundle so the footer and menu show v1.2.1.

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
