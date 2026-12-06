import { describe, expect, it } from 'vitest';
import {
  assessModelFit,
  hardwareService,
} from '../../src/services/hardware.service';
import { embeddingsService } from '../../src/services/embeddings.service';
import { mlxServerArgs } from '../../src/services/runtimes/mlx';
import { stripOllamaPrefix } from '../../src/services/runtimes/ollama';

describe('hardware profiler & model fit', () => {
  it('returns host hardware profile with sensible memory budget', () => {
    const hw = hardwareService.getProfile();
    expect(hw.totalMemoryMb).toBeGreaterThan(256);
    expect(hw.recommendedBudgetMb).toBeGreaterThanOrEqual(1024);
    expect(['metal', 'cuda', 'cpu']).toContain(hw.accelerator);
    expect(hw.chip.length).toBeGreaterThan(0);
  });

  it('classifies model fit tiers accurately', () => {
    expect(assessModelFit(4000, 24000)).toBe('comfortable');
    expect(assessModelFit(20000, 24000)).toBe('tight');
    expect(assessModelFit(32000, 24000)).toBe('exceeds');
  });

  it('builds MLX server launch args and strips ollama prefix', () => {
    expect(mlxServerArgs('mlx-community/Qwen2.5-3B', 21005)).toEqual([
      '--model',
      'mlx-community/Qwen2.5-3B',
      '--host',
      '127.0.0.1',
      '--port',
      '21005',
    ]);
    expect(stripOllamaPrefix('ollama/llama3.2:3b')).toBe('llama3.2:3b');
  });
});

describe('embeddingsService echo mode', () => {
  const fakeKey = {
    id: '00000000-0000-4000-8000-000000000099',
    name: 'test-key',
    keyPrefix: 'omni_live_test',
    role: 'client' as const,
    mode: 'safe' as const,
    rateLimit: 60,
    maxTurns: null,
    timeoutMs: null,
    ipWhitelist: [],
    allowedModels: [],
  };

  it('produces normalized deterministic float vectors for echo', async () => {
    const res = await embeddingsService.create(
      {
        model: 'echo',
        input: ['hello ysk omni', 'local gateway'],
        encoding_format: 'float',
        dimensions: 32,
      },
      fakeKey,
    );
    expect(res.object).toBe('list');
    const data = (res as { data: Array<{ embedding: number[] }> }).data;
    expect(data).toHaveLength(2);
    expect(data[0].embedding).toHaveLength(32);
    const normSq = data[0].embedding.reduce((s, v) => s + v * v, 0);
    expect(normSq).toBeGreaterThan(0.98);
    expect(normSq).toBeLessThan(1.02);
  });

  it('enforces allowedModels allowlist on embeddings', async () => {
    await expect(
      embeddingsService.create(
        {
          model: 'echo',
          input: 'blocked',
          encoding_format: 'float',
        },
        { ...fakeKey, allowedModels: ['other-model'] },
      ),
    ).rejects.toMatchObject({ code: 'model_not_allowed' });
  });
});
