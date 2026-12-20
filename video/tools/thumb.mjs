// サムネイル案の HTML から、.thumb[id] を1枚ずつ 1280×720 の PNG にする。
//   node tools/thumb.mjs episodes/01-sides/thumb.html   … out/01-sides/thumbs/<id>.png
//   node tools/thumb.mjs episodes/01-sides/thumb.html t1,t2,t3   … 指定した案だけ
// 一覧で小さく見たときの読みやすさを確かめるため、縮小版を並べた preview.png も作る。
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const src = resolve(process.argv[2]);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(ROOT, 'out', basename(dirname(src)), 'thumbs');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(src).href);
await page.evaluate(() => document.fonts.ready);
const only = process.argv[3] ? process.argv[3].split(',') : null;
const ids = (await page.$$eval('.thumb[id]', els => els.map(e => e.id))).filter(id => !only || only.includes(id));
if (!ids.length) throw new Error(`該当する案がない：${process.argv[3]}`);
for (const id of ids) {
  await page.locator(`#${id}`).screenshot({ path: join(out, `${id}.png`) });
  console.log(join(out, `${id}.png`));
}

// 縮小版：スマホの一覧（幅 360px 前後）とおすすめ欄（幅 168px）で見たときの大きさ
const files = ids.map(id => pathToFileURL(join(out, `${id}.png`)).href);
await page.setContent(`<body style="margin:0;padding:20px;background:#fff;font:16px sans-serif">
  ${['360', '168'].map(w => `<p>幅 ${w}px</p><div style="display:flex;gap:16px">${files.map((f, i) =>
    `<figure style="margin:0"><img src="${f}" style="width:${w}px;border-radius:8px;display:block"><figcaption>${ids[i]}</figcaption></figure>`).join('')}</div>`).join('')}
</body>`);
await page.waitForLoadState('load');
await page.screenshot({ path: join(out, 'preview.png'), fullPage: true });
console.log(join(out, 'preview.png'));
await browser.close();
