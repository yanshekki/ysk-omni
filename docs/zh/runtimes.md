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

## 上游版本（2026-12-27）

- **llama.cpp** 最新穩定版仍是 **v1.2.0**（2026-12-16；先前為 v1.1.1）。夜間版繼續（例如 2026-12-27 的 b13726）。Omni 仍以 `-m`、`--host 127.0.0.1`、`--port`、`--n-gpu-layers`、可選 `--ctx-size`／`--embeddings` 啟動 `llama-server`，並以 `GET /health` 探活。對話與向量嵌入走 `/v1/chat/completions` 與 `/v1/embeddings`。`OMNI_LLAMA_FLASH_ATTN=1` 仍傳 `--flash-attn on`（v1.1.1 起需要 `on|off|auto`）。v1.2.0 新增可選 service mode（`--service-sock`／`llama service`），並拒絕 RANK pooling 的 `/embeddings`；Omni 兩者都不用。不需要改 Omni 旗標或探活。
- **vLLM** 最新穩定版是 **0.36.0**（2026-12-25；先前為 0.35.0／0.36.0rc1）。Omni 仍用 `vllm serve <hf-id> --host 127.0.0.1 --port <n>`，並等 `GET /v1/models`。`python -m vllm.entrypoints.openai.api_server` 在 0.36.0 仍是已棄用 shim，預定 v0.37.0 移除；`OMNI_VLLM_MODULE=1` 在此之前仍可用。0.36.0 的破壞性變更（移除 gRPC Render、Humming 取代 `gptq_gemm`／`ExllamaLinearKernel`、無法到達的媒體 URL 回 HTTP 422）不影響 Omni 的啟動參數或 `/v1/models` 探活。不需要改 Omni 旗標或探活。
- **mlx-lm** 最新發佈仍是 **0.32.2**（2026-10-16；GitHub 與 PyPI）。Omni 仍以 `mlx_lm.server --model <id> --host 127.0.0.1 --port <n>` 啟動，並等 `GET /v1/models`。實驗性 `mlx_lm.server_v2` 在 mlx-lm main，尚未發佈；Omni 不改用它。
- **Ollama** 最新是 **v0.40.26**（2026-12-24）。Omni 仍以 `GET /api/tags` 列模型，對話轉發 `POST /v1/chat/completions`（預設 `http://127.0.0.1:11434`）。v0.40.26 令先前 tool call 參數為空時 `/v1/chat/completions` 不再報錯。不需要改 Omni 旗標、網址或 payload。
