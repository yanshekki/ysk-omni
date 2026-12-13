const copy = {
  en: {
    title: 'Admin panel is off',
    body: 'OpenAI API (/v1) is unaffected.',
    hint: 'Re-enable on the server with:',
    status: 'Check status: ysk-omni admin status',
  },
  'zh-Hant': {
    title: '管理面板已關閉',
    body: 'OpenAI API（/v1）不受影響。',
    hint: '重新開啟請在伺服器執行：',
    status: '檢查狀態：ysk-omni admin status',
  },
};
function apply(lang) {
  const c = copy[lang] || copy['zh-Hant'];
  document.getElementById('t-title').textContent = c.title;
  document.getElementById('t-body').textContent = c.body;
  document.getElementById('t-hint').textContent = c.hint;
  document.getElementById('t-status').textContent = c.status;
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
  document.querySelectorAll('.lang button').forEach((b) => {
    b.classList.toggle('on', b.dataset.lang === lang);
  });
  try { localStorage.setItem('gog_admin_lang', lang); } catch (e) {}
}
let lang = 'zh-Hant';
try {
  const s = localStorage.getItem('gog_admin_lang');
  if (s === 'en' || s === 'zh-Hant') lang = s;
  else if (!(navigator.language || '').toLowerCase().startsWith('zh')) lang = 'en';
} catch (e) {}
apply(lang);
document.querySelectorAll('.lang button').forEach((b) => {
  b.onclick = () => apply(b.dataset.lang);
});
