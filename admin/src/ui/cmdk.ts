import { ICONS, navIcon } from './icons';
import { setThemeMode } from './theme';
import { showToast } from './toast';
import { resolveGatewayBaseUrl } from './code-snippets';

export interface CmdkItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  keywords?: string;
  iconHtml: string;
  run: () => void;
}

interface CmdkConfig {
  getItems: () => CmdkItem[];
  placeholder?: () => string;
  emptyText?: () => string;
  footerHint?: () => string;
}

let activeCfg: CmdkConfig | null = null;
let selectedIdx = 0;
let visibleItems: CmdkItem[] = [];
let globalKeyBound = false;

function esc(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function isCommandPaletteOpen(): boolean {
  return typeof document !== 'undefined' && Boolean(document.getElementById('ysk-cmdk-back'));
}

export function closeCommandPalette(): void {
  if (typeof document === 'undefined') return;
  document.getElementById('ysk-cmdk-back')?.remove();
  document.body?.classList.remove('ysk-cmdk-open');
}

function paintResults(query: string): void {
  if (!activeCfg || typeof document === 'undefined') return;
  const listEl = document.getElementById('ysk-cmdk-list');
  if (!listEl) return;

  const q = query.trim().toLowerCase();
  const all = activeCfg.getItems();
  visibleItems = q
    ? all.filter((it) => {
        const hay = `${it.label} ${it.group} ${it.hint || ''} ${it.keywords || ''}`.toLowerCase();
        return q.split(/\s+/).every((tok) => hay.includes(tok));
      })
    : all;

  if (selectedIdx >= visibleItems.length) selectedIdx = 0;

  if (!visibleItems.length) {
    listEl.innerHTML = `<div class="ysk-cmdk-empty">${esc(activeCfg.emptyText?.() || 'No matching commands')}</div>`;
    return;
  }

  let html = '';
  let lastGroup = '';
  visibleItems.forEach((item, idx) => {
    if (item.group !== lastGroup) {
      lastGroup = item.group;
      html += `<div class="ysk-cmdk-group">${esc(lastGroup)}</div>`;
    }
    const active = idx === selectedIdx;
    html += `
      <button type="button" class="ysk-cmdk-item ${active ? 'is-selected' : ''}" data-cmdk-idx="${idx}" role="option" aria-selected="${active}">
        <span class="ysk-cmdk-item-icon">${item.iconHtml}</span>
        <span class="ysk-cmdk-item-label">${esc(item.label)}</span>
        ${item.hint ? `<span class="ysk-cmdk-item-hint">${esc(item.hint)}</span>` : ''}
      </button>`;
  });
  listEl.innerHTML = html;

  listEl.querySelectorAll('[data-cmdk-idx]').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      const i = Number(el.getAttribute('data-cmdk-idx') || 0);
      selectedIdx = i;
      listEl.querySelectorAll('[data-cmdk-idx]').forEach((row, rIdx) => {
        row.classList.toggle('is-selected', rIdx === selectedIdx);
        row.setAttribute('aria-selected', rIdx === selectedIdx ? 'true' : 'false');
      });
    });
    el.addEventListener('click', (ev) => {
      ev.preventDefault();
      const i = Number(el.getAttribute('data-cmdk-idx') || 0);
      const target = visibleItems[i];
      closeCommandPalette();
      target?.run();
    });
  });

  const activeEl = listEl.querySelector('.ysk-cmdk-item.is-selected') as HTMLElement | null;
  activeEl?.scrollIntoView?.({ block: 'nearest' });
}

export function openCommandPalette(): void {
  if (!activeCfg || typeof document === 'undefined') return;
  closeCommandPalette();
  selectedIdx = 0;

  const back = document.createElement('div');
  back.id = 'ysk-cmdk-back';
  back.className = 'ysk-cmdk-back';
  back.innerHTML = `
    <div class="ysk-cmdk-dialog" role="dialog" aria-modal="true" aria-label="Command Palette">
      <div class="ysk-cmdk-search-row">
        <span class="ysk-cmdk-search-icon">${ICONS.search}</span>
        <input type="text" id="ysk-cmdk-input" class="ysk-cmdk-input" placeholder="${esc(activeCfg.placeholder?.() || 'Type a command or jump to page...')}" autocomplete="off" spellcheck="false" />
        <kbd class="ysk-kbd">ESC</kbd>
      </div>
      <div class="ysk-cmdk-list" id="ysk-cmdk-list" role="listbox"></div>
      <div class="ysk-cmdk-foot">
        <span><kbd class="ysk-kbd">↑↓</kbd> Navigate</span>
        <span><kbd class="ysk-kbd">↵</kbd> Select</span>
        <span><kbd class="ysk-kbd">⌘K</kbd> ${esc(activeCfg.footerHint?.() || 'Quick Jump')}</span>
      </div>
    </div>
  `;

  document.body.appendChild(back);
  document.body.classList.add('ysk-cmdk-open');
  paintResults('');

  const input = document.getElementById('ysk-cmdk-input') as HTMLInputElement | null;
  back.addEventListener('click', (e) => {
    if (e.target === back) closeCommandPalette();
  });

  input?.addEventListener('input', () => {
    selectedIdx = 0;
    paintResults(input.value);
  });

  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeCommandPalette();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (visibleItems.length) {
        selectedIdx = (selectedIdx + 1) % visibleItems.length;
        paintResults(input.value);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (visibleItems.length) {
        selectedIdx = (selectedIdx - 1 + visibleItems.length) % visibleItems.length;
        paintResults(input.value);
      }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const target = visibleItems[selectedIdx];
      if (target) {
        closeCommandPalette();
        target.run();
      }
    }
  });

  requestAnimationFrame(() => input?.focus());
}

export function initCommandPalette(cfg: CmdkConfig): void {
  activeCfg = cfg;
  if (globalKeyBound || typeof window === 'undefined') return;
  globalKeyBound = true;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isCommandPaletteOpen()) {
      e.preventDefault();
      closeCommandPalette();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (isCommandPaletteOpen()) closeCommandPalette();
      else openCommandPalette();
    }
  });
}

export function buildStandardCmdkActions(opts: {
  pages: Array<{ id: string; group: string; label: string; keywords?: string }>;
  onNavigate: (pageId: string) => void;
  t: (key: string) => string;
  onCopyUrl?: () => void;
}): CmdkItem[] {
  const navItems: CmdkItem[] = opts.pages.map((p) => ({
    id: `nav:${p.id}`,
    group: p.group,
    label: p.label,
    hint: `#/${p.id === 'apiFeatures' ? 'api-features' : p.id}`,
    keywords: `${p.id} ${p.keywords || ''}`,
    iconHtml: navIcon(p.id),
    run: () => opts.onNavigate(p.id),
  }));

  const base = resolveGatewayBaseUrl();
  const quickGroup = opts.t('shell.cmdQuickActions') !== 'shell.cmdQuickActions'
    ? opts.t('shell.cmdQuickActions')
    : 'Quick Actions';

  const actions: CmdkItem[] = [
    {
      id: 'act:copy-v1',
      group: quickGroup,
      label:
        opts.t('shell.cmdCopyEndpoint') !== 'shell.cmdCopyEndpoint'
          ? opts.t('shell.cmdCopyEndpoint')
          : 'Copy OpenAI Base URL (/v1)',
      hint: `${base}/v1`,
      keywords: 'copy url endpoint openai base v1',
      iconHtml: ICONS.copy,
      run: () => {
        if (opts.onCopyUrl) {
          opts.onCopyUrl();
          return;
        }
        navigator.clipboard?.writeText(`${base}/v1`).catch(() => {});
        showToast(`${base}/v1`, 'success');
      },
    },
    {
      id: 'act:theme-dark',
      group: quickGroup,
      label:
        opts.t('shell.themeDark') !== 'shell.themeDark'
          ? opts.t('shell.themeDark')
          : 'Switch to Dark Theme',
      hint: 'Obsidian',
      keywords: 'dark mode theme night obsidian',
      iconHtml: ICONS.moon,
      run: () => setThemeMode('dark'),
    },
    {
      id: 'act:theme-light',
      group: quickGroup,
      label:
        opts.t('shell.themeLight') !== 'shell.themeLight'
          ? opts.t('shell.themeLight')
          : 'Switch to Light Theme',
      hint: 'Crisp',
      keywords: 'light mode theme day white',
      iconHtml: ICONS.sun,
      run: () => setThemeMode('light'),
    },
  ];

  return [...navItems, ...actions];
}
