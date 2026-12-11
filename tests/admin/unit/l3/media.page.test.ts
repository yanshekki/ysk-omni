/**
 * L3 sample: media page render (modular page registry).
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { installBrowserShim, resetSessionStore } from '../../helpers/browser-shim';
import { renderAdminPage } from '../../helpers/render-harness';
import { fixtures } from '../../helpers/fixtures';

installBrowserShim();

describe('L3 media.page', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    resetSessionStore();
    vi.resetModules();
    document.body.innerHTML = '';
  });

  it('renders assets table and jobs panel with fixture data', async () => {
    const { app } = await renderAdminPage('media', {
      routes: [
        { match: '/admin/api/me', body: fixtures.me() },
        { match: /\/media\/assets/, method: 'GET', body: fixtures.mediaAssets() },
        { match: /\/media\/jobs/, method: 'GET', body: fixtures.mediaJobs() },
        { match: /\/media\/worker(\/|$|\?)/, method: 'GET', body: fixtures.mediaWorker() },
      ],
    });

    expect(app.querySelector('h2')?.textContent || '').toMatch(/media|媒體/i);
    const tables = app.querySelectorAll('table');
    expect(tables.length).toBeGreaterThanOrEqual(1);
    const text = app.textContent || '';
    expect(text).not.toMatch(/\bmedia\.empty\b/);
    expect(text).not.toMatch(/\berrors\.feature\./);
  });

  it('shows localized empty state when lists empty', async () => {
    const { app } = await renderAdminPage('media', {
      routes: [
        { match: '/admin/api/me', body: fixtures.me() },
        {
          match: /\/media\/assets/,
          method: 'GET',
          body: { object: 'list', total: 0, data: [] },
        },
        {
          match: /\/media\/jobs/,
          method: 'GET',
          body: { object: 'list', total: 0, data: [] },
        },
        { match: /\/media\/worker(\/|$|\?)/, method: 'GET', body: fixtures.mediaWorker() },
      ],
    });
    const text = app.textContent || '';
    expect(text.length).toBeGreaterThan(10);
    expect(text).not.toMatch(/\bmedia\.[a-zA-Z]+\b/);
  });

  it('shows worker status, Start/Stop, and weights-missing hint', async () => {
    const { app } = await renderAdminPage('media');
    const text = app.textContent || '';
    expect(app.querySelector('#media-worker-panel')).toBeTruthy();
    expect(app.querySelector('#media-worker-start')).toBeTruthy();
    expect(app.querySelector('#media-worker-stop')).toBeTruthy();
    expect(text).toMatch(/a cat/);
    expect(text).toMatch(/sdxl-turbo/i);
    expect(app.querySelector('#media-worker-unreachable')).toBeTruthy();
  });

  it('Start worker posts /media/worker/start', async () => {
    const { app, fetchMock } = await renderAdminPage('media', {
      routes: [
        { match: '/admin/api/me', body: fixtures.me() },
        { match: /\/media\/assets/, method: 'GET', body: fixtures.mediaAssets() },
        { match: /\/media\/jobs/, method: 'GET', body: fixtures.mediaJobs() },
        { match: /\/media\/worker(\/|$|\?)/, method: 'GET', body: fixtures.mediaWorker() },
        {
          match: /\/media\/worker\/start/,
          method: 'POST',
          status: 400,
          body: {
            error: {
              code: 'validation_error',
              message: 'venv missing',
              details: { reason: 'venv_missing' },
            },
          },
        },
      ],
    });
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    app.querySelector('#media-worker-start')?.dispatchEvent(new Event('click'));
    await vi.waitFor(() => {
      const urls = fetchMock.mock.calls.map((c) => String(c[0]));
      expect(urls.some((u) => u.includes('/media/worker/start'))).toBe(true);
    });
    err.mockRestore();
  });
});
