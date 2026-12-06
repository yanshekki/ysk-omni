import { ICONS } from './icons';

export type ThemeMode = 'light' | 'dark' | 'system';

export const THEME_KEY = 'ysk_admin_theme';

let currentMode: ThemeMode = readStoredTheme();

function readStoredTheme(): ThemeMode {
  try {
    if (typeof localStorage !== 'undefined') {
      const v = localStorage.getItem(THEME_KEY);
      if (v === 'light' || v === 'dark' || v === 'system') return v;
    }
  } catch {
    /* ignore */
  }
  return 'system';
}

export function resolveEffectiveTheme(mode: ThemeMode = currentMode): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  try {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    /* ignore */
  }
  return 'light';
}

export function applyTheme(mode: ThemeMode = currentMode): void {
  currentMode = mode;
  if (typeof document === 'undefined' || !document.documentElement) return;
  const effective = resolveEffectiveTheme(mode);
  document.documentElement.setAttribute('data-theme', effective);
  document.documentElement.setAttribute('data-theme-mode', mode);
  document.documentElement.style.colorScheme = effective;
}

export function getThemeMode(): ThemeMode {
  return currentMode;
}

export function setThemeMode(mode: ThemeMode): void {
  currentMode = mode;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(THEME_KEY, mode);
    }
  } catch {
    /* ignore */
  }
  applyTheme(mode);
  syncThemeSwitchDom();
}

export function cycleThemeMode(): ThemeMode {
  const order: ThemeMode[] = ['light', 'dark', 'system'];
  const next = order[(order.indexOf(currentMode) + 1) % order.length];
  setThemeMode(next);
  return next;
}

export function themeSwitchHtml(labels?: {
  light?: string;
  dark?: string;
  system?: string;
  aria?: string;
}): string {
  const lLight = labels?.light || 'Light';
  const lDark = labels?.dark || 'Dark';
  const lSys = labels?.system || 'Auto';
  const aria = labels?.aria || 'Theme';
  return `
  <div class="theme-seg" data-theme-seg role="group" aria-label="${aria}">
    <button type="button" class="theme-seg-btn ${currentMode === 'light' ? 'is-active' : ''}" data-set-theme="light" title="${lLight}" aria-label="${lLight}" aria-pressed="${currentMode === 'light'}">${ICONS.sun}</button>
    <button type="button" class="theme-seg-btn ${currentMode === 'dark' ? 'is-active' : ''}" data-set-theme="dark" title="${lDark}" aria-label="${lDark}" aria-pressed="${currentMode === 'dark'}">${ICONS.moon}</button>
    <button type="button" class="theme-seg-btn ${currentMode === 'system' ? 'is-active' : ''}" data-set-theme="system" title="${lSys}" aria-label="${lSys}" aria-pressed="${currentMode === 'system'}">${ICONS.monitor}</button>
  </div>`;
}

export function syncThemeSwitchDom(): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-set-theme]').forEach((el) => {
    const m = el.getAttribute('data-set-theme') as ThemeMode;
    const active = m === currentMode;
    el.classList.toggle('is-active', active);
    el.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

export function bindThemeSwitch(root: ParentNode = document): void {
  root.querySelectorAll('[data-set-theme]').forEach((btn) => {
    (btn as HTMLElement).onclick = (ev) => {
      ev.stopPropagation();
      const mode = btn.getAttribute('data-set-theme') as ThemeMode;
      if (mode === 'light' || mode === 'dark' || mode === 'system') {
        setThemeMode(mode);
      }
    };
  });
}

// Listen to OS dark/light changes when in 'system' mode
if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  try {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener?.('change', () => {
      if (currentMode === 'system') applyTheme('system');
    });
  } catch {
    /* ignore */
  }
}

applyTheme(currentMode);
