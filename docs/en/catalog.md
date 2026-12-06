# Catalog

Admin **Catalog** and the CLI manage local weights across three tabs: **Local models**, **Curated Packs**, and **Hugging Face Hub**. Pull does **not** start a download until you choose Pull on a row (or `ysk-omni pull`).

## Hardware Fit badges

Every row compares estimated `vramMb` against your host's memory budget (auto-detected from Apple Silicon Unified Memory, `nvidia-smi` CUDA VRAM, or `OMNI_VRAM_MB`) and displays a fit badge: **Fits**, **Tight**, or **Over Budget**.

## Curated Packs & Hub

- **Curated Packs** lists ready-to-pull text, Apple MLX (`mlx-community/*`), embedding (`nomic-embed-text-v1.5`), image, audio, and video packs with quantization selectors.
- **Hugging Face Hub** uses the official Hub REST API (`GET https://huggingface.co/api/models`, Link-header cursors) and modality chips (`text`, `image`, `video`, `tts`, `stt`, `embedding`). Sync caches the top 50 GGUF ids by downloads (metadata only).

## Pull queue

In-progress pulls live in a dedicated dock: percent, bytes, speed, ETA. Switching Admin tabs does not drop the dock. Failed pulls that downloaded nothing are not kept as a red banner.

## Local models

Pulled GGUF, MLX, and media snapshots (whisper, diffusion, T2V) appear under local models. Actions: **Load**, **Unload**, **delete**. You can also pull by Hub path.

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

Load starts `llama-server` for GGUF or `mlx_lm.server` for Apple MLX models; safetensors text ids use `vLLM`; `ollama/*` bridges to a local Ollama server. Diffusion / whisper / T2V are used by the media worker from disk.
