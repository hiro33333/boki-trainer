import {chromium} from 'playwright-core';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,dirname,resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),out=resolve(here,'../../out/03-practice-gpt-2027');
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
       {
         const crop=node.getBoundingClientRect(),art=node.querySelector('.think');
         const paperEnd=scene.querySelector('table').getBoundingClientRect().right;
         if(crop.left<paperEnd || crop.bottom>902 || art.naturalHeight!==1536 || art.naturalWidth!==1024 ||
            !art.src.endsWith('slacks-read.png') || getComputedStyle(art).clipPath==='none')checks.push('crop '+sc.id);

         if(node.dataset.face!=='think')checks.push('not thinking '+sc.id);
         render(l.end+.35);
         const pos=node.querySelector('.realized').getBoundingClientRect();
         if(node.dataset.face!=='aha'||pos.right>1920||pos.width<35||pos.top<0||!pen.hidden)checks.push('realization '+sc.id);
         render(l.end-.3);
         if(node.dataset.face!=='think')checks.push('seeking '+sc.id);
       }
     }
     for(const id of ['shipQuestion','factoryPays','bakeryPays','payBack','shipCompare']){
       const scene=TIMING.scenes.find(s=>s.id===id);
       const area=document.querySelector('[data-id="'+id+'"]');
       for(const l of scene.lines){
         render(l.end-.05);
         if(!document.querySelector('.writingTime').hidden)checks.push('unexpected timer '+id);
         for(const box of area.querySelectorAll('.shipPair,.shipChange,.shipGrid>div,.shipWire,.shipPhrase')){
           if(box.scrollWidth>box.clientWidth+2||box.getBoundingClientRect().bottom>900)checks.push('layout '+id+' '+box.innerText);
         }
       }
       if(id==='payBack'&&!area.innerText.includes('0円'))checks.push('refund balance');
     }
     for(const id of ['deposit','parts4','a4']){
       const sc=TIMING.scenes.find(s=>s.id===id);
       render(sc.end-.15);
       const area=document.querySelector('[data-id="'+id+'"]');
       for(const box of area.querySelectorAll('.dueBook>div,.receipt>div,.amountRow,.readout,.reason,td,.stem')){
         if(box.scrollWidth>box.clientWidth+3||box.getBoundingClientRect().bottom>901)checks.push('amounts '+id+' '+box.innerText);
       }
       if(id==='a4'&&!area.innerText.includes('電子記録債権'))checks.push('electronic record');
     }
     const end=TIMING.scenes.at(-1);
     for(const line of end.lines)for(const sub of line.pages){
       render((sub.start+sub.end)/2);
       const box=document.querySelector('.subtitle');
       if(box.scrollWidth>box.clientWidth+1||box.scrollHeight>145)checks.push('caption '+line.k);
     }
     render(TIMING.total-7);
     render(TIMING.total-3);
     if(document.querySelector('[data-id="end"] .teacher').dataset.face!=='smile')checks.push('smile');
     for(const el of document.querySelectorAll('.invite, .creditline, [data-id="end"] .teacher, footer')){
       if(el.getBoundingClientRect().right>960)checks.push('end safe area');
     }
     const recap=document.querySelector('.recap');
     const bound=recap.getBoundingClientRect();
     for(const child of recap.querySelectorAll('.bookSides strong,.bookLabel,.entryLine,.bookHints>div')){
       const box=child.getBoundingClientRect();
       if(box.right>bound.right+1 || box.bottom>553 || box.left<bound.left-1 || child.scrollWidth>child.clientWidth+1)checks.push('recap layout '+child.textContent);
     }
     const pairs=[...recap.querySelectorAll('.bookPair')].map(row=>
       [...row.children].map(side=>[...side.querySelectorAll('.entryLine')].map(line=>line.textContent.replace(/\s+/g,''))));
     const expected=[[['仕入30万円'],['前払金↓5万円','買掛金25万円']],[['現金↑1万円'],['売掛金↓1万円']]];
     if(JSON.stringify(pairs)!==JSON.stringify(expected))checks.push('recap entries '+JSON.stringify(pairs));
     if(end.lines.slice(-2).map(l=>l.k).join(',')!=='rule,thanks')checks.push('ending order');
     if(bound.right>960 || bound.bottom>553)checks.push('reserved end screen area');
     if(window.APP_GUIDE!==undefined && window.APP_GUIDE && !document.querySelector('.invite'))checks.push('app');
     return checks;
   });
   assert.deepEqual(results,[]);
 }
 console.log('All seven pauses, four expressions, recap captions, end screen space and guide layout verified');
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
 await page.locator('.picker button').nth(2).click();
 const freights=page.locator('#freightMode button');
 await freights.nth(1).click();
 assert.match(await page.locator('#stem').textContent(),/仕入先が運送会社に直接/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
 await fill([['仕入','180000'],['前払金','30000'],['',''],['買掛金','150000']]);
 assert.match(await page.locator('#notice').textContent(),/正解.*180,000/);
 await freights.nth(2).click();
 assert.match(await page.locator('#stem').textContent(),/立替払い/);
 assert.equal(await page.locator('#notice').textContent(),'');
 const advancedBuy=[['仕入','184000'],['前払金','30000'],['',''],['買掛金','150000'],['',''],['現金','4000']];
 await fill(advancedBuy);
 assert.match(await page.locator('#notice').textContent(),/返してもらう権利/);
 advancedBuy[0][1]='180000';
 advancedBuy[2]=['立替金','4000'];
 await fill(advancedBuy);
 assert.match(await page.locator('#notice').textContent(),/正解.*184,000/);
 assert.match(await page.locator('#answers').textContent(),/後日の返金時/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
 await freights.nth(0).click();
 assert.equal(await page.locator('tbody input').first().inputValue(),'');
 console.log('Verified all three freight arrangements including incorrect entry and repayment.');
 await checkAdvanced(2,[['仕入','184000'],['前払金','30000'],['',''],['買掛金','150000'],['',''],['現金','4000']],'184,000');
 await checkAdvanced(3,[['前受金','40000'],['売上','240000'],['普通預金','120000'],['売掛金','100000'],['電子記録債権','180000'],['','']],'340,000');
 assert.deepEqual(problems,[]);
 console.log('Checked both question texts and entries against the app. Verified scoring for all four questions, reordered entries, full-width numbers, wrong answers, new amounts and mobile layout.');
}finally{await browser.close()}
