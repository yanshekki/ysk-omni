# YSK Omni

Local Hugging Face models behind an OpenAI- and Anthropic-compatible HTTP gateway. Text & embeddings: llama-server / Apple MLX / vLLM / Ollama / echo. Image, speech, transcription, and video: separate workers.

Language: [中文](README.zh.md) · English

| | |
|---|---|
| **Company** | [YSK Limited](https://ysk.hk/) |
| **Website** | [https://ysk.hk/](https://ysk.hk/) |
| **Product** | [https://ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |
| **Contact** | [email@ysk.hk](mailto:email@ysk.hk) |
| **Version** | 1.1.2 |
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

### 1.1.0 — 2026-12-06

### Features

- **OpenAI Embeddings endpoint (`POST /v1/embeddings`):** Supports `echo` (deterministic normalized vectors for zero-weight RAG testing), local GGUF via `llama-server --embeddings`, Apple MLX, `OMNI_EMBEDDINGS_URL`, and `ollama/*` forwarding, while enforcing API key `allowedModels`.
- **Apple MLX & Ollama runtime integration:** `EngineManager` and Catalog **Load** now spawn `mlx_lm.server` natively on Apple Silicon (`mlx-community/*`) and bridge local Ollama models (`ollama/*`) alongside `llama-server` and `vLLM`.
- **Sampling & tool parameter passthrough:** `/v1/chat/completions` now forwards `temperature`, `top_p`, `max_tokens`, `stop`, `tools`, `tool_choice`, and `response_format` to local engines, plus optional `OMNI_LLAMA_CTX_SIZE`, `OMNI_LLAMA_FLASH_ATTN`, and `OMNI_LLAMA_EMBEDDINGS`.
- **Automatic hardware profiler (`hardwareService`):** Detects Apple Silicon Unified Memory (`sysctl`), NVIDIA CUDA VRAM (`nvidia-smi`), or host RAM to derive a safe default VRAM budget when `OMNI_VRAM_MB` is unset, and computes per-model Hardware Fit tiers (`comfortable` / `tight` / `exceeds`).
- **24-hour traffic & latency telemetry:** `/admin/api/stats` aggregates 24 hourly request/error buckets, average latency, and P95 latency, and records streaming chat `durationMs`.

### Admin UX/UI 2.0

- **YSK Design System 2.0 & Dual Theme:** Instant flicker-free switching between **Light**, **Obsidian Dark**, and **System** themes (`data-theme`), offline-first local typography (removing render-blocking external Google Fonts), and `tabular-nums` alignment across all KPIs and tables.
- **Persistent flicker-free shell & grouped navigation:** Reorganized 18 pages into four semantic groups (**Workspace**, **Models & Compute**, **Access & Governance**, **System & Ops**) with unified `1.8px` stroke vector SVG icons and a sticky telemetry header displaying active model, VRAM meter, and queue health.
- **Command Palette (`⌘K` / `Ctrl+K`) & Toast stack:** Global keyboard command palette for instant page jumps, theme switching, and copying `/v1` base URLs, paired with non-blocking toast notifications.
- **Flagship workspace upgrades:** Dashboard 3-step **Quick-Start Launchpad**, SVG donut rings, and pure-SVG 24h traffic/latency area chart; Chat Studio `</> Code` snippet export, `Temperature`/`Max Tokens` controls, and collapsible `<think>` reasoning blocks; Catalog **Curated Packs** tab, `embedding` modality filter, and **Hardware Fit** badges; API Keys **Quick Connect** modal with ready-to-paste cURL, TypeScript, Python, Anthropic, and Cursor / Open WebUI snippets; 42 new strings synced across all 11 Admin locales.

### Internal/CI

- Bump the package version to 1.1.0, update Admin fixtures and documentation (English and 中文), add unit tests for Design System 2.0, hardware profiler, and `/v1/embeddings`, and rebuild the Admin bundle so the sidebar shows v1.1.0.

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
