# YSK Omni

本機 Hugging Face 模型，前面一層 OpenAI 及 Anthropic 相容 HTTP 閘道。文字與向量嵌入：llama-server／Apple MLX／vLLM／Ollama／echo。圖像、語音、轉錄、影片：獨立 worker。

Language: [English](README.md) · 中文

| | |
|---|---|
| **公司** | [YSK Limited](https://ysk.hk/) |
| **網站** | [https://ysk.hk/](https://ysk.hk/) |
| **產品** | [https://ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |
| **聯絡** | [email@ysk.hk](mailto:email@ysk.hk) |
| **版本** | 1.2.0 |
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

## 更新日誌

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

### 1.1.4 — 2026-12-13

### 修正

- **llama-server Flash Attention 參數：** `OMNI_LLAMA_FLASH_ATTN=1` 改傳 `--flash-attn on`。llama.cpp v1.1.1（及現行夜間版）需要 `on|off|auto`；光傳 `--flash-attn` 會吃掉下一個參數（例如 `--embeddings`）。

### 保安

- **PM2 設定（F-07）：** Admin 表單儲存會保留已存的 `NODE_OPTIONS` 及其他行程注入用環境變數（HTTP 仍然不能設定或清除它們）。已存的絕對日誌路徑會保留；HTTP 不能改設新的絕對路徑。應用名稱、啟動腳本、工作目錄及 Watch 在 HTTP PUT 仍然鎖定，Admin 介面改為唯讀。
- **Vision SSRF（F-08）：** 公網 IPv6 字面量圖片 URL（包括 Node 26 帶方括號的 hostname）不再走 DNS。十六進位 IPv4-mapped 位址（例如 `::ffff:7f00:1`）會當 IPv4 處理，對應 loopback／私網／link-local／metadata 時會擋。
- **模型拉取（F-03）：** 下載仍遵守閒置逾時，並加上 24 小時總時限（`OMNI_PULL_MAX_DURATION_MS`），避免以極慢流量無限佔用。
- **媒體落地（F-09）：** 讀取舊明文媒體檔時會改寫為 AES-256-GCM，以臨時檔再 rename 取代（不會先截斷原檔）。回傳給呼叫端的位元組是已讀入的明文。對話 prompt 本來已加密。媒體與 job 的 `prompt` 欄仍為明文，以便 Admin 搜尋（`contains`）繼續可用。
- **CSP（F-18）：** `style-src-elem` 只准 `'self'`。管理面板關閉頁改由 `/admin/disabled.css` 與 `/admin/disabled.js` 載入（不再用頁內 `<style>`／`<script>`）。Admin 元素 `style=""` 仍需 `style-src-attr 'unsafe-inline'`。
- 生產主機應使用 Node ≥22.24.0、≥24.24.0 或 ≥26.15.0（2026-12-09 安全版本）。套件 `engines` 維持 `>=20`。CI 仍用 Node 24。
- 以 `overrides` 釘死傳遞依賴 `effect` **3.21.0 → 3.22.6**（GHSA-7589-6fvf-x4pw）。Prisma 7／8 暫不升級。

### 依賴升級

- `typescript-eslint` 8.74.0 → 8.75.0。`helmet` 8.3.0 → 8.3.1（helmet 9 暫不升級）。`tsx` 4.23.15 → 4.23.16。`@types/node` 22.20.7 → 22.20.8。`qs` override 6.17.1 → 6.17.2。`effect` override 3.21.0 → 3.22.6。

### 內部／CI

- 將套件版本升至 1.1.4、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.1.4。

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
