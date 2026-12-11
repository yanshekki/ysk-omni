import { ExceptionFactory } from '../../exceptions/exception.factory';
import {
  isWorkerUnreachableError,
  mediaWorkerUnreachableException,
} from './worker-unreachable';
import type { AuthenticatedApiKey } from '../../interfaces';
import { assertModelAllowed } from '../../utils/model-allowlist';
import { apiFeaturesService } from '../api-features.service';
import { convertAudio } from './format-convert';

export async function assertAudioApi(): Promise<void> {
  const features = await apiFeaturesService.get();
  if (!features.audioApi) {
    throw ExceptionFactory.featureDisabled(
      'audioApi',
      'Audio API is disabled (Admin → API features → audioApi)',
    );
  }
}

export async function synthesizeSpeech(dto: {
  input: string;
  model?: string;
  voice?: string;
  response_format?: string;
  speed?: number;
  apiKey?: AuthenticatedApiKey;
}): Promise<{ bytes: Buffer; mime: string }> {
  await assertAudioApi();
  if (dto.apiKey) {
    assertModelAllowed(dto.apiKey, dto.model || 'tts-1');
  }
  const ttsUrl = (process.env.OMNI_TTS_URL || '').trim();
  if (ttsUrl) {
    let upstream: Response;
    try {
      upstream = await fetch(ttsUrl.replace(/\/$/, '') + '/v1/audio/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: dto.model || 'tts-1',
          input: dto.input,
          voice: dto.voice || 'alloy',
          response_format: dto.response_format || 'wav',
          ...(dto.speed != null ? { speed: dto.speed } : {}),
        }),
      });
    } catch (err) {
      if (isWorkerUnreachableError(err)) {
        throw mediaWorkerUnreachableException(ttsUrl);
      }
      throw err;
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    if (!upstream.ok) {
      throw ExceptionFactory.engineUnconfigured(
        `TTS worker HTTP ${upstream.status}`,
      );
    }
    const converted = convertAudio(buf, dto.response_format);
    return { bytes: converted.bytes, mime: converted.mime };
  }
  const provider = (
    process.env.AUDIO_TTS_PROVIDER ||
    process.env.MEDIA_PROVIDER ||
    ''
  ).toLowerCase();
  if (provider === 'mock') {
    const silent = Buffer.from([
      0xff, 0xfb, 0x90, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
    ]);
    return { bytes: silent, mime: 'audio/mpeg' };
  }
  throw ExceptionFactory.engineUnconfigured('speech runtime not attached');
}

export async function transcribeAudio(input: {
  bytes: Buffer;
  filename?: string;
  mime?: string;
  model?: string;
  apiKey?: AuthenticatedApiKey;
}): Promise<{ text: string }> {
  await assertAudioApi();
  if (input.apiKey && input.model) {
    assertModelAllowed(input.apiKey, input.model);
  }
  const sttUrl = (process.env.OMNI_STT_URL || '').trim();
  if (sttUrl) {
    const form = new FormData();
    const blob = new Blob([new Uint8Array(input.bytes)], {
      type: input.mime || 'application/octet-stream',
    });
    form.append('file', blob, input.filename || 'audio.wav');
    form.append('model', 'whisper-1');
    let upstream: Response;
    try {
      upstream = await fetch(
        sttUrl.replace(/\/$/, '') + '/v1/audio/transcriptions',
        { method: 'POST', body: form },
      );
    } catch (err) {
      if (isWorkerUnreachableError(err)) {
        throw mediaWorkerUnreachableException(sttUrl);
      }
      throw err;
    }
    const json = (await upstream.json().catch(() => ({}))) as { text?: string };
    if (!upstream.ok) {
      throw ExceptionFactory.engineUnconfigured(
        `STT worker HTTP ${upstream.status}`,
      );
    }
    return { text: String(json.text || '').trim() };
  }
  const provider = (
    process.env.AUDIO_STT_PROVIDER ||
    process.env.MEDIA_PROVIDER ||
    ''
  ).toLowerCase();
  if (provider === 'mock') {
    return { text: '[mock transcription]' };
  }
  throw ExceptionFactory.engineUnconfigured('transcription runtime not attached');
}
