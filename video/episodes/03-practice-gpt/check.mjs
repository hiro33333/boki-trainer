import {chromium} from 'playwright-core';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,dirname,resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),out=resolve(here,'../../out/03-practice-gpt');
const questions=JSON.parse(readFileSync(join(out,'narration/questions.json'),'utf8'));
const browser=await chromium.launch({channel:'msedge'});
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const problems=[];
 page.on('pageerror',err=>problems.push(String(err)));
 await page.addInitScript('window.TIMING='+readFileSync(join(out,'narration/timing.json'),'utf8'));
 await page.goto(pathToFileURL(join(here,'index.html')).href);
 await page.evaluate(()=>document.fonts.ready);
 for(const [i,scene] of ['solve','answer'].entries()){
   const data=await page.evaluate(scene=>{
    render(TIMING.scenes.find(s=>s.id===scene).end-.1);
    const main=document.querySelector('[data-id="'+scene+'"]');
    const entries=sel=>[...main.querySelectorAll(sel)].map(el=>el.textContent).filter(Boolean);
    return {stem:main.querySelector('.stem').textContent, entries:[entries('.debit'),entries('.credit')]};
   },scene);
   assert.equal(data.stem,questions[i].text.replace('{a}','300,000').replace('{d}','50,000'));
   assert.deepEqual(data.entries,questions[i].parts.map(rows=>rows.flatMap(([n,k])=>[n,({a:'300,000',d:'50,000',r:'250,000'})[k]])));
 }
 await page.goto(pathToFileURL(join(out,'復習問題.html')).href);
 await page.setViewportSize({width:1060,height:850});
 const fill=async(ls)=>{
  for(const [index,[name,amt]] of ls.entries()){
   await page.locator('select').nth(index).selectOption(name);
   await page.locator('input').nth(index).fill(amt);
  }
  await page.getByText('採点する').click();
 };
 await fill([]);
 assert.match(await page.locator('#notice').textContent(),/入力/);
 const buy=[['仕入','４２０，０００'],['買掛金','350000'],['',''],['前払金','60000']];
 await fill(buy);
 assert.match(await page.locator('#notice').textContent(),/金額/);
 buy[1][1]='360000';
 await fill(buy);
 assert.match(await page.locator('#notice').textContent(),/正解/);
 await page.screenshot({path:join(out,'narration/worksheet.png'),fullPage:true});
 await page.locator('#turn').click();
 await page.setViewportSize({width:375,height:800});
 await fill([['前受金','60000'],['売上','420000'],['売掛金','360000']]);
 assert.match(await page.locator('#notice').textContent(),/正解/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
 await page.locator('#another').click();
 assert.doesNotMatch(await page.locator('#stem').textContent(),/420,000/);
 assert.equal(await page.locator('#notice').textContent(),'');
 assert.deepEqual(problems,[]);
 console.log('Checked both question texts and entries against the app. Verified scoring for both roles, reordered entries, full-width numbers, wrong answers, new amounts and mobile layout.');
}finally{await browser.close()}

