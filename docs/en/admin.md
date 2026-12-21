# Admin panel

URL: `http://127.0.0.1:3850/admin/`

Production SPA: `admin/src/full/app.js` → `public/admin/boot.js` (`npm run build:admin`). Built-in UI locales: 11 languages (English, Hong Kong Traditional Chinese, Simplified Chinese, Hindi, Spanish, Arabic RTL, French, Bengali, Portuguese, Russian, Indonesian).

## Login

```bash
ysk-omni admin otp
```

Enter the code on the login page. Codes expire in five minutes and work once. The panel never stores a live API key in the browser.

Disable the panel (CLI only to re-enable):

```bash
ysk-omni admin off
ysk-omni admin on
```

## UX/UI 2.0 highlights

- **Dual theme & offline-first typography:** Instant switch between **Light**, **Obsidian Dark**, and **System** themes, using zero-external-network fonts and tabular numerals.
- **Persistent flicker-free shell:** Grouped navigation (**Workspace**, **Models & Compute**, **Access & Governance**, **System & Ops**) with vector SVG icons and a sticky telemetry header showing active model, VRAM meter, and queue health.
- **Command palette (`⌘K` / `Ctrl+K`):** Fuzzy-search any page, switch themes, or copy the `/v1` base URL from anywhere.
- **Quick-Start Launchpad & SDK snippets:** 3-step onboarding card on Dashboard, `</> Code` export + `<think>` reasoning folding in Chat, Hardware Fit badges in Catalog, and one-click SDK / Cursor / Open WebUI snippets in API Keys.

## Pages

| Group | Nav | Purpose |
|-------|-----|---------|
| Workspace | Dashboard | Golden KPIs, 24h SVG traffic & latency chart, Quick-Start Launchpad |
| Workspace | Chat | Multimodal Studio: streaming chat, Temperature/Max Tokens, `<think>` folding, `</> Code` export |
| Workspace | Media | Studio: image, video, speech, transcribe; library; Start/Stop for the localhost tiny media worker |
| Models & Compute | Catalog | Local models, Curated Packs, Hugging Face Hub search, Hardware Fit badges, Pull / Load / Unload |
| Models & Compute | Runtimes | Per-OS one-click install / uninstall of `llama-server`, `mlx-lm`, `ffmpeg`, `ollama`, … |
| Models & Compute | Queue | Durable chat queue: pause, drain, jobs, policy |
| Access & Governance | API keys | Create / edit: role, mode, rate, IP allowlist, **allowed models**, **Quick Connect SDK** |
| Access & Governance | Usage | Per-model and per-key limits and usage |
| Access & Governance | Chat logs | Encrypted request history |
| Access & Governance | Documents | Uploaded encrypted files |
| Access & Governance | Safety | Global safe mode, default model |
| Access & Governance | API features | Protocol and media capability flags |
| Access & Governance | DDoS | Dynamic rate policy, live connections, IP bans |
| System & Ops | System | Hardware profile, software checks, self-update, env, active OTP sessions |
| System & Ops | PM2 | Process manager, port switch, live logs |
| System & Ops | Audit | Audit log |
| Footer | Support / Business | Author, sponsorship, enterprise deploy, OEM, integration |

After deploying a new `boot.js`, hard-refresh the browser.

Admin OTP sessions last **12 hours** and stay in `sessionStorage` (the Admin UI is unchanged). IP changes are audited; `OMNI_ADMIN_SESSION_BIND_IP=true` rejects them. Do not paste admin API keys into untrusted clients.
