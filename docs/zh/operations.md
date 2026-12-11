# 維運

## 健康

```bash
ysk-omni doctor
ysk-omni status
curl -sS http://127.0.0.1:3850/health
curl -sS http://127.0.0.1:3850/ready
```

`/ready` 檢查 SQLite，以及 `llama-server` 是否在 PATH。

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

小型媒體 worker 是獨立行程。閘道若由 PM2 管理，`ysk-omni media start` 會登記 **ysk-omni-media**。`ysk-omni start` 永不啟動它。`doctor` 會報告是否在聽／是否為我們的 worker／權重是否在本機；worker 未啟動不算 doctor 失敗。

## 反向代理

將 `TRUST_PROXY` 設為跳數（Cloudflare → nginx → 應用＝`2`）。`PROXY_IP_SOURCE` 決定如何讀取用戶 IP，讓封鎖與審計使用真實位址。

## 更新

```bash
ysk-omni update --check
ysk-omni update
```

Admin → 系統狀態 → 套件可對比 npm／GitHub 並一鍵更新（API 會短暫中斷）。

## 連接埠被佔用

`doctor` 會報告 EADDRINUSE。停掉多餘執行器（`ysk-omni stop` 或 PM2 stop），只留一個行程佔用 :3850。
