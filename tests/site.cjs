// 開発用。公開まわり（ホーム画面への追加、記録のバックアップ、公開するファイル）を、
// 実際の学習記録に触れずメモリー上のページで確かめる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

function open({storage = {}, ua, standalone = false} = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  // a[download] のクリックと location.reload は jsdom では未実装なので、その通知だけ無視する。
  vc.on('jsdomError', (e) => { if (!/Not implemented: (navigation|HTMLFormElement)/.test(e.message)) errors.push(e); });
  const dom = new JSDOM(read('index.html'), {url: 'https://example.invalid/boki-trainer/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc});
  const w = dom.window;
  for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
  if (ua) Object.defineProperty(w.navigator, 'userAgent', {get: () => ua});
  if (standalone) w.navigator.standalone = true;
  w.matchMedia = () => ({matches: false, addEventListener() {}});
  w.scrollTo = w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLElement.prototype.getContext = () => null;
  // 実際のブラウザにある Blob#text が jsdom にはないので補う。
  w.Blob.prototype.text ??= function () {
    return new Promise((resolve, reject) => {
      const r = new w.FileReader();
      r.onload = () => resolve(r.result); r.onerror = () => reject(r.error);
      r.readAsText(this);
    });
  };
  w.addEventListener('error', (e) => errors.push(e.error));
  const code = Array.from(w.document.scripts, (s) => read(s.getAttribute('src').split('?')[0])).join('\n');
  w.eval(code);
  const $ = (s) => w.document.querySelector(s);
  const click = (sel) => { const el = $(sel); assert.ok(el, 'missing ' + sel); el.click(); };
  return {w, $, click, errors};
}
const tick = () => new Promise((r) => setTimeout(r, 0));

async function backup() {
  const secret = JSON.stringify({token: 'ghp_secret', id: 'g1'});
  const page = open({storage: {
    'study.v2.stats': JSON.stringify({'basic-sale': {a: 2, c: 1, last: true, t: 5}}),
    'study.v2.grade': '2',
    'boki.stats': JSON.stringify({'3-01': {a: 1, c: 1, last: true, t: 3}}),
    'boki.gist': secret,
    'other.app': 'keep',
  }});
  const {w, $, click} = page;
  click('[data-act="nav"][data-arg="history"]');
  assert.ok($('.backup [data-act="backupSave"]') && $('.backup [data-act="backupLoad"]'));

  // 書き出し：このアプリの記録だけを、トークンを除いて入れる。
  let blob, name;
  w.URL.createObjectURL = (b) => { blob = b; return 'blob:test'; };
  w.URL.revokeObjectURL = () => {};
  const realClick = w.HTMLAnchorElement.prototype.click;
  w.HTMLAnchorElement.prototype.click = function () { name = this.download; };
  click('[data-act="backupSave"]');
  w.HTMLAnchorElement.prototype.click = realClick;
  assert.match(name, /^boki-trainer-\d{8}\.json$/);
  const saved = JSON.parse(await blob.text());
  assert.equal(saved.format, 'boki-trainer-backup');
  assert.deepEqual(Object.keys(saved.data), ['boki.stats', 'study.v2.grade', 'study.v2.stats']);
  assert.ok(!JSON.stringify(saved).includes('ghp_secret'));

  // 読み込み：今の記録をファイルの内容に置き換える。トークンとほかのサイトのデータは残す。
  w.localStorage.setItem('study.v2.history', '[1]');
  saved.data['study.v2.stats'] = JSON.stringify({'basic-sale': {a: 9, c: 9, last: true, t: 9}});
  delete saved.data['boki.stats'];
  let input;
  const create = w.document.createElement.bind(w.document);
  w.document.createElement = (tag) => { const el = create(tag); if (tag === 'input') { input = el; el.click = () => {}; } return el; };
  const choose = async (text) => {
    click('[data-act="backupLoad"]');
    const file = new w.File([text], 'b.json', {type: 'application/json'});
    Object.defineProperty(input, 'files', {value: [file]});
    input.dispatchEvent(new w.Event('change'));
    for (let i = 0; i < 5; i++) await tick();
  };
  await choose('{"format":"other"}');
  assert.match($('#modal').textContent, /読み込めません/);
  click('#modal [data-m="1"]');
  await choose(JSON.stringify(saved));
  assert.match($('#modal').textContent, /置き換わります/);
  click('#modal [data-m="1"]');
  await tick();
  const ls = w.localStorage;
  assert.equal(JSON.parse(ls.getItem('study.v2.stats'))['basic-sale'].a, 9);
  assert.equal(ls.getItem('study.v2.history'), null);
  assert.equal(ls.getItem('boki.stats'), null);
  assert.equal(ls.getItem('boki.gist'), secret);
  assert.equal(ls.getItem('other.app'), 'keep');
  assert.deepEqual(page.errors, []);
  w.close();
}

async function syncPanel() {
  // 旧版を使ったことがない人には、同期の欄も「新版」という言葉も出さない。
  let page = open();
  page.click('[data-act="nav"][data-arg="history"]');
  assert.equal(page.$('.progress-sync'), null);
  assert.ok(!page.$('#app').textContent.includes('新版'));
  page.w.close();
  page = open({storage: {'boki.stats': '{}'}});
  page.click('[data-act="nav"][data-arg="history"]');
  assert.ok(page.$('.progress-sync'));
  page.w.close();
}

async function installCard() {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  let page = open({ua: iphone});
  await tick();
  assert.match(page.$('#install-card').textContent, /ホーム画面に追加/);
  page.click('[data-pwa="hide"]');
  assert.equal(page.$('#install-card'), null);
  page.click('[data-act="nav"][data-arg="history"]');
  page.click('[data-act="nav"][data-arg="home"]');
  await tick();
  assert.equal(page.$('#install-card'), null, '閉じた案内はもう出さない');
  assert.deepEqual(page.errors, []);
  page.w.close();

  // ホーム画面から開いているときと、パソコンのブラウザでは出さない（Chrome などは追加できるときだけ出す）。
  for (const opts of [{ua: iphone, standalone: true}, {}]) {
    page = open(opts);
    await tick();
    assert.equal(page.$('#install-card'), null);
    page.w.close();
  }

  // Chrome・Edge：追加できると分かったら、ボタンつきの案内を出す。
  page = open();
  let prompted = false;
  const e = new page.w.Event('beforeinstallprompt', {cancelable: true});
  e.prompt = () => { prompted = true; };
  e.userChoice = Promise.resolve({outcome: 'accepted'});
  page.w.dispatchEvent(e);
  assert.ok(e.defaultPrevented);
  page.click('[data-pwa="install"]');
  assert.ok(prompted);
  await tick();
  assert.equal(page.$('#install-card'), null);
  page.w.close();
}

function publicFiles() {
  // 公開用の手順が集めるファイルの一覧
  const flow = read('.github/workflows/pages.yml');
  const files = flow.match(/cp index\.html ([^\n]+) _site\//)[1].split(' ').concat('index.html');
  for (const f of files) assert.ok(fs.existsSync(path.join(root, f)), f);
  // 各ページが読み込むファイルが、公開するフォルダかファイルに含まれている。
  const top = new Set([...files, 'css', 'js', 'icons', 'legacy']);
  for (const page of ['index.html', 'terms.html', 'privacy.html']) {
    for (const [, ref] of read(page).matchAll(/\s(?:href|src)="([^"#]+)"/g)) {
      if (/^(?:[a-z]+:|\/\/)/.test(ref)) continue;
      const f = ref.split('?')[0];
      if (f === './') continue;
      assert.ok(fs.existsSync(path.join(root, f)), page + ' → ' + f);
      assert.ok(top.has(f.split('/')[0]), page + ' → ' + f + ' が公開されない');
    }
  }
  // オフライン用に追加で保存するファイルとアイコンがある。
  const extra = JSON.parse(read('sw.js').match(/const EXTRA = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
  for (const f of extra) assert.ok(fs.existsSync(path.join(root, f)), 'sw.js EXTRA ' + f);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  for (const icon of manifest.icons) {
    const png = fs.readFileSync(path.join(root, icon.src));
    const size = png.readUInt32BE(16) + 'x' + png.readUInt32BE(20);
    assert.equal(size, icon.sizes, icon.src);
  }
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'));
}

(async () => {
  publicFiles();
  await backup();
  await syncPanel();
  await installCard();
  console.log('OK: public files, backup save/load, sync panel, install card');
})().catch((e) => { console.error(e); process.exit(1); });
