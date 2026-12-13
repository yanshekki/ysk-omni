# YSK Omni

本機 Hugging Face 模型，前面一層 OpenAI 及 Anthropic 相容 HTTP 閘道。文字與向量嵌入：llama-server／Apple MLX／vLLM／Ollama／echo。圖像、語音、轉錄、影片：獨立 worker。

Language: [English](README.md) · 中文

| | |
|---|---|
| **公司** | [YSK Limited](https://ysk.hk/) |
| **網站** | [https://ysk.hk/](https://ysk.hk/) |
| **產品** | [https://ysk.hk/products/ysk-omni](https://ysk.hk/products/ysk-omni) |
| **聯絡** | [email@ysk.hk](mailto:email@ysk.hk) |
| **版本** | 1.1.3 |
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

### 未發布

### 保安

- **PM2 設定（F-07）：** Admin 表單儲存會保留已存的 `NODE_OPTIONS` 及其他行程注入用環境變數（HTTP 仍然不能設定或清除它們）。已存的絕對日誌路徑會保留；HTTP 不能改設新的絕對路徑。應用名稱、啟動腳本、工作目錄及 Watch 在 HTTP PUT 仍然鎖定，Admin 介面改為唯讀。
- **Vision SSRF（F-08）：** 公網 IPv6 字面量圖片 URL（包括 Node 26 帶方括號的 hostname）不再走 DNS。十六進位 IPv4-mapped 位址（例如 `::ffff:7f00:1`）會當 IPv4 處理，對應 loopback／私網／link-local／metadata 時會擋。
- **模型拉取（F-03）：** 下載仍遵守閒置逾時，並加上 24 小時總時限（`OMNI_PULL_MAX_DURATION_MS`），避免以極慢流量無限佔用。
- **媒體落地（F-09）：** 讀取舊明文媒體檔時會改寫為 AES-256-GCM，以臨時檔再 rename 取代（不會先截斷原檔）。回傳給呼叫端的位元組是已讀入的明文。對話 prompt 本來已加密。媒體與 job 的 `prompt` 欄仍為明文，以便 Admin 搜尋（`contains`）繼續可用。
- **CSP（F-18）：** `style-src-elem` 只准 `'self'`。管理面板關閉頁改由 `/admin/disabled.css` 與 `/admin/disabled.js` 載入（不再用頁內 `<style>`／`<script>`）。Admin 元素 `style=""` 仍需 `style-src-attr 'unsafe-inline'`。

### 1.1.3 — 2026-12-13

### 保安

- **模型拉取（F-01／F-03／F-04／F-17）：** 預設仍准 client 金鑰使用 `POST /v1/models/pull`。拉取會寫審計、遵守非空 `allowedModels`、非 GGUF 單檔 8 GiB（`OMNI_PULL_MAX_BYTES`）、GGUF 128 GiB（`OMNI_PULL_MAX_GGUF_BYTES`，32B／70B 單檔仍可拉）、逾時中止、跨站 redirect 剝走 `HF_TOKEN`、拒絕 `..` 路徑。設 `OMNI_CLIENT_MODEL_PULL=false` 則需 admin 金鑰。
- **引擎自動載入（F-02）：** 對話／向量嵌入仍會為已登錄模型自動載入（`OMNI_AUTO_LOAD_ENGINE=true`）。設 `false` 則需先由 Admin 載入；已載入引擎照常服務。
- **監聽／Admin 面板（F-05）：** 預設 `HOST=0.0.0.0` 與 `ADMIN_PANEL_ENABLED=true` 不變。綁定全部介面時會警告：前面加 TLS 反向代理，唔好把 TCP 3850 直接公開。
- **HTTP 更新（F-06）：** Admin 一鍵更新預設仍然可用。失敗時不再把命令 log 回 JSON。`OMNI_HTTP_UPDATE=false` 則只准 CLI。
- **PM2 設定（F-07）：** HTTP PUT 仍可管理 `ysk-omni`（實例、記憶體、重啟、安全 `env_extra`）。HTTP 唔能把 `script`／`cwd`／`name`／`watch` 改成新值；已存檔的身份欄位喺讀取同儲存都會保留。HTTP 輸入會剔除 `NODE_OPTIONS`／`LD_PRELOAD`／密鑰類環境變數。
- **Vision SSRF（F-08）：** 遠端圖片改為釘死已解析的公網 IP，並擋 NAT64、6to4、ULA 等 IPv6 前綴。
- **媒體落地（F-09）：** 新媒體以 AES-256-GCM 與 `0600` 寫入；既有明文檔仍可讀。
- **Admin session（F-10）：** TTL 維持 12 小時，token 仍在 `sessionStorage`。IP 不一致會審計；可選 `OMNI_ADMIN_SESSION_BIND_IP=true` 拒絕。
- **認證 CPU（F-11）：** API 金鑰與 OTP 的 scrypt 改非阻塞並限制並行。OTP 登入另有專用限流。
- **Kokoro 安裝（F-12）：** Docker 只綁 `127.0.0.1:8880:8880`。
- **文件（F-13）：** Client 金鑰維持擁有者隔離。Admin 金鑰在 `/v1` 仍可讀任何文件（會審計）。`OMNI_V1_ADMIN_OWNER_SCOPE=true` 則連 admin 金鑰都只准自己的文件。唔好把 admin 金鑰發給應用。
- **共用目錄（F-14）：** 空 `allowedModels` 仍等於全部模型。`OMNI_REQUIRE_CLIENT_ALLOWLIST=true` 要求新建 client 金鑰必須填清單。
- **Admin system（F-15）：** `GET /admin/api/system` 不再回絕對 `storageDir`。
- **`/ready`（F-16）：** 未認證探活只回 `status` 與 `timestamp`（200／503）。
- **CSP（F-18）：** 移除 Google Fonts。Admin 元素樣式仍需要 `'unsafe-inline'`。

### 內部／CI

- 將套件版本升至 1.1.3、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.1.3。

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
