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

### 1.0.11 — 2026-12-06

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

Full changelog: [CHANGELOG.md](./CHANGELOG.md).

## License

MIT — see [LICENSE](./LICENSE).

## Author

**Ki (yanshekki)** — [YSK Limited](https://ysk.hk/). [linktr.ee/yanshekki](https://linktr.ee/yanshekki)
