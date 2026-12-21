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

const ARCH_GRID_GUIDES_HTML = `
  <div class="arch-grid-guides" aria-hidden="true">
    <div class="arch-grid-guides__inner">
      <div class="arch-grid-guides__col"></div>
      <div class="arch-grid-guides__col"></div>
      <div class="arch-grid-guides__col"></div>
      <div class="arch-grid-guides__col"></div>
      <div class="arch-grid-guides__col"></div>
    </div>
  </div>`;

let activeMegaGroup = '';
let shellEscBound = false;

function pageGroupId(page: PageId): string {
  for (const g of NAV_GROUPS) {
    if (g.items.some((i) => i.id === page)) return g.id;
  }
  return '';
}

function closeMega(): void {
  activeMegaGroup = '';
  document.querySelectorAll('[data-mega-trigger]').forEach((b) => {
    b.setAttribute('aria-expanded', 'false');
  });
  document.querySelectorAll<HTMLElement>('[data-mega-panel]').forEach((p) => {
    p.hidden = true;
  });
  const bd = document.getElementById('mega-backdrop');
  if (bd) bd.hidden = true;
}

function toggleMega(groupId: string): void {
  if (!groupId || activeMegaGroup === groupId) {
    closeMega();
    return;
  }
  activeMegaGroup = groupId;
  document.querySelectorAll<HTMLElement>('[data-mega-trigger]').forEach((b) => {
    b.setAttribute('aria-expanded', b.dataset.megaTrigger === groupId ? 'true' : 'false');
  });
  document.querySelectorAll<HTMLElement>('[data-mega-panel]').forEach((p) => {
    p.hidden = p.dataset.megaPanel !== groupId;
  });
  const bd = document.getElementById('mega-backdrop');
  if (bd) bd.hidden = false;
}

export function poweredByFooter(showNav = true): string {
  const st = getState();
  const linksHtml = showNav
    ? `<div class="site-footer-links">${FOOTER_NAV_ITEMS.map(
        (n) =>
          `<button type="button" class="site-footer-link ${st.page === n.id ? 'active' : ''}" data-nav="${n.id}">${escapeHtml(tr(n.labelKey, n.id))}</button>`,
      ).join('')}</div>`
    : '';
  return `
  <footer class="site-footer">
    <div class="arch-shell site-footer-inner">
      <a class="powered-by" href="https://ysk.hk/" target="_blank" rel="noopener noreferrer">
        <img src="/admin/assets/logo.svg" alt="" width="22" height="22" />
        <span>${escapeHtml(t('common.powered'))} <strong>YSK Limited</strong></span>
      </a>
      ${linksHtml}
      <div class="site-footer-meta">
        <div class="sidebar-version" title="YSK Omni">${escapeHtml(tf('common.appVersion', { v: APP_VERSION }))}</div>
      </div>
    </div>
  </footer>`;
}

/** App chrome — ysk.hk fixed 66px mega-navbar + 5-col grid guides + mobile drawer */
export function shell(content: string): string {
  const st = getState();
  const curGroup = pageGroupId(st.page);

  const megaTriggersHtml = NAV_GROUPS.map((g) => {
    const gLabel = tr(g.labelKey, g.fallback);
    const isCur = curGroup === g.id ? 'is-current' : '';
    return `<button type="button" class="ysk-mega-trigger ${isCur}" data-mega-trigger="${g.id}" aria-expanded="false" aria-controls="mega-panel-${g.id}"><span>${escapeHtml(gLabel)}</span><span class="ysk-mega-caret" aria-hidden="true">▾</span></button>`;
  }).join('');

  const megaPanelsHtml = NAV_GROUPS.map((g, gi) => {
    const gLabel = tr(g.labelKey, g.fallback);
    const gNum = String(gi + 1).padStart(2, '0');
    const gEnd = String(g.items.length).padStart(2, '0');
    const cardsHtml = g.items
      .map((item) => {
        const lbl = tr(item.labelKey, item.id);
        return `<button type="button" class="ysk-mega-card ${st.page === item.id ? 'active' : ''}" data-nav="${item.id}"><span class="ysk-mega-card-left">${navIcon(item.id)}<span class="ysk-mega-card-label">${escapeHtml(lbl)}</span></span><span class="ysk-mega-card-arrow" aria-hidden="true">→</span></button>`;
      })
      .join('');
    const footQuickHtml = FOOTER_NAV_ITEMS.map(
      (item) =>
        `<button type="button" class="ysk-mega-foot-link ${st.page === item.id ? 'active' : ''}" data-nav="${item.id}">${navIcon(item.id)}<span>${escapeHtml(tr(item.labelKey, item.id))}</span></button>`,
    ).join('');
    return `
      <div class="ysk-mega-panel" id="mega-panel-${g.id}" data-mega-panel="${g.id}" hidden>
        <div class="arch-shell">
          <div class="ysk-mega-head">
            <span class="ysk-kicker">${gNum} // ${escapeHtml(gLabel)}</span>
            <span class="ysk-mega-index">01 — ${gEnd}</span>
          </div>
          <div class="ysk-mega-grid">${cardsHtml}</div>
          <div class="ysk-mega-foot">
            <div class="ysk-mega-foot-links">${footQuickHtml}</div>
            <span class="ysk-mega-index">${escapeHtml(tf('common.appVersion', { v: APP_VERSION }))}</span>
          </div>
        </div>
      </div>`;
  }).join('');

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
  ${ARCH_GRID_GUIDES_HTML}
  <div class="app-shell ysk-shell">
    <header class="ysk-navbar" id="site-navbar">
      <div class="arch-shell ysk-navbar-row">
        <button type="button" class="ysk-brand" data-nav="dashboard" title="${escapeHtml(t('nav.dashboard'))}">
          <img src="/admin/assets/logo.svg" alt="YSK" width="32" height="32" />
          <span class="ysk-brand-wordmark">YSK<span class="ysk-brand-accent">.OMNI</span></span>
        </button>
        <nav class="ysk-nav-links" aria-label="Primary">
          ${megaTriggersHtml}
        </nav>
        <div class="ysk-nav-actions">
          <button type="button" class="cmdk-trigger" id="btn-cmdk" title="⌘K">
            ${ICONS.search}
            <span>${escapeHtml(tr('shell.quickJump', 'Quick Jump'))}</span>
            <kbd class="ysk-kbd">⌘K</kbd>
          </button>
          ${themeHtml}
          ${langSwitchHtml()}
          <button type="button" class="ysk-nav-logout" id="btn-logout">${escapeHtml(t('logout'))}</button>
          <button type="button" class="ysk-mobile-toggle" id="nav-open" aria-label="${escapeHtml(t('shell.menu'))}">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 5.5H17M3 10H17M3 14.5H17" stroke="currentColor" stroke-width="1.6"></path></svg>
          </button>
        </div>
      </div>
      ${megaPanelsHtml}
    </header>
    <button type="button" class="ysk-mega-backdrop" id="mega-backdrop" hidden aria-label="${escapeHtml(t('shell.closeMenu'))}"></button>
    <div class="ysk-subbar">
      <div class="arch-shell ysk-subbar-inner">
        <div class="global-header-left">
          <span class="gh-crumb-group">${escapeHtml(pageGroupTitle(st.page))}</span>
          <span class="gh-crumb-sep" aria-hidden="true">/</span>
          <span class="gh-crumb-page">${escapeHtml(pageTitle(st.page))}</span>
        </div>
      </div>
    </div>
    <div class="layout">
      <button type="button" class="sidebar-backdrop" id="nav-backdrop" aria-label="${escapeHtml(t('shell.closeMenu'))}"></button>
      <aside class="sidebar ysk-mobile-drawer" id="sidebar" aria-label="Mobile menu">
        <div class="ysk-drawer-head">
          <div class="ysk-brand">
            <img src="/admin/assets/logo.svg" alt="YSK" width="28" height="28" />
            <span class="ysk-brand-wordmark">YSK<span class="ysk-brand-accent">.OMNI</span></span>
          </div>
          <button type="button" class="icon-btn" id="nav-close" aria-label="${escapeHtml(t('shell.closeMenu'))}">${ICONS.close}</button>
        </div>
        <div class="ysk-drawer-controls">
          <button type="button" class="cmdk-trigger" id="btn-cmdk-mobile" style="width:100%;justify-content:center">${ICONS.search}<span>${escapeHtml(tr('shell.quickJump', 'Quick Jump'))}</span></button>
          ${langSwitchHtml()}
        </div>
        <nav class="nav-scroll" aria-label="Primary mobile">
          ${groupsHtml}
        </nav>
        <div class="sidebar-foot">
          <div class="sidebar-foot-links">${footLinksHtml}</div>
          <button type="button" class="btn secondary sm logout-btn" id="btn-logout-mobile">${escapeHtml(t('logout'))}</button>
        </div>
      </aside>
      <div class="main-col">
        <main class="main" id="main-view">
          <div id="flash-error" class="error-box" ${st.error ? '' : 'hidden'}>${escapeHtml(st.error)}</div>
          <div id="page-slot">${content}</div>
        </main>
      </div>
    </div>
    ${poweredByFooter(true)}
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
  closeMega();
  document.querySelectorAll('[data-nav]').forEach((b) => {
    (b as HTMLElement).onclick = () => {
      closeMega();
      closeNav();
      const id = (b as HTMLElement).dataset.nav as PageId;
      if (id) setPage(id);
    };
  });
  document.querySelectorAll<HTMLElement>('[data-mega-trigger]').forEach((btn) => {
    btn.onclick = (ev) => {
      ev.stopPropagation();
      toggleMega(btn.dataset.megaTrigger || '');
    };
  });
  document.getElementById('mega-backdrop')?.addEventListener('click', closeMega);

  const logoutHandler = () => {
    closeMega();
    closeNav();
    logout(true);
  };
  document.getElementById('btn-logout')?.addEventListener('click', logoutHandler);
  document
    .getElementById('btn-logout-mobile')
    ?.addEventListener('click', logoutHandler);
  document.getElementById('nav-open')?.addEventListener('click', () => {
    closeMega();
    openNav();
  });
  document.getElementById('nav-close')?.addEventListener('click', closeNav);
  document.getElementById('nav-backdrop')?.addEventListener('click', closeNav);
  document.getElementById('btn-cmdk')?.addEventListener('click', () => {
    closeMega();
    openCommandPalette();
  });
  document.getElementById('btn-cmdk-mobile')?.addEventListener('click', () => {
    closeNav();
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
        onNavigate: (id) => {
          closeMega();
          closeNav();
          setPage(id as PageId);
        },
        t,
      }),
  });

  applyOverflowTitles(document.getElementById('page-slot') || document);
  bindThemeSwitch(document);
  if (!shellEscBound) {
    shellEscBound = true;
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeMega();
        closeNav();
      }
    });
  }
  bindLangSwitch(() => {
    try {
      closeMega();
      rerender();
    } catch (e) {
      onErr(e);
    }
  });
}
