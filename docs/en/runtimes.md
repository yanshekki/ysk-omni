# Runtimes

Admin **Runtimes** lists inference tools by **host OS** (macOS, Linux, Windows): installed, missing, how to install.

## One-click install

Each card with an allowlisted plan has **Install**. The gateway runs Homebrew, pip, winget, or Docker as appropriate for this OS.

**Uninstall** asks for confirmation, then reverses that plan.

```bash
ysk-omni runtimes
ysk-omni runtimes install llamacpp
ysk-omni runtimes install mlx
ysk-omni runtimes install ffmpeg
ysk-omni runtimes uninstall llamacpp
```

Runtime ids include `llamacpp`, `mlx`, `vllm`, `ollama`, `ffmpeg`, `whisper`, `kokoro`, and `comfy`.

Catalog **Load** and `/v1/chat/completions` directly support `llamacpp` (`llama-server`), `mlx` (`mlx_lm.server` on Apple Silicon), `vllm`, and `ollama` (`ollama/*` bridge). Install here first if `doctor` reports a missing engine binary.

## Upstream (2026-12-13)

- **llama.cpp** latest stable is still **v1.1.1** (2026-12-04). Nightly tags continue (for example b13171 on 2026-12-11); no newer stable. Omni still spawns `llama-server` with `-m`, `--host 127.0.0.1`, `--port`, `--n-gpu-layers`, optional `--ctx-size` / `--embeddings`, and probes `GET /health`. Chat and embeddings go to `/v1/chat/completions` and `/v1/embeddings`. `OMNI_LLAMA_FLASH_ATTN=1` passes `--flash-attn on` because v1.1.1 takes `on|off|auto`.
- **vLLM** **0.35.0** (2026-12-08; previously noted 0.34.0). Omni still uses `vllm serve <hf-id> --host 127.0.0.1 --port <n>` and waits on `GET /v1/models`. `python -m vllm.entrypoints.openai.api_server` is deprecated and scheduled for removal in v0.37.0; `OMNI_VLLM_MODULE=1` still works until then. No Omni flag or health-check change is required for 0.35.0.
