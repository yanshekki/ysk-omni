import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createApp } from '../../src/app';
import { SAFE_TOOLS_MODES } from '../../src/config/constants';
import { settingsService } from '../../src/services/settings.service';

describe('admin disabled page under CSP', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    vi.spyOn(settingsService, 'getAll').mockResolvedValue({
      globalSafeMode: false,
      safeMaxTurns: 4,
      safeTimeoutMs: 120_000,
      safeToolsMode: SAFE_TOOLS_MODES.READONLY,
      defaultModel: 'echo',
      adminPanelEnabled: false,
    });
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    vi.restoreAllMocks();
  });

  it('HTML has no inline style/script and CSP does not allow style-src-elem unsafe-inline', async () => {
    const htmlOnDisk = readFileSync(
      join(process.cwd(), 'public/admin/disabled.html'),
      'utf8',
    );
    expect(htmlOnDisk).not.toMatch(/<style[\s>]/i);
    expect(htmlOnDisk).not.toMatch(/<script(?![^>]*\bsrc=)/i);
    expect(htmlOnDisk).toContain('/admin/disabled.css');
    expect(htmlOnDisk).toContain('/admin/disabled.js');

    const res = await fetch(`${baseUrl}/admin/`);
    expect(res.status).toBe(503);
    const csp = res.headers.get('content-security-policy') || '';
    expect(csp).toMatch(/style-src-elem[^,;]*'self'/);
    expect(csp).not.toMatch(/style-src-elem[^,;]*unsafe-inline/);
    expect(csp).toMatch(/script-src[^,;]*'self'/);
    expect(csp).not.toMatch(/script-src[^,;]*unsafe-inline/);
    const html = await res.text();
    expect(html).toContain('/admin/disabled.css');
    expect(html).toContain('/admin/disabled.js');
    expect(html).not.toMatch(/<style[\s>]/i);
  });

  it('serves disabled.css and disabled.js while the panel is off', async () => {
    const css = await fetch(`${baseUrl}/admin/disabled.css`);
    expect(css.status).toBe(200);
    const cssText = await css.text();
    expect(cssText).toContain('.card');
    expect(cssText).toContain('linear-gradient');

    const js = await fetch(`${baseUrl}/admin/disabled.js`);
    expect(js.status).toBe(200);
    const jsText = await js.text();
    expect(jsText).toContain('Admin panel is off');
    expect(jsText).toContain('ysk-omni admin status');
    expect(jsText).toContain('gog_admin_lang');
  });

  it('does not serve the Admin SPA stylesheet while the panel is off', async () => {
    const res = await fetch(`${baseUrl}/admin/styles.css`);
    expect(res.status).toBe(503);
    const body = await res.text();
    expect(body).toContain('disabled.css');
    expect(body).not.toMatch(/--sidebar/);
  });
});
