# Architecture

```text
Client (OpenAI / Anthropic SDK / Cursor / Open WebUI / curl)
        │  Authorization: Bearer omni_live_…
        ▼
   Express gateway :3850
   · auth · rate limit · safe/agent · queue · hardware profiler · Admin 2.0
        │
        ├─ GGUF text & embeddings → llama-server (OMNI_LLAMA_SERVER / PATH)
        ├─ Apple Silicon Metal    → mlx_lm.server (OMNI_MLX_SERVER / PATH)
        ├─ safetensors            → vLLM
        ├─ Ollama bridge          → ollama/* (OMNI_OLLAMA_URL, default :11434)
        ├─ echo                   → built-in protocol & embedding test model
        ├─ image                  → OMNI_IMAGE_URL
        ├─ TTS / STT              → OMNI_TTS_URL / OMNI_STT_URL
        └─ video                  → OMNI_VIDEO_URL (or a short H.264 fixture)
```

## Processes

| Process | Role |
|---------|------|
| `ysk-omni start` | Gateway, Admin SPA, SQLite, hardware profiler, catalog, key policy |
| `llama-server` | Persistent GGUF chat and `/v1/embeddings` after **Load** |
| `mlx_lm.server` | Native Apple Silicon Metal chat and embeddings (`mlx` runtime) |
| vLLM / Ollama | Safetensors chat (`vLLM`) or local Ollama bridge (`ollama/*`) |
| Media worker (`ysk-omni media start`) | OpenAI-shaped `/v1/images/generations`, `/v1/videos`, `/v1/audio/*` on 127.0.0.1:3870. Not started by `ysk-omni start`. |

The gateway does not spawn an external coding CLI. Text and embedding inference runs on `llama-server`, `mlx_lm.server`, `vLLM`, `Ollama`, or `echo`.

## Hardware profiler & VRAM budget

When `OMNI_VRAM_MB` is unset, `hardwareService` detects Apple Silicon Unified Memory (`sysctl`), NVIDIA CUDA VRAM (`nvidia-smi`), or host RAM and derives a safe default memory budget automatically.

## Data

Default home: `~/.ysk-omni`.

| Path | Contents |
|------|----------|
| `data/gateway.db` | Keys, chats, queue, audit (Prisma / SQLite) |
| `models/` | Pulled weights (GGUF and Hub snapshots) |
| `.env` | `ENCRYPTION_KEY`, `PORT`, worker URLs |
| `logs/` | Gateway and PM2 logs |

Chat bodies are stored with AES-256-GCM.

## Admin 2.0

Vite SPA at `/admin/`, production bundle `public/admin/boot.js`. Features a persistent flicker-free shell, Light / Obsidian Dark / System themes, offline-first system typography, `⌘K` command palette, live telemetry bar, and 11 locales. Session is a one-time OTP, never a pasted live key.
