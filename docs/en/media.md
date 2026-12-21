# Media

Image, video, speech, and transcription go through dedicated `/v1` routes (and Admin **Media** studio). They are not llama-server chat.

## Workers

Set all four URLs at the same host if you run one worker process:

```bash
export OMNI_IMAGE_URL=http://127.0.0.1:3870
export OMNI_TTS_URL=http://127.0.0.1:3870
export OMNI_STT_URL=http://127.0.0.1:3870
export OMNI_VIDEO_URL=http://127.0.0.1:3870
```

Tiny real-weights worker (Piper, faster-whisper, optional diffusion / T2V). Bind is always **127.0.0.1**. `ysk-omni start` does **not** start it.

```bash
python3.12 -m venv ~/.ysk-omni/venvs/tiny-media
~/.ysk-omni/venvs/tiny-media/bin/pip install faster-whisper piper-tts pillow
# torch / diffusers only if you install them yourself — start does not
ysk-omni media start          # or Admin → Media → Start worker
ysk-omni media status
ysk-omni media stop
```

If the gateway runs under PM2, `media start` registers **ysk-omni-media**. A foreign process on :3870 is reported as a conflict and is not killed. Missing venv prints the create command; torch is not installed automatically. Local diffusion weights are optional: the first real image generation may download `stabilityai/sdxl-turbo`.

`TINY_MEDIA_FAKE=1` serves synthetic wav/png (CI only — `media start` never sets it). Unset image/TTS/STT URLs → **501** `engine_unconfigured`. If the worker URL is set but nothing accepts the connection, the API returns **503** `media_provider_unavailable` with `details.reason: worker_not_running` instead of a generic 500.

## Formats

Studio and API accept output extensions (`png`, `jpeg`, `wav`, `mp3`, `mp4`, …). The gateway converts with **ffmpeg** when the worker emits another container.

Video is a real T2V pipeline (for example Zeroscope UNet3D), not a slideshow of stills.

## Studio

Admin → Media: modes image, video, speech, transcribe, plus worker status with **Start worker** / **Stop worker**. Speech needs a prompt; transcribe needs an audio attach. If generation fails because nothing is listening, the page says the worker is not running and focuses Start. Chat playground routes the same way when a media model is selected.

## Storage

New generated assets are AES-256-GCM on disk (`0600`). Existing plaintext files in `STORAGE_DIR/media` still read.

## Auth

Public `/v1` media needs an **agent** or **admin** key. Safe client keys get `media_forbidden`. Client keys only see their own assets.
