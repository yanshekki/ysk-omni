# YSK Omni

本機 Hugging Face 模型，前面一層 OpenAI 及 Anthropic 相容 HTTP 閘道。文字與向量嵌入：llama-server／Apple MLX／vLLM／Ollama／echo。圖像、語音、轉錄、影片：獨立 worker。

Language: [English](README.md) · 中文

| | |
|---|---|
| **公司** | [YSK Limited](https://ysk.hk/) |
| **網站** | [https://ysk.hk/](https://ysk.hk/) |
| **產品** | [https://ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |
| **聯絡** | [email@ysk.hk](mailto:email@ysk.hk) |
| **版本** | 1.2.1 |
| **授權** | MIT |
| **CLI** | `ysk-omni` · 短名 `ysko` |
| **預設連接埠** | **3850** |
| **文件** | [docs/zh](./docs/zh/README.md) |

[![CI](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml/badge.svg)](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/ysk-omni.svg)](https://www.npmjs.com/package/ysk-omni)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org/)

## 快速開始

```bash
npm install -g ysk-omni
ysk-omni setup
ysk-omni admin otp
ysk-omni start
```

以一次性登入碼開啟 `http://127.0.0.1:3850/admin/`。在目錄拉取 GGUF、Load，然後：

```bash
curl -sS http://127.0.0.1:3850/v1/models \
  -H "Authorization: Bearer omni_live_…"
```

## 螢幕截圖

Admin 面板 v1.2.1 — 英文及繁體中文介面。

| 畫面 | English | 繁體中文 |
|---|---|---|
| 登入 | ![管理員登入 — English](screenshots/ysk-omni-v1.2.1-admin-login-en.png) | ![管理員登入 — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-login-zh-Hant.png) |
| 儀表板 | ![儀表板 — English](screenshots/ysk-omni-v1.2.1-admin-dashboard-en.png) | ![儀表板 — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-dashboard-zh-Hant.png) |
| 目錄 | ![目錄 — English](screenshots/ysk-omni-v1.2.1-admin-catalog-en.png) | ![目錄 — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-catalog-zh-Hant.png) |
| 對話 | ![對話 — English](screenshots/ysk-omni-v1.2.1-admin-chat-en.png) | ![對話 — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-chat-zh-Hant.png) |
| 執行環境 | ![執行環境 — English](screenshots/ysk-omni-v1.2.1-admin-runtimes-en.png) | ![執行環境 — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-runtimes-zh-Hant.png) |
| API 金鑰 | ![API 金鑰 — English](screenshots/ysk-omni-v1.2.1-admin-keys-en.png) | ![API 金鑰 — 繁體中文](screenshots/ysk-omni-v1.2.1-admin-keys-zh-Hant.png) |

## 更新日誌

### 1.2.1 — 2026-12-21

### 修正

- **Admin 視覺稽核修正（P1＋P2）：** 修正手機版 `.dash-hero` 對齊、抽屜「快速跳轉」文字與語言切換器、儀表板環形 KPI 橫排、DDoS 深色 preset badge 對比、淺色 `.badge` WCAG AA ≥4.5:1、API 金鑰 10 欄於 `1440px` 完整顯示、支援頁 Web3 地址表邊線、對話紀錄時間欄寬、對稱 3 欄安全設定、淺色 `logo.svg` 方底襯托、對話工具列間距與 `⌘K` 全域 `Escape` 關閉。

### 內部／CI

- 將套件版本升至 1.2.1、更新 Admin fixtures，並重建 Admin bundle，讓頁尾與選單顯示 v1.2.1。

### 1.2.0 — 2026-12-21

### 新功能

- **ysk.hk 建築風 Obsidian 版面改版：** 固定頂部 `66px` Mega-Navbar 與 5 欄下拉面板、5 欄 hairline 建築導線、預設 Obsidian 深色（`#131314`／`#1d1d1d`／`#212020`／`#000000`）與 `#e1dfe9` 石灰淺色雙主題、純色 Cobalt `#2563eb` 強調色、`0px` 直角幾何與 `.btn-wipe` 掃色按鈕。關閉頁維持 CSP 相容的外部 `/admin/disabled.css` 與 `/admin/disabled.js`。
- **小型媒體 worker 的 CLI 與 Admin 控制：** `ysk-omni media status|start|stop` 啟動 `scripts/start-tiny-media-worker.sh`（閘道若由 PM2 管理則登記 `ysk-omni-media`）。Admin → 媒體庫顯示是否在聽／是否為我們的 worker／權重，以及啟動／停止。連線被拒回 **503** `worker_not_running`。

### 內部／CI

- 將套件版本升至 1.2.0、更新 Admin fixtures，並重建 Admin bundle，讓頁尾與選單顯示 v1.2.0。

### 1.1.5 — 2026-12-20

### 保安

- **Vision SSRF（F-08）：** 十六進位 IPv4-compatible 位址（例如 `::7f00:1`，WHATWG／Node 對 `[::127.0.0.1]` 的寫法）會還原成 IPv4，對應 loopback／私網／link-local／metadata 時會擋。展開寫法（`0:0:0:0:0:0:7f00:1`）及其他私網 compatible 編碼也會擋。公網 IPv4-compatible（例如 `::808:808`）仍准。
- 使用 Node 26 的生產主機應升到 **26.15.1**（2026-12-17：CVE-2026-143945）。22.24.0 與 24.24.0 不變且不受影響。套件 `engines` 維持 `>=20`。CI 仍用 Node 24。
- 以 `overrides` 釘死傳遞依賴 `semver` **7.8.5 → 7.8.6**（GHSA-rfgr-cjwv-66j6）。Prisma 7／8 暫不升級。

### 依賴升級

- `typescript-eslint` 8.75.0 → 8.76.0。`semver` override 7.8.5 → 7.8.6。helmet 9、Prisma 7／8、vitest 4／5、zod 4 及其他主版本暫不升級。

### 內部／CI

- 將套件版本升至 1.1.5、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.1.5。

完整更新日誌：[CHANGELOG.zh.md](./CHANGELOG.zh.md)。

## 文件

完整 CLI、API、Admin、目錄、執行環境、金鑰與維運：**[文件](./docs/zh/README.md)**。

## 授權

MIT — 見 [LICENSE](./LICENSE)。

## 作者

**Ki (yanshekki)** — [YSK Limited](https://ysk.hk/)。[linktr.ee/yanshekki](https://linktr.ee/yanshekki)

### 支援／贊助

若 YSK Omni 對你有幫助，歡迎贊助開發。

| 網絡 | 地址 |
| --- | --- |
| **EVM** (ETH/BSC/AVAX) | `yanshekki.eth` |
| **NEAR** | `yanshekki.near` |
| **ADA** (Cardano) | `$yanshekki` |

---

[YSK Limited](https://ysk.hk/) · [https://ysk.hk/](https://ysk.hk/) · [email@ysk.hk](mailto:email@ysk.hk)

Copyright © 2026 YSK Limited.
