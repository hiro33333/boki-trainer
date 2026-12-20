// ローカルの索引で8項目の頭出し・出題中の解答非表示・再生を確認する。
import { chromium } from 'playwright-core';
import { dirname, basename, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const ep=dirname(fileURLToPath(import.meta.url));
const out=resolve(ep,'../../out',basename(ep));
const timing=JSON.parse(readFileSync(join(out,'narration/timing.json'),'utf8'));
const browser=await chromium.launch({channel:'msedge'});
try {
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];
 page.on('pageerror',error=>errors.push(String(error)));
 await page.goto(pathToFileURL(join(out,'用語から見る.html')).href);
 await page.waitForFunction(()=>document.querySelector('video').readyState>=1);
 await page.evaluate(()=>{document.querySelector('video').muted=true});
 const buttons=page.locator('#list button');
 const ids=['reason','oven','soft','shares','offer','capital','topup','old'];
 assert.equal(await buttons.count(),ids.length);
 for (const [i,id] of ids.entries()){
   const target=timing.scenes.find(s=>s.id===id).start;
   await buttons.nth(i).click();
   await page.waitForFunction(([target,i])=>{
     const v=document.querySelector('video');
     return v.currentTime>=target+.08 && !v.seeking && !v.paused && document.querySelectorAll('#list button')[i].hasAttribute('aria-current');
   },[target,i],{timeout:5000});
   const sec=await page.evaluate(()=>{const v=document.querySelector('video');v.pause();return v.currentTime});
   assert.ok(Math.abs(sec-target)<1.25);
   if(id==='reason')await page.screenshot({path:join(out,'index-check.jpg'),quality:90});
   assert.equal(await page.locator('article').isVisible(),id!=='topup');
 }
 for(const scene of timing.scenes.filter(s=>['quizone','resquiz','topup'].includes(s.id))){
   const answer=scene.lines.find(l=>['answer','add'].includes(l.k)).start;
   for(const offset of [-2,1]){
     await page.evaluate(t=>{document.querySelector('video').currentTime=t},answer+offset);
     await page.waitForFunction(expected=>!document.querySelector('video').seeking && document.querySelector('article').hidden===expected,offset<0,{timeout:5000});
   }
 }
 await page.locator('#first').click();
 await page.waitForFunction(()=>document.querySelector('video').currentTime<1);
 for (const width of [1280,900,768,390,320]){
   await page.setViewportSize({width,height:800});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
 }
 assert.deepEqual(errors,[]);
 console.log('OK: 8 terms, 3 quiz transitions, restart, 5 widths.');
} finally { await browser.close(); }
