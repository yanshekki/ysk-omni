# YSK Omni

[![CI](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml/badge.svg)](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/ysk-omni.svg)](https://www.npmjs.com/package/ysk-omni)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org/)

**Language:** English · [中文](./README-ZH.md)

Local Hugging Face models behind an OpenAI-compatible HTTP gateway. Text: llama-server / vLLM / echo. Image, speech, transcription, and video: separate workers.

| | |
|--|--|
| **CLI** | `ysk-omni` · alias `ysko` |
| **Default port** | **3850** |
| **Docs** | [docs/en](./docs/en/README.md) |
| **Product** | [ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |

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

Full CLI, API, Admin, Catalog, Runtimes, keys, and operations: **[Documentation](./docs/en/README.md)**.

## Changelog

### 1.0.10 — 2026-11-29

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

### 1.0.9 — 2026-11-22

### Fixes

- Drain in-flight chat-queue jobs when the worker stops, and swallow Prisma writes that happen after `$disconnect`, so test teardown does not become an unhandled rejection. Shared-core (OTP login, admin panel, queue, API keys, DDoS); GCtoAC should port.

### Dependency upgrades

- `typescript-eslint` 8.72.2 → 8.73.0, including the matching `@typescript-eslint/*` packages (`consistent-type-imports` narrower report location; new rule `no-unsafe-class-instance-assignment`; `typescript-estree` `projectService.EXPERIMENTAL_backend` for TypeScript 7.1 — not enabled). Other direct dependencies were already at the latest within-major version in the lockfile and were not changed.

### Internal/CI

- Bump the package version to 1.0.9, update Admin fixtures, and rebuild the Admin bundle so the sidebar shows v1.0.9.
- Operations docs (English and 中文) re-check the Node current builds as of 2026-11-22: still 22.23.5, 24.22.3, and 26.13.1. Production floor stays ≥22.23.5, ≥24.22.3, or ≥26.13.1. `engines` and CI Node 24 are unchanged.

### 1.0.8 — 2026-11-15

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

Full changelog: [CHANGELOG.md](./CHANGELOG.md).

## License

MIT — see [LICENSE](./LICENSE).

## Author

**Ki (yanshekki)** — [YSK Limited](https://ysk.hk/). [linktr.ee/yanshekki](https://linktr.ee/yanshekki)
