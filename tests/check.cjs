// 開発用。実際の学習記録に触れず、メモリー上のページで試す。
'use strict';
process.chdir(require('node:path').resolve(__dirname,'..'));
function setup(viewport,previous){
const {JSDOM}=require('jsdom'), fs=require('fs'),assert=require('assert/strict');
const html=fs.readFileSync('index.html','utf8'),dom=new JSDOM(html,{url:'https://test.invalid/study/',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,doc=w.document,$=s=>doc.querySelector(s),$$=s=>Array.from(doc.querySelectorAll(s)),session=()=>w.__boki.session();
// 再現できるよう、乱数列をテストごとに固定する。
let seed = 1219;
w.Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const errors=[];w.addEventListener("error",e=>{errors.push(e.error);console.error("ERROR",e.error.message)});
w.matchMedia=q=>({matches:viewport==='small'?q.includes('max-width: 640px'):viewport==='large' && (q.includes('min-width') || q.includes('landscape')),addEventListener(){}});w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLElement.prototype.getContext=()=>null;
w.localStorage.setItem("boki.stats",'{"test":"intact"}');
if(previous)w.localStorage.setItem('study.v2.resume',JSON.stringify(previous));
const code=$$('script[src]').map(s=>fs.readFileSync(s.getAttribute('src').split('?')[0],'utf8')).join('\n');
w.eval(code.replace('window.__boki =','Object.assign(window,{buildSheetGuide,READINGS,accountTerm,check,isBlank,userAnswerHtml,termsIn,gradeSummary,sheetScore,makeQuestion,finishTest,tickTimer,startPractice,getTut:()=>tut,QUESTIONS,TUTORIALS,CATEGORIES,GLOSSARY});window.__boki ='));
const click=(act,arg)=>{const sel='[data-act="'+act+'"]'+(arg==null?'':'[data-arg="'+arg+'"]');const el=$(sel); assert.ok(el,'missing '+sel+' in '+$('#app').textContent.trim().slice(0,160));assert(!el.disabled,'disabled '+sel);el.click();assert.equal(errors.length,0)};
const answer=(q)=>q.type==='choice'?q.answer:q.type==='number'?String(q.answer):q.type==='journal'?{d:q.debit.map(([a,m])=>({a,m:String(m)})),c:q.credit.map(([a,m])=>({a,m:String(m)}))}:q.sections.flatMap(sec=>sec.rows.flat()).filter(c=>c&&typeof c==='object').map(c=>c.s??(c.a===0?'':String(c.a)));
function fill(q, correct=true) {
 const a=answer(q);
 if(q.type==='choice') $$('input[name=opt]')[correct?a:(a+1)%q.options.length].click();
 if(q.type==='number') $('#num').value=correct?a:'1';
 if(q.type==='journal') for (const k of ['d','c']){let side='.je-'+k;while ($$(side+' .je-line').length<a[k].length)click('addrow',k);a[k].forEach(({a,m},i)=>{ $$(side+' select')[i].value=a;$$(side+' input')[i].value=correct?m:'1'})}
 if(q.type==='sheet')$$('.answer-area [data-cell]').forEach((el,i)=>el.value=(correct||i>0)?a[i]:'1');
}

return {w,doc,$,$$,assert,errors,answer,fill,session,click};
}

function checkProblems(){
 const {w,answer,assert}=setup();
function crossCheck(q) {
 if(q.grade!==2 || q.type!=='sheet') return;
 const given=q.given[0].rows.map(row=>row[1]);
 const [a,b,c,d,e,f,g]=given;
 const values=q.sections[0].rows.map(row=>row[1].a??row[1].s);
 const [x,y,z,v,u,h,t,k]=values;
 const money=q.notes.join('').match(/[¥￥][\d,]+/g)?.map(n=>Number(n.replace(/[^\d]/g,'')))||[];
 const [m,n,o]=money;
 const percent=Number(q.notes.join('').match(/(\d+)％/)?.[1]);
 switch(q.id){
   case '2-consolidate':
     assert.equal(x+m,a+b);assert.equal(y+n,c+d);
     assert.equal(z,o*percent/100);assert.equal(v+z,e);break;
   case '2-equity':
     assert.equal(v,a+b+c+d+n-m);assert.equal(x+y+z,v);break;
   case '2-income':
     assert.equal(x,b+c-m);assert.equal(z*5,n);
     assert.equal(h,a-b-c+m-d-z+e-f-g);
     assert.equal(t,h*3/10);assert.equal(k,h-t);break;
   case '2-job':
     assert.equal(u,a+c*(m+n));assert.equal(h,b+d*(m+n));break;
   case '2-process':
     assert.equal(u+v,a+b+c+d);
     assert.equal(y*(e+f),a+c);
     assert.equal(z*(e+percent*f/100),b+d);break;
   case '2-profit':
     assert.equal(y,d*(a-b)-c);
     assert.equal((a-b)*z,c);assert.equal((a-b)*v,c+m);break;
   case '2-variance':
     assert.equal(x,a*c);
     assert.equal((z==='有利差異'?y:-y)+(u==='有利差異'?v:-v),a*b*c-d*e);break;
 }
}
const names = new Set(w.QUESTIONS.map(q=>q.id));
assert.equal(names.size,w.QUESTIONS.length);
assert.equal(new Set(w.GLOSSARY.map(([t])=>t)).size,w.GLOSSARY.length);
for(const [t,definition] of w.GLOSSARY) assert(w.READINGS[t] && definition,t);
console.log('Lesson, questions, grade 3, grade 2, sheets, terms',w.TUTORIALS.length, names.size, w.gradeSummary(3).total, w.gradeSummary(2).total, w.QUESTIONS.filter(q=>q.type==='sheet').length,w.GLOSSARY.length);
let issues = new Map();
for(const template of w.QUESTIONS){
 for(let i=0;i<150;i++) {
  const q=w.makeQuestion(template);
  try {
   assert(w.check(q, answer(q)), '拒否 '+JSON.stringify(answer(q)));
   assert(!w.check(q, null));
   if(q.type==='journal') {
    const total=side=>side.reduce((n,line)=>n+Number(line[1]),0);
    assert.equal(total(q.debit),total(q.credit));
    for (const [a] of [...q.debit,...q.credit]) assert(w.accountTerm(a)?.reading,'用語が未登録 '+a);
    assert(q.debit.concat(q.credit).every(([name,n])=>name && Number.isFinite(n)&&n>0),'仕訳金額');
   }
   if(q.type==='choice') {
    assert.equal(new Set(q.options).size,q.options.length);
    assert(q.options[q.answer]!==undefined);
   }
   if(q.type==='sheet') {
    crossCheck(q);
    assert.equal(w.sheetScore(q,[]).ok,0);
    assert(w.sheetScore(q,[]).n>0);
    assert(!w.sheetScore(q,[]).missed.some(m=>m.includes('undefined')));
   }
   assert(!/undefined|NaN|Infinity|\{\w+\}/.test([q.q,q.way,q.exp,q.hint].join(' ')),'置換');
  } catch(e) {issues.set(q.id,e.message);break;}
 }
}
console.log('Issues',issues.size, Array.from(issues).slice(0,10));
assert(!issues.size);w.close();
}

function checkLedger(){
 const {w,$,$$,click,assert}=setup('small');
 const choose=label=>{
   const {t,step}=w.getTut();
   const q=t.steps[step].qs[$$('.tq.done').length];
   click('tans',q.o.indexOf(label));
 };
 click('tut','tut-ins');
 assert.equal(w.getTut().t.steps.length,12);
 assert.equal($('.tut-board .t-acct'),null);
 assert.deepEqual($$('.cash-example strong').map(el=>el.textContent),['500円','100円']);
 assert.equal($$('.account-groups tbody tr').length,5);
 assert.equal($$('.account-groups button').length,8);
 $('[data-panel=reading] summary').click();
 click('ledgerExample','普通預金');
 assert.equal($('.ledger-sample b').textContent,'普通預金勘定');
 assert.match($('.ledger-sample span').textContent,/振り込まれ/);
 assert.equal($$('.account-groups button[aria-pressed=true]').length,1);
 assert.equal($('.tq.done'),null);
 choose('普通預金勘定');click('tnext');
 assert($('[data-panel=basics]'));
 assert($('.payment-examples .tut-blank'));
 choose('現金勘定');
 assert.equal($('.payment-examples .new').textContent,'現金勘定');
 click('tnext');
 assert.deepEqual($$('.ledger-post caption').map(el=>el.textContent),['保険料勘定','普通預金勘定']);
 assert.equal($$('.ledger-post .posted').length,0);
 click('tans',0);
 assert.equal($('.ledger-post .posted:first-child').textContent,'12,000円');
 assert.equal($$('.ledger-post .posted').length,1);
 click('tans',1);
 assert.equal($('.ledger-post .posted:last-child').textContent,'12,000円');
 click('tnext');
 assert.equal($$('.ledger-post .tut-blank').length,2);
 choose('普通預金');
 assert.equal($('.ledger-post .new').textContent,'普通預金');
 assert.equal($$('.ledger-post .tut-blank').length,1);
 choose('保険料');
 assert.deepEqual($$('.ledger-post .new').map(el=>el.textContent),['普通預金','保険料']);
 assert.equal($('.tut-board .t-acct'),null);
 click('tnext');
 assert.deepEqual($$('.tut-board .t-name').map(el=>el.textContent),['前払保険料']);
 w.close();
 // 旧版のステップ4は新版のステップ7に当たる。2回目の起動では再度ずらさない。
 let saved={'tut-ins':3};
 for(let i=0;i<2;i++){
   const page=setup('small',saved);
   page.click('tut','tut-ins');
   assert.equal(page.w.getTut().step,6);
   assert.match(page.$('.tut-step-t').textContent,/10月1日|10\/1/);
   saved=JSON.parse(page.w.localStorage.getItem('study.v2.resume'));
   page.w.close();
 }
 console.log('Ledger examples, posting, previous resume OK');
}

function checkStudy(){
 const {w,doc,$,$$,assert,errors,answer,fill,session,click}=setup();
function home(g){$('#logo').click();click('grade',g);}
for(const t of w.TUTORIALS){
 home(t.grade);click('tut',t.id);
 for(let i=0;i<t.steps.length;i++){
   const step=w.getTut().t.steps[i];
   if (t.id==='tut-final' && i===1) {
     const intro=$('.tut .exp').textContent;
     assert.match(intro,/売上高\s*100円（販売した1本の売値）/);
     assert.match(intro,/売上原価\s*60円（販売した1本の仕入れ値）/);
     assert.match(intro,/期末の在庫\s*60円（店に残った1本の仕入れ値）/);
     assert.match(intro,/売上総利益＝売上高−売上原価/);
     assert.deepEqual($$('.tut-fig-row b').map(b=>b.textContent),['30,000','300,000','330,000','40,000','？']);
     assert.equal($('.source-heading .tut-star').textContent,'★');
     assert.equal($$('.tut-board li.tut-use').length,1);
     assert.deepEqual($$('.tut-board tr.tut-use td:nth-child(2)').map(el=>el.textContent),['繰越商品','仕入']);
     const [sample,entry]=$$('.tq.cur .intro-entry');
     assert(sample.closest('details'));
     assert(!entry.closest('details'));
     assert.match(sample.caption.textContent,/見本.*期首/);
     assert.match(entry.caption.textContent,/問題.*期末/);
     assert.deepEqual(Array.from(sample.querySelectorAll('b'),el=>el.textContent),['仕入','繰越商品']);
     assert.deepEqual(Array.from(entry.querySelectorAll('b'),el=>el.textContent),['？','仕入']);
     assert.deepEqual(Array.from(entry.querySelectorAll('.intro-post>div>strong'),el=>el.textContent),['40,000円','40,000円']);
     assert.equal(entry.closest('.task-source').nextElementSibling,$('.tq.cur .task-answer'));
     assert(!$('.tq.cur .tut-fig'));
     assert.match($('.tq.cur .tq-t').textContent,/期末の在庫40,000円.*借方（左）の「？」/);
     assert.doesNotMatch($('.tut').textContent,/二つ目の仕訳/);
   }
   if (t.id==='tut-ins' && i===11) assert.deepEqual($$('.tut-board .total .num').map(el=>el.textContent),['18,000','18,000','12,000','12,000']);
   const story=$('.lesson-notes .sides-story');
   assert.equal(!!story,t.id==='guide-intro' && i===3);
   if(story){
     assert(!story.open);
     story.querySelector('summary').click();
     assert(story.open);
     assert.match(story.textContent,/借り手.*借方.*貸し手.*貸方/);
     assert.deepEqual($$('.sides-story tfoot td').map(n=>n.textContent),['資金の使い道（運用）','資金の出どころ（調達）']);
     assert.deepEqual($$('.sides-story table:last-of-type td').map(n=>n.textContent),
       ['現金 800円資産が増えた','借入金 800円負債が増えた','借入金 300円負債が減った','現金 300円資産が減った']);
     assert.match(story.textContent,/残りの500円/);
     assert.match(story.textContent,/費用は資産に含めません/);
   }
   if (t.id==='guide-intro') {
     if (i===1 || i===3) {
       assert.deepEqual($$('.intro-balance tbody strong').map(n=>n.textContent),['2,000円','800円','1,200円']);
       assert.deepEqual($$('.intro-balance tfoot td').map(n=>n.textContent),['合計 2,000円','合計 2,000円']);
     }
     if(i>=3) for (const table of $$('.intro-entry')) {
       const [left,right]=table.querySelectorAll('th');
       assert.match(left.textContent,/左.*借方.*かりかた/);
       assert.match(right.textContent,/右.*貸方.*かしかた/);
     }
     if(i===3) {
       assert($('.intro-balance').compareDocumentPosition($('.intro-entry')) & w.Node.DOCUMENT_POSITION_FOLLOWING);
       assert.deepEqual($$('.intro-post b').map(n=>n.textContent),['現金','借入金']);
       assert.deepEqual($$('.intro-post strong').map(n=>n.textContent),['800円','800円']);
       assert.deepEqual($$('.intro-sides button').map(n=>n.textContent),['借方（左）','貸方（右）']);
       assert.equal(step.qs[0].a,0);
     }
     if(i===4) assert.deepEqual($$('.intro-post b').map(n=>n.textContent),['現金','売上']);
     if(i===5 || i===6) assert.equal($('.intro-entry .tut-blank').textContent,'？');
   }
   for(const [index,x] of step.qs.entries()){
     const active=$('.lesson-task.cur');
     assert.equal($$('.tq.cur').length,1,t.id);
     assert.equal(active.querySelector('.tq-t').textContent,x.t.replaceAll('\n',''));
     assert.equal(active.dataset.index,String(index));
     assert(active.querySelector('.task-source').textContent.trim());
     assert(active.querySelector('.task-answer button'));
     assert.equal($$('.lesson-calc').length,x.o?0:1,t.id+' '+i+'.'+index);
     if(!x.o) assert(active.querySelector('.task-answer #calc [data-calc="put"]'));
     assert(!active.closest('details'));
     assert(!active.querySelector('.tut-board'));
     assert(active.querySelector('.task-source .lesson-chart,.task-source .intro-table,.task-source .tut-fig,.task-source .t-acct'));
     if(index>0)assert($('.lesson-history') && !$('.lesson-history').open);
     if(step.fig?.k==='balance'){
       assert.equal(!!$('.tut-retained .tut-use'),index===0);
       assert.equal(!!$('.tut-asset-values.tut-use'),index===1);
     }
     if(x.account) assert.equal(active.querySelector('.t-name').textContent,x.account);
     if(x.use) assert.equal(active.querySelectorAll('.lesson-chart>div').length,x.use.length);
     if(x.facts||x.use) assert(!active.querySelector('.lesson-chart .tut-blank'));
     if(step.fig?.k==='allowance' && index===1){
       assert.match(active.querySelector('.tq-t').textContent,/貸倒引当金の残高は1,000円.*4,000円.*追加/);
       assert.equal(active.querySelector('.lesson-chart > div:last-child span').textContent,'試算表の貸倒引当金（残高）');
       assert.deepEqual($$('.lesson-task .lesson-chart b').map(n=>n.textContent),['4,000円','1,000円']);
       assert.equal(x.n,3000);
     }
     if(t.id==='guide-business2' && index===2){
       assert.deepEqual($$('.lesson-task .lesson-chart b').map(n=>n.textContent),['12,000円','1,000円']);
     }
     if(x.o){let bad=(x.a+1)%x.o.length;click('tans',bad);assert($('.tq-ng'));click('tans',x.a);}
     else{$('#tnum').value=String(x.n);click('tnum')}
     if(t.id==='tut-final' && i===1 && x.o){
       assert.equal($('.tut-carry .new').textContent,'繰越商品');
       assert.equal($('.tq.done .intro-entry .new').textContent,'繰越商品');
       assert.equal($('.tq.done .tut-blank'),null);
       assert.match($('.tq.cur .tq-t').textContent,/売上原価/);
       assert.equal($('.tq.cur .tut-fig-result .tut-blank').textContent,'？');
     }
   }
   if(t.id==='tut-final' && i===1){
     assert.equal($('.tut-fig-result .new').textContent,'290,000');
     assert.match($('.tqs').textContent,/500,000円−290,000円＝210,000円/);
   }
   if(story)assert($('.lesson-notes .sides-story').open);
   if(t.id==='guide-intro' && i===5) assert.equal($('.intro-entry .new').textContent,'売掛金');
   if(t.id==='guide-intro' && i===6) assert.equal($('.intro-entry tfoot .new').textContent,'1,000');
   if(t.id==='guide-shipping') {
     const rows=$$('.intro-entry .intro-post>div').map(el=>el.textContent);
     assert.deepEqual(rows,[
       ['売掛金10,000円','発送費500円','売上10,000円','現金500円'],
       ['売掛金10,500円','発送費500円','売上10,500円','現金500円'],
       ['仕入10,500円','買掛金10,000円','現金500円'],
       ['仕入10,000円','立替金500円','買掛金10,000円','現金500円']
     ][i]);
   }
   if(step.fig?.k==='span'){
     assert.equal($('.tut-key.use').textContent,'★');
     assert($('.tut-seg.use'));
     assert.doesNotMatch($('.tut-fig').textContent,/青い部分/);
   }
   assert(!$('.lesson-calc'),'no calculator after step completion');
   const floating = $('.next-float .next-fab');
   assert(floating, 'lesson advance '+t.id);
   if (step.qs.length) {
     assert.equal(floating.closest('.task-answer'),$('.lesson-task .task-answer'));
     assert.equal(floating.closest('.next-slot').previousElementSibling,$('.lesson-task .tq-a'));
   }
   assert.equal(floating.dataset.act, i<t.steps.length-1 ? 'tnext':'guided');
   if(i<t.steps.length-1)click('tnext')
 }
 assert($('[data-act=guided]'));click('guided');assert(session().list.every(q=>q.grade===t.grade));assert(session().list.some(q=>q.cat===t.cat));
 if(t.id==='guide-shipping') {
   assert.deepEqual(Array.from(session().list,q=>q.id),['3-09','3-65','3-10','3-70']);
   for(const [i,q] of session().list.entries()){
     const term=i<2?'売上諸掛':'仕入諸掛';
     assert(w.termsIn(q).some(entry=>entry.t===term),q.id);
     assert(q.exp.includes(term),q.id);
   }
 }
}
console.log('Lessons OK',w.TUTORIALS.length);
home(3);click('nav','words');$('#word-search').value='売掛金';$('#word-search').dispatchEvent(new w.Event('input',{bubbles:true}));assert($$('.terms dt').some(t=>t.textContent==='売掛金'));
assert(!$('.sides-story'));
for (const key of ['借方','貸方','かりかた','かしかた','借方貸方','借方・貸方']) {
  $('#word-search').value=key;
  $('#word-search').dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal($$('.dictionary .sides-story').length,1,key);
  assert(!$('.sides-story').open);
}
assert.deepEqual($$('.terms dt').map(t=>t.textContent),['借方','貸方']);
for (const [key,term] of [['うりかけきん','売掛金'],['ウリカケキン','売掛金'],['ｳﾘｶｹｷﾝ','売掛金'],
  ['うりあげしょがかり','売上諸掛'],['売上諸掛り','売上諸掛'],['しいれしょがかり','仕入諸掛']]) {
  $('#word-search').value=key;
  $('#word-search').dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal($('.terms dt').textContent,term);
}
const names=w.termsIn(w.makeQuestion(w.QUESTIONS.find(q=>q.id==='3-01'))).map(t=>t.t);console.log('terms',names);assert(names.includes('売掛金')&&names.includes('債権'));
for(const g of [3,2]){
 home(g);
 click('nav','cats');click('points',w.CATEGORIES[g][0].id);click('practice');
 assert($('.detail-box'));
 click('skip');assert($('.advice'));home(g);click('review');assert(session().list.length);
 for(const mode of ['hint','exam','mock']){
  home(g);click('nav','testSetup');if(mode==='hint') $('input[value=hint]').checked=true;
  const last=w.localStorage.getItem('study.v2.history');
  click(mode==='mock'?'startMock':'startTest');const s=session();
  if(mode==='mock') {assert.equal(s.list.reduce((sum,q)=>sum+q.points,0),100);assert.equal(s.endAt-s.start,g===3?3600000:5400000)}
  if(mode==='hint')click('hint');
  for(let i=0;i<s.list.length;i++){
    assert.equal(s.idx,i);fill(s.list[i]);if(i<s.list.length-1)click('testNext')
  }
  click('prev');click('testNext');click('jump',0);click('jump',s.list.length-1);
  w.finishTest(false);
  if(session().score!==100)console.log(s.list.map((q,i)=>[i,q.id,session().results[i],s.answers[i]]).filter(r=>!r[2]));
  assert.equal(session().score,100);
  console.log('Results OK',g,mode,s.list.length);
  const next=w.localStorage.getItem('study.v2.history');
  if(mode==='hint')assert.equal(next,last);else assert.notEqual(next,last);
  home(g);click('nav','history');if(mode==='mock'){click('one');assert.equal(session().list[0].type,'sheet')}
 }
 home(g);click('nav','testSetup');click('startMock');session().endAt=1;w.tickTimer();assert.equal(session().score,0);assert(session().timeup);
}
for(const q of w.QUESTIONS) {
 w.startPractice([q],q.id,false);
 const x=session().list[0];fill(x);click('submit');assert.ok(session().ok,'incorrect '+q.id);
 if(x.type==='journal'){
   const expected=new Set([...x.debit,...x.credit].map(([a])=>a));
   assert.equal($$('.feedback .definition').length,expected.size);
   assert.equal($$('.feedback .reading').length,expected.size);
 }
 assert(!$('#app').innerHTML.match(/undefined|NaN|\{\w+\}/),q.id);
 click('next');assert($('.result-card'));
}
console.log('All exercises render and score OK',w.QUESTIONS.length);
assert.equal(w.localStorage.getItem('boki.stats'),'{"test":"intact"}');assert.equal(errors.length,0);
w.close();
}

// 画面幅などの条件でボタンを再び隠してしまわないよう、スタイル定義も調べる。
function checkFloatingStyles(){
 const {w,doc,$$,assert}=setup();
 for(const link of $$('link[rel=stylesheet]')){
   const style=doc.createElement('style');
   style.textContent=require('node:fs').readFileSync(link.getAttribute('href').split('?')[0],'utf8');
   doc.head.append(style);
 }
 let fixed=false, endHidden=false, inline=false, endShown=false;
 function inspect(sheet,side=false){
   for(const rule of sheet.cssRules){
     if (rule.cssRules) inspect(rule,rule.media?.mediaText==='(min-width: 641px) and (min-height: 560px)');
     if (!rule.selectorText) continue;
     if (rule.selectorText==='.next-float' && rule.style.position==='fixed') fixed=true;
     if (!side && rule.selectorText==='.next-end' && rule.style.display==='none') endHidden=true;
     if (side && rule.selectorText==='.question .next-slot .next-float' && rule.style.position==='static') inline=true;
     if (side && rule.selectorText==='.question .next-end' && rule.style.display==='flex') endShown=true;
     if (rule.style.display==='none' && /\.next-(fab|float)\b/.test(rule.selectorText)) {
       assert.equal(rule.selectorText,'.tools.kb + .next-float');
     }
   }
 }
 for (const sheet of doc.styleSheets) inspect(sheet);
 assert(fixed && endHidden,'phone: floating next only');
 assert(inline && endShown,'tablet/desktop: inline next and another after feedback');
 w.close();
}
function checkFloatingAndZero(viewport){
 const {w,$,$$,click,fill,session,answer,assert}=setup(viewport);
 const scrolls=[];
 w.HTMLElement.prototype.scrollIntoView=function(){scrolls.push(this)};
 const q=w.QUESTIONS.find(q=>q.id==='basic-sale');
 const choice=w.QUESTIONS.find(q=>q.type==='choice');
 const start=()=>w.startPractice([q,choice],'練習',false,{order:'guided'});
 for (const zero of ['0','０','0円','０．０','￥0','00']) {
   start();
   assert(!$('.next-float'));
   const current=session().list[0];
   fill(current);
   for(const side of ['d','c']){
     click('addrow',side);
     $$('.je-'+side+' input').at(-1).value=zero;
   }
   const onlyZero={d:[{a:'',m:zero}],c:[{a:'',m:zero}]};
   assert(w.isBlank(current,onlyZero));
   scrolls.length=0;
   click('submit');
   assert(!$('#modal') && session().ok);
   assert.equal(scrolls.length,0);
   assert.equal($$('.next-fab').length,1);
   assert($('.tools + .next-float .next-correct'));
   const slot=$('.answer-area + .next-slot'), bar=$('.next-float');
   assert(slot.contains(bar));
   for (const [top, near] of [[150,true],[-90,false],[w.innerHeight,false],[120,true]]) {
     slot.getBoundingClientRect=()=>({top,bottom:top+56});
     w.dispatchEvent(new w.Event('scroll'));
     assert.equal(bar.classList.contains('near-answer'),viewport==='small' && near);
     assert.equal($('.next-float'),bar);
   }
   assert($('.next-fab').textContent.includes('次の問題へ'));
   assert.equal($$('#primary').length,1);
   const end=$('.feedback + .next-end [data-act="next"]');
   assert.equal(end.textContent,$('#primary').textContent);
   assert(!w.userAnswerHtml(current,session().ans).includes('—'));
   click('explanation');
   assert($('.feedback .exp-box').open && scrolls.at(-1)===$('.feedback'));
   if(viewport==='large') end.click();
   else click('next');
   assert.equal(session().idx,1);
   assert.equal(session().correct,1);
   assert(!$('.next-end'));
   assert(!$('.next-float'));
   fill(session().list[1]);
   click('submit');
   assert.equal($('.next-fab').textContent,'結果を見る');
   assert.equal($('.feedback + .next-end button').textContent,'結果を見る');
   assert(!$('.tools'));
   assert($('.answer-area + .next-slot .next-fab'));
   click('next');
   assert($('.result-card') && !$('.next-float'));
 }
 start();
 fill(session().list[0]);
 $('.je-d input').value='0';
 click('submit');
 assert($('#modal').textContent.includes('1円以上'));
 assert(!session().answered && !$('.next-float'));
 $('#modal [data-m="1"]').click();
 start();
 click('skip');
 assert($('.next-float') && !$('.next-correct'));
 assert.equal($('.feedback.ng + .next-end button').textContent,$('#primary').textContent);
 assert(scrolls.at(-1)===$('.feedback'));
 $('#logo').click();click('nav','testSetup');click('startMock');
 assert(!$('.next-fab') && !$('.next-end'));
 const first=session().list[0];
 $('.je-d input').value='０';
 $('.je-d input').dispatchEvent(new w.Event('input',{bubbles:true}));
 assert(w.isBlank(first,session().answers[0]));
 assert(!$('.qnav .cur').classList.contains('done'));
 fill(first);
 click('addrow','c');
 $$('.je-c input').at(-1).value='0円';
 click('testNext');
 assert(w.check(first,session().answers[0]));
 assert(!$('.next-float'));
 w.close();
 console.log('OK: next buttons, explanation, scrolling, unused zeros, selected zero, test',viewport);
}

function checkSheetGuides(){
 const {w,$,$$,click,fill,assert,session,errors}=setup('large');
 const ids=['3-s01','3-s02','3-s03','3-s04','2-income','2-consolidate'];
 const byId=id=>w.QUESTIONS.find(q=>q.id===id);
 const start=(...ids)=>w.startPractice(ids.map(byId),'練習',false,{order:'guided'});
 const current=()=>session().list[session().idx];
 const change=(sel,value)=>{const el=$(sel);el.value=value;el.dispatchEvent(new w.Event('change',{bubbles:true}))};
 const stats=id=>JSON.parse(w.localStorage.getItem('study.v2.stats'))[id];
 for (const id of ids) {
   // 出題のたびに変わる日付・整理事項・解答表に追従する。各入力行がちょうど1回ずつ対象になる。
   const variants=new Set();
   for(let i=0;i<350;i++){
     const q=w.makeQuestion(byId(id)), {steps}=w.buildSheetGuide(q);
     const wanted=q.sections.flatMap((sec,si)=>sec.rows.map((r,ri)=>r.some(c=>c&&typeof c==='object')?si+'-'+ri:null).filter(Boolean));
     const seen=new Set(), notes=new Set();
     for(const step of steps){
       for(const item of step.previous)assert(seen.has(item),id+' input order');
       for(const k of step.targets){assert(!seen.has(k));seen.add(k)}
       for(const n of step.notes){assert(q.notes[n]);notes.add(n)}
       for(const r of step.given)assert(q.given[0].rows[r],id+' source row');
       assert(![step.how,step.formula].join('').match(/NaN|undefined|0か月分の利息/));
     }
     assert.equal(notes.size,q.notes.length);
     assert.deepEqual([...seen].sort(),[...wanted].sort(),id);
     if(q.cat==='final3')variants.add(q.entries.map(e=>e.d[0][0]).join('|'));
   }
   if(id==='3-s01'||id==='3-s02')assert.equal(variants.size,35);
   start(id);
   assert(!$('.guide-used') && !$('.detail-box') && $('.guide-warning'));
   change('.guide-word',0);assert(!$('.guide-definition').hidden && !session().guide);
   click('guideWordClose');assert($('.guide-definition').hidden);
   const input=$('.answer-area input');input.value='1234';
   click('guideStart');assert($('.guide-focus .guide-target'));
   if(id==='3-s02')assert.equal($$('.guide-target .guide-side').length,2);
   click('guideNext');click('guidePrev');
   assert.equal(input.value,'1234');
   const plan=session().guide;
   for(let i=0;i<plan.steps.length;i++){
     change('.guide-step',i);
     const step=plan.steps[i];
     assert.equal($$('.question > .sheet-sec .guide-look').length,step.given.length);
     assert.equal($$('.question > .sheet-notes .guide-look').length,step.notes.length);
     assert.equal($$('.answer-area tr.guide-target:not([hidden])').length,step.targets.length);
     assert(!$('.guide-tip').textContent.includes('undefined'));
   }
   click('guideReview');assert(!$('.answer-area [hidden]'));
   click('guideFocus');assert($('.guide-focus'));click('guideAll');
   fill(current());click('submit');
   const record=stats(id);
   assert(!session().ok && !session().correct && !record.last && record.c===0 && record.sheet.guided);
   assert.equal(record.sheet.ok,record.sheet.n);
   assert(!$('.next-correct') && $('.verdict').textContent.includes('全欄一致'));
   click('next');assert($('.sheet-summary').textContent.includes('ヒント使用'));
   click('mistakes');assert(!session().guide);
   change('.guide-word',1);fill(current());click('submit');
   assert(session().ok && session().correct===1 && stats(id).last && !stats(id).sheet.guided);
   assert.equal(stats(id).c,1);assert.equal(stats(id).a,2);
 }
 start('3-s03','3-s02');click('guideStart');fill(current(),false);click('submit');
 assert($('.advice') && $('.feedback.assisted'));click('next');
 assert(!session().guide && !$('.guide-used'));fill(current());click('submit');
 assert.equal(session().correct,1);click('next');click('mistakes');
 assert.deepEqual(Array.from(session().list,q=>q.id),['3-s03']);
 click('guideStart');click('skip');assert.equal(stats('3-s03').sheet.ok,0);
 $('#logo').click();click('nav','testSetup');click('startMock');click('jump',16);
 assert(!$('.guide-tools'));
 assert.equal(errors.length,0);
 w.close();
 console.log('OK: sheet guide references, row coverage, navigation, glossary, scoring, retry and mock isolation');
}

// 右列がスクロールしても、横向きの試算表はその列の外に置く。
function checkTrialBalancePanel(){
 const {w,$,$$,assert,fill,session,click}=setup('large');
 const q=w.QUESTIONS.find(q=>q.id==='3-s01');
 const start=()=>w.startPractice([q],'決算',false);
 const toggle=k=>$('.tool-head[data-tool="'+k+'"] .tool-tg').click();
 const checkOpen=()=>{
   assert($('#tools.calc-on.memo-on.notes-on.given-on > .ref-given.slot-l'));
   assert.deepEqual($$('.tools-col .tool-head').map(h=>h.dataset.tool),['calc','memo','notes']);
 };
 start();
 toggle('memo');toggle('notes');toggle('given');
 checkOpen();
 const table=$('.ref-given');
 $('.tools-col').scrollTop=300;
 w.dispatchEvent(new w.Event('resize'));
 checkOpen();
 toggle('given');
 assert.deepEqual($$('.tools-col .tool-head').map(h=>h.dataset.tool),['calc','memo','given','notes']);
 toggle('given');
 assert.equal($('.ref-given'),table);
 fill(session().list[0]);click('submit');
 checkOpen();
 start();
 checkOpen();
 w.close();
}

// 実際の高さの判定はブラウザに任せ、ここでは境界値と開閉・入力の保持を確かめる。
function checkToolTabs(){
 const {w,$,$$,assert,errors}=setup('large');
 w.startPractice([w.QUESTIONS.find(q=>q.id==='3-s01')],'決算',false);
 const col=$('.tools-col');
 let height=610;
 Object.defineProperties(col,{
   clientHeight:{get:()=>height},
   scrollHeight:{get:()=>col.classList.contains('tabbed')?height:Math.max(height,960)}
 });
 const resize=h=>{height=h;w.dispatchEvent(new w.Event('resize'))};
 const toggle=k=>$('.tool-head[data-tool="'+k+'"] .tool-tg').click();
 const tab=k=>$('[data-tool-tab="'+k+'"]');
 const active=k=>{
   assert(col.classList.contains('tabbed'));
   assert.deepEqual($$('.tools-col .tab-current .tool-head').map(h=>h.dataset.tool),[k]);
   assert.equal(tab(k).getAttribute('aria-pressed'),'true');
   assert(!tab(k).hidden);
 };
 toggle('given');resize(610);
 active('calc');assert(tab('given').hidden);
 tab('notes').click();active('notes');
 tab('memo').click();active('memo');
 $('[data-memo=text]').click();
 $('#memo-text').value='利息の計算';
 $('#memo-text').dispatchEvent(new w.Event('input',{bubbles:true}));
 tab('calc').click();$('[data-calc="7"]').click();$('[data-calc="+"]').click();
 tab('notes').click();active('notes');tab('calc').click();
 $('[data-calc="5"]').click();$('[data-calc="="]').click();
 assert.equal($('.calc-val').textContent,'12');
 resize(960);assert(!col.classList.contains('tabbed'));
 assert($('#tools.calc-on.memo-on.notes-on.given-on > .ref-given.slot-l'));
 resize(1100);assert(!col.classList.contains('tabbed'));
 resize(610);active('calc');
 tab('memo').click();active('memo');assert.equal($('#memo-text').value,'利息の計算');
 toggle('given');assert(!tab('given').hidden);
 tab('given').click();active('memo');assert($('#tools > .ref-given.slot-l'));
 toggle('memo');active('calc');
 assert.equal(errors.length,0);
 w.close();
 console.log('OK: tool tabs, restored panels, memo, calculation and independent trial balance');
}

function checkDesktop(){
 const {w,$,assert,fill,session,click}=setup('large');
for(let grade of [3,2]){
 $('#logo').click();click('grade',grade);
 for (const id of [grade===3?'3-s02':'2-income',grade===3?'3-07':'2-02']) {
   w.startPractice([w.QUESTIONS.find(q=>q.id===id)],id,false);fill(session().list[0]);click('submit');assert(session().ok);
 }
}
console.log('Large viewport logic OK');w.close()
}

async function checkReview(){
 const {w,$,$$,assert,errors,answer,fill,session,click}=setup('small');
const qById=id=>w.makeQuestion(w.QUESTIONS.find(q=>q.id===id));
const start=id=>w.startPractice([qById(id)],id,false);
const modalOk=async()=>{assert($('#modal'));$('#modal [data-m="1"]').click();await Promise.resolve();};
click('tut','guide-intro');$('#tnum').value='100';click('tnum');click('tnum');click('tshow');click('tnext');$('#logo').click();
assert($('.spotlight').textContent.includes('続きから'));click('tut','guide-intro');assert.equal(w.getTut().step,1);click('tprev');assert($('.tq.done'));
start('3-01');fill(session().list[0]);click('addrow','d');$$('.je-d input').at(-1).value='1100';click('submit');assert(!session().answered);await modalOk();$$('.je-d select').at(-1).value='現金';click('submit');assert($('#modal').textContent.includes('重複'));await modalOk();
start('basic-sale');fill(session().list[0]);$('.je-d select').value='売上';$('.je-c select').value='現金';click('submit');assert($('.advice').textContent.includes('左右'));click('next');click('mistakes');assert.equal(session().list[0].id,'basic-sale');
// 中央の資料の開閉は横のパネル、入力内容、ヒントの使用判定に影響しない。
const sources=()=>$$('.question > .source-fold').map(el=>el.open);
const fold=async cls=>{
 const el=$('.source-fold.'+cls);
 const changed=new Promise(resolve=>el.addEventListener('toggle',resolve,{once:true}));
 el.querySelector('summary').click();
 await changed;
};
start('3-s02');
assert.deepEqual(sources(),[true,true]);
assert(!$('#tools .source-fold'));
$('.answer-area input').value='1234';
await fold('sheet-sec');assert.deepEqual(sources(),[false,true]);
await fold('sheet-notes');assert.deepEqual(sources(),[false,false]);
assert.equal($('.answer-area input').value,'1234');
assert(!session().guide);
click('guideStart');click('guideNext');click('guideAll');
assert.deepEqual(sources(),[false,false]);
assert($('#tools .ref-given .guide-look') && $('#tools .ref-notes .guide-look'));
await fold('sheet-notes');assert.deepEqual(sources(),[false,true]);
click('skip');assert.deepEqual(sources(),[false,true]);assert($('.feedback').textContent.includes('採点（0 /'));assert.equal($$('.feedback .c-ok').length,0);
let q=session().list[0],a=answer(q),idx=a.indexOf('');const r=w.sheetScore(q,a);assert.equal(r.n,r.ok);a[idx]='300';assert.equal(w.sheetScore(q,a).ok,r.n-1);assert.equal(w.sheetScore(q,[]).ok,0);
click('next');assert($('.result-card .sheet-summary').textContent.includes('0 /'));click('one');assert.equal(session().list[0].id,'3-s02');
assert.deepEqual(sources(),[true,true]);
start('3-96');click('skip');assert($('.why').textContent.includes('移し'));assert(!$('.why').textContent.includes('取消'));
$('#logo').click();click('nav','testSetup');$('input[name=n][value="20"]').click();assert($('#start-small').textContent.includes('60分'));click('startMock');click('jump',16);
await fold('sheet-sec');click('jump',15);assert.equal(sources().length,0);
click('jump',16);assert.deepEqual(sources(),[false,true]);
fill(session().list[16],false);click('finish');await modalOk();assert(session().score>0&&session().score<35);
$('#logo').click();click('nav','history');assert($('.sheet-summary'));click('reset');await modalOk();assert.equal(w.gradeSummary(3).done,0);assert.equal(w.localStorage.getItem('boki.stats'),'{"test":"intact"}');
console.log('OK: resume, duplicate, skip, reverse, redo, partial, submit, reset.');assert.equal(errors.length,0);w.close();

}

function checkSidesGuide() {
 const {w,$,$$,assert,click,errors,session,fill}=setup('small',{'guide-intro':3});
 // JSDOM は dialog の表示と閉じるイベントを実装していない。
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
 const stored=()=>JSON.stringify(w.localStorage);
 const initial=stored();
 const visible='.sg-examples > div:not([hidden]) ';
 const select=i=>$('.sg-dialog [data-option="'+i+'"]').click();
 const chapter=i=>$('.sg-pages [data-page="'+i+'"]').click();
 const texts=s=>$$(visible+s).map(e=>e.textContent);
 assert($('.spotlight .sg-link'));
 const link=$('.chapter-line .sg-link');
 assert(link.closest('.chapter-line').textContent.includes('はじめての仕訳'));
 link.click();
 assert($('.sg-dialog').open);
 assert.deepEqual(texts('td'),['―','800万円']);
 select(1);
 assert.deepEqual(texts('td'),['800万円','―']);
 assert.match($('.sg-time').textContent,/1494年.*1873.*1874/s);
 chapter(1);
 const columns='.sg-column:first-of-type dd';
 assert.deepEqual(texts(columns),['800万円','900万円','100万円','200万円']);
 assert.deepEqual(texts('.sg-sum b'),['2,000万円','2,000万円']);
 select(0);
 assert.deepEqual(texts(columns),['0円','0円','0円','2,000万円']);
 assert.deepEqual(texts('.sg-column:last-of-type dd'),['800万円','1,200万円']);
 assert.deepEqual(texts('.sg-sum b'),['2,000万円','2,000万円']);
 chapter(2);
 for(const [i,names] of [['現金','借入金'],['備品','現金'],['借入金','現金']].entries()){
   select(i);
   assert.deepEqual(texts('td b'),names);
 }
 assert.match($(visible+'.sg-note').textContent,/700万円/);
 assert.equal($$('.sg-rule tbody tr').length,5);
 $('.sg-dialog footer [data-close]').click();
 assert(!$('.sg-dialog'));
 assert.equal(stored(),initial);
 click('tut','guide-intro');
 assert.equal(w.getTut().step,3);
 assert($('.sides-story .sg-link'));
 click('tans',0);
 const prior=stored();
 $('.sides-story .sg-link').click();
 chapter(1);
 $('.sg-dialog h3').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
 $('.sg-dialog header [data-close]').click();
 assert.equal(w.getTut().step,3);
 assert.equal(stored(),prior);
 // 入門の練習を終え、おすすめが別の分野に変わってもホーム上部から読める。
 const intro=w.QUESTIONS.filter(q=>q.cat==='intro');
 w.startPractice(intro,'入門',false,{order:'guided'});
 for(const q of session().list){fill(q);click('submit');click('next')}
 $('#logo').click();
 assert(!$('.spotlight [data-arg="guide-intro"], .spotlight [data-arg="intro"]'));
 for(const grade of [3,2,3]){
   click('grade',grade);
   const saved=stored();
   assert.equal($$('.spotlight .sg-link').length,1);
   $('.spotlight .sg-link').click();
   assert($('.sg-dialog').open);
   $('.sg-dialog header [data-close]').click();
   assert.equal(stored(),saved);
 }
 assert.equal(errors.length,0);
 w.close();
 console.log('OK: illustrated guide, loan, opening balance, entries, resume unchanged');
}
function checkLessonCalc(viewport) {
 const {w,$,$$,click,assert,errors}=setup(viewport,{'tut-final':2});
 const key=k=>$('.lesson-calc [data-calc="'+k+'"]').click();
 const enter=expr=>{for (const k of expr)key(k)};
 click('tut','tut-final');
 const wide=viewport==='large';
 assert.equal($('#calc').open,wide);
 assert.equal($$('#calc').length,1);
 assert(!$('.tools'));
 assert($('.calc-put').disabled);
 $('#calc').open=true;
 enter('1÷0=');
 assert.match($('#calc-val').textContent,/エラー/);
 assert($('.calc-put').disabled);
 key('c');enter('2−3');key('put');
 assert(!$('#tnum').value);
 assert($('#calc-note').textContent.includes('0以上'));
 key('c');assert(!$('#calc-note').textContent);
 enter('200000×1%=');
 assert.equal($('#calc-val').textContent,'2,000');
 key('put');
 assert.equal($('#tnum').value,'2,000');
 assert.equal($('#calc').open,wide);
 assert(!$('.tq-ng'));
 click('tnum');
 assert($('.tq-ng'));
 assert.equal($('#calc-val').textContent,'2,000');
 $('#calc').open=true;
 enter('200000×2%');key('put');
 assert.equal($('#tnum').value,'4,000');
 click('tnum');
 assert.equal($('#calc-val').textContent,'0');
 assert(!$('#tnum').value);
 $('#calc').open=true;
 enter('4000−1000=');
 key('put');assert.equal($('#tnum').value,'3,000');click('tnum');
 assert(!$('#calc'));assert($('.next-fab'));
 click('tnext');
 assert.equal($('#calc-val').textContent,'0');
 assert.equal(errors.length,0);
 w.close();
 console.log('OK: lesson calculator, transfer, retry and reset',viewport);
}

checkLessonCalc('small');
checkLessonCalc('large');
checkSidesGuide();
checkFloatingStyles();
checkFloatingAndZero('small');
checkFloatingAndZero('large');
checkProblems();
checkLedger();
checkTrialBalancePanel();
checkToolTabs();
checkSheetGuides();
checkStudy();
checkDesktop();
checkReview().catch(error=>{console.error(error);process.exitCode=1;});
