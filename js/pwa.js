// ホーム画面への追加（PWA）とオフライン対応。学習記録の中身には触れない。
(() => {
  'use strict';
  const HIDE_KEY = 'study.v2.installHint';
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const touch = isIOS || /Android/.test(navigator.userAgent);
  const standalone = () => navigator.standalone === true ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches);
  let deferred = null; // Chrome・Edge の「インストール」ダイアログ

  // ファイルを直接開いたときやテスト用のページでは登録しない。
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (secure && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
  // ホーム画面から開いたときは、容量不足でも記録を消さないようブラウザに頼む。
  if (standalone() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  function hidden() {
    try { return localStorage.getItem(HIDE_KEY) === 'hide'; } catch { return false; }
  }

  function cardHtml() {
    const where = touch ? 'ホーム画面に追加' : 'アプリとしてインストール';
    const merit = 'アプリのように全画面で開けて、電波がないところでも使えます。' +
      (isIOS ? 'しばらく開かなかったときに学習記録が消えることも少なくなります。' : '');
    const how = deferred
      ? `<button type="button" class="btn small" data-pwa="install">${where}</button>`
      : `<ol>
          <li>ブラウザの共有ボタン（四角から上向きの矢印が出たアイコン）を押します。見当たらないときは「…」のメニューの中にあります。</li>
          <li>「ホーム画面に追加」を選びます。</li>
        </ol>`;
    return `<section id="install-card" class="install-card" aria-labelledby="install-title">
      <div><h2 id="install-title">${where}しておくと便利です</h2><p>${merit}</p>${how}</div>
      <button type="button" class="link" data-pwa="hide">閉じる</button>
    </section>`;
  }

  // ホーム画面を描き直すたびに、案内を出すかどうか決め直す。
  function mount() {
    if (!document) return; // 閉じたページ（テスト用のページなど）
    const home = document.querySelector('#app .study-home');
    const card = document.getElementById('install-card');
    const show = home && !standalone() && !hidden() && (deferred || isIOS);
    if (!show) { if (card) card.remove(); return; }
    if (card) return;
    const anchor = home.querySelector('.shortcuts');
    if (anchor) anchor.insertAdjacentHTML('afterend', cardHtml());
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    if (hidden()) return; // 閉じた人には、ブラウザ標準の案内のままにする
    e.preventDefault();
    deferred = e;
    mount();
  });
  window.addEventListener('appinstalled', () => { deferred = null; mount(); });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pwa]');
    if (!b) return;
    if (b.dataset.pwa === 'hide') {
      try { localStorage.setItem(HIDE_KEY, 'hide'); } catch { /* 保存できなくても今回は閉じる */ }
      document.getElementById('install-card')?.remove();
    } else if (b.dataset.pwa === 'install' && deferred) {
      const prompt = deferred;
      deferred = null;
      prompt.prompt();
      prompt.userChoice.finally(mount);
    }
  });

  const app = document.getElementById('app');
  if (app && typeof MutationObserver === 'function') new MutationObserver(mount).observe(app, { childList: true });
  mount();
})();
