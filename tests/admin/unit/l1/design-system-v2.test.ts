import { describe, expect, it } from 'vitest';
import { ICONS, navIcon } from '../../../../admin/src/ui/icons';
import {
  renderDonutRingSvg,
  renderHourlyAreaChartSvg,
} from '../../../../admin/src/ui/charts';
import { buildDeveloperSnippets } from '../../../../admin/src/ui/code-snippets';
import {
  cycleThemeMode,
  getThemeMode,
  setThemeMode,
  themeSwitchHtml,
} from '../../../../admin/src/ui/theme';
import { NAV_GROUPS, NAV_ITEMS } from '../../../../admin/src/config/constants';

describe('YSK Design System 2.0 primitives', () => {
  it('provides vector SVG icons for all 18 navigation pages', () => {
    expect(NAV_ITEMS).toHaveLength(18);
    expect(NAV_GROUPS).toHaveLength(4);
    for (const item of NAV_ITEMS) {
      const svg = navIcon(item.id);
      expect(svg, item.id).toContain('<svg');
      expect(svg, item.id).toContain('ui-icon');
    }
    expect(ICONS.moon).toContain('<svg');
    expect(ICONS.search).toContain('<svg');
  });

  it('cycles theme modes cleanly between light, dark, and system', () => {
    setThemeMode('light');
    expect(getThemeMode()).toBe('light');
    expect(cycleThemeMode()).toBe('dark');
    expect(cycleThemeMode()).toBe('system');
    expect(themeSwitchHtml()).toContain('data-set-theme="dark"');
  });

  it('renders pure SVG donut ring and 24h area chart without errors', () => {
    const ring = renderDonutRingSvg(96.5, 'ok', 44);
    expect(ring).toContain('ysk-donut--ok');
    expect(ring).toContain('<circle');

    const area = renderHourlyAreaChartSvg([
      { hour: '10:00', ok: 12, err: 1, avgMs: 180 },
      { hour: '11:00', ok: 24, err: 0, avgMs: 145 },
    ]);
    expect(area).toContain('ysk-area-chart');
    expect(area).toContain('10:00');
  });

  it('builds copy-ready cURL, TypeScript, Python, Anthropic, and IDE snippets', () => {
    const tabs = buildDeveloperSnippets({
      baseUrl: 'http://127.0.0.1:3850',
      apiKey: 'omni_live_demo123',
      model: 'Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q4_K_M',
      systemPrompt: 'Be concise.',
      userPrompt: 'Hello!',
      temperature: 0.4,
      maxTokens: 512,
    });
    expect(tabs.map((t) => t.id)).toEqual([
      'curl',
      'ts',
      'py',
      'anthropic',
      'ide',
    ]);
    expect(tabs[0].code).toContain('Authorization: Bearer omni_live_demo123');
    expect(tabs[1].code).toContain("baseURL: 'http://127.0.0.1:3850/v1'");
    expect(tabs[4].code).toContain('/v1/embeddings');
  });
});
