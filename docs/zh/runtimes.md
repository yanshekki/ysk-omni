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
