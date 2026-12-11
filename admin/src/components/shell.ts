import {
  FOOTER_NAV_ITEMS,
  NAV_GROUPS,
  NAV_ITEMS,
  type PageId,
} from '../config/constants';
import { escapeHtml } from '../lib/dom';
import { applyOverflowTitles } from '../lib/table-text';
import { t, tf, langSwitchHtml, bindLangSwitch } from '../i18n';
import { APP_VERSION } from '../lib/app-version';
import { ICONS, navIcon } from '../ui/icons';
import { bindThemeSwitch, themeSwitchHtml } from '../ui/theme';
import {
  buildStandardCmdkActions,
  initCommandPalette,
  openCommandPalette,
} from '../ui/cmdk';
import {
  getState,
  logout,
  setPage,
  onErr,
} from '../state/store';

function tr(key: string, fallback: string): string {
  const val = t(key);
  return val === key ? fallback : val;
}

function pageTitle(page: PageId): string {
  const item = NAV_ITEMS.find((n) => n.id === page);
  return item ? tr(item.labelKey, item.id) : t('brand');
}

function pageGroupTitle(page: PageId): string {
  for (const g of NAV_GROUPS) {
    if (g.items.some((i) => i.id === page)) {
      return tr(g.labelKey, g.fallback);
    }
  }
  return t('brand');
}

function navBtn(id: PageId, label: string, current: PageId): string {
  return `<button type="button" class="nav-btn ${current === id ? 'active' : ''}" data-nav="${id}">${navIcon(id)}<span class="nav-btn-label">${escapeHtml(label)}</span></button>`;
}

export function poweredByFooter(): string {
  return `
  <footer class="site-footer">
    <a class="powered-by" href="https://ysk.hk/" target="_blank" rel="noopener noreferrer">
      <img src="/admin/assets/logo.svg" alt="" width="22" height="22" />
      <span>${escapeHtml(t('common.powered'))} <strong>YSK Limited</strong></span>
    </a>
  </footer>`;
}

/** App chrome — grouped sidebar + global telemetry header + main content slot */
export function shell(content: string): string {
  const st = getState();
  const groupsHtml = NAV_GROUPS.map((g) => {
    const gLabel = tr(g.labelKey, g.fallback);
    const itemsHtml = g.items
      .map((n) => navBtn(n.id, tr(n.labelKey, n.id), st.page))
      .join('');
    return `
      <div class="nav-group">
        <div class="nav-group-label">${escapeHtml(gLabel)}</div>
        ${itemsHtml}
      </div>`;
  }).join('');

  const footLinksHtml = FOOTER_NAV_ITEMS.map((n) =>
    navBtn(n.id, tr(n.labelKey, n.id), st.page),
  ).join('');

  const themeHtml = themeSwitchHtml({
    light: tr('shell.themeLight', 'Light'),
    dark: tr('shell.themeDark', 'Dark'),
    system: tr('shell.themeAuto', 'Auto'),
    aria: tr('shell.themeLabel', 'Theme'),
  });

  return `
  <div class="app-shell">
    <header class="mobile-bar">
      <button type="button" class="icon-btn" id="nav-open" aria-label="${escapeHtml(t('shell.menu'))}">${ICONS.menu}</button>
      <div class="mobile-title">${escapeHtml(pageTitle(st.page))}</div>
      ${themeHtml}
      ${langSwitchHtml()}
      <button type="button" class="btn ghost sm" id="btn-logout-mobile">${escapeHtml(t('logout'))}</button>
    </header>
    <div class="layout">
      <button type="button" class="sidebar-backdrop" id="nav-backdrop" aria-label="${escapeHtml(t('shell.closeMenu'))}"></button>
      <aside class="sidebar" id="sidebar">
        <div class="brand">
          <img class="brand-logo" src="/admin/assets/logo.svg" alt="YSK" width="40" height="40" />
          <div class="brand-text">
            <strong>${escapeHtml(t('brand'))}</strong>
            <small>${escapeHtml(t('brandSub'))}</small>
          </div>
        </div>
        <nav class="nav-scroll" aria-label="Primary">
          ${groupsHtml}
        </nav>
        <div class="sidebar-foot">
          <div class="sidebar-foot-links">${footLinksHtml}</div>
          <div class="sidebar-foot-meta">
            <div class="sidebar-version" title="YSK Omni">${escapeHtml(tf('common.appVersion', { v: APP_VERSION }))}</div>
          </div>
          <button class="btn secondary sm logout-btn" id="btn-logout">${escapeHtml(t('logout'))}</button>
        </div>
      </aside>
      <div class="main-col">
        <header class="global-header">
          <div class="global-header-left">
            <span class="gh-crumb-group">${escapeHtml(pageGroupTitle(st.page))}</span>
            <span class="gh-crumb-sep" aria-hidden="true">/</span>
            <span class="gh-crumb-page">${escapeHtml(pageTitle(st.page))}</span>
          </div>
          <div class="global-header-right">
            <button type="button" class="cmdk-trigger" id="btn-cmdk" title="⌘K">
              ${ICONS.search}
              <span>${escapeHtml(tr('shell.quickJump', 'Quick Jump'))}</span>
              <kbd class="ysk-kbd">⌘K</kbd>
            </button>
            ${themeHtml}
            ${langSwitchHtml()}
          </div>
        </header>
        <main class="main" id="main-view">
          <div id="flash-error" class="error-box" ${st.error ? '' : 'hidden'}>${escapeHtml(st.error)}</div>
          <div id="page-slot">${content}</div>
        </main>
      </div>
    </div>
    ${poweredByFooter()}
  </div>
  ${st.modal || ''}
  `;
}

function closeNav(): void {
  document.body.classList.remove('nav-open');
}

function openNav(): void {
  document.body.classList.add('nav-open');
}

/** Bind shell chrome events after render. `rerender` re-runs full app render. */
export function bindShell(rerender: () => void): void {
  closeNav();
  document.querySelectorAll('[data-nav]').forEach((b) => {
    (b as HTMLElement).onclick = () => {
      closeNav();
      const id = (b as HTMLElement).dataset.nav as PageId;
      if (id) setPage(id);
    };
  });
  const logoutHandler = () => logout(true);
  document.getElementById('btn-logout')?.addEventListener('click', logoutHandler);
  document
    .getElementById('btn-logout-mobile')
    ?.addEventListener('click', logoutHandler);
  document.getElementById('nav-open')?.addEventListener('click', openNav);
  document.getElementById('nav-backdrop')?.addEventListener('click', closeNav);
  document.getElementById('btn-cmdk')?.addEventListener('click', () => {
    openCommandPalette();
  });

  initCommandPalette({
    placeholder: () => tr('shell.cmdPlaceholder', 'Search pages or run action...'),
    emptyText: () => tr('shell.cmdEmpty', 'No matching commands'),
    footerHint: () => tr('shell.quickJump', 'Quick Jump'),
    getItems: () =>
      buildStandardCmdkActions({
        pages: NAV_GROUPS.flatMap((g) =>
          g.items.map((it) => ({
            id: it.id,
            group: tr(g.labelKey, g.fallback),
            label: tr(it.labelKey, it.id),
          })),
        ),
        onNavigate: (id) => setPage(id as PageId),
        t,
      }),
  });

  applyOverflowTitles(document.getElementById('page-slot') || document);
  bindThemeSwitch(document);
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') closeNav();
    },
    { once: true },
  );
  bindLangSwitch(() => {
    try {
      rerender();
    } catch (e) {
      onErr(e);
    }
  });
}
