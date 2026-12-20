// クリップとローカル比較ページの簡単な動作テスト
import {chromium} from 'playwright-core';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const folder=resolve(dirname(fileURLToPath(import.meta.url)),'../../out/03-practice-gpt-v2/待ち時間の比較');
const browser=await chromium.launch({channel:'msedge'});
try{
 const page=await browser.newPage({viewport:{width:1280,height:880}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(join(folder,'見比べる.html')).href);
 const ready=()=>page.waitForFunction(()=>document.querySelector('video').readyState>=2,null,{timeout:7000});
 await ready();
 await page.evaluate(()=>{document.querySelector('video').muted=true;document.querySelector('video').currentTime=8.8;});
 for(const [i,target] of [[1,8.8],[2,7.308],[0,8.8]]){
  await page.locator('nav button').nth(i).click();await ready();
  const pos=await page.locator('video').evaluate(v=>v.currentTime);
  console.log(i,pos);
  assert(Math.abs(pos-target)<.1);
 }
 await page.locator('#again').click();await page.waitForFunction(()=>document.querySelector('video').currentTime>4.4);
 await page.locator('nav button').nth(1).click();await ready();
 assert.equal(await page.locator('video').evaluate(v=>v.paused),false);
 for(const w of [1280,375]){
  await page.setViewportSize({width:w,height:790});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),w);
 }
 assert.deepEqual(errors,[]);
 console.log('Switching, replay, desktop and mobile widths verified.');
}finally{await browser.close()}