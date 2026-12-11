# 架構

```text
用戶端（OpenAI / Anthropic SDK / Cursor / Open WebUI / curl）
        │  Authorization: Bearer omni_live_…
        ▼
   Express 閘道 :3850
   · 認證 · 限流 · safe/agent · 佇列 · 硬體探測 · Admin 2.0
        │
        ├─ GGUF 文字與嵌入   → llama-server（OMNI_LLAMA_SERVER / PATH）
        ├─ Apple Silicon     → mlx_lm.server（OMNI_MLX_SERVER / PATH）
        ├─ safetensors       → vLLM
        ├─ Ollama 橋接       → ollama/*（OMNI_OLLAMA_URL，預設 :11434）
        ├─ echo              → 內建協議與向量嵌入測試模型
        ├─ 圖像              → OMNI_IMAGE_URL
        ├─ TTS / STT         → OMNI_TTS_URL / OMNI_STT_URL
        └─ 影片              → OMNI_VIDEO_URL（或短 H.264 樣本）
```

## 行程

| 行程 | 職責 |
|------|------|
| `ysk-omni start` | 閘道、Admin SPA、SQLite、硬體記憶體探測、目錄、金鑰政策 |
| `llama-server` | **Load** 後持久 GGUF 對話與 `/v1/embeddings` |
| `mlx_lm.server` | Apple Silicon 原生 Metal 對話與嵌入（`mlx` runtime） |
| vLLM / Ollama | safetensors 對話（`vLLM`）或本機 Ollama 橋接（`ollama/*`） |
| 媒體 worker（`ysk-omni media start`） | OpenAI 形狀的 `/v1/images/generations`、`/v1/videos`、`/v1/audio/*`，綁 127.0.0.1:3870。不會由 `ysk-omni start` 啟動。 |

閘道不會啟動外部編程 CLI。文字與嵌入推論由 `llama-server`、`mlx_lm.server`、`vLLM`、`Ollama` 或 `echo` 執行。

## 硬體探測與 VRAM 預算

未設定 `OMNI_VRAM_MB` 時，`hardwareService` 會自動偵測 Apple Silicon 統一記憶體（`sysctl`）、NVIDIA CUDA 顯存（`nvidia-smi`）或主機記憶體，計算安全的預設算力預算。

## 資料

預設主目錄：`~/.ysk-omni`。

| 路徑 | 內容 |
|------|------|
| `data/gateway.db` | 金鑰、對話、佇列、審計（Prisma / SQLite） |
| `models/` | 已拉取權重（GGUF 與 Hub 快照） |
| `.env` | `ENCRYPTION_KEY`、`PORT`、worker 網址 |
| `logs/` | 閘道與 PM2 日誌 |

對話內容以 AES-256-GCM 加密儲存。

## Admin 2.0

Vite SPA 位於 `/admin/`，生產包為 `public/admin/boot.js`。具備持久無閃爍導航殼層、淺色／Obsidian 深色／跟隨系統主題、離線優先字體排版、`⌘K` 全局指令面板、頂部即時算力狀態列及 11 種語言介面。登入用一次性碼，不在瀏覽器保存 live 金鑰。
