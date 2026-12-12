# YSK Omni

本機 Hugging Face 模型，前面一層 OpenAI 及 Anthropic 相容 HTTP 閘道。文字與向量嵌入：llama-server／Apple MLX／vLLM／Ollama／echo。圖像、語音、轉錄、影片：獨立 worker。

Language: [English](README.md) · 中文

| | |
|---|---|
| **公司** | [YSK Limited](https://ysk.hk/) |
| **網站** | [https://ysk.hk/](https://ysk.hk/) |
| **產品** | [https://ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |
| **聯絡** | [email@ysk.hk](mailto:email@ysk.hk) |
| **版本** | 1.1.2 |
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

### 1.1.2 — 2026-12-12

### 修正

- **預設 npm 快取不可寫時仍可自我更新：** `ysk-omni update`（CLI 與 Admin 一鍵更新共用 `UpdateService`）不再依賴可寫的預設 npm 快取。若 `~/.npm`（或 `npm_config_cache`）的 `_cacache` 有不可寫路徑（例如 root 擁有的目錄，令 `npm install -g ysk-omni@latest` 以 EEXIST／EACCES 失敗），更新程式會改用資料目錄下的快取（`~/.ysk-omni/npm-cache`，若仍不可寫則用 `os.tmpdir()`）並重試。不會使用 sudo，也不會修理 `~/.npm`。套件安裝失敗時會說明 ysk-omni 沒有更新、略過先前看起來像成功的額外 Prisma migrate，且 Admin 一鍵更新不會重啟閘道。

### 內部／CI

- 將套件版本升至 1.1.2、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.1.2。
- 新增 npm 快取探測、後備路徑、重試與失敗文案的單元測試，以及對不可寫隔離快取執行真實 `npm view ysk-omni` 的檢查。

### 1.1.1 — 2026-12-11

### 修正

- **Admin 深色主題對比與思維鏈捲動：** 頁尾、聚焦輸入框與佇列死信橫幅在 Obsidian 深色下仍可讀（獨立 `--footer-*` 與 `--input-bg-focus` token，不再把 `--text-main` 當背景）。思維鏈面板維持 `overflow-y: auto`／`overscroll-behavior: contain`，串流時黏在最新一行，除非使用者自行往上捲。
- **發佈套件附帶精選目錄 JSON：** `tsc` 會產出 `dist/catalog/curated.json`（value-import，並在 `npm run build` 與 `prepare.cjs` 的 `tsc` 之後執行 `scripts/copy-catalog-json.cjs`）。npm 安裝只有 `dist/`、沒有 `src/` 時，Admin `GET /admin/api/catalog` 不再因 `ENOENT` 回 500。
- **Admin 表格過長文字：** 表格與列表列的長值（對話請求 id、模型 id、JSON 預覽、金鑰、目錄、媒體、稽核、用量）維持單行，以 CSS `text-overflow: ellipsis` 截斷。完整字串放在原生 `title` 提示。對話全文、思維鏈面板與詳情 `.pre` 區塊不截斷。

### 內部／CI

- 將套件版本升至 1.1.1、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.1.1。
- 新增打包測試：若建置或 `npm pack` 缺少 `dist/catalog/curated.json` 即失敗；並新增 Admin 表格省略號與 hover 標題測試。

### 1.1.0 — 2026-12-06

### 新功能

- **OpenAI 相容向量嵌入端點（`POST /v1/embeddings`）：** 支援 `echo`（正規化確定性向量，方便免權重測試 RAG 管線）、本機 GGUF（`llama-server --embeddings`）、Apple MLX、`OMNI_EMBEDDINGS_URL` 及 `ollama/*` 轉發，並強制檢查 API 金鑰的可用模型清單。
- **打通 Apple MLX 與 Ollama 推理引擎：** `EngineManager` 與目錄 **Load** 正式支援在 Apple Silicon 原生啟動 `mlx_lm.server`（`mlx-community/*`）以及橋接本機 Ollama 模型（`ollama/*`），與 `llama-server`、`vLLM` 並行運作。
- **取樣與工具參數完整透傳：** `/v1/chat/completions` 現會將 `temperature`、`top_p`、`max_tokens`、`stop`、`tools`、`tool_choice` 與 `response_format` 轉交本機引擎，並支援 `OMNI_LLAMA_CTX_SIZE`、`OMNI_LLAMA_FLASH_ATTN` 與 `OMNI_LLAMA_EMBEDDINGS` 設定。
- **自動硬體記憶體探測（`hardwareService`）：** 未設定 `OMNI_VRAM_MB` 時自動偵測 Apple Silicon 統一記憶體（`sysctl`）、NVIDIA CUDA 顯存（`nvidia-smi`）或系統記憶體以計算安全預算，並為每個模型評估硬體適配等級（流暢運行／記憶體緊湊／超出預算）。
- **24 小時流量與延遲時間序列統計：** `/admin/api/stats` 新增過去 24 小時逐時成功／失敗請求量、平均延遲與 P95 延遲，並記錄串流對話的真實 `durationMs`。

### Admin UX/UI 2.0

- **YSK 設計系統 2.0 與深淺雙主題：** 支援 **淺色**、**Obsidian 深色**與**跟隨系統**即時無閃爍切換；改用離線優先本機字體堆疊（移除外網 Google Fonts 阻塞載入），所有數據與表格啟用 `tabular-nums` 等寬數字對齊。
- **持久無閃爍導航殼層與語意分組：** 將 18 個頁面重組為四大分組（**工作台**、**模型與算力**、**存取與治理**、**系統維運**），全面換上統一 `1.8px` 線條向量 SVG 圖示，並於頂部常駐即時算力狀態列（載入模型、VRAM 水位與佇列健康度）。
- **`⌘K`／`Ctrl+K` 全局指令面板與 Toast 通知：** 隨時模糊搜尋跳頁、切換主題或一鍵複製 `/v1` 基底網址，搭配非阻斷式右上／右下疊加 Toast 通知。
- **四大核心工作區升級：** 儀表板新增三步**快速啟動引導台**、純 SVG 環形指標與 24 小時流量／延遲面積圖；對話操場新增 `</> 程式碼` 匯出、取樣溫度／最大 Token 控制與 `<think>` 思維鏈摺疊卡；目錄補回**精選推薦包**分頁、新增向量嵌入模態篩選與**硬體適配燈號**；API 金鑰新增**接入指南（SDK）**一鍵複製 cURL／TypeScript／Python／Anthropic／Cursor／Open WebUI 設定片段；全數 11 種語言同步補齊 42 個新詞條。

### 內部／CI

- 將套件版本升至 1.1.0、更新中英文文件與 Admin fixtures、新增設計系統 2.0／硬體探測／`/v1/embeddings` 單元測試，並重建 Admin bundle，讓側欄顯示 v1.1.0。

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
