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

## Upstream (2026-12-27)

- **llama.cpp** latest stable remains **v1.2.0** (2026-12-16; previously v1.1.1). Nightly tags continue (for example b13726 on 2026-12-27). Omni still spawns `llama-server` with `-m`, `--host 127.0.0.1`, `--port`, `--n-gpu-layers`, optional `--ctx-size` / `--embeddings`, and probes `GET /health`. Chat and embeddings go to `/v1/chat/completions` and `/v1/embeddings`. `OMNI_LLAMA_FLASH_ATTN=1` still passes `--flash-attn on` (`on|off|auto` since v1.1.1). v1.2.0 adds opt-in service mode (`--service-sock` / `llama service`) and rejects RANK pooling on `/embeddings`; Omni does not use either. No Omni flag or health-check change.
- **vLLM** latest stable is **0.36.0** (2026-12-25; previously 0.35.0 / 0.36.0rc1). Omni still uses `vllm serve <hf-id> --host 127.0.0.1 --port <n>` and waits on `GET /v1/models`. `python -m vllm.entrypoints.openai.api_server` remains a deprecated shim in 0.36.0 and is scheduled for removal in v0.37.0; `OMNI_VLLM_MODULE=1` still works until then. 0.36.0 breaking changes (gRPC Render removal, Humming replacing `gptq_gemm` / `ExllamaLinearKernel`, HTTP 422 on unreachable media URLs) do not affect Omni's spawn argv or `/v1/models` health check. No Omni flag or health-check change.
- **mlx-lm** latest release remains **0.32.2** (2026-10-16; GitHub and PyPI). Omni still starts `mlx_lm.server --model <id> --host 127.0.0.1 --port <n>` and waits on `GET /v1/models`. Experimental `mlx_lm.server_v2` is on mlx-lm main and is not in a release; Omni does not switch to it.
- **Ollama** latest is **v0.40.26** (2026-12-24). Omni still lists models at `GET /api/tags` and proxies chat to `POST /v1/chat/completions` (default `http://127.0.0.1:11434`). v0.40.26 stops `/v1/chat/completions` from erroring when an earlier tool call has empty arguments. No Omni flag, URL, or payload change.
