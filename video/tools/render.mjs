// 場面の HTML を1コマずつ撮影し、ナレーションと合わせて MP4 にする。
//   node tools/render.mjs episodes/01-sides/narration.json        … 全編を out/01-sides/narration/video.mp4 に
//   node tools/render.mjs episodes/01-sides/narration.json --from 150 --to 200   … 一部だけ（preview.mp4）
//   node tools/render.mjs episodes/01-sides/narration.json --stills 10,42.5      … 指定秒の静止画（stills/*.png）
//   --fps 30（既定）
// 先に python tools/voice.py で同じ台本から timing.json と narration.wav を作っておく。
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, renameSync, unlinkSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const scriptPath = resolve(args[0]);
const ep = dirname(scriptPath);
const opt = name => { const i = args.indexOf(`--${name}`); return i < 0 ? null : args[i + 1]; };
const fps = Number(opt('fps') || 30);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(ROOT, 'out', basename(ep), basename(scriptPath, extname(scriptPath)));

const timingText = readFileSync(join(out, 'timing.json'), 'utf8');
const timing = JSON.parse(timingText);
const total = timing.total + 0.6;   // 最後の場面の余韻

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const problems = [];
page.on('console', m => { if (['warning', 'error'].includes(m.type())) problems.push(m.text()); });
page.on('pageerror', e => problems.push(String(e)));
await page.addInitScript(`window.TIMING = ${timingText};`);
await page.goto(pathToFileURL(join(ep, 'index.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.evaluate(() => render(0));
if (problems.length) console.warn('page warnings:\n  ' + problems.join('\n  '));

const stills = opt('stills');
if (stills) {
  mkdirSync(join(out, 'stills'), { recursive: true });
  for (const s of stills.split(',').map(Number)) {
    await page.evaluate(t => render(t), s);
    const file = join(out, 'stills', `t${s.toFixed(1).padStart(6, '0')}.png`);
    await page.screenshot({ path: file });
    console.log(file);
  }
  await browser.close();
  process.exit(0);
}

const from = Number(opt('from') || 0), to = Math.min(Number(opt('to') || total), total);
const partial = opt('from') != null || opt('to') != null;
const file = join(out, partial ? 'preview.mp4' : 'video.mp4');
// 書き出し中は別名に書き、できあがってから差し替える（その間も前の動画を開けるように）
const work = file.replace(/\.mp4$/, `.rendering-${process.pid}.mp4`);   // 前回の残りが開かれていても書けるよう毎回別名
const ff = spawn('ffmpeg', ['-y', '-v', 'error',
  '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-ss', String(from), '-i', join(out, 'narration.wav'),
  '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-r', String(fps), '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', String(to - from),
  '-movflags', '+faststart', work], { stdio: ['pipe', 'inherit', 'inherit'] });

const frames = Math.round((to - from) * fps);
const started = Date.now();
for (let f = 0; f < frames; f++) {
  await page.evaluate(t => render(t), from + f / fps);
  const jpg = await page.screenshot({ type: 'jpeg', quality: 93 });
  if (!ff.stdin.write(jpg)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % (fps * 10) === 0) {
    const el = (Date.now() - started) / 1000;
    console.log(`${(from + f / fps).toFixed(0)}s / ${to.toFixed(0)}s  (${el.toFixed(0)}s elapsed)`);
  }
}
ff.stdin.end();
await new Promise((ok, ng) => ff.on('close', c => c === 0 ? ok() : ng(new Error(`ffmpeg exited ${c}`))));
await browser.close();
try {
  renameSync(work, file);
  console.log(`done: ${file}  (${((Date.now() - started) / 1000).toFixed(0)}s)`);
} catch {
  try {
    // 名前を変えられないときは中身を写す
    copyFileSync(work, file);
    try { unlinkSync(work); } catch { /* 開かれていれば残す */ }
    console.log(`done: ${file}  (${((Date.now() - started) / 1000).toFixed(0)}s)`);
  } catch {
    // 前の動画をプレーヤーで開いたままだと差し替えられない
    console.log(`done: ${work}  (${file} を開いているため差し替えられませんでした。閉じてから名前を変えてください)`);
  }
}
