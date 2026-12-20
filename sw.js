// オフラインでも開けるようにする Service Worker。
// 方針：毎回ネットワークから最新を取りにいき（HTTP キャッシュも確認し直す）、
// つながらないか3秒以上かかるときだけ、前に保存したファイルを使う。
// そのため ?v= を上げ忘れても、次に開いたときには新しいファイルが届く。
'use strict';

// 公開用の GitHub Actions がコミットごとに書き換える。手元では dev のまま。
const BUILD = 'dev';
const PREFIX = 'boki-trainer-';
const CACHE = PREFIX + BUILD;
const BASE = new URL('./', self.location).pathname;
const WAIT_MS = 3000;

// index.html から読み込まない画面で使うファイル。
const EXTRA = ['privacy.html', 'terms.html', 'css/doc.css', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];

// ?v= の違いで同じファイルが何個も保存されないよう、保存名からクエリを外す。
function keyOf(url) {
  const u = new URL(url, self.location);
  return u.origin + (u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
}

// GitHub Pages は「10分間は確認せずに使ってよい」と返すため、同じタブで開き直すと
// ブラウザのメモリ上の古いファイルがそのまま使われる。毎回ここを通るよう指示を書き換える。
function revalidate(res) {
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'no-cache');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

async function precache() {
  const cache = await caches.open(CACHE);
  const put = async (path) => {
    const res = await fetch(new URL(path, self.registration.scope), { cache: 'no-cache' });
    if (res.status === 200 && !res.redirected) await cache.put(keyOf(res.url), revalidate(res.clone()));
    return res;
  };
  const top = await put('./');
  const html = await top.clone().text().catch(() => '');
  // index.html が読み込む CSS・JS・画像は、ファイルを増やしても自動で対象になる。
  const linked = [...html.matchAll(/\s(?:href|src)="([^"#]+)"/g)].map((m) => m[1])
    .filter((p) => !/^(?:[a-z]+:|\/\/)/i.test(p));
  // 1つ見つからなくても、残りは保存する。
  await Promise.allSettled([...new Set([...linked, ...EXTRA])].map(put));
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precache().catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

function fromNetwork(request, key) {
  return fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async (res) => {
    // 末尾の / を補うリダイレクトなどは、ページの移動として返す。
    if (res.redirected) return request.mode === 'navigate' ? Response.redirect(res.url, 302) : res;
    if (res.status !== 200 || res.type !== 'basic') return res;
    const fresh = revalidate(res);
    const cache = await caches.open(CACHE);
    await cache.put(key, fresh.clone());
    return fresh;
  });
}

async function respond(network, key) {
  const cached = await caches.match(key, { cacheName: CACHE });
  if (!cached) return network;
  const late = new Promise((resolve) => setTimeout(() => resolve(cached), WAIT_MS));
  const fresh = network.then((res) => (res.status >= 500 ? cached : res), () => cached);
  return Promise.race([fresh, late]);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // 同じサイトのこのアプリの範囲だけを扱う（GitHub など外部への通信には触れない）。
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  const key = keyOf(url);
  const network = fromNetwork(request, key);
  // 保存済みの版を先に返したときも、最新版の保存は最後まで続ける。
  event.waitUntil(network.then(() => {}, () => {}));
  event.respondWith(respond(network, key));
});
