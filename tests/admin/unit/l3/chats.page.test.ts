/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { installBrowserShim, resetSessionStore } from '../../helpers/browser-shim';
import { assertNoRawI18nKeys, renderAdminPage } from '../../helpers/render-harness';
import { fixtures } from '../../helpers/fixtures';

installBrowserShim();

describe('L3 chats.page', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    resetSessionStore();
    vi.resetModules();
  });

  it('renders chat list table', async () => {
    const { app } = await renderAdminPage('chats', {
      routes: [
        { match: '/admin/api/me', body: fixtures.me() },
        { match: /\/chats/, body: fixtures.chatsList() },
        { match: /\/models/, body: fixtures.models() },
        { match: /\/keys/, body: fixtures.keysList() },
      ],
    });
    assertNoRawI18nKeys(app);
    expect(app.querySelector('table') || app.querySelector('h2')).toBeTruthy();
  });

  it('puts full long ids on native title and keeps them in a data-table', async () => {
    const requestId = 'req_5ec7459bfe384eef8bb5272';
    const model =
      'Kujirachan/Qwen4-35B-A3B-CHiPS-Abliterated-GGUF:UD-Q4_K_M';
    const prompt = '[{"role":"user","content":"hi"}]';
    const reply = 'data: {"choices":[{"finish_reason":"stop"}]}';
    const list = fixtures.chatsList() as {
      items: Array<Record<string, unknown>>;
    };
    list.items = [
      {
        ...list.items[0],
        requestId,
        model,
        promptPreview: prompt,
        contentPreview: reply,
        apiKey: { name: 'bootstrap-admin', keyPrefix: 'omni_live_SuheAG' },
      },
    ];

    const { app } = await renderAdminPage('chats', {
      routes: [
        { match: '/admin/api/me', body: fixtures.me() },
        { match: /\/chats/, body: list },
        { match: /\/models/, body: fixtures.models() },
        { match: /\/keys/, body: fixtures.keysList() },
      ],
    });

    const table = app.querySelector('table.data-table');
    expect(table).toBeTruthy();
    const reqEl = app.querySelector('.cell-primary') as HTMLElement;
    expect(reqEl.textContent).toContain(requestId);
    expect(reqEl.getAttribute('title')).toBe(requestId);
    const modelTd = [...app.querySelectorAll('td')].find(
      (td) => td.textContent === model,
    );
    expect(modelTd?.getAttribute('title')).toBe(model);
    const previews = [...app.querySelectorAll('.preview-text')] as HTMLElement[];
    expect(previews[0]?.getAttribute('title')).toBe(prompt);
    expect(previews[1]?.getAttribute('title')).toBe(reply);
  });
});
