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

套件 `engines` 為 Node.js 20 或以上。Node 20 已結束支援（最後版本 20.20.2），沒有 Brotli 越界寫入（CVE-2026-111497）或 2026-11-11 執行時期問題的修補。生產主機至少應使用 **22.23.5**、**24.22.3** 或 **26.13.1**（2026-11-11 安全版本：CVE-2026-123863、CVE-2026-123864 及同批）。截至 2026-12-06，各線上的現行版本是 22.23.5、24.23.0 與 26.14.0。24.23.0 與 26.14.0（2026-11-30）是 LTS 功能版本，不是安全版本。2026-11-11 之後沒有更新的 22／24／26 安全版本。

GitHub Actions CI（`.github/workflows/ci.yml`）在 Node 24 上執行測試。發佈工作流程同樣在 Node 24 上發佈。

## 行程管理

```bash
ysk-omni start --pm2
ysk-omni restart --pm2
ysk-omni logs -n 80
ysk-omni logs clear
```

Admin → PM2 可檢視同一行程（`ysk-omni`）。在該頁改連接埠會重寫設定並重啟。

## 反向代理

將 `TRUST_PROXY` 設為跳數（Cloudflare → nginx → 應用＝`2`）。`PROXY_IP_SOURCE` 決定如何讀取用戶 IP，讓封鎖與審計使用真實位址。

## 更新

```bash
ysk-omni update --check
ysk-omni update
```

Admin → 系統狀態 → 套件可對比 npm／GitHub 並一鍵更新（API 會短暫中斷）。HTTP 更新預設仍然開啟（`OMNI_HTTP_UPDATE=true`）；設 `false` 則只准 CLI。失敗時不再把命令 log 放進 JSON。若預設 npm 快取（`~/.npm`）有權限問題（root 擁有的 `_cacache`、EEXIST／EACCES），更新會改用資料目錄下可寫的快取，不會用 sudo，也不會修理 `~/.npm`。安裝失敗時不會重啟閘道。

Admin → PM2 仍可管理 **ysk-omni**（重啟、實例、記憶體、連接埠、安全額外環境變數）。HTTP 不能改 `script`／`cwd`／`name`，並會剔除 `NODE_OPTIONS`／`LD_PRELOAD`／密鑰類變數。

## 連接埠被佔用

`doctor` 會報告 EADDRINUSE。停掉多餘執行器（`ysk-omni stop` 或 PM2 stop），只留一個行程佔用 :3850。
