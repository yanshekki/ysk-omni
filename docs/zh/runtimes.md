# 執行環境

Admin **執行環境**按**主機作業系統**（macOS、Linux、Windows）列出推論工具：已安裝、缺失、如何安裝。

## 一鍵安裝

有允許方案的卡片有 **安裝**。閘道會依本機 OS 執行 Homebrew、pip、winget 或 Docker。

**解除安裝**會先確認，再依方案還原。

```bash
ysk-omni runtimes
ysk-omni runtimes install llamacpp
ysk-omni runtimes install mlx
ysk-omni runtimes install ffmpeg
ysk-omni runtimes uninstall llamacpp
```

Runtime id 包括 `llamacpp`、`mlx`、`vllm`、`ollama`、`ffmpeg`、`whisper`、`kokoro` 與 `comfy`。

目錄 **Load** 與 `/v1/chat/completions` 直接支援 `llamacpp`（`llama-server`）、`mlx`（Apple Silicon 上的 `mlx_lm.server`）、`vllm` 與 `ollama`（`ollama/*` 橋接）。若 `doctor` 報告缺少引擎二進位，請先在此安裝。

## 上游版本（2026-12-13）

- **llama.cpp** 最新穩定版仍是 **v1.1.1**（2026-12-04）。夜間版繼續（例如 2026-12-11 的 b13171），沒有更新的穩定版。Omni 仍以 `-m`、`--host 127.0.0.1`、`--port`、`--n-gpu-layers`、可選 `--ctx-size`／`--embeddings` 啟動 `llama-server`，並以 `GET /health` 探活。對話與向量嵌入走 `/v1/chat/completions` 與 `/v1/embeddings`。`OMNI_LLAMA_FLASH_ATTN=1` 會傳 `--flash-attn on`，因為 v1.1.1 需要 `on|off|auto`。
- **vLLM** **0.35.0**（2026-12-08；先前記錄為 0.34.0）。Omni 仍用 `vllm serve <hf-id> --host 127.0.0.1 --port <n>`，並等 `GET /v1/models`。`python -m vllm.entrypoints.openai.api_server` 已棄用，預定 v0.37.0 移除；`OMNI_VLLM_MODULE=1` 在此之前仍可用。0.35.0 不需要改 Omni 旗標或探活。
