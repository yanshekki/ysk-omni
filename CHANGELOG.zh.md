# 更新日誌

最新的在最前。由 1.0.0 起的每個版本按類別分組。`README.zh.md` 只顯示最近三個版本。English: [CHANGELOG.md](./CHANGELOG.md)。

條目來自 git 歷史、標籤與 GitHub Release。

## 1.2.2 — 2026-12-27

### 保安

- 截至 2026-12-27 再核對生產 Node 版本：**22.24.0**、**24.24.0** 與 **26.15.1** 仍是現行版本（2026-12-09：CVE-2026-143941／CVE-2026-143942／CVE-2026-143943／CVE-2026-143948 影響 22／24／26；2026-12-17：CVE-2026-143945 僅 26.x 的 `JSON.parse` 記憶體損毀／遠端執行，26.15.1 已修）。套件 `engines` 維持 `>=20`。CI 仍用 Node 24。
- npm audit 仍有 **12** 項（5 中、4 高、3 危急）。沒有可安全採用的主版本內修補：
  - **zod** GHSA-mrhx-c7xc-m3w5（高：過大 constrained collection 記憶體耗盡；4.6.6+ 已修）。直接依賴是 zod 3.x；zod 4 是破壞性主版本。暫不升級。
  - **deepmerge-ts** GHSA-ggr8-5vv4-36mx（高：遞迴物件合併堆疊耗盡；只在 8.x 修）。來自 `prisma@6.19.3` → `@prisma/config`。Prisma 7／8 暫不升級。暫不覆寫。
  - **happy-dom** 危急 VM context 逃逸遠端執行及同批（GHSA-37j7-fg3j-429f 等）。只用於 Admin DOM 測試。修補是 happy-dom 21。暫不升級。
  - **tinypool** 危急原型污染遠端執行（GHSA-5gmw-xhrv-c9v3／GHSA-85c8-ppgw-ccpr）。來自 vitest 3。修補是 vitest 5。暫不升級。
  - **vitest／@vitest/mocker** 中：路徑遍歷與 mock 注入（GHSA-82fw-gwwq-j7x9／GHSA-qxg6-89mg-rqv8）。修補是 vitest 4.1.12／5。暫不升級。
  - **glob** GHSA-3g3m-2fjr-6pw4（中：AbortSignal 取消可繞過）。glob 10.5.0 已是 10.x 最新；修補在 glob 14／15。暫不覆寫。
  - **minimatch** GHSA-g3hv-75wg-m249／GHSA-c859-jr93-m5j4（中）。glob 10 釘 minimatch 9.0.9；改釘 11.x 對該樹是主版本。暫不覆寫。
- 惡意套件檢查：lockfile 沒有 `express-helmet`（GHSA-w7c4-444m-w3r7）或 `dynamoveto`（GHSA-c868-r8q9-g695）。直接依賴是 `helmet` 8.3.1。
- 2026 年 12 月 GitHub Actions／預覽建置竊密活動（`massimotest2028`／`nespresso2020`）針對 `pull_request_target`、`workflow_run` 取出 fork head，以及 Vercel／Netlify 預覽密鑰。本倉庫 CI 是 `push`＋`pull_request`，沒有 registry token。發佈仍只用 OIDC。倉庫沒有 Dockerfile。

### 依賴升級

- `typescript-eslint` 8.76.0 → 8.77.0，連同對應的 `@typescript-eslint/*`（可選規則 `no-unused-destructure-type-properties`／`no-unsafe-operand`；parser 檔案級 JSX pragma 註解；typescript-estree 對作為賦值目標的 instantiation expression 報錯）。本倉庫使用 `tseslint.configs.recommended`（非 type-checked）。不採用 canary 8.77.1-alpha.*。
- 其餘直接依賴在 lockfile 已是主版本內的最新版，沒有改動。

### 內部／CI

- 將套件版本升至 1.2.2、更新 Admin fixtures，並重建 Admin bundle，讓頁尾與選單顯示 v1.2.2。
- 維運文件（英文與中文）於 2026-12-27 再核對 Node 現行版本：22.24.0、24.24.0 與 26.15.1。`engines` 與 CI 的 Node 24 不變。
- 執行環境文件（英文與中文）：llama.cpp 最新穩定版仍是 v1.2.0（2026-12-16；夜間版至 b13726）。vLLM 最新穩定版改為 **0.36.0**（2026-12-25）。Omni 仍用 `vllm serve`；`python -m vllm.entrypoints.openai.api_server` 在 v0.37.0 前仍是已棄用 shim。mlx-lm 仍是 0.32.2。Ollama **v0.40.26**。Omni 啟動旗標、探活與 Ollama `/v1/chat/completions` 轉發不變。
- GitHub Actions 仍用浮動主版本 `actions/checkout@v7`、`actions/setup-node@v7`、`softprops/action-gh-release@v3`（最新 7.0.1／7.2.0／**3.1.1**）。不改成 SHA pin。發佈仍只用 OIDC。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.2.2
比較：https://github.com/yanshekki/ysk-omni/compare/v1.2.1...v1.2.2

## 1.2.1 — 2026-12-21

### 修正

- **Admin 視覺稽核修正（P1＋P2）：** 修正手機版 `.dash-hero` 靠右偏移，並補回手機抽屜的「快速跳轉」文字與語言切換器。修正儀表板環形 KPI 卡改為左右並排並調整次要統計條分格間距。修正 DDoS 深色模式 `.ddos-preset-badge` 對比度，並將淺色 `.badge` 文字色提升至 WCAG AA ≥4.5:1。收斂 API 金鑰 10 欄寬度使 3 顆操作鈕於 `1440px` 完整顯示；修正支援頁 Web3 地址表邊線對齊（`display: table-cell`）；放寬對話紀錄時間欄寬以顯示完整時間；將安全設定改為對稱 3 欄＋滿寬預設模型；淺色模式 `logo.svg` 加上 `#131314` 方底襯托；微調對話工具列第 2 列間距；將 `⌘K` 指令面板的 `Escape` 關閉改掛全域 `window` 監聽。

### 內部／CI

- 將套件版本升至 1.2.1、更新 Admin fixtures，並重建 Admin bundle，讓頁尾與選單顯示 v1.2.1。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.2.1
比較：https://github.com/yanshekki/ysk-omni/compare/v1.2.0...v1.2.1

## 1.2.0 — 2026-12-21

### 新功能

- **ysk.hk 建築風 Obsidian 版面改版：** 將 Admin 管理面板與關閉頁全面改版為與 `ysk.hk` 一致的風格 — 固定頂部 `66px` Mega-Navbar 與 5 欄下拉面板、5 欄 hairline 建築導線、預設 Obsidian 深色（`#131314`／`#1d1d1d`／`#212020`／`#000000`）與 `#e1dfe9` 石灰淺色雙主題、純色 Cobalt `#2563eb` 強調色、`0px` 直角幾何與 `.btn-wipe` 掃色按鈕。關閉頁維持 CSP 相容的外部 `/admin/disabled.css` 與 `/admin/disabled.js`。
- **小型媒體 worker 的 CLI 與 Admin 控制：** `ysk-omni media status|start|stop` 啟動 `scripts/start-tiny-media-worker.sh`（閘道若由 PM2 管理則登記 `ysk-omni-media`）。`ysk-omni start` 仍只開閘道。Admin → 媒體庫顯示是否在聽／是否為我們的 worker／權重，以及啟動／停止。連線被拒回 **503** `worker_not_running`，不是泛用 500。缺少 venv 時印出建立指令（不會自動裝 torch）。其他行程佔用媒體埠只會報衝突，不會被殺掉。永不設定 `TINY_MEDIA_FAKE`。啟動時不下載權重。

### 內部／CI

- 將套件版本升至 1.2.0、更新 Admin fixtures，並重建 Admin bundle，讓頁尾與選單顯示 v1.2.0。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.2.0
比較：https://github.com/yanshekki/ysk-omni/compare/v1.1.5...v1.2.0

## 1.1.5 — 2026-12-20

### 保安

- **Vision SSRF（F-08）：** 十六進位 IPv4-compatible 位址（例如 `::7f00:1`，WHATWG／Node 對 `[::127.0.0.1]` 的正規寫法）會還原成 IPv4，對應 loopback／私網／link-local／metadata 時會擋。展開寫法（`0:0:0:0:0:0:7f00:1`、`0000:0000:0000:0000:0000:0000:7f00:0001`）及其他私網／link-local compatible 編碼（`::c0a8:1`、`::a9fe:a9fe`、`::a00:1`）也會擋。公網 IPv4-compatible（例如 `::808:808`，即 8.8.8.8）仍准。舊式 IPv4-compatible `::/96` 子網會擋，以免 hex 還原漏掉。已在 main 的 `6f04e4b`。
- 使用 Node 26 的生產主機應升到 **26.15.1**（2026-12-17：CVE-2026-143945，危急：僅 26.x 的 `JSON.parse` 記憶體損毀／遠端執行）。22.24.0 與 24.24.0 仍是 22／24 現行版本，不受影響。截至 2026-12-20，這些是各線上的現行版本。套件 `engines` 維持 `>=20`。CI 仍用 Node 24。
- 以 `overrides` 釘死傳遞依賴 `semver` **7.8.5 → 7.8.6**（GHSA-rfgr-cjwv-66j6／CVE-2026-137201，中：range 解析正則 DoS；7.8.6 已修）。來自 eslint／vitest 樹（開發依賴）。Prisma 7／8 暫不升級。傳遞依賴 `deepmerge-ts` 7.1.5（GHSA-ggr8-5vv4-36mx，高：遞迴物件合併堆疊耗盡；只在 8.x 修）不覆寫：修補是主版本，且 Prisma 6.19.3 與 7.10.0 仍釘 7.1.5。

### 依賴升級

- `typescript-eslint` 8.75.0 → 8.76.0，連同對應的 `@typescript-eslint/*`（`strict-boolean-expressions` 的 `allowEnum`；自動註冊 type-rule listener；typescript-estree 實驗性 `tsrs` 後端與 tsgo 的 `runExternalCode` — 未啟用）。本倉庫使用 `tseslint.configs.recommended`（非 type-checked）。不採用 canary 8.76.1-alpha.*。
- 傳遞依賴 `semver` override **7.8.5 → 7.8.6**（見保安）。其餘直接依賴在 lockfile 已是主版本內的最新版，沒有改動。

### 內部／CI

- 將套件版本升至 1.1.5、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.1.5。
- 維運文件（英文與中文）於 2026-12-20 再核對 Node 現行版本：22.24.0、24.24.0 與 26.15.1。26.x 生產下限改為 ≥26.15.1。`engines` 與 CI 的 Node 24 不變。
- 執行環境文件（英文與中文）：llama.cpp 最新穩定版是 v1.2.0（2026-12-16）；vLLM 最新穩定版仍是 0.35.0（不採用 0.36.0rc1）；mlx-lm 0.32.2；Ollama v0.40.25。Omni 啟動旗標、探活與 Ollama `/v1/chat/completions` 轉發不變。
- GitHub Actions 仍用浮動主版本 `actions/checkout@v7`、`actions/setup-node@v7`、`softprops/action-gh-release@v3`（最新 7.0.1／7.2.0／3.1.0）。不改成 SHA pin。發佈仍只用 OIDC。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.5
比較：https://github.com/yanshekki/ysk-omni/compare/v1.1.4...v1.1.5

## 1.1.4 — 2026-12-13

### 修正

- **llama-server Flash Attention 參數：** `OMNI_LLAMA_FLASH_ATTN=1` 改傳 `--flash-attn on`。llama.cpp v1.1.1（及現行夜間版）需要 `on|off|auto`；光傳 `--flash-attn` 會吃掉下一個參數（例如 `--embeddings`）。

### 保安

- **PM2 設定（F-07）：** Admin 表單儲存會保留已存的 `NODE_OPTIONS` 及其他行程注入用環境變數（HTTP 仍然不能設定或清除它們）。已存的絕對日誌路徑會保留；HTTP 不能改設新的絕對路徑。應用名稱、啟動腳本、工作目錄及 Watch 在 HTTP PUT 仍然鎖定，Admin 介面改為唯讀。
- **Vision SSRF（F-08）：** 公網 IPv6 字面量圖片 URL（包括 Node 26 帶方括號的 hostname）不再走 DNS。十六進位 IPv4-mapped 位址（例如 `::ffff:7f00:1`）會當 IPv4 處理，對應 loopback／私網／link-local／metadata 時會擋。
- **模型拉取（F-03）：** 下載仍遵守閒置逾時，並加上 24 小時總時限（`OMNI_PULL_MAX_DURATION_MS`），避免以極慢流量無限佔用。
- **媒體落地（F-09）：** 讀取舊明文媒體檔時會改寫為 AES-256-GCM，以臨時檔再 rename 取代（不會先截斷原檔）。回傳給呼叫端的位元組是已讀入的明文。對話 prompt 本來已加密。媒體與 job 的 `prompt` 欄仍為明文，以便 Admin 搜尋（`contains`）繼續可用。
- **CSP（F-18）：** `style-src-elem` 只准 `'self'`。管理面板關閉頁改由 `/admin/disabled.css` 與 `/admin/disabled.js` 載入（不再用頁內 `<style>`／`<script>`）。Admin 元素 `style=""` 仍需 `style-src-attr 'unsafe-inline'`。
- 生產主機應使用 Node ≥22.24.0、≥24.24.0 或 ≥26.15.0（2026-12-09 安全版本：CVE-2026-143941 HTTP/2 釋放後使用、CVE-2026-143942 TLS 重新協商後仍 `authorized`、CVE-2026-143943 方括號 IPv6 SAN、CVE-2026-143948 PEM 密碼提示，及同批）。截至 2026-12-13，這些仍是各線上的現行版本。套件 `engines` 維持 `>=20`。CI 仍用 Node 24。
- 以 `overrides` 釘死傳遞依賴 `effect` **3.21.0 → 3.22.6**（GHSA-7589-6fvf-x4pw／CVE-2026-121707，高：`Schema.TemplateLiteral` 正則 DoS；3.22.1 已修）。來自 `prisma@6.19.3` → `@prisma/config`。Prisma 7／8 暫不升級。

### 依賴升級

- `typescript-eslint` 8.74.0 → 8.75.0，連同對應的 `@typescript-eslint/*`（`no-unused-vars` 對未用 type alias／interface 的建議；rule-tester 保留 skip；typescript-estree 檔名小寫）。本倉庫使用 `tseslint.configs.recommended`（非 type-checked）。不採用 canary 8.75.1-alpha.*。
- `helmet` 8.3.0 → 8.3.1（8.x 最新）。helmet 9（2026-12-09）暫不升級。
- `tsx` 4.23.15 → 4.23.16。
- lockfile 的 `@types/node` 由 22.20.7 升到 22.20.8（22.x 最新；不跳到 24／26）。
- 傳遞依賴 `qs` override **6.17.1 → 6.17.2**（parse／stringify 修正，包括循環物件合併不再無限遞迴）。
- 傳遞依賴 `effect` override **3.21.0 → 3.22.6**（見保安）。其餘直接依賴在 lockfile 已是主版本內的最新版，沒有改動。

### 內部／CI

- 將套件版本升至 1.1.4、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.1.4。
- 維運文件（英文與中文）於 2026-12-13 再核對 Node 現行版本：22.24.0、24.24.0 與 26.15.0。生產下限改為 ≥22.24.0、≥24.24.0 或 ≥26.15.0。`engines` 與 CI 的 Node 24 不變。
- 執行環境文件（英文與中文）：llama.cpp 最新穩定版仍是 v1.1.1（2026-12-04）；vLLM 0.35.0（2026-12-08）棄用 `python -m vllm.entrypoints.openai.api_server`，預定 v0.37.0 移除。Omni 預設仍用 `vllm serve`。新增單元測試確認傳 `--flash-attn on`，不會吃掉 `--embeddings`。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.4
比較：https://github.com/yanshekki/ysk-omni/compare/v1.1.3...v1.1.4

## 1.1.3 — 2026-12-13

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

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.3
比較：https://github.com/yanshekki/ysk-omni/compare/v1.1.2...v1.1.3

## 1.1.2 — 2026-12-12

### 修正

- **預設 npm 快取不可寫時仍可自我更新：** `ysk-omni update`（CLI 與 Admin 一鍵更新共用 `UpdateService`）不再依賴可寫的預設 npm 快取。若 `~/.npm`（或 `npm_config_cache`）的 `_cacache` 有不可寫路徑（例如 root 擁有的目錄，令 `npm install -g ysk-omni@latest` 以 EEXIST／EACCES 失敗），更新程式會改用資料目錄下的快取（`~/.ysk-omni/npm-cache`，若仍不可寫則用 `os.tmpdir()`）並重試。不會使用 sudo，也不會修理 `~/.npm`。套件安裝失敗時會說明 ysk-omni 沒有更新、略過先前看起來像成功的額外 Prisma migrate，且 Admin 一鍵更新不會重啟閘道。

### 內部／CI

- 將套件版本升至 1.1.2、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.1.2。
- 新增 npm 快取探測、後備路徑、重試與失敗文案的單元測試，以及對不可寫隔離快取執行真實 `npm view ysk-omni` 的檢查。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.2
比較：https://github.com/yanshekki/ysk-omni/compare/v1.1.1...v1.1.2

## 1.1.1 — 2026-12-11

### 修正

- **Admin 深色主題對比與思維鏈捲動：** 頁尾、聚焦輸入框與佇列死信橫幅在 Obsidian 深色下仍可讀（獨立 `--footer-*` 與 `--input-bg-focus` token，不再把 `--text-main` 當背景）。思維鏈面板維持 `overflow-y: auto`／`overscroll-behavior: contain`，串流時黏在最新一行，除非使用者自行往上捲。
- **發佈套件附帶精選目錄 JSON：** `tsc` 會產出 `dist/catalog/curated.json`（value-import，並在 `npm run build` 與 `prepare.cjs` 的 `tsc` 之後執行 `scripts/copy-catalog-json.cjs`）。npm 安裝只有 `dist/`、沒有 `src/` 時，Admin `GET /admin/api/catalog` 不再因 `ENOENT` 回 500。
- **Admin 表格過長文字：** 表格與列表列的長值（對話請求 id、模型 id、JSON 預覽、金鑰、目錄、媒體、稽核、用量）維持單行，以 CSS `text-overflow: ellipsis` 截斷。完整字串放在原生 `title` 提示。對話全文、思維鏈面板與詳情 `.pre` 區塊不截斷。

### 內部／CI

- 將套件版本升至 1.1.1、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.1.1。
- 新增打包測試：若建置或 `npm pack` 缺少 `dist/catalog/curated.json` 即失敗；並新增 Admin 表格省略號與 hover 標題測試。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.1
比較：https://github.com/yanshekki/ysk-omni/compare/v1.1.0...v1.1.1

## 1.1.0 — 2026-12-06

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

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.1.0
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.11...v1.1.0

## 1.0.11 — 2026-12-06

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

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.11
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.10...v1.0.11

## 1.0.10 — 2026-11-29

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

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.10
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.9...v1.0.10

## 1.0.9 — 2026-11-22

### 修正

- 佇列 worker 停止時排空進行中的工作，並吞掉 Prisma `$disconnect` 之後的寫入，避免測試 teardown 變成未處理拒絕。共用核心（OTP 登入、Admin、佇列、API 金鑰、DDoS）；GCtoAC 應一併移植。

### 依賴升級

- `typescript-eslint` 8.72.2 → 8.73.0，連同對應的 `@typescript-eslint/*`（`consistent-type-imports` 報告位置收窄；新規則 `no-unsafe-class-instance-assignment`；`typescript-estree` 的 `projectService.EXPERIMENTAL_backend` 供 TypeScript 7.1 使用 — 未啟用）。其餘直接依賴在 lockfile 已是主版本內的最新版，沒有改動。

### 內部／CI

- 將套件版本升至 1.0.9、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.9。
- 維運文件（英文與中文）於 2026-11-22 再核對 Node 現行版本：仍是 22.23.5、24.22.3 與 26.13.1。生產下限維持 ≥22.23.5、≥24.22.3 或 ≥26.13.1。`engines` 與 CI 的 Node 24 不變。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.9
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.8...v1.0.9

## 1.0.8 — 2026-11-15

### 安全

- 將 `vite` 由 6.4.5 升至 **6.4.6**，修復 GHSA-p4f5-76q4-ffq7（危急）。未跳脫的 `__vite-browser-external`／`__vite-optional-peer-dep` 虛擬模組 ID，在 Vite **開發**伺服器對外開放（`--host`／`server.host`）時可遠端執行程式碼。受影響範圍：Vite `>=4.0.0,<=6.4.5`。生產環境 Admin 是已建置的靜態檔；`dev:admin` 與 lockfile 中的 Vite 已修補。變更日誌：6.4.6（2026-11-09）「fix: escape ids in resolve virtual modules」。
- Admin 內嵌的 DOMPurify 由 **3.4.17** 升到 **3.4.18**（`public/admin/vendor/purify.min.js`，官方 3.4.18 壓縮檔）。3.4.18（2026-11-14）修復 `SAFE_FOR_TEMPLATES` 再解析繞過，以及 hook 把 config 物件交回 `sanitize()` 時允許清單外洩。對話 markdown 仍用 `USE_PROFILES: { html: true }` 消毒。
- 生產主機應使用 Node ≥22.23.5、≥24.22.3 或 ≥26.13.1（2026-11-11 安全版本：CVE-2026-123863、CVE-2026-123864 及同批）。套件 `engines` 維持 `>=20`。CI 仍用 Node 24。

### 依賴升級

- `vite` 6.4.5 → 6.4.6
- `typescript-eslint` 8.72.1 → 8.72.2，連同對應的 `@typescript-eslint/*`（外掛修正：prefer-string-starts-ends-with、no-deprecated 循環別名、no-unnecessary-type-assertion、prefer-nullish-coalescing）
- 傳遞依賴 `qs` 的 override 由 **6.16.2** 改為 **6.17.1**。6.16.2 已不在 GHSA-6pq8-jhm2-2vcw／CVE-2026-110816 與 GHSA-w4cr-vjpx-p82q／CVE-2026-110910 範圍內；6.17.1 是目前 6.x。與 GCtoAC 1.7.9 一致。
- 對齊 package.json 下限 `cors` `^2.8.6` 與 `@types/cors` `^2.8.19`（lockfile 本來已解析到這些版本）。

### 內部／CI

- 將套件版本升至 1.0.8、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.8。
- 快速開始與維運文件（英文與中文）記錄 2026-11-11 的生產 Node 下限。`engines` 與 CI 的 Node 24 不變。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.8
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.7...v1.0.8

## 1.0.7 — 2026-11-08

### 安全

- 用 `overrides` 把傳遞依賴 `qs` 釘在 **6.16.2**（express 與 body-parser 宣告 `~6.16.0`）。lockfile 先前是 6.16.0，落在 GHSA-6pq8-jhm2-2vcw／CVE-2026-110816（中等，`qs.stringify` 配 `arrayFormat: 'comma'` 遇到不可呼叫的自有 `toString` 會拋錯；6.16.1 已修）同 GHSA-w4cr-vjpx-p82q／CVE-2026-110910（低，`allowEmptyArrays` 沒有編碼空陣列的 key；6.16.2 已修）。qs 6.17.1 是 6.x 最新版，同樣沒有已知公告；此釘選與 GCtoAC 一致。
- Admin 內嵌的 DOMPurify 由 **3.2.4** 升到 **3.4.17**（`public/admin/vendor/purify.min.js`）。3.2.4 落在 CVE-2025-15599（3.2.7 已修）同 CVE-2026-0540（3.3.2 已修）範圍內。3.4.17 是目前 npm 上的 3.x，沒有已知公告。對話 markdown 仍用 `USE_PROFILES: { html: true }` 消毒。

### 內部／CI

- 將套件版本升至 1.0.7、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.7。
- 維運文件（英文與中文）於 2026-11-08 再核對 Node 現行版本：仍是 22.23.4、24.22.2 與 26.13.0。生產下限維持 ≥22.23.4、≥24.22.1 或 ≥26.12.1。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.7
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.6...v1.0.7

## 1.0.6 — 2026-11-01

### 安全

- CI（`.github/workflows/ci.yml`）改在 Node 24 上跑測試，不再使用 Node 20。Node 20 已結束支援（最後版本 20.20.2），沒有 CVE-2026-111497（Brotli 越界寫入）的修補。發佈工作流程本來已在 Node 24 上發佈。套件 `engines` 維持 `>=20`。
- 生產主機應使用 Node ≥22.23.4、≥24.22.1 或 ≥26.12.1。截至 2026-11-01，這些線上的現行版本是 22.23.4、24.22.2 與 26.13.0。

### 依賴升級

- `typescript-eslint` 8.72.0 → 8.72.1，連同對應的 `@typescript-eslint/*`。其餘直接依賴在 lockfile 已是主版本內的最新版，沒有改動。

### 內部／CI

- 將套件版本升至 1.0.6、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.6。
- 快速開始、維運與開發文件（英文與中文）記錄 CI 使用 Node 24，以及生產環境的 Node 下限。
- 將 Admin `formatApiError` 的後備錯誤本體標成錯誤物件，讓 `npm run typecheck:admin` 接受 `details.feature`、`details.flag` 與 `details.reason`。執行時期行為不變。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.6
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.5...v1.0.6

## 1.0.5 — 2026-10-25

### 安全

- 將 `multer` 由 1.4.5-lts 升至 2.5.0，修復 CVE-2026-77078（高危 multipart 欄位名拒絕服務）以及 2.x 至 2.5.0 的後續 multipart 修補，包括 CVE-2026-113872。上傳路由仍用 `memoryStorage`。Multer 上限錯誤改回 413／400，不再當 500。
- 以 npm `overrides` 釘選傳遞依賴 `body-parser` 1.20.9（CVE-2026-111181／GHSA-27r3-jxmh-p828），讓 `express.json` 與 `urlencoded` 用上已修補的解析器。
- 將 `vite` 由 6.4.4 升至 6.4.5（GHSA-8g5g-mxqh-grgj）。該公告只影響 Admin Vite **開發**伺服器；生產環境提供已建置的靜態 Admin。
- 生產主機應使用 2026-10-21 Node.js 安全版本（22.23.4、24.22.1、26.12.1，或現行已修補 LTS），以覆蓋 CVE-2026-111497 等執行時期修補。套件 `engines` 維持 `>=20`。

### 依賴升級

- `multer` 1.4.5-lts.2 → 2.5.0
- `@types/multer` 1.4.13 → 2.3.0
- `body-parser` 1.20.8 → 1.20.9（override）
- `vite` 6.4.4 → 6.4.5
- `typescript-eslint` 8.71.1 → 8.72.0

### 內部／CI

- 將套件版本升至 1.0.5、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.5。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.5
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.4...v1.0.5

## 1.0.4 — 2026-10-11

### 安全

- `express` 4.22.3 更新 `path-to-regexp`，修復 CVE-2026-4867。
- `prisma`／`@prisma/client` 6.19.3 更新 `effect` 依賴，修復安全漏洞。

### 依賴升級

- `pino-pretty` 13.1.3 → 13.2.0
- `tsx` 4.23.1 → 4.23.15
- `vite` 6.4.3 → 6.4.4
- `typescript-eslint` 8.64.0 → 8.71.1
- `prisma` 6.5.0 → 6.19.3
- `@prisma/client` 6.5.0 → 6.19.3
- `express` 4.22.2 → 4.22.3
- `@types/node` 22.20.1 → 22.20.5

### 內部／CI

- 將套件版本升至 1.0.4、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.4。
- Prisma CLI 版本釘選與 `prisma`／`@prisma/client` 6.19.3 同步。
- 在 `typescript-eslint` 升級後通過 lint（case 區塊作用域、多餘自我賦值、generator `yield`、Admin ESLint glob）。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.4
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.3...v1.0.4

## 1.0.3 — 2026-10-05

### 安全

- 由 GitHub Actions 以 npm Trusted Publishing（OIDC）發佈 `ysk-omni`，並附上 provenance 來源證明。發佈工作流程不使用 npm token。

### 內部／CI

- `.github/workflows/release.yml` 在版本標籤上執行測試；若套件庫尚未有該版本才發佈，然後以 `npm view ysk-omni@<version>` 核對，並建立一個 GitHub Release。
- `README.md` 與 `README-ZH.md` 只列出最近三個版本，並按類別分組。`CHANGELOG.md` 與 `CHANGELOG.zh.md` 保留由 1.0.0 起的每個版本。
- 開發文件記錄這條更新日誌規則。
- CI 與發佈工作流程改用在 Node 24 上執行的 GitHub Actions（`actions/checkout@v7`、`actions/setup-node@v7`、`softprops/action-gh-release@v3`）。發佈工作使用 Node 24。

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.3

## 1.0.2 — 2026-09-28

### 改進

- 完成其餘 Admin 字串的八種語言翻譯（`683a52f`）
- 將 Admin 字串 600–799 譯成八種語言（`8f77c6e`）
- 將 Admin 字串 400–599 譯成八種語言（`03c1bc3`）
- 將 Admin 字串 200–399 譯成八種語言（`dfebb9e`）
- 將首 200 條 Admin 字串譯成八種語言（`e891f6d`）

### 內部／CI

- 將套件版本升至 1.0.2、更新測試 fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.2（`03b3b1b`）

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.2
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.1...v1.0.2

## 1.0.1 — 2026-09-27

### 新功能

- 在 Admin 登出按鈕上方顯示應用程式版本（`29f4a34`）
- 將 Admin 語言選擇器改為自訂下拉選單（`c322086`）
- Admin 語言選擇器支援 11 個語系，以及繁體中文與簡體中文（`7d10af6`）
- 新增 Admin 商業合作頁（`9688907`）

### 修正

- 在 Node 測試略過 documentElement，並發佈 1.0.1（`7eef3f9`）

### 內部／CI

- 在 tsc 前清掉 dist，避免把過期建置產物打包進去（`e127ae9`）

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.1
比較：https://github.com/yanshekki/ysk-omni/compare/v1.0.0...v1.0.1

## 1.0.0 — 2026-09-24

列出的提交由 `ee0ffa8` 至標籤 `v1.0.0`。更早的提交是該匯入提交所記錄的沿革，不另行列作 1.0.0 的變更。

### 新功能

- `GET /v1/models` 列出該 API 金鑰可用的模型（`5109fd9`）
- API 金鑰可限制為允許的模型清單（`4f7c252`）
- 對話操場可產生圖像、影片、語音與轉錄（`b553f7c`）
- Zeroscope 改為真正的文字轉影片，不再輸出靜態畫面（`0449ec4`）
- 輸出格式選擇器，以及更強的本機媒體權重（`784ce4d`）
- 可拉取 Whisper 與擴散模型的 Hub 權重（`2e00254`）
- 媒體庫工作室加入語音與轉錄模式（`869db34`）
- 小型 OpenAI 媒體 worker，以及即時模態測試（`72c460d`）
- 可在 Admin 與 CLI 解除安裝執行環境（`eda5122`）
- 一鍵以 brew、pip、winget、Docker 安裝執行環境（`202807e`）
- Admin 執行環境頁提供各作業系統的安裝指令（`cb7979a`）
- 目錄下載佇列顯示百分比、速度與預計剩餘時間（`4dbd96f`）
- Hub 目錄列顯示估計磁碟 MB 與 VRAM（`ad0dab2`）
- 目錄只顯示可執行的 Hub 項目，可刪除本機模型、按路徑拉取，並提供 CLI（`408f958`）
- 將 Hub 前 50 個 GGUF id 同步到目錄，而不下載檔案（`06ce4c4`）
- 在 Admin 目錄搜尋 Hugging Face Hub（`0b6bf90`）
- Admin 目錄版面改為與 KPI 及分頁頁面一致（`175f530`）
- 附帶一個 OpenAI 形狀的示範媒體 worker（`18fb831`）
- llama GPU 層數環境變數，以及 vLLM 以 python -m 啟動的後備方式（`7012f7b`）
- 影片工作的測試檔改為可播放的 ffmpeg H.264 mp4（`9103d74`）
- STT 檔案代理、ftyp 影片測試檔，doctor 讀取 engines.json（`1a57d0e`）
- 持久執行 vLLM，並代理 OpenAI 聊天（`f98b23c`）
- 保持 llama-server 載入，並代理串流聊天（`d5978e2`）
- 已拉取的 GGUF 聊天經 llama-server 代理（`695602b`）
- 影片工作開始時獨佔並卸載 VRAM（`bd32fa1`）
- 生產環境 boot.js SPA 包含 Admin 目錄（`6bd027c`）
- 預設啟用圖像、音訊與影片 API（`e422594`）
- Admin 目錄、VRAM LRU 排程，以及 doctor 的 VRAM 檢查（`9b13112`）
- 影片工作進入佇列，並以測試檔位元組完成（`50ac51c`）
- 未設定 OMNI worker URL 時，圖像與音訊 API 回傳 501（`6fc3114`）
- echo 聊天引擎，以及 OpenAI 模型拉取路由（`7af0b6c`）
- 精選目錄、Hub 用戶端與模型 CLI（`2954ad2`）
- 本機模型 registry.json 可新增或更新（`56caf16`）
- 解析 Hugging Face 規格並選擇 GGUF 量化（`2c6b871`）
- 不再啟動舊有 CLI，改為回傳 engine_unconfigured（`a7d4dbf`）

### 改進

- 清除閘道內的舊有產品識別字（`bd2b5a2`）

### 修正

- 刪除 Hub 快照目錄，並讓 Ubuntu CI 不再受阻（`4bf5468`）
- 移除系統軟體與產品文案中的舊有字句（`2051ab8`）
- Admin 文案改為香港書面語，並對齊英文（`7d5bbd0`）
- 移除 Admin 介面中的舊有產品文案（`ee68f53`）
- 將 Zeroscope 的 Hub 拉取分類為影片而非圖像（`7759499`）
- 已有 unet/ 時略過 SDXL 根目錄的權重傾印（`2a94467`）
- Piper 小型語音改用 lessac-low 的 Hub 路徑（`c550c2c`）
- Admin 首頁加上快取清除，讓執行環境導覽能載入（`d14015b`）
- 目錄 Hub 分頁與其他頁面一致，並保持捲動位置（`63580ad`）
- Pull 沒有下載內容時隱藏目錄佇列（`2337290`）
- 切換分頁時保留目錄 Pull 進度（`016223e`）
- 只保留確實有 GGUF 檔的本機模型（`a5521ab`）
- 目錄 Pull 進度改以進度條顯示，不再顯示原始位元組（`6cc143e`）
- Hub 大小與 VRAM 以單一單位顯示（`7810019`）
- 目錄 Hub 搜尋與按路徑 Pull 分成兩條工具列（`76f64c5`）
- Hub Link 標頭型別為 string | string[]（`d821975`）
- 操場聊天預設模型改為已載入的 GGUF（`1bc24ba`）
- 佇列中的 llama 聊天串流略過第二次 SSE 初始化（`8202326`）
- 共用 omniHome()，並把佇列中的聊天代理到 llama-server（`f76c493`）
- Admin 操場預設改為 echo，不再使用舊有預設模型（`8903394`）
- 為已拉取的 GGUF 計算雜湊，並在模型 registry 中略過失敗的 Hub 下載（`5ead97f`）
- 分別編碼 Hugging Face 的組織與儲存庫（`5bb8749`）
- 改名為 ysk-omni 後使用有效識別字（`b1ad035`）

### 內部／CI

- 發佈 1.0.0，並加入 CI 與 npm 發佈工作流程（`c84c8ee`）
- 重寫手冊、完整 CLI 參考與 agent skills（`5cd6cd7`）
- 從中文 README 環境變數表移除過期的二進位路徑（`a2abbe6`）
- 移除過期的計劃檔（`d37326a`）
- 嚴謹的即時 SDXL、whisper-large、Piper-high 與真正影片測試（`3d4272c`）
- Admin 使用香港書面語，並對齊英文（`6393f22`）
- 標出剩餘的 CLI 表面，並將預設模型設為 echo（`a880874`）
- 補充 Comfy 的 OpenAI 相容說明與 PM2 啟動，並移除過期的 CLI 產品文案（`0424b0e`）
- 將專案識別改為 YSK Omni（`cfd0541`）
- 匯入先前的閘道作為 YSK Omni 的沿革（`ee0ffa8`）

GitHub Release：https://github.com/yanshekki/ysk-omni/releases/tag/v1.0.0
提交：https://github.com/yanshekki/ysk-omni/commits/v1.0.0
