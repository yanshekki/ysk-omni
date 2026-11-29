# YSK Omni

[![CI](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml/badge.svg)](https://github.com/yanshekki/ysk-omni/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/ysk-omni.svg)](https://www.npmjs.com/package/ysk-omni)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org/)

**語言：** [English](./README.md) · 中文

本機 Hugging Face 模型，前面一層 OpenAI 相容 HTTP 閘道。文字：llama-server／vLLM／echo。圖像、語音、轉錄、影片：獨立 worker。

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

### 1.0.9 — 2026-11-22

### 修正

- 佇列 worker 停止時排空進行中的工作，並吞掉 Prisma `$disconnect` 之後的寫入，避免測試 teardown 變成未處理拒絕。共用核心（OTP 登入、Admin、佇列、API 金鑰、DDoS）；GCtoAC 應一併移植。

### 依賴升級

- `typescript-eslint` 8.72.2 → 8.73.0，連同對應的 `@typescript-eslint/*`（`consistent-type-imports` 報告位置收窄；新規則 `no-unsafe-class-instance-assignment`；`typescript-estree` 的 `projectService.EXPERIMENTAL_backend` 供 TypeScript 7.1 使用 — 未啟用）。其餘直接依賴在 lockfile 已是主版本內的最新版，沒有改動。

### 內部／CI

- 將套件版本升至 1.0.9、更新 Admin fixtures，並重建 Admin bundle，讓側欄顯示 v1.0.9。
- 維運文件（英文與中文）於 2026-11-22 再核對 Node 現行版本：仍是 22.23.5、24.22.3 與 26.13.1。生產下限維持 ≥22.23.5、≥24.22.3 或 ≥26.13.1。`engines` 與 CI 的 Node 24 不變。

### 1.0.8 — 2026-11-15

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
