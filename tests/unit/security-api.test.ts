import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  hfHeadersForUrl,
  isHuggingFaceHost,
  resolveUnderDestRoot,
} from '../../src/services/hf/client';
import { pickPullFiles } from '../../src/services/hf/spec';
import { adminPm2ConfigSchema } from '../../src/dto/admin.dto';
import {
  isForbiddenPm2EnvKey,
  mergeHttpEnvExtra,
  mergeHttpPm2Config,
  normalizePm2Config,
  sanitizeHttpPm2Input,
} from '../../src/services/pm2-config';
import { publicUpdateResult } from '../../src/services/update.service';
import {
  DEFAULT_PULL_MAX_DURATION_MS,
  pullDeadlineExceeded,
  pullMaxDurationMs,
} from '../../src/services/hf/client';
import { EncryptionService } from '../../src/services/encryption.service';
import { INSTALL_STEPS } from '../../src/services/runtimes/runtime-catalog';
import { verifyApiKey, verifyApiKeyAsync } from '../../src/utils/api-key-crypto';
import { isBlockedIp } from '../../src/utils/ssrf';

describe('compatibility defaults (must not break existing deploys)', () => {
  it('keeps HOST 0.0.0.0 and Admin panel on by default', () => {
    const src = readFileSync(join(process.cwd(), 'src/config/env.ts'), 'utf8');
    expect(src).toMatch(/HOST:\s*z\.string\(\)\.default\('0\.0\.0\.0'\)/);
    expect(src).toMatch(
      /ADMIN_PANEL_ENABLED:[\s\S]*?\.default\('true'\)/,
    );
    expect(src).toMatch(
      /OMNI_CLIENT_MODEL_PULL:[\s\S]*?\.default\('true'\)/,
    );
    expect(src).toMatch(
      /OMNI_AUTO_LOAD_ENGINE:[\s\S]*?\.default\('true'\)/,
    );
    expect(src).toMatch(
      /OMNI_HTTP_UPDATE:[\s\S]*?\.default\('true'\)/,
    );
    expect(src).toMatch(
      /OMNI_ADMIN_SESSION_BIND_IP:[\s\S]*?\.default\('false'\)/,
    );
    expect(src).toMatch(
      /OMNI_V1_ADMIN_OWNER_SCOPE:[\s\S]*?\.default\('false'\)/,
    );
    expect(src).toMatch(
      /OMNI_PULL_MAX_GGUF_BYTES:[\s\S]*?128 \* 1024 \* 1024 \* 1024/,
    );
    expect(src).toMatch(
      /OMNI_PULL_MAX_DURATION_MS:[\s\S]*?24 \* 60 \* 60 \* 1000/,
    );
  });

  it('keeps Admin session TTL at 12 hours', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/services/admin-auth.service.ts'),
      'utf8',
    );
    expect(src).toMatch(/SESSION_TTL_MS\s*=\s*12\s*\*\s*60\s*\*\s*60\s*\*\s*1000/);
  });
});

describe('F-03/F-04/F-17 Hugging Face pull hardening', () => {
  it('keeps 32B-class GGUF pulls working and still bounds multi-hundred-GiB files', () => {
    const nineteenGib = 19 * 1024 * 1024 * 1024;
    expect(
      pickPullFiles([{ path: 'model-Q4_K_M.gguf', size: nineteenGib }]),
    ).toEqual([{ path: 'model-Q4_K_M.gguf', size: nineteenGib }]);
    expect(
      pickPullFiles([{ path: 'model-Q4_K_M.gguf', size: 100 }]),
    ).toEqual([{ path: 'model-Q4_K_M.gguf', size: 100 }]);
    expect(
      pickPullFiles([
        { path: 'model-Q4_K_M.gguf', size: 200 * 1024 * 1024 * 1024 },
      ]),
    ).toEqual([]);
  });

  it('sends HF_TOKEN only to huggingface.co / hf.co hosts', () => {
    const prev = process.env.HF_TOKEN;
    process.env.HF_TOKEN = 'hf_test_token_not_real';
    try {
      expect(isHuggingFaceHost('huggingface.co')).toBe(true);
      expect(isHuggingFaceHost('cdn-lfs.huggingface.co')).toBe(true);
      expect(isHuggingFaceHost('cas-bridge.xethub.hf.co')).toBe(true);
      expect(isHuggingFaceHost('s3.amazonaws.com')).toBe(false);
      expect(hfHeadersForUrl('https://huggingface.co/x').Authorization).toMatch(
        /^Bearer /,
      );
      expect(
        hfHeadersForUrl('https://cdn-lfs.huggingface.co/x').Authorization,
      ).toMatch(/^Bearer /);
      expect(
        hfHeadersForUrl('https://acme.s3.amazonaws.com/bucket').Authorization,
      ).toBeUndefined();
    } finally {
      if (prev == null) delete process.env.HF_TOKEN;
      else process.env.HF_TOKEN = prev;
    }
  });

  it('rejects path traversal in snapshot file paths', () => {
    const root = join(process.cwd(), 'storage', 'pull-safe');
    expect(() => resolveUnderDestRoot(root, '../etc/passwd')).toThrow(/unsafe/);
    expect(() => resolveUnderDestRoot(root, 'a/../../etc/passwd')).toThrow(
      /unsafe/,
    );
    expect(resolveUnderDestRoot(root, 'unet/model.safetensors')).toContain(
      'unet',
    );
  });
});

describe('F-07 PM2 HTTP config narrowing', () => {
  it('drops identity fields from HTTP input and strips dangerous env', () => {
    expect(isForbiddenPm2EnvKey('NODE_OPTIONS')).toBe(true);
    expect(isForbiddenPm2EnvKey('LD_PRELOAD')).toBe(true);
    expect(isForbiddenPm2EnvKey('ENCRYPTION_KEY')).toBe(true);
    expect(isForbiddenPm2EnvKey('PORT')).toBe(false);
    const sanitized = sanitizeHttpPm2Input({
      name: 'other-app',
      script: '/tmp/evil.js',
      cwd: '/tmp',
      watch: true,
      instances: 2,
      env_extra: {
        NODE_OPTIONS: '--require /tmp/x',
        LD_PRELOAD: '/tmp/x.so',
        PORT: '3850',
      },
    });
    expect(sanitized.name).toBeUndefined();
    expect(sanitized.script).toBeUndefined();
    expect(sanitized.cwd).toBeUndefined();
    expect(sanitized.watch).toBeUndefined();
    expect(sanitized.instances).toBe(2);
    const cfg = normalizePm2Config(sanitized);
    expect(cfg.name).toBe('ysk-omni');
    expect(cfg.script).toBe('dist/server.js');
    expect(cfg.watch).toBe(false);
    expect(cfg.env_extra.NODE_OPTIONS).toBeUndefined();
    expect(cfg.env_extra.LD_PRELOAD).toBeUndefined();
    expect(cfg.env_extra.PORT).toBe('3850');
  });

  it('preserves already-saved cwd/script/watch/env_extra on read', () => {
    const saved = normalizePm2Config({
      name: 'ysk-omni-lan',
      script: 'dist/server.js',
      cwd: '/opt/ysk-omni',
      watch: true,
      instances: 1,
      env_extra: {
        NODE_OPTIONS: '--max-old-space-size=8192',
        PORT: '3850',
      },
    });
    expect(saved.name).toBe('ysk-omni-lan');
    expect(saved.script).toBe('dist/server.js');
    expect(saved.cwd).toBe('/opt/ysk-omni');
    expect(saved.watch).toBe(true);
    expect(saved.env_extra.NODE_OPTIONS).toBe('--max-old-space-size=8192');
    expect(saved.env_extra.PORT).toBe('3850');
  });

  it('HTTP PUT cannot set cwd/script/name/watch to attacker values', () => {
    const current = normalizePm2Config({
      name: 'ysk-omni-lan',
      cwd: '/opt/ysk-omni',
      script: 'custom-server.js',
      watch: true,
      env_extra: { NODE_OPTIONS: '--max-old-space-size=8192' },
    });
    const merged = mergeHttpPm2Config(
      {
        name: 'other-app',
        cwd: '/tmp',
        script: '/tmp/evil.js',
        watch: false,
        instances: 2,
        env_extra: { PORT: '3850', NODE_OPTIONS: '--require /tmp/x' },
      },
      current,
    );
    expect(merged.name).toBe('ysk-omni-lan');
    expect(merged.cwd).toBe('/opt/ysk-omni');
    expect(merged.script).toBe('custom-server.js');
    expect(merged.watch).toBe(true);
    expect(merged.instances).toBe(2);
    expect(merged.env_extra.NODE_OPTIONS).toBe('--max-old-space-size=8192');
    expect(merged.env_extra.PORT).toBe('3850');
  });

  it('HTTP save keeps stored custom script, name, and watch when Admin form sends identity fields', () => {
    const stored = normalizePm2Config({
      name: 'ysk-omni-lan',
      script: 'custom-server.js',
      cwd: '/opt/ysk-omni',
      watch: true,
      instances: 1,
      max_memory_restart: '512M',
    });
    const saved = mergeHttpPm2Config(
      {
        port: 3850,
        name: 'ysk-omni',
        script: 'dist/server.js',
        cwd: '/tmp/attacker',
        watch: false,
        instances: 4,
        max_memory_restart: '1G',
        env_extra: { PORT: '3850', NODE_OPTIONS: '--require /tmp/x' },
      },
      stored,
    );
    expect(saved.name).toBe('ysk-omni-lan');
    expect(saved.script).toBe('custom-server.js');
    expect(saved.cwd).toBe('/opt/ysk-omni');
    expect(saved.watch).toBe(true);
    expect(saved.instances).toBe(4);
    expect(saved.max_memory_restart).toBe('1G');
    expect(saved.env_extra.NODE_OPTIONS).toBeUndefined();
    expect(saved.env_extra.PORT).toBe('3850');
  });

  it('Admin form save keeps already-saved NODE_OPTIONS and absolute log paths', () => {
    const stored = normalizePm2Config({
      name: 'ysk-omni-lan',
      script: 'custom-server.js',
      cwd: '/opt/ysk-omni',
      watch: true,
      error_file: '/var/log/ysk-omni-error.log',
      out_file: '/var/log/ysk-omni-out.log',
      env_extra: {
        NODE_OPTIONS: '--max-old-space-size=8192',
        PORT: '3850',
      },
    });
    const saved = mergeHttpPm2Config(
      {
        port: 3850,
        name: 'ysk-omni',
        script: 'dist/server.js',
        cwd: '/tmp/attacker',
        watch: false,
        instances: 2,
        error_file: '/var/log/ysk-omni-error.log',
        out_file: '/etc/passwd',
        env_extra: {
          PORT: '3851',
          NODE_OPTIONS: '--require /tmp/x',
        },
      },
      stored,
    );
    expect(saved.name).toBe('ysk-omni-lan');
    expect(saved.script).toBe('custom-server.js');
    expect(saved.cwd).toBe('/opt/ysk-omni');
    expect(saved.watch).toBe(true);
    expect(saved.instances).toBe(2);
    expect(saved.error_file).toBe('/var/log/ysk-omni-error.log');
    expect(saved.out_file).toBe('/var/log/ysk-omni-out.log');
    expect(saved.env_extra.NODE_OPTIONS).toBe('--max-old-space-size=8192');
    expect(saved.env_extra.PORT).toBe('3851');
  });

  it('HTTP cannot add NODE_OPTIONS when none was saved, and cannot delete a saved one', () => {
    const without = normalizePm2Config({ env_extra: { PORT: '3850' } });
    expect(
      mergeHttpEnvExtra(
        { PORT: '3850', NODE_OPTIONS: '--require /tmp/x' },
        without.env_extra,
      ).NODE_OPTIONS,
    ).toBeUndefined();
    const withSaved = normalizePm2Config({
      env_extra: { NODE_OPTIONS: '--max-old-space-size=8192', PORT: '3850' },
    });
    const cleared = mergeHttpEnvExtra({}, withSaved.env_extra);
    expect(cleared.NODE_OPTIONS).toBe('--max-old-space-size=8192');
    expect(cleared.PORT).toBeUndefined();
  });

  it('accepts the Admin PM2 form payload (script/cwd/name/watch present)', () => {
    const parsed = adminPm2ConfigSchema.safeParse({
      port: 3850,
      name: 'ysk-omni',
      script: 'dist/server.js',
      cwd: '/Users/operator/ysk-omni',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      max_restarts: 10,
      min_uptime: '5s',
      restart_delay: 2000,
      exp_backoff_restart_delay: 1000,
      merge_logs: true,
      time: true,
      error_file: 'logs/pm2-error.log',
      out_file: 'logs/pm2-out.log',
      env_extra: { PORT: '3850' },
      preferred_runner: 'ysk-omni',
    });
    expect(parsed.success).toBe(true);
  });
});

describe('F-03 pull wall-clock cap', () => {
  it('defaults to 24h and trips after the deadline', () => {
    const prev = process.env.OMNI_PULL_MAX_DURATION_MS;
    delete process.env.OMNI_PULL_MAX_DURATION_MS;
    try {
      expect(pullMaxDurationMs()).toBe(DEFAULT_PULL_MAX_DURATION_MS);
      expect(pullDeadlineExceeded(0, 1_000)).toBe(false);
      expect(pullDeadlineExceeded(0, DEFAULT_PULL_MAX_DURATION_MS + 1)).toBe(
        true,
      );
      process.env.OMNI_PULL_MAX_DURATION_MS = '1000';
      expect(pullMaxDurationMs()).toBe(1000);
      expect(pullDeadlineExceeded(0, 1001, 1000)).toBe(true);
    } finally {
      if (prev == null) delete process.env.OMNI_PULL_MAX_DURATION_MS;
      else process.env.OMNI_PULL_MAX_DURATION_MS = prev;
    }
  });
});

describe('F-06 update response must not echo command log', () => {
  it('strips log from public update payload', () => {
    const publicResult = publicUpdateResult({
      ok: true,
      log: ['$ git pull', 'secret path'],
      message: 'done',
    });
    expect(publicResult).toEqual({ ok: true, message: 'done' });
    expect('log' in publicResult).toBe(false);
  });
});

describe('F-08 SSRF IPv6 / translation prefixes', () => {
  it('blocks NAT64, 6to4, ULA, and link-local IPv6', () => {
    expect(isBlockedIp('64:ff9b::a00:1')).toBe(true);
    expect(isBlockedIp('2002:c0a8:0001::1')).toBe(true);
    expect(isBlockedIp('fd12:3456:789a::1')).toBe(true);
    expect(isBlockedIp('fe80::1')).toBe(true);
    expect(isBlockedIp('2001:4860:4860::8888')).toBe(false);
  });

  it('blocks hex IPv4-mapped and translated forms of loopback/metadata', () => {
    expect(isBlockedIp('::ffff:7f00:1')).toBe(true);
    expect(isBlockedIp('::ffff:7f00:0001')).toBe(true);
    expect(isBlockedIp('0:0:0:0:0:ffff:7f00:1')).toBe(true);
    expect(isBlockedIp('::ffff:a9fe:a9fe')).toBe(true);
    expect(isBlockedIp('::ffff:0:127.0.0.1')).toBe(true);
    expect(isBlockedIp('[::ffff:7f00:1]')).toBe(true);
    expect(isBlockedIp('::ffff:808:808')).toBe(false);
    expect(isBlockedIp('::ffff:8.8.8.8')).toBe(false);
  });

  it('blocks hex IPv4-compatible loopback that Node canonicalizes from [::127.0.0.1]', () => {
    expect(isBlockedIp('::7f00:1')).toBe(true);
    expect(isBlockedIp('::7f00:0001')).toBe(true);
    expect(isBlockedIp('[::7f00:1]')).toBe(true);
    expect(isBlockedIp('0:0:0:0:0:0:7f00:1')).toBe(true);
    expect(isBlockedIp('::127.0.0.1')).toBe(true);
    expect(isBlockedIp('0:0:0:0:0:0:127.0.0.1')).toBe(true);
    expect(isBlockedIp('::a9fe:a9fe')).toBe(true);
    expect(isBlockedIp('::c0a8:1')).toBe(true);
    expect(isBlockedIp('::808:808')).toBe(false);
  });

  it('allows public IPv6 literals including Node-bracketed hostnames', () => {
    expect(isBlockedIp('2606:4700:4700::1111')).toBe(false);
    expect(isBlockedIp('[2606:4700:4700::1111]')).toBe(false);
  });
});

describe('F-09 media encryption with plaintext fallback', () => {
  it('round-trips packed media and leaves legacy plaintext readable', () => {
    const svc = new EncryptionService();
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
    const packed = svc.encryptToPacked(png);
    expect(svc.isPacked(packed)).toBe(true);
    expect(svc.decryptPackedOrPlain(packed).equals(png)).toBe(true);
    expect(svc.decryptPackedOrPlain(png).equals(png)).toBe(true);
  });
});

describe('F-11 async scrypt verify', () => {
  it('matches sync verify for scrypt hashes', async () => {
    const key = 'omni_live_async_scrypt_test_key_xx';
    const { scryptHash } = await import('../../src/utils/api-key-crypto');
    const hash = scryptHash(key);
    expect(verifyApiKey(key, hash)).toBe(true);
    expect(await verifyApiKeyAsync(key, hash)).toBe(true);
    expect(await verifyApiKeyAsync('wrong_key_xxxxxxxxxxxxxxx', hash)).toBe(
      false,
    );
  });
});

describe('F-12 Kokoro docker bind', () => {
  it('publishes 8880 on 127.0.0.1 only', () => {
    for (const os of ['darwin', 'linux', 'win32'] as const) {
      const steps = INSTALL_STEPS.kokoro?.[os] || [];
      for (const argv of steps) {
        expect(argv).toContain('127.0.0.1:8880:8880');
        expect(argv).not.toContain('8880:8880');
      }
    }
  });
});

describe('F-18 CSP', () => {
  it('does not allow Google Fonts; inline styles only on attributes', () => {
    const src = readFileSync(join(process.cwd(), 'src/app.ts'), 'utf8');
    expect(src).not.toMatch(/fonts\.googleapis\.com/);
    expect(src).not.toMatch(/fonts\.gstatic\.com/);
    expect(src).toMatch(/'style-src': \["'self'"\]/);
    expect(src).toMatch(/'style-src-elem': \["'self'"\]/);
    expect(src).toMatch(/'style-src-attr': \["'unsafe-inline'"\]/);
  });

  it('disabled-admin page uses same-origin CSS/JS (no inline style/script)', () => {
    const html = readFileSync(
      join(process.cwd(), 'public/admin/disabled.html'),
      'utf8',
    );
    expect(html).not.toMatch(/<style[\s>]/i);
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)/i);
    expect(html).toContain('href="/admin/disabled.css"');
    expect(html).toContain('src="/admin/disabled.js"');
    const app = readFileSync(join(process.cwd(), 'src/app.ts'), 'utf8');
    expect(app).toContain("'/disabled.css'");
    expect(app).toContain("'/disabled.js'");
  });
});
