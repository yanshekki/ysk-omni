import { ICONS } from './icons';

export type ToastTone = 'success' | 'error' | 'info' | 'warn';

function esc(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ensureToastHost(): HTMLElement | null {
  if (typeof document === 'undefined' || !document.body) return null;
  let host = document.getElementById('ysk-toast-stack');
  if (!host) {
    host = document.createElement('div');
    host.id = 'ysk-toast-stack';
    host.className = 'ysk-toast-stack';
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
  }
  return host;
}

export function showToast(
  message: string,
  tone: ToastTone = 'info',
  durationMs = 3200,
): void {
  const host = ensureToastHost();
  if (!host || !message) return;

  const item = document.createElement('div');
  item.className = `ysk-toast ysk-toast--${tone}`;
  const icon =
    tone === 'success'
      ? ICONS.check
      : tone === 'error'
        ? ICONS.ddos
        : tone === 'warn'
          ? ICONS.zap
          : ICONS.chat;

  item.innerHTML = `
    <span class="ysk-toast-icon">${icon}</span>
    <span class="ysk-toast-msg">${esc(message)}</span>
    <button type="button" class="ysk-toast-x" aria-label="Close">${ICONS.close}</button>
  `;

  const dismiss = () => {
    item.classList.add('is-leaving');
    setTimeout(() => item.remove(), 180);
  };

  item.querySelector('.ysk-toast-x')?.addEventListener('click', dismiss);
  host.appendChild(item);

  // Cap stack at 4 visible items
  while (host.children.length > 4) {
    host.firstElementChild?.remove();
  }

  if (durationMs > 0) {
    setTimeout(dismiss, durationMs);
  }
}
