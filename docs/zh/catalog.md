# 目錄

Admin **目錄**與 CLI 透過三個分頁管理本機權重：**本機模型**、**精選推薦包**與 **Hugging Face Hub**。Pull **不會**在你按該列的 Pull（或執行 `ysk-omni pull`）之前開始下載。

## 硬體適配燈號

每一列會將模型的預估 `vramMb` 與主機算力預算（自動偵測 Apple Silicon 統一記憶體、`nvidia-smi` CUDA 顯存或 `OMNI_VRAM_MB`）比對，標示 **流暢運行**、**記憶體緊湊** 或 **超出預算**。

## 精選推薦包與 Hub

- **精選推薦包**列出可一鍵拉取的文字、Apple MLX（`mlx-community/*`）、向量嵌入（`nomic-embed-text-v1.5`）、圖像、語音與影片套件，並提供量化選單。
- **Hugging Face Hub** 分頁使用官方 Hub REST API（`GET https://huggingface.co/api/models`，Link 標頭游標）及模態篩選（`text`、`image`、`video`、`tts`、`stt`、`embedding`）。同步會快取下載量最高的 50 個 GGUF id（只寫中繼資料）。

## 下載佇列

進行中的拉取在專用區塊：百分比、容量、速度、預計完成時間。轉到其他 Admin 分頁不會丟失該區塊。沒有下載任何檔案的失敗拉取不會留下紅字橫幅。

## 本機模型

已拉取的 GGUF、MLX 與快照（whisper、diffusion、T2V）列於本機模型。動作：**Load**、**Unload**、**刪除**。亦可輸入 Hub 路徑拉取。

```bash
ysk-omni catalog --modality image
ysk-omni catalog search sdxl --modality image
ysk-omni catalog sync
ysk-omni pull org/repo:Q4_K_M
ysk-omni models
ysk-omni load <id>
ysk-omni unload <id>
ysk-omni rm <id>
```

Load 會為 GGUF 啟動 `llama-server`，為 Apple MLX 模型啟動 `mlx_lm.server`；safetensors 文字 id 使用 `vLLM`；`ollama/*` 橋接至本機 Ollama。diffusion／whisper／T2V 由媒體 worker 從磁碟使用。
