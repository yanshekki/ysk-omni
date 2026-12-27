# 維運

## 健康

```bash
ysk-omni doctor
ysk-omni status
curl -sS http://127.0.0.1:3850/health
curl -sS http://127.0.0.1:3850/ready
```

`/ready` 只回 **200** 或 **503**，正文為 `{ status, timestamp }`（不列出依賴名稱）。就緒條件是 SQLite。`/health` 仍是 `{ status: "ok" }`。

預設仍綁 `HOST=0.0.0.0`，LAN 安裝可繼續用。唔好在沒有 TLS 反向代理時把 TCP **3850** 公開到互聯網。只聽本機：`HOST=127.0.0.1`。綁定全部介面時啟動會打警告。

## Node.js 執行時期

套件 `engines` 為 Node.js 20 或以上。Node 20 已結束支援（最後版本 20.20.2），沒有 Brotli 越界寫入（CVE-2026-111497）或之後執行時期問題的修補。生產主機至少應使用 **22.24.0**、**24.24.0** 或 **26.15.1**。22.24.0 與 24.24.0 是 2026-12-09 安全版本（CVE-2026-143941、CVE-2026-143942、CVE-2026-143943、CVE-2026-143948 及同批）。Node **26.15.1**（2026-12-17）是 26.15.0 之上的安全更新，修補 CVE-2026-143945（僅 26.x 的 `JSON.parse` 記憶體損毀／遠端執行；22 與 24 不受影響）。截至 2026-12-27，這些仍是各線上的現行版本。

GitHub Actions CI（`.github/workflows/ci.yml`）在 Node 24 上執行測試。發佈工作流程同樣在 Node 24 上發佈。

## 行程管理

```bash
ysk-omni start --pm2
ysk-omni restart --pm2
ysk-omni logs -n 80
ysk-omni logs clear
```

Admin → PM2 可檢視同一行程（`ysk-omni`）。在該頁改連接埠會重寫設定並重啟。

小型媒體 worker 是獨立行程。閘道若由 PM2 管理，`ysk-omni media start` 會登記 **ysk-omni-media**。`ysk-omni start` 永不啟動它。`doctor` 會報告是否在聽／是否為我們的 worker／權重是否在本機；worker 未啟動不算 doctor 失敗。

## 反向代理

將 `TRUST_PROXY` 設為跳數（Cloudflare → nginx → 應用＝`2`）。`PROXY_IP_SOURCE` 決定如何讀取用戶 IP，讓封鎖與審計使用真實位址。

## 更新

```bash
ysk-omni update --check
ysk-omni update
```

Admin → 系統狀態 → 套件可對比 npm／GitHub 並一鍵更新（API 會短暫中斷）。HTTP 更新預設仍然開啟（`OMNI_HTTP_UPDATE=true`）；設 `false` 則只准 CLI。失敗時不再把命令 log 放進 JSON。若預設 npm 快取（`~/.npm`）有權限問題（root 擁有的 `_cacache`、EEXIST／EACCES），更新會改用資料目錄下可寫的快取，不會用 sudo，也不會修理 `~/.npm`。安裝失敗時不會重啟閘道。

Admin → PM2 仍可管理 **ysk-omni**（重啟、實例、記憶體、連接埠、安全額外環境變數）。HTTP 不能改 `script`／`cwd`／`name`／`watch`。HTTP 不能設定或清除 `NODE_OPTIONS`／`LD_PRELOAD`／密鑰類變數；已存的值會保留。已存的絕對日誌路徑會保留；HTTP 不能改設新的絕對路徑。

## 連接埠被佔用

`doctor` 會報告 EADDRINUSE。停掉多餘執行器（`ysk-omni stop` 或 PM2 stop），只留一個行程佔用 :3850。
