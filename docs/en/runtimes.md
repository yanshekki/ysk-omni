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
