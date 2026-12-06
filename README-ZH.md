# YSK Omni

[![CI](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml/badge.svg)](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/ysk-omni.svg)](https://www.npmjs.com/package/ysk-omni)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org/)

**語言：** [English](./README.md) · 中文

本機 Hugging Face 模型，前面一層 OpenAI 及 Anthropic 相容 HTTP 閘道。文字與向量嵌入：llama-server／Apple MLX／vLLM／Ollama／echo。圖像、語音、轉錄、影片：獨立 worker。

| | |
|--|--|
| **CLI** | `ysk-omni` · 短名 `ysko` |
| **預設連接埠** | **3850** |
| **文件** | [docs/zh](./docs/zh/README.md) |
| **產品頁** | [ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |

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

完整 CLI、API、Admin、目錄、執行環境、金鑰與維運：**[文件](./docs/zh/README.md)**。

## 更新日誌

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

### 1.0.11 — 2026-12-06

### 安全

- Admin 內嵌的 DOMPurify 由 **3.5.0** 升到 **3.5.1**（`public/admin/vendor/purify.min.js`，官方 3.5.1 壓縮檔）。3.5.1（2026-12-02）是錯誤修正／加固修補，不是新的 GHSA。修正：`WHOLE_DOCUMENT` 丟掉只含文字與註解的 `body`；對禁止或高風險的 `body`／`html` DOM 根呼叫 `sanitize()` 會丟出例外；`html` 被禁止時字串輸入的 `WHOLE_DOCUMENT` 會丟出例外；`RETURN_DOM`／`RETURN_DOM_FRAGMENT` 的 TypeScript 回傳型別補上 `null`；`IN_PLACE` 對 `<selectedcontent>` 的加固。行為變更：禁止的 `body`／`html` DOM 根不再丟出例外（改回傳消毒內容，與字串輸入相同）；HTML 命名空間以外名為 `BODY`／`HTML` 的 DOM 節點不再當作 walk root；`RETURN_DOM` 呼叫端可能需要做 null 檢查。對話 markdown 仍對 marked 產出的**字串** HTML 用 `USE_PROFILES: { html: true }` 消毒 — 不用 `WHOLE_DOCUMENT`、`RETURN_DOM`、`RETURN_DOM_FRAGMENT`、`SAFE_FOR_TEMPLATES`、`IN_PLACE`、hook 或 `CUSTOM_ELEMENT_HANDLING`。GHSA-hrxw-jjj6-2g2j（CVE-2026-144292，GitHub Advisory 於 2026-12-03 列為高）仍由 3.5.0 起修補。DOMPurify 4 暫不升級。
- 生產主機應使用 Node ≥22.23.5、≥24.22.3 或 ≥26.13.1。截至 2026-12-06，各線上的現行版本是 22.23.5、24.23.0 與 26.14.0。24.23.0 與 26.14.0（2026-11-30）是 LTS 功能版本，不是安全版本。2026-11-11 之後沒有更新的 22／24／26 安全版本。套件 `engines` 維持 `>=20`。CI 仍用 Node 24。
- 以 `overrides` 釘死傳遞依賴 `cross-spawn` **7.1.2**（lockfile 原為 7.0.6）。GHSA-ghv9-86vm-4v8m／CVE-2026-137199（危急）：在 Windows 上啟動 batch 檔時的命令注入（7.1.0 已修）。GHSA-m6qr-m48x-3xhh（npm audit 列為高）：雙引號前反斜線造成參數注入（7.1.0 已修）。GHSA-w3gc-668g-rf8f（高）：命令不是單純程式名稱或路徑時的命令注入（7.1.1 已修）。7.1.2 也修復 PATH 上找到的 batch 檔的 `%~dp0`。只影響 Windows 的 `cmd.exe` 跳脫。來自 `execa` 5.1.1（閘道啟動行程）、`eslint` 與 `glob`／`foreground-child`。不採用 `cross-spawn` 8。

### 依賴升級

- 將 package.json 下限對齊 lockfile 已解析版本（與 GCtoAC 1.7.12 一致）：`dotenv` ^16.4.7 → ^16.6.1、`express-rate-limit` ^7.5.0 → ^7.5.1、`helmet` ^8.0.0 → ^8.3.0、`pino` ^9.6.0 → ^9.14.0、`pino-http` ^10.4.0 → ^10.5.0、`@types/express` ^4.17.21 → ^4.17.25。已解析版本不變。
- 傳遞依賴 `cross-spawn` override **7.0.6 → 7.1.2**。其餘直接依賴在 lockfile 已是主版本內的最新版，沒有改動。

### 內部／CI

- 將套件版本升至 1.0.11、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.11。
- 維運文件（英文與中文）於 2026-12-06 再核對 Node 現行版本：22.23.5、24.23.0 與 26.14.0。生產下限維持 ≥22.23.5、≥24.22.3 或 ≥26.13.1。`engines` 與 CI 的 Node 24 不變。
- Admin DOMPurify 3.5.1 測試：核對官方壓縮檔、`admin/src/pages/chat/deps.ts` 與 `admin/src/full/app.js` 的 `USE_PROFILES: { html: true }` 消毒接線，並確認 Admin 不用 `WHOLE_DOCUMENT`、`RETURN_DOM`、`SAFE_FOR_TEMPLATES`、`IN_PLACE`、hook 或 `CUSTOM_ELEMENT_HANDLING`。

### 1.0.10 — 2026-11-29

### 安全

- Admin 內嵌的 DOMPurify 由 **3.4.18** 升到 **3.5.0**（`public/admin/vendor/purify.min.js`，官方 3.5.0 壓縮檔）。3.5.0（2026-11-22）是安全版本；不會再有 3.4.x。GHSA-hrxw-jjj6-2g2j（低）：進一步的 `SAFE_FOR_TEMPLATES` 繞過，嵌套標籤可在消毒輸出再解析時重組模板表達式。同時加固 DOM 輸入的模板繞過、`IN_PLACE` 失敗關閉／hook 情況、自訂元素命名空間檢查，以及 hook 設定隔離。對話 markdown 仍對 marked 產出的**字串** HTML 用 `USE_PROFILES: { html: true }` 消毒 — 不用 `SAFE_FOR_TEMPLATES`、`IN_PLACE`、hook 或 `CUSTOM_ELEMENT_HANDLING`。DOMPurify 4 暫不升級。
- 生產主機應使用 Node ≥22.23.5、≥24.22.3 或 ≥26.13.1。截至 2026-11-29，這些仍是各線上的現行版本（2026-11-11 之後沒有更新的 22／24／26 安全版本）。套件 `engines` 維持 `>=20`。CI 仍用 Node 24。

### 依賴升級

- `typescript-eslint` 8.73.0 → 8.74.0，連同對應的 `@typescript-eslint/*`（`adjacent-overload-signatures` 的 `ignoreAccessors`；解析器在 automatic JSX runtime 下 `jsxPragma` 為 null；外掛修正：no-implied-eval 的 switch discriminant、no-unsafe-enum-assignment、consistent-generic-constructors、no-deprecated 聯合型別屬性、array-type readonly 自動修正）。本倉庫使用 `tseslint.configs.recommended`（非 type-checked）。`no-unsafe-class-instance-assignment` 仍未啟用。不採用 canary 8.74.1-alpha.*。
- lockfile 的 `@types/node` 由 22.20.5 升到 22.20.7（22.x 最新；不跳到 24／26）。其餘直接依賴在 lockfile 已是主版本內的最新版，沒有改動。

### 內部／CI

- 將套件版本升至 1.0.10、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.10。
- 維運文件（英文與中文）於 2026-11-29 再核對 Node 現行版本：仍是 22.23.5、24.22.3 與 26.13.1。生產下限維持 ≥22.23.5、≥24.22.3 或 ≥26.13.1。`engines` 與 CI 的 Node 24 不變。
- 新增 Admin DOMPurify 3.5.0 測試：核對官方壓縮檔、Admin `USE_PROFILES: { html: true }` 消毒接線，並確認 Admin 不用 `SAFE_FOR_TEMPLATES`、`IN_PLACE`、hook 或 `CUSTOM_ELEMENT_HANDLING`。

完整更新日誌：[CHANGELOG.zh.md](./CHANGELOG.zh.md)。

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
