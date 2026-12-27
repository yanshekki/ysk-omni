# Changelog

Newest first. Every version from 1.0.0 is grouped by category. `README.md` shows only the latest three versions. 中文：[CHANGELOG.zh.md](./CHANGELOG.zh.md)。

Entries come from git history, tags, and GitHub Releases.

## 1.2.2 — 2026-12-27

### Security

- Re-checked production Node builds as of 2026-12-27: **22.24.0**, **24.24.0**, and **26.15.1** remain current (2026-12-09: CVE-2026-143941 / CVE-2026-143942 / CVE-2026-143943 / CVE-2026-143948 on 22/24/26; 2026-12-17: CVE-2026-143945 `JSON.parse` memory corruption / RCE on the 26.x line only, fixed in 26.15.1). Package `engines` stay `>=20`. CI stays on Node 24.
- npm audit remains **12** findings (5 moderate, 4 high, 3 critical). None have a safe within-major fix:
  - **zod** GHSA-mrhx-c7xc-m3w5 (High: memory exhaustion on oversized constrained collections; patched in 4.6.6+). Direct dep is zod 3.x; zod 4 is a breaking major. Held.
  - **deepmerge-ts** GHSA-ggr8-5vv4-36mx (High: stack exhaustion on recursive graphs; patched in 8.x). Comes through `prisma@6.19.3` → `@prisma/config`. Prisma 7/8 are held. Held.
  - **happy-dom** Critical VM-context-escape RCE and siblings (GHSA-37j7-fg3j-429f and related). Dev-only Admin DOM tests. Fix is happy-dom 21. Held.
  - **tinypool** Critical prototype-pollution RCE (GHSA-5gmw-xhrv-c9v3 / GHSA-85c8-ppgw-ccpr). Comes through vitest 3. Fix is vitest 5. Held.
  - **vitest / @vitest/mocker** Moderate path traversal and mock injection (GHSA-82fw-gwwq-j7x9 / GHSA-qxg6-89mg-rqv8). Fix is vitest 4.1.12 / 5. Held.
  - **glob** GHSA-3g3m-2fjr-6pw4 (Moderate: AbortSignal cancellation bypass). glob 10.5.0 is latest 10.x; the patch is glob 14/15. Held.
  - **minimatch** GHSA-g3hv-75wg-m249 / GHSA-c859-jr93-m5j4 (Moderate). glob 10 pins minimatch 9.0.9; a 11.x override would be a major for that tree. Held.
- Malicious-package check: the lockfile does not include `express-helmet` (GHSA-w7c4-444m-w3r7) or `dynamoveto` (GHSA-c868-r8q9-g695). Direct dep is `helmet` 8.3.1.
- December 2026 GitHub Actions / preview-build secret-theft campaigns (`massimotest2028` / `nespresso2020`) targeted `pull_request_target`, `workflow_run` checkout of fork heads, and Vercel/Netlify preview secrets. This repo's CI is `push` + `pull_request` on `ubuntu-latest` with no registry tokens. Release publish remains OIDC-only. No Dockerfiles in the repo.

### Dependency upgrades

- `typescript-eslint` 8.76.0 → 8.77.0, including the matching `@typescript-eslint/*` (optional rules `no-unused-destructure-type-properties` / `no-unsafe-operand`; parser file-level JSX pragma comments; typescript-estree errors on instantiation expressions as assignment targets). This repo uses `tseslint.configs.recommended` (not type-checked). Canary 8.77.1-alpha.* is not taken.
- Other direct dependencies were already at the latest within-major version in the lockfile and were not changed.

### Internal/CI

- Bump the package version to 1.2.2, update Admin fixtures, and rebuild the Admin bundle so the footer and menu show v1.2.2.
- Operations docs (English and 中文) re-check the Node current builds as of 2026-12-27: 22.24.0, 24.24.0, and 26.15.1. `engines` and CI Node 24 are unchanged.
- Runtime docs (English and 中文): llama.cpp latest stable remains v1.2.0 (2026-12-16; nightlies through b13726). vLLM latest stable is now **0.36.0** (2026-12-25). Omni still uses `vllm serve`; `python -m vllm.entrypoints.openai.api_server` remains a deprecated shim until v0.37.0. mlx-lm remains 0.32.2. Ollama **v0.40.26**. Omni spawn flags, health checks, and the Ollama `/v1/chat/completions` proxy are unchanged.
- GitHub Actions stay on floating majors `actions/checkout@v7`, `actions/setup-node@v7`, `softprops/action-gh-release@v3` (latest 7.0.1 / 7.2.0 / **3.1.1**). SHA pinning is not added. Release still publishes with OIDC only.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.2.2
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.2.1...v1.2.2

## 1.2.1 — 2026-12-21

### Fixes

- **Admin visual audit (P1 + P2):** Fixed mobile `.dash-hero` alignment and restored the mobile drawer Quick Jump label and language switcher. Fixed Dashboard ring KPI cards to render side-by-side and tightened `.dash-secondary-strip` spacing. Fixed dark-mode `.ddos-preset-badge` contrast (`is-custom`, `is-relaxed`, `is-balanced`, `is-strict`) and raised light-mode `.badge` text colors to WCAG AA ≥4.5:1 (`#047857`, `#b45309`, `#b91c1c`, `#1d4ed8`, `#6d28d9`). Fixed API Keys 10-column widths so all three action buttons fit at `1440px`, fixed Support Web3 wallet table cell borders (`display: table-cell`), widened Chats timestamps so full dates show, made Settings safe fields a symmetric 3-column row, added a dark backing behind `logo.svg` in light mode, tuned Chat toolbar row-2 spacing, and moved Command Palette `Escape` handling to the global `window` listener.

### Internal/CI

- Bump the package version to 1.2.1, update Admin fixtures, and rebuild the Admin bundle so the footer and menu show v1.2.1.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.2.1
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.2.0...v1.2.1

## 1.2.0 — 2026-12-21

### Features

- **YSK.hk architectural Obsidian layout:** Redesigned the Admin console and disabled-admin page to match `ysk.hk` — fixed `66px` top mega-navbar with 5-column slide-down group panels, persistent 5-column hairline grid guides, Obsidian dark default (`#131314` / `#1d1d1d` / `#212020` / `#000000`) with `#e1dfe9` stone light counterpart, solid Cobalt `#2563eb` accents, razor-sharp `0px` geometry, and `.btn-wipe` animated buttons. The disabled-admin page keeps its CSP-compliant external `/admin/disabled.css` and `/admin/disabled.js`.
- **Tiny media worker CLI and Admin controls:** `ysk-omni media status|start|stop` start `scripts/start-tiny-media-worker.sh` (PM2 app `ysk-omni-media` when the gateway uses PM2). `ysk-omni start` still starts only the gateway. Admin → Media shows listen / our-worker / weights and Start/Stop. Connection refused to the configured media URL is **503** `worker_not_running`, not a generic 500. Missing venv prints the create command (torch is not auto-installed). Foreign holders of the media port are reported, not killed. `TINY_MEDIA_FAKE` is never set. Weights are not downloaded on start.

### Internal/CI

- Bump the package version to 1.2.0, update Admin fixtures, and rebuild the Admin bundle so the footer and menu show v1.2.0.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.2.0
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.1.5...v1.2.0

## 1.1.5 — 2026-12-20

### Security

- **Vision SSRF (F-08):** Hex IPv4-compatible addresses such as `::7f00:1` (WHATWG/Node canonical form of `[::127.0.0.1]`) unwrap to IPv4 and are blocked when they map to loopback, private, link-local, or metadata space. Expanded forms (`0:0:0:0:0:0:7f00:1`, `0000:0000:0000:0000:0000:0000:7f00:0001`) and other compatible encodings of private/link-local space (`::c0a8:1`, `::a9fe:a9fe`, `::a00:1`) are blocked too. Public IPv4-compatible such as `::808:808` (8.8.8.8) stays allowed. Deprecated IPv4-compatible `::/96` is blocked as a subnet when hex unwrap would otherwise miss. Already on main as `6f04e4b`.
- Production hosts on Node 26 should run **26.15.1** (2026-12-17: CVE-2026-143945, Critical: `JSON.parse` memory corruption / RCE on the 26.x line only). 22.24.0 and 24.24.0 remain the current 22/24 builds and are not affected. As of 2026-12-20 those are the current builds on those lines. Package `engines` stay `>=20`. CI stays on Node 24.
- Override transitive `semver` **7.8.5 → 7.8.6** (GHSA-rfgr-cjwv-66j6 / CVE-2026-137201, Moderate: ReDoS in range parsing; patched in 7.8.6). Comes in through the eslint/vitest tree (dev). Prisma 7/8 are held. Transitive `deepmerge-ts` 7.1.5 (GHSA-ggr8-5vv4-36mx, High: stack exhaustion on recursive graphs; patched only in 8.x) is not overridden: the fix is a major, and Prisma still pins 7.1.5 in 6.19.3 and 7.10.0.

### Dependency upgrades

- `typescript-eslint` 8.75.0 → 8.76.0, including the matching `@typescript-eslint/*` (`strict-boolean-expressions` `allowEnum`; automatic type-rule listeners; typescript-estree `tsrs` experimental backend and `runExternalCode` for tsgo — not enabled). This repo uses `tseslint.configs.recommended` (not type-checked). Canary 8.76.1-alpha.* is not taken.
- Transitive `semver` override **7.8.5 → 7.8.6** (see Security). Other direct dependencies were already at the latest within-major version in the lockfile and were not changed.

### Internal/CI

- Bump the package version to 1.1.5, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.1.5.
- Operations docs (English and 中文) re-check the Node current builds as of 2026-12-20: 22.24.0, 24.24.0, and 26.15.1. Production floor for 26.x is ≥26.15.1. `engines` and CI Node 24 are unchanged.
- Runtime docs (English and 中文): llama.cpp latest stable is v1.2.0 (2026-12-16); vLLM 0.35.0 remains the latest stable (0.36.0rc1 not taken); mlx-lm 0.32.2; Ollama v0.40.25. Omni spawn flags, health checks, and the Ollama `/v1/chat/completions` proxy are unchanged.
- GitHub Actions stay on floating majors `actions/checkout@v7`, `actions/setup-node@v7`, `softprops/action-gh-release@v3` (latest 7.0.1 / 7.2.0 / 3.1.0). SHA pinning is not added. Release still publishes with OIDC only.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.5
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.1.4...v1.1.5

## 1.1.4 — 2026-12-13

### Fixes

- **llama-server Flash Attention argv:** `OMNI_LLAMA_FLASH_ATTN=1` now passes `--flash-attn on`. llama.cpp v1.1.1 (and current nightlies) take `on|off|auto`; a bare `--flash-attn` consumed the next argument (for example `--embeddings`).

### Security

- **PM2 config (F-07):** Admin form save keeps already-saved `NODE_OPTIONS` and other process-injection env keys (HTTP still cannot set or clear them). Already-saved absolute log paths are kept; HTTP cannot set a new absolute path. App name, script, cwd, and watch stay locked on HTTP PUT and are read-only in Admin.
- **Vision SSRF (F-08):** Public IPv6 literal image URLs (including Node 26 hostnames with brackets) fetch without DNS. Hex IPv4-mapped addresses such as `::ffff:7f00:1` are treated as IPv4 and blocked when they map to loopback, private, link-local, or metadata space.
- **Model pull (F-03):** Downloads still honour the idle socket timeout and now also abort after a 24h wall-clock cap (`OMNI_PULL_MAX_DURATION_MS`) so a trickle of bytes cannot run forever.
- **Media at rest (F-09):** Reading a legacy plaintext media file rewrites it as AES-256-GCM via a temp file + rename (the original is not truncated in place). The bytes returned to the caller are the plaintext already read. Chat prompts were already encrypted. Media and job `prompt` columns stay plaintext so Admin search (`contains`) keeps working.
- **CSP (F-18):** `style-src-elem` is `'self'` only. The disabled-admin page loads `/admin/disabled.css` and `/admin/disabled.js` (no inline `<style>` / `<script>`). Admin element `style=""` attributes still need `style-src-attr 'unsafe-inline'`.
- Production hosts should run Node ≥22.24.0, ≥24.24.0, or ≥26.15.0 (2026-12-09 security releases: CVE-2026-143941 HTTP/2 use-after-free, CVE-2026-143942 TLS `authorized` after renegotiation, CVE-2026-143943 bracketed IPv6 SAN matching, CVE-2026-143948 PEM passphrase prompt, and siblings). As of 2026-12-13 those are the current builds on those lines. Package `engines` stay `>=20`. CI stays on Node 24.
- Override transitive `effect` **3.21.0 → 3.22.6** (GHSA-7589-6fvf-x4pw / CVE-2026-121707, High: ReDoS in `Schema.TemplateLiteral`; patched in 3.22.1). Comes in through `prisma@6.19.3` → `@prisma/config`. Prisma 7/8 are held.

### Dependency upgrades

- `typescript-eslint` 8.74.0 → 8.75.0, including the matching `@typescript-eslint/*` (`no-unused-vars` suggestions for unused type aliases and interfaces; rule-tester skip preservation; typescript-estree filename lowercasing). This repo uses `tseslint.configs.recommended` (not type-checked). Canary 8.75.1-alpha.* is not taken.
- `helmet` 8.3.0 → 8.3.1 (latest 8.x). helmet 9 (2026-12-09) is held.
- `tsx` 4.23.15 → 4.23.16.
- Lockfile `@types/node` 22.20.7 → 22.20.8 (latest 22.x; stay off 24/26).
- Transitive `qs` override **6.17.1 → 6.17.2** (parse/stringify fixes, including cyclic object merge without unbounded recursion).
- Transitive `effect` override **3.21.0 → 3.22.6** (see Security). Other direct dependencies were already at the latest within-major version in the lockfile and were not changed.

### Internal/CI

- Bump the package version to 1.1.4, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.1.4.
- Operations docs (English and 中文) re-check the Node current builds as of 2026-12-13: 22.24.0, 24.24.0, and 26.15.0. Production floor is ≥22.24.0, ≥24.24.0, or ≥26.15.0. `engines` and CI Node 24 are unchanged.
- Runtime docs (English and 中文): llama.cpp latest stable remains v1.1.1 (2026-12-04); vLLM 0.35.0 (2026-12-08) deprecates `python -m vllm.entrypoints.openai.api_server` for removal in v0.37.0. Omni still uses `vllm serve` by default. Unit test that `--flash-attn on` is passed and does not consume `--embeddings`.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.4
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.1.3...v1.1.4

## 1.1.3 — 2026-12-13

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

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.3
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.1.2...v1.1.3

## 1.1.2 — 2026-12-12

### Fixes

- **Self-update when the user npm cache is not writable:** `ysk-omni update` (CLI and Admin one-click, which share `UpdateService`) no longer requires a writable default npm cache. If `~/.npm` (or `npm_config_cache`) has non-writable `_cacache` paths — for example root-owned directories that make `npm install -g ysk-omni@latest` fail with EEXIST/EACCES — the updater switches to a cache under the data home (`~/.ysk-omni/npm-cache`, or `os.tmpdir()` if that is not writable) and retries. It does not use sudo and does not repair `~/.npm`. A failed package install prints that ysk-omni was not updated, skips the extra Prisma migrate that previously looked like success, and Admin one-click does not restart the gateway.

### Internal/CI

- Bump the package version to 1.1.2, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.1.2.
- Unit tests for the npm-cache probe, fallback, retry, and failure copy, plus a real `npm view ysk-omni` check against an unwritable isolated cache.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.2
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.1.1...v1.1.2

## 1.1.1 — 2026-12-11

### Fixes

- **Admin dark-theme contrast and thinking scroll:** Footer, focused inputs, and the queue dead-letter banner stay readable in Obsidian Dark (dedicated `--footer-*` and `--input-bg-focus` tokens instead of treating `--text-main` as a background). The thinking pane keeps `overflow-y: auto` / `overscroll-behavior: contain` and stays stuck to the latest line while streaming unless the user scrolls up.
- **Ship curated catalog JSON with the published package:** `tsc` emits `dist/catalog/curated.json` (value-import plus `scripts/copy-catalog-json.cjs` after `tsc` in `npm run build` and `prepare.cjs`). Admin `GET /admin/api/catalog` no longer 500s with `ENOENT` on an npm install that has `dist/` but no `src/`.
- **Admin table overflow:** Long table and list-row values (chat request ids, model ids, JSON previews, keys, catalog, media, audit, usage) stay on one line with CSS `text-overflow: ellipsis`. The full string is on a native `title` tooltip. Chat transcripts, thinking panes, and detail `.pre` blocks are not truncated.

### Internal/CI

- Bump the package version to 1.1.1, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.1.1.
- Add packaging tests that fail if `dist/catalog/curated.json` is missing from the build or from `npm pack`, and Admin tests for table ellipsis plus hover titles.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.1
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.1.0...v1.1.1

## 1.1.0 — 2026-12-06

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

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.0
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.11...v1.1.0

## 1.0.11 — 2026-12-06

### Security

- Vendor Admin DOMPurify **3.5.0 → 3.5.1** (`public/admin/vendor/purify.min.js`, official minified 3.5.1 build). 3.5.1 (2026-12-02) is a bugfix/hardening patch, not a new GHSA. Fixes: `WHOLE_DOCUMENT` dropping a `body` that held only text and a comment; `sanitize()` throwing for forbidden or risky `body`/`html` DOM roots; `WHOLE_DOCUMENT` throwing for string input when `html` is forbidden; `RETURN_DOM` / `RETURN_DOM_FRAGMENT` TypeScript return types including `null`; `IN_PLACE` hardening with `<selectedcontent>`. Behavioral notes: a forbidden `body`/`html` DOM root no longer throws (returns sanitized content, as for string input); a DOM node named `BODY`/`HTML` outside the HTML namespace is no longer used as walk root; `RETURN_DOM` callers may need a null check. Admin chat markdown still sanitizes **string** HTML from marked with `USE_PROFILES: { html: true }` — not `WHOLE_DOCUMENT`, `RETURN_DOM`, `RETURN_DOM_FRAGMENT`, `SAFE_FOR_TEMPLATES`, `IN_PLACE`, hooks, or `CUSTOM_ELEMENT_HANDLING`. GHSA-hrxw-jjj6-2g2j (CVE-2026-144292, GitHub Advisory High as of 2026-12-03) remains patched since 3.5.0. DOMPurify 4 is held.
- Production hosts should run Node ≥22.23.5, ≥24.22.3, or ≥26.13.1. As of 2026-12-06 current builds are 22.23.5, 24.23.0, and 26.14.0. 24.23.0 and 26.14.0 (2026-11-30) are LTS feature releases, not security. No newer 22/24/26 security release after 2026-11-11. Package `engines` stay `>=20`. CI stays on Node 24.
- Pin transitive `cross-spawn` at **7.1.2** via `overrides` (lockfile was 7.0.6). GHSA-ghv9-86vm-4v8m / CVE-2026-137199 (Critical): Windows command injection when spawning batch files (patched in 7.1.0). GHSA-m6qr-m48x-3xhh (High in npm audit): argument injection via backslashes before a double quote (patched in 7.1.0). GHSA-w3gc-668g-rf8f (High): command injection when the command is not a plain program name or path (patched in 7.1.1). 7.1.2 also restores `%~dp0` for batch files found on PATH. Windows-only `cmd.exe` escaping. Comes in through `execa` 5.1.1 (gateway spawn), `eslint`, and `glob`/`foreground-child`. `cross-spawn` 8 is not taken.

### Dependency upgrades

- Raise package.json floors to lockfile-resolved versions (matching GCtoAC 1.7.12): `dotenv` ^16.4.7 → ^16.6.1, `express-rate-limit` ^7.5.0 → ^7.5.1, `helmet` ^8.0.0 → ^8.3.0, `pino` ^9.6.0 → ^9.14.0, `pino-http` ^10.4.0 → ^10.5.0, `@types/express` ^4.17.21 → ^4.17.25. Resolved versions unchanged.
- Transitive `cross-spawn` override **7.0.6 → 7.1.2**. Other direct dependencies were already at the latest within-major version in the lockfile and were not changed.

### Internal/CI

- Bump the package version to 1.0.11, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.11.
- Operations docs (English and 中文) re-check the Node current builds as of 2026-12-06: 22.23.5, 24.23.0, and 26.14.0. Production floor stays ≥22.23.5, ≥24.22.3, or ≥26.13.1. `engines` and CI Node 24 are unchanged.
- Admin DOMPurify 3.5.1 tests: official minified build identity, Admin `USE_PROFILES: { html: true }` sanitizer wiring on `admin/src/pages/chat/deps.ts` and `admin/src/full/app.js`, and confirmation that Admin does not use `WHOLE_DOCUMENT`, `RETURN_DOM`, `SAFE_FOR_TEMPLATES`, `IN_PLACE`, hooks, or `CUSTOM_ELEMENT_HANDLING`.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.11
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.10...v1.0.11

## 1.0.10 — 2026-11-29

### Security

- Vendor Admin DOMPurify **3.4.18 → 3.5.0** (`public/admin/vendor/purify.min.js`, official minified 3.5.0 build). 3.5.0 (2026-11-22) is a security release; there will be no further 3.4.x. GHSA-hrxw-jjj6-2g2j (Low): further `SAFE_FOR_TEMPLATES` bypass where nested tags can reassemble template expressions when sanitized output is reparsed. Also hardens DOM-input template bypasses, `IN_PLACE` fail-closed / hook cases, custom-element namespace checks, and hook config isolation. Admin chat markdown still sanitizes **string** HTML from marked with `USE_PROFILES: { html: true }` — not `SAFE_FOR_TEMPLATES`, `IN_PLACE`, hooks, or `CUSTOM_ELEMENT_HANDLING`. DOMPurify 4 is held.
- Production hosts should run Node ≥22.23.5, ≥24.22.3, or ≥26.13.1. As of 2026-11-29 those are still the current builds on those lines (no newer 22/24/26 security release after 2026-11-11). Package `engines` stay `>=20`. CI stays on Node 24.

### Dependency upgrades

- `typescript-eslint` 8.73.0 → 8.74.0, including the matching `@typescript-eslint/*` packages (`adjacent-overload-signatures` `ignoreAccessors`; parser `jsxPragma` null for the automatic JSX runtime; plugin bugfixes: no-implied-eval switch discriminant, no-unsafe-enum-assignment, consistent-generic-constructors, no-deprecated union properties, array-type readonly autofix). This repo uses `tseslint.configs.recommended` (not type-checked). `no-unsafe-class-instance-assignment` is still not enabled. Canary 8.74.1-alpha.* is not taken.
- Lockfile `@types/node` 22.20.5 → 22.20.7 (latest 22.x; stay off 24/26). Other direct dependencies were already at the latest within-major version in the lockfile and were not changed.

### Internal/CI

- Bump the package version to 1.0.10, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.10.
- Operations docs (English and 中文) re-check the Node current builds as of 2026-11-29: still 22.23.5, 24.22.3, and 26.13.1. Production floor stays ≥22.23.5, ≥24.22.3, or ≥26.13.1. `engines` and CI Node 24 are unchanged.
- Admin DOMPurify 3.5.0 tests: official minified build identity, Admin `USE_PROFILES: { html: true }` sanitizer wiring, and confirmation that Admin does not use `SAFE_FOR_TEMPLATES`, `IN_PLACE`, hooks, or `CUSTOM_ELEMENT_HANDLING`.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.10
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.9...v1.0.10

## 1.0.9 — 2026-11-22

### Fixes

- Drain in-flight chat-queue jobs when the worker stops, and swallow Prisma writes that happen after `$disconnect`, so test teardown does not become an unhandled rejection. Shared-core (OTP login, admin panel, queue, API keys, DDoS); GCtoAC should port.

### Dependency upgrades

- `typescript-eslint` 8.72.2 → 8.73.0, including the matching `@typescript-eslint/*` packages (`consistent-type-imports` narrower report location; new rule `no-unsafe-class-instance-assignment`; `typescript-estree` `projectService.EXPERIMENTAL_backend` for TypeScript 7.1 — not enabled). Other direct dependencies were already at the latest within-major version in the lockfile and were not changed.

### Internal/CI

- Bump the package version to 1.0.9, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.9.
- Operations docs (English and 中文) re-check the Node current builds as of 2026-11-22: still 22.23.5, 24.22.3, and 26.13.1. Production floor stays ≥22.23.5, ≥24.22.3, or ≥26.13.1. `engines` and CI Node 24 are unchanged.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.9
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.8...v1.0.9

## 1.0.8 — 2026-11-15

### Security

- Upgrade `vite` 6.4.5 → **6.4.6** for GHSA-p4f5-76q4-ffq7 (Critical). Unescaped `__vite-browser-external` / `__vite-optional-peer-dep` virtual module IDs allowed RCE when the Vite **dev** server is exposed (`--host` / `server.host`). Affected: Vite `>=4.0.0,<=6.4.5`. Production Admin is a built static bundle; `dev:admin` and the locked Vite version are patched. Changelog: 6.4.6 (2026-11-09) “fix: escape ids in resolve virtual modules”.
- Vendor Admin DOMPurify **3.4.17 → 3.4.18** (`public/admin/vendor/purify.min.js`, official minified 3.4.18 build). 3.4.18 (2026-11-14) fixes a `SAFE_FOR_TEMPLATES` reparse bypass and hook allow-list leakage when a hook passes the config object back to `sanitize()`. Chat markdown still sanitizes with `USE_PROFILES: { html: true }`.
- Production hosts should run Node ≥22.23.5, ≥24.22.3, or ≥26.13.1 (2026-11-11 security releases: CVE-2026-123863, CVE-2026-123864 and siblings). Package `engines` stay `>=20`. CI stays on Node 24.

### Dependency upgrades

- `vite` 6.4.5 → 6.4.6
- `typescript-eslint` 8.72.1 → 8.72.2, including the matching `@typescript-eslint/*` packages (plugin bugfixes: prefer-string-starts-ends-with, no-deprecated circular aliases, no-unnecessary-type-assertion, prefer-nullish-coalescing)
- Transitive `qs` override **6.16.2 → 6.17.1**. 6.16.2 is already OSV-clean for GHSA-6pq8-jhm2-2vcw / CVE-2026-110816 and GHSA-w4cr-vjpx-p82q / CVE-2026-110910; 6.17.1 is current 6.x. Matches GCtoAC 1.7.9.
- Align package.json floors `cors` `^2.8.6` and `@types/cors` `^2.8.19` (lockfile already resolved those versions).

### Internal/CI

- Bump the package version to 1.0.8, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.8.
- Getting started and operations docs (English and 中文) record the 2026-11-11 production Node floor. `engines` and CI Node 24 are unchanged.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.8
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.7...v1.0.8

## 1.0.7 — 2026-11-08

### Security

- Pin transitive `qs` at **6.16.2** via `overrides` (express and body-parser declare `~6.16.0`). Lockfile was 6.16.0, which is inside GHSA-6pq8-jhm2-2vcw / CVE-2026-110816 (moderate, `qs.stringify` with `arrayFormat: 'comma'` throws on a non-callable own `toString`; patched in 6.16.1) and GHSA-w4cr-vjpx-p82q / CVE-2026-110910 (low, `allowEmptyArrays` did not encode empty-array keys; patched in 6.16.2). qs 6.17.1 is the latest 6.x and is also clean; this pin matches GCtoAC.
- Vendor Admin DOMPurify **3.2.4 → 3.4.17** (`public/admin/vendor/purify.min.js`). 3.2.4 is inside CVE-2025-15599 (fixed in 3.2.7) and CVE-2026-0540 (fixed in 3.3.2). 3.4.17 is the current npm 3.x with no known advisories. Chat markdown still sanitizes with `USE_PROFILES: { html: true }`.

### Internal/CI

- Bump the package version to 1.0.7, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.7.
- Operations docs (English and 中文) re-check the Node current builds as of 2026-11-08: still 22.23.4, 24.22.2, and 26.13.0. Production floor stays ≥22.23.4, ≥24.22.1, or ≥26.12.1.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.7
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.6...v1.0.7

## 1.0.6 — 2026-11-01

### Security

- CI (`.github/workflows/ci.yml`) runs the test job on Node 24 instead of Node 20. Node 20 is end of life (final release 20.20.2) and has no fix for CVE-2026-111497 (Brotli out-of-bounds write). The release workflow already publishes on Node 24. Package `engines` stay `>=20`.
- Production hosts should run Node ≥22.23.4, ≥24.22.1, or ≥26.12.1. As of 2026-11-01 the current builds on those lines are 22.23.4, 24.22.2, and 26.13.0.

### Dependency upgrades

- `typescript-eslint` 8.72.0 → 8.72.1, including the matching `@typescript-eslint/*` packages. Other direct dependencies were already at the latest within-major version in the lockfile and were not changed.

### Internal/CI

- Bump the package version to 1.0.6, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.6.
- Getting started, operations, and development docs (English and 中文) record the Node 24 CI job and the production Node floor.
- Type the Admin `formatApiError` fallback body as the error object so `npm run typecheck:admin` accepts `details.feature`, `details.flag`, and `details.reason`. Runtime behavior is unchanged.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.6
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.5...v1.0.6

## 1.0.5 — 2026-10-25

### Security

- Upgrade `multer` 1.4.5-lts to 2.5.0 to fix CVE-2026-77078 (High multipart field-name DoS) and later 2.x multipart fixes through 2.5.0, including CVE-2026-113872. Upload routes still use `memoryStorage`. Multer limit errors now return 413 / 400 instead of 500.
- Pin transitive `body-parser` 1.20.9 (CVE-2026-111181 / GHSA-27r3-jxmh-p828) with an npm `overrides` entry so `express.json` and `urlencoded` get the patched parser.
- Upgrade `vite` 6.4.4 → 6.4.5 (GHSA-8g5g-mxqh-grgj). The advisory applies to the Admin Vite **dev** server; production serves the built static Admin bundle.
- Production hosts should run a Node.js build from the 2026-10-21 security releases (22.23.4, 24.22.1, 26.12.1, or current patched LTS) for CVE-2026-111497 and related runtime fixes. Package `engines` stay `>=20`.

### Dependency upgrades

- `multer` 1.4.5-lts.2 → 2.5.0
- `@types/multer` 1.4.13 → 2.3.0
- `body-parser` 1.20.8 → 1.20.9 (override)
- `vite` 6.4.4 → 6.4.5
- `typescript-eslint` 8.71.1 → 8.72.0

### Internal/CI

- Bump the package version to 1.0.5, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.5.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.5
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.4...v1.0.5

## 1.0.4 — 2026-10-11

### Security

- `express` 4.22.3 updates `path-to-regexp` to fix CVE-2026-4867.
- `prisma` / `@prisma/client` 6.19.3 update the `effect` dependency to resolve a security vulnerability.

### Dependency upgrades

- `pino-pretty` 13.1.3 → 13.2.0
- `tsx` 4.23.1 → 4.23.15
- `vite` 6.4.3 → 6.4.4
- `typescript-eslint` 8.64.0 → 8.71.1
- `prisma` 6.5.0 → 6.19.3
- `@prisma/client` 6.5.0 → 6.19.3
- `express` 4.22.2 → 4.22.3
- `@types/node` 22.20.1 → 22.20.5

### Internal/CI

- Bump the package version to 1.0.4, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.4.
- Keep Prisma CLI version pins in lockstep with `prisma` / `@prisma/client` 6.19.3.
- Clear the lint gate after the `typescript-eslint` bump (case-block scope, unused self-assign, generator `yield`, Admin ESLint glob).

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.4
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.3...v1.0.4

## 1.0.3 — 2026-10-05

### Security

- Publish `ysk-omni` from GitHub Actions with npm Trusted Publishing (OIDC) and a provenance attestation. The release workflow does not use an npm token.

### Internal/CI

- `.github/workflows/release.yml` runs the test suite on a version tag, publishes that version when it is not already on the registry, checks `npm view ysk-omni@<version>`, and creates one GitHub Release.
- `README.md` and `README-ZH.md` list only the latest three versions, grouped by category. `CHANGELOG.md` and `CHANGELOG.zh.md` keep every version from 1.0.0.
- Development docs record this changelog rule.
- CI and the release workflow use GitHub Actions on the Node 24 runtime (`actions/checkout@v7`, `actions/setup-node@v7`, `softprops/action-gh-release@v3`). The publish job runs on Node 24.

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.3

## 1.0.2 — 2026-09-28

### Improvements

- Finish remaining Admin strings for eight languages (`683a52f`)
- Translate Admin strings 600–799 into eight languages (`8f77c6e`)
- Translate Admin strings 400–599 into eight languages (`03c1bc3`)
- Translate Admin strings 200–399 into eight languages (`dfebb9e`)
- Translate first 200 Admin strings into eight languages (`e891f6d`)

### Internal/CI

- Bump the package version, update fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.2 (`03b3b1b`)

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.2
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.1...v1.0.2

## 1.0.1 — 2026-09-27

### New features

- Show app version above the Admin logout button (`29f4a34`)
- Redesign Admin language picker as a custom dropdown (`c322086`)
- Admin language picker with 11 locales and Traditional/Simplified Chinese (`7d10af6`)
- Add Admin Business partnership page (`9688907`)

### Fixes

- Skip documentElement in Node tests and release 1.0.1 (`7eef3f9`)

### Internal/CI

- Wipe dist before tsc so stale build artifacts are not packed (`e127ae9`)

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.1
Compare: https://github.com/yanshekki/ysk-omni/compare/v1.0.0...v1.0.1

## 1.0.0 — 2026-09-24

Listed commits run from `ee0ffa8` through tag `v1.0.0`. Earlier commits are the imported lineage recorded by that commit, and are not repeated here as 1.0.0 changes.

### New features

- GET /v1/models lists usable models for the API key (`5109fd9`)
- Restrict API keys to an allowed model list (`4f7c252`)
- Chat playground generates image, video, speech, STT (`b553f7c`)
- Real Zeroscope text-to-video instead of stills (`0449ec4`)
- Output format picker and stronger on-device media weights (`784ce4d`)
- Pull whisper and diffusion Hub weights (`2e00254`)
- Speech and transcribe modes in Media studio (`869db34`)
- Tiny OpenAI media worker and live modality tests (`72c460d`)
- Uninstall runtimes from Admin and CLI (`eda5122`)
- One-click runtime install via brew, pip, winget, Docker (`202807e`)
- Admin Runtimes page with per-OS install commands (`cb7979a`)
- Catalog download queue with percent, speed, and ETA (`4dbd96f`)
- Show estimated disk MB and VRAM on Hub catalog rows (`ad0dab2`)
- Catalog runnable-only Hub, delete local, pull-by-path, CLI (`408f958`)
- Sync top 50 Hub GGUF ids into Catalog without downloading (`06ce4c4`)
- Search Hugging Face Hub from Admin Catalog (`0b6bf90`)
- Restyle Admin Catalog to match KPI + tabs pages (`175f530`)
- Ship a demo OpenAI-shaped media worker (`18fb831`)
- Llama GPU layers env and vLLM python -m spawn fallback (`7012f7b`)
- Serve a playable ffmpeg H.264 mp4 as the video job fixture (`9103d74`)
- STT file proxy, ftyp video fixture, doctor reads engines.json (`1a57d0e`)
- Persist vLLM serve and proxy OpenAI chat (`f98b23c`)
- Keep llama-server loaded and proxy streaming chat (`d5978e2`)
- Proxy pulled GGUF chat through llama-server (`695602b`)
- Exclusive VRAM unload when a video job starts (`bd32fa1`)
- Ship Admin Catalog in the production boot.js SPA (`6bd027c`)
- Enable image, audio, and video APIs by default (`e422594`)
- Admin Catalog, VRAM LRU scheduler, and doctor VRAM (`9b13112`)
- Queue video jobs and complete with fixture bytes (`50ac51c`)
- Image and audio 501 unless OMNI worker URL is set (`6fc3114`)
- Echo chat engine and OpenAI models pull route (`7af0b6c`)
- Curated catalog, Hub client, and model CLI (`2954ad2`)
- Add local model registry.json upsert (`56caf16`)
- Parse Hugging Face specs and pick GGUF quants (`2c6b871`)
- Stop spawning the previous CLI; return engine_unconfigured (`a7d4dbf`)

### Improvements

- Purge internal product identifiers from the gateway (`bd2b5a2`)

### Fixes

- Delete Hub snapshot dirs and unblock Ubuntu CI (`4bf5468`)
- Drop leftover product copy from System software and product copy (`2051ab8`)
- Hong Kong written Chinese Admin copy, align English (`7d5bbd0`)
- Drop leftover product copy from the Admin UI (`ee68f53`)
- Classify Zeroscope Hub pulls as video, not image (`7759499`)
- Skip SDXL root weight dumps when unet/ exists (`2a94467`)
- Piper tiny voice uses lessac-low Hub path (`c550c2c`)
- Serve Admin index with cache-bust so Runtimes nav loads (`d14015b`)
- Catalog Hub pager matches other pages and keeps scroll (`63580ad`)
- Hide Catalog queue when a Pull downloads nothing (`2337290`)
- Keep Catalog Pull progress when switching tabs (`016223e`)
- Only keep local models that actually have a GGUF file (`a5521ab`)
- Catalog Pull progress uses a bar instead of raw bytes (`6cc143e`)
- Show Hub size and VRAM in a single unit (`7810019`)
- Split Catalog Hub search and path-Pull into two toolbars (`76f64c5`)
- Type Hub Link header as string | string[] (`d821975`)
- Default playground chat model to a loaded GGUF (`1bc24ba`)
- Skip a second SSE init when queued llama chat streams (`8202326`)
- Share omniHome() and proxy queued chat to llama-server (`f76c493`)
- Admin playground defaults to echo instead of the previous default model (`8903394`)
- Hash pulled GGUFs and skip failed Hub downloads in registry (`5ead97f`)
- Encode Hugging Face org and repo separately (`5bb8749`)
- Use valid identifiers after ysk-omni rebrand (`b1ad035`)

### Internal/CI

- Release 1.0.0 with CI and npm publish workflow (`c84c8ee`)
- Rewrite manuals, full CLI reference, and agent skills (`5cd6cd7`)
- Drop an obsolete binary path from the Chinese README env table (`a2abbe6`)
- Remove obsolete plan files (`d37326a`)
- Rigorous live SDXL, whisper-large, Piper-high, real video (`3d4272c`)
- Hong Kong written Chinese in Admin, align English (`6393f22`)
- Mark leftover CLI surfaces and default the model to echo (`a880874`)
- Comfy OpenAI-compat note, PM2 start, drop obsolete CLI product copy (`0424b0e`)
- Rebrand the project identity to YSK Omni (`cfd0541`)
- Import the previous gateway as the YSK Omni lineage (`ee0ffa8`)

GitHub Release: https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.0
Commits: https://github.com/yanshekki/ysk-omni/commits/v1.0.0
