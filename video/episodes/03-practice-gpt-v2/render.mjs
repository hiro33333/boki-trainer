// 場面の HTML を1コマずつ撮影し、ナレーションと合わせて MP4 にする。
//   node episodes/03-practice-gpt-v2/render.mjs
//   --from 150 --to 200   … 一部だけ（preview.mp4）
//   --stills 10,42.5      … 指定秒の静止画（stills/*.png）
//   --fps 30（既定）
// 先にこのフォルダの voice.py と mix.py で音声と timing.json を作っておく。
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, renameSync, unlinkSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const guide=args.includes('--guide');
const stillDir=guide?'guide-stills':'stills';
const ep = dirname(fileURLToPath(import.meta.url));
const scriptPath = join(ep,'narration.json');
const opt = name => { const i = args.indexOf(`--${name}`); return i < 0 ? null : args[i + 1]; };
const fps = Number(opt('fps') || 30);
const ROOT = resolve(ep, '../..');
const out = join(ROOT, 'out', basename(ep), basename(scriptPath, extname(scriptPath)));

const timingText = readFileSync(join(out, 'timing.json'), 'utf8');
const timing = JSON.parse(timingText);
const total = timing.total;

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const problems = [];
page.on('console', m => { if (['warning', 'error'].includes(m.type())) problems.push(m.text()); });
page.on('pageerror', e => problems.push(String(e)));
await page.addInitScript(`window.APP_GUIDE = ${guide}; window.TIMING = ${timingText};`);
await page.goto(pathToFileURL(join(ep, 'index.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.evaluate(async () => {
  await Promise.all([...document.images].map(i=>i.decode()));
  if(window.APP_GUIDE && document.querySelector('.teacher')) throw new Error('image in guide');
  render(0);
});
if (problems.length) throw new Error(problems.join('\n'));
const issues = await page.evaluate(() => {
  const issues=[];
  for(const scene of TIMING.scenes) {
    for(const page of scene.lines.flatMap(l=>l.pages)) {
      render((page.start+page.end)/2);
      const sub=document.querySelector('.subtitle');
      if(sub.scrollWidth>sub.clientWidth+1||sub.scrollHeight>155) issues.push([scene.id,sub.scrollWidth,sub.scrollHeight,sub.innerText]);
    }
  }
  return issues;
});
if(issues.length) console.warn('subtitle overflow:', issues);

const stills = opt('stills');
if (stills) {
  mkdirSync(join(out, stillDir), { recursive: true });
  for (const s of stills.split(',').map(Number)) {
    await page.evaluate(t => render(t), s);
    const file = join(out, stillDir, `t${s.toFixed(1).padStart(6, '0')}.png`);
    await page.screenshot({ path: file });
    console.log(file);
  }
  await browser.close();
  process.exit(0);
}

const from = Number(opt('from') || 0), to = Math.min(Number(opt('to') || total), total);
const partial = opt('from') != null || opt('to') != null;
const file = join(out, partial ? (guide?'guide-preview.mp4':'preview.mp4') : (guide?'guide.mp4':'video.mp4'));
// 書き出し中は別名に書き、できあがってから差し替える（その間も前の動画を開けるように）
const work = file.replace(/\.mp4$/, `.rendering-${process.pid}.mp4`);   // 前回の残りが開かれていても書けるよう毎回別名
const ff = spawn('ffmpeg', ['-y', '-v', 'error',
  '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-ss', String(from), '-i', join(out, 'mix.wav'),
  '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-r', String(fps), '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', String(to - from),
  '-metadata','title='+timing.title,'-metadata','comment='+timing.speakers.N.credit,
  '-movflags', '+faststart', work], { stdio: ['pipe', 'inherit', 'inherit'] });

const frames = Math.round((to - from) * fps);
const started = Date.now();
let jpg;
for (let f = 0; f < frames; f++) {
  const changed = await page.evaluate(t => render(t), from + f / fps);
  if (!jpg || changed) jpg = await page.screenshot({ type: 'jpeg', quality: 96 });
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
