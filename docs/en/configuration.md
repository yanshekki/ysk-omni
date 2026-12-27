# Configuration

`ysk-omni setup` writes `~/.ysk-omni/.env`. Do not commit `.env`. See [`.env.example`](../../.env.example).

Default `NODE_ENV` is **production**. Use `development` only for local coding.

## Core

| Variable | Meaning |
|----------|---------|
| `PORT` | Default **3850** |
| `HOST` | Bind address (default **`0.0.0.0`**, unchanged). Use `127.0.0.1` for local-only. Do not publish TCP 3850 without TLS. |
| `DATABASE_URL` | SQLite, e.g. `file:../data/gateway.db` (relative to `prisma/`) |
| `ENCRYPTION_KEY` | 32-byte key: `openssl rand -base64 32` |
| `ADMIN_BOOTSTRAP_KEY` | Optional first admin secret |
| `OMNI_HOME` | Data home |
| `STORAGE_DIR` | Encrypted files (default `./storage`) |
| `CORS_ORIGINS` | Comma-separated origins (update when `PORT` changes) |
| `LOG_LEVEL` | `fatal` … `trace` |
| `BODY_LIMIT` / `UPLOAD_MAX_BYTES` / `DOCUMENT_DB_MAX_BYTES` | Size caps |
| `ADMIN_PANEL_ENABLED` | Hard-disable `/admin` (restart). Runtime: `ysk-omni admin on\|off` |
| `PM2_ADMIN_ENABLED` | Allow Admin to control PM2 |
| `OMNI_CLIENT_MODEL_PULL` | Default **true**: client keys may `POST /v1/models/pull`. `false` = admin keys only |
| `OMNI_AUTO_LOAD_ENGINE` | Default **true**: chat/embeddings load a registered model. `false` = Admin load first (already-loaded engines still serve) |
| `OMNI_REQUIRE_CLIENT_ALLOWLIST` | Default **false**. `true` = new client keys must set `allowedModels` |
| `OMNI_ADMIN_SESSION_BIND_IP` | Default **false**. `true` = OTP sessions only from the login IP |
| `OMNI_V1_ADMIN_OWNER_SCOPE` | Default **false** (admin `/v1` keys can still read any document). `true` = owner-scope like client keys |
| `OMNI_HTTP_UPDATE` | Default **true**. `false` = disable Admin one-click update (CLI still works) |
| `OMNI_PULL_MAX_BYTES` | Hugging Face per-file cap for non-GGUF snapshot weights (default 8 GiB) |
| `OMNI_PULL_MAX_GGUF_BYTES` | Hugging Face per-file cap for GGUF (default 128 GiB; 32B/70B single-file quants still pull) |
| `OMNI_PULL_TIMEOUT_MS` | Hugging Face download idle timeout (default 600000) |
| `OMNI_PULL_MAX_DURATION_MS` | Hugging Face download wall-clock cap (default 86400000 = 24h). Idle timeout still applies. |

## Engines and workers

| Variable | Meaning |
|----------|---------|
| `OMNI_DEFAULT_MODEL` | Used when the client omits `model` |
| `OMNI_VRAM_MB` | Memory budget override (MB). Auto-detected from Apple Unified Memory / `nvidia-smi` when unset |
| `OMNI_LLAMA_SERVER` | Path to `llama-server` |
| `OMNI_LLAMA_N_GPU_LAYERS` | Default `-1` (all layers). `0` = CPU |
| `OMNI_LLAMA_CTX_SIZE` | Optional `--ctx-size` passed to `llama-server` |
| `OMNI_LLAMA_FLASH_ATTN` | `1` = pass `--flash-attn on` to `llama-server` (llama.cpp v1.1.1+ requires on/off/auto) |
| `OMNI_LLAMA_EMBEDDINGS` | `1` = enable `--embeddings` on spawned `llama-server` |
| `OMNI_MLX_SERVER` | Path override for `mlx_lm.server` (Apple Silicon) |
| `OMNI_OLLAMA_URL` | Ollama base URL (default `http://127.0.0.1:11434`) |
| `OMNI_VLLM` | vLLM binary or Python interpreter |
| `OMNI_VLLM_MODULE` | `1` = `python -m vllm.entrypoints.openai.api_server` (deprecated since vLLM 0.35.0; still a shim in 0.36.0; removal in 0.37.0). Default is `vllm serve` |
| `OMNI_EMBEDDINGS_URL` | Optional dedicated OpenAI-shaped `/v1/embeddings` worker |
| `OMNI_IMAGE_URL` / `OMNI_TTS_URL` / `OMNI_STT_URL` / `OMNI_VIDEO_URL` | OpenAI-shaped media workers |
| `OMNI_MAX_CONCURRENT` | In-flight chat jobs (also seeds queue concurrency) |
| `OMNI_TIMEOUT_MS` | Default timeout |
| `OMNI_SAFE_MODE` | Force every key into safe mode |
| `OMNI_SAFE_MAX_TURNS` / `OMNI_SAFE_TIMEOUT_MS` | Safe defaults |
| `OMNI_ALWAYS_APPROVE` | Agent-only; safe always off |
| `OMNI_DEFAULT_CWD` / `OMNI_CWD_ALLOWLIST` | Workspace paths (empty cwd = `<STORAGE_DIR>/workspaces/default`) |

## Limits and proxy

| Variable | Meaning |
|----------|---------|
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` / `RATE_LIMIT_IP_MAX` | Rate limits |
| `CHAT_BURST_MAX` | Short-window burst per key |
| `BLOCK_FAILED_AUTH_*` / `BLOCK_DURATION_MS` | Failed-auth IP block |
| `TRUST_PROXY` | Hops: `0` / `1` / `2`… (`true`→1, `false`→0) |
| `PROXY_IP_SOURCE` | `auto` · `cloudflare` · `nginx` · `x-forwarded-for` · `socket` |
| `QUEUE_BACKEND` | `sqlite` (default). `redis` / `kafka` reserved |

DDoS policy in the database overrides env after first save.
