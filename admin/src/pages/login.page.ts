import { appRoot, escapeHtml } from '../lib/dom';
import { t, langSwitchHtml, bindLangSwitch } from '../i18n';
import { authService } from '../services/auth.service';
import {
  getState,
  onErr,
  setPage,
  setToken,
  showError,
  patchState,
} from '../state/store';
import { poweredByFooter } from '../components/shell';

export async function renderLoginPage(): Promise<void> {
  const st = getState();
  const cmd = 'ysk-omni admin otp';
  appRoot().innerHTML = `
    <div class="login-wrap">
      <div class="arch-grid-guides" aria-hidden="true">
        <div class="arch-grid-guides__inner">
          <div class="arch-grid-guides__col"></div>
          <div class="arch-grid-guides__col"></div>
          <div class="arch-grid-guides__col"></div>
          <div class="arch-grid-guides__col"></div>
          <div class="arch-grid-guides__col"></div>
        </div>
      </div>
      <div class="login-stage">
        <div class="login-card">
          <div class="login-brand">
            <span class="ysk-kicker">YSK LIMITED · LOCAL AI GATEWAY</span>
            <div class="login-brand-row">
              <img src="/admin/assets/logo.svg" alt="YSK" width="42" height="42" />
              <h1 class="brand-title">${escapeHtml(t('loginTitle'))}</h1>
            </div>
          </div>
          ${langSwitchHtml()}
          <div id="flash-error" class="error-box" ${st.error ? '' : 'hidden'}>${escapeHtml(st.error)}</div>
          <label for="login-key">${escapeHtml(t('loginOtpLabel'))}</label>
          <input id="login-key" type="text" inputmode="text" autocomplete="one-time-code" placeholder="ABCD-EFGH" autofocus spellcheck="false" />
          <button type="button" class="btn-wipe btn-wipe--primary" style="width:100%" id="btn-login"><span>${escapeHtml(t('loginBtn'))}</span><span class="btn-wipe__arrow" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2.5 8H13.5M13.5 8L9 3.5M13.5 8L9 12.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="square"></path></svg></span></button>
        </div>
        <p class="login-cmd-hint">${escapeHtml(t('loginOtpHint'))}</p>
        <div class="login-cmd">
          <code id="login-cmd-text">${escapeHtml(cmd)}</code>
          <button type="button" class="btn-copy" id="btn-copy-cmd">${escapeHtml(t('loginCopy'))}</button>
        </div>
        <p class="login-cmd-hint">${escapeHtml(t('loginOtpExpiry'))}</p>
      </div>
      ${poweredByFooter(false)}
    </div>
  `;

  bindLangSwitch(() => {
    renderLoginPage().catch(onErr);
  });

  document.getElementById('btn-copy-cmd')!.onclick = async () => {
    try {
      await navigator.clipboard.writeText(cmd);
      const btn = document.getElementById('btn-copy-cmd')!;
      btn.textContent = t('loginCopied');
      setTimeout(() => {
        btn.textContent = t('loginCopy');
      }, 1500);
    } catch {
      /* ignore */
    }
  };

  document.getElementById('btn-login')!.onclick = async () => {
    const code = (
      document.getElementById('login-key') as HTMLInputElement
    ).value.trim();
    if (!code) return showError(t('needOtp'));
    try {
      await authService.loginWithOtp(code);
      await authService.ensureMe();
      patchState({ error: '' });
      setPage('dashboard');
    } catch (e) {
      setToken('');
      showError(e instanceof Error ? e.message : t('loginOtpFail'));
    }
  };

  (
    document.getElementById('login-key') as HTMLInputElement
  ).onkeydown = (e) => {
    if (e.key === 'Enter') document.getElementById('btn-login')!.click();
  };
}
