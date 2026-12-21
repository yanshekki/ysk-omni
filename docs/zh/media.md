# 媒體

圖像、影片、語音、轉錄走獨立 `/v1` 路由（以及 Admin **媒體庫**工作室），不是 llama-server 對話。

## Worker

若只跑一個 worker 行程，四個網址可指向同一主機：

```bash
export OMNI_IMAGE_URL=http://127.0.0.1:3870
export OMNI_TTS_URL=http://127.0.0.1:3870
export OMNI_STT_URL=http://127.0.0.1:3870
export OMNI_VIDEO_URL=http://127.0.0.1:3870
```

小型真實權重 worker（Piper、faster-whisper、可選 diffusion／T2V）。只綁 **127.0.0.1**。`ysk-omni start` **不會**啟動它。

```bash
python3.12 -m venv ~/.ysk-omni/venvs/tiny-media
~/.ysk-omni/venvs/tiny-media/bin/pip install faster-whisper piper-tts pillow
# torch／diffusers 需自行安裝 — start 不會代勞
ysk-omni media start          # 或 Admin → 媒體庫 → 啟動 worker
ysk-omni media status
ysk-omni media stop
```

閘道若由 PM2 管理，`media start` 會登記 **ysk-omni-media**。其他行程佔用 :3870 會報衝突，不會被殺掉。缺少 venv 時印出建立指令，不會自動安裝 torch。本機 diffusion 權重可選：第一次真實出圖可能下載 `stabilityai/sdxl-turbo`。

`TINY_MEDIA_FAKE=1` 提供合成 wav／png（僅 CI；`media start` 永不設定）。未設圖像／TTS／STT 網址 → **501** `engine_unconfigured`。已設 worker 網址但連線被拒時，API 回 **503** `media_provider_unavailable`，`details.reason: worker_not_running`，而不是泛用 500。

## 格式

工作室與 API 接受輸出副檔名（`png`、`jpeg`、`wav`、`mp3`、`mp4` 等）。worker 產出其他容器時，閘道用 **ffmpeg** 轉換。

影片是真實 T2V 管線（例如 Zeroscope UNet3D），不是靜態圖幻燈片。

## 工作室

Admin → 媒體庫：圖像、影片、語音、轉錄，以及 worker 狀態與 **啟動 worker**／**停止 worker**。語音需要提示；轉錄需要附加音訊。若出圖因連線被拒而失敗，頁面會說明 worker 未啟動並聚焦啟動按鈕。對話操場在選擇媒體模型時以同一方式轉送。

## 儲存

新產生的媒體以 AES-256-GCM 落地（權限 `0600`）。`STORAGE_DIR/media` 裏既有的明文檔仍可讀。

## 權限

公開 `/v1` 媒體需要 **agent** 或 **admin** 金鑰。safe 用戶金鑰會收到 `media_forbidden`。Client 金鑰只見自己的資產。
