import {chromium} from 'playwright-core';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,dirname,resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),out=resolve(here,'../../out/03-practice-gpt-v3');
const questions=JSON.parse(readFileSync(join(out,'narration/questions.json'),'utf8'));
const browser=await chromium.launch({channel:'msedge'});
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const problems=[];
 page.on('pageerror',err=>problems.push(String(err)));
 await page.addInitScript('window.TIMING='+readFileSync(join(out,'narration/timing.json'),'utf8'));
 await page.goto(pathToFileURL(join(here,'index.html')).href);
 await page.evaluate(()=>document.fonts.ready);

 for(const guide of [false,true]){
   if(guide){
     await page.addInitScript('window.APP_GUIDE=true');
     await page.reload();
     await page.evaluate(()=>document.fonts.ready);
   }
   const results=await page.evaluate(()=>{
     const checks=[];
     for(const sc of TIMING.scenes){
       const l=sc.lines.find(l=>l.pause>0);
       if(!l)continue;
       const paper=['exam','reverse','q3','q4'].includes(sc.id);
       const scene=document.querySelector('[data-id="'+sc.id+'"]');
       const node=scene.querySelector('.teacher');
       const pen=document.querySelector('.writingTime');
       render(l.end-l.pause/2);
       if(pen.hidden===paper)checks.push('timer visibility '+sc.id);
       if(!paper)continue;
       const arc=parseFloat(pen.querySelector('.arc').style.strokeDasharray);
       if(Math.abs(arc-.5)>.005)checks.push('halfway point '+sc.id);
       if(pen.getBoundingClientRect().right>=document.querySelector('.subtitle').getBoundingClientRect().left)checks.push('overlap '+sc.id);
       if(window.APP_GUIDE){
         if(node||document.querySelector('.teacher'))checks.push('unexpected art');
       }else{
         if(node.dataset.face!=='think')checks.push('not thinking '+sc.id);
         render(l.end+.35);
         const pos=node.querySelector('.realized').getBoundingClientRect();
         if(node.dataset.face!=='aha'||pos.right>1920||pos.width<35||pos.top<0||!pen.hidden)checks.push('realization '+sc.id);
         render(l.end-.3);
         if(node.dataset.face!=='think')checks.push('seeking '+sc.id);
       }
     }
     render(419);
     if(window.APP_GUIDE!==undefined && window.APP_GUIDE && !document.querySelector('.invite'))checks.push('app');
     return checks;
   });
   assert.deepEqual(results,[]);
 }
 console.log('All seven pauses, four expressions, and guide layout verified');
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
 const checkAdvanced=async(i,expected,sum)=>{
   await page.locator('.picker button').nth(i).click();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
   await fill(expected);
   assert.match(await page.locator('#notice').textContent(),new RegExp('正解.*'+sum));
   await page.locator('#another').click();
   assert.equal(await page.locator('#notice').textContent(),'');
   for(let j=0;j<12;j++){
     assert.ok(await page.evaluate(()=>{
       const totals=solution.map(rows=>rows.reduce((t,[,v])=>v>0?t+v:NaN,0));
       return totals[0]===totals[1]&&totals[0]>0&&!document.querySelector('#stem').textContent.includes('{');
     }));
     await page.locator('#another').click();
   }
 };
 await checkAdvanced(2,[['仕入','184000'],['前払金','30000'],['',''],['買掛金','150000'],['',''],['現金','4000']],'184,000');
 await checkAdvanced(3,[['前受金','40000'],['売上','240000'],['現金','120000'],['売掛金','100000'],['受取手形','180000'],['','']],'340,000');
 assert.deepEqual(problems,[]);
 console.log('Checked both question texts and entries against the app. Verified scoring for all four questions, reordered entries, full-width numbers, wrong answers, new amounts and mobile layout.');
}finally{await browser.close()}
