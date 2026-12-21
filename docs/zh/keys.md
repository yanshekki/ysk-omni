# API 金鑰

金鑰格式為 `omni_live_…`。在 Admin 或 CLI 建立。密鑰只顯示一次（Admin 建立後會自動複製，並提供 **接入指南（SDK）** 彈窗，一鍵複製 cURL、TypeScript SDK、Python SDK、Anthropic API 與 Cursor／Open WebUI 設定片段）。

## 角色與模式

| 欄位 | 值 |
|------|------|
| 角色 | `admin` · `client` |
| 模式 | `safe`（對外）· `agent`（完整媒體與工具） |
| 速率 | 每分鐘請求數 |
| IP 白名單 | 每行一個 IP 或 CIDR。留空＝不限制 IP |
| 可用模型 | 多選 + 額外 id。留空＝全部模型 |

Admin OTP 工作階段對模型沒有限制（空白清單）。

## 可用模型清單

以 JSON 存在金鑰上。完整 id 比對（`echo`、`piper/lessac-high`、`org/repo:Q4_K_M`）。

- 空白清單：不限制（共用目錄——租戶 A 拉取後，租戶 B 預設也見得到，除非你設清單）
- 非空：對話、向量嵌入、圖像、影片、語音、轉錄、`POST /v1/models/pull`、`GET /v1/models` 只准清單內 id
- 不在清單 → **403** `model_not_allowed`
- 可選：`OMNI_REQUIRE_CLIENT_ALLOWLIST=true` 要求**新建** client 金鑰必須填清單

唔好把 **admin** API 金鑰發給應用。Admin 金鑰在 `/v1` 仍可讀任何文件（會審計）。設 `OMNI_V1_ADMIN_OWNER_SCOPE=true` 則只准自己的文件。跨租戶列表仍在 `/admin/api/documents`。

```bash
ysk-omni key create -n app -r client -m safe --models echo,piper/lessac-high
ysk-omni key update <id> --models echo
```

用戶以 `GET /v1/models` 查詢可用清單。
