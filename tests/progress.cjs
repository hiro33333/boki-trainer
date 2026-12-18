// 実際の保存領域や通信を使わず、新旧2タブの storage 通知を再現する。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const root = path.resolve(__dirname, '..');
const old = 'boki.stats', modern = 'study.v2.stats';
const sample = (h,t) => ({a:h.length, c:h.split('1').length-1, last:h.endsWith('1'), h, t});
const initial = {
  [old]: {'3-01':sample('01',100),'3-02':sample('0',200),'2-01':sample('1',300)},
  [modern]: {'3-01':sample('0',400),'basic-sale':sample('1',500)},
  'boki.tutDone': {'tut-ins':100},
  'study.v2.lessons': {'tut-final':200, 'guide-intro':100},
  'boki.history': [{date:1,grade:2,total:5,score:80,correct:4,sec:150}],
};
const tabs=[];
function open(legacy,storage=initial) {
  const sub=legacy?'legacy/':'';
  const dir=path.join(root,sub);
  const dom=new JSDOM(fs.readFileSync(path.join(dir,'index.html'),'utf8'),{
    url:'https://example.invalid/boki-trainer/'+sub,runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window;
  tabs.push(w);
  for (const [key,value] of Object.entries(storage)) w.localStorage.setItem(key,JSON.stringify(value));
  w.matchMedia=()=>({matches:false,addEventListener(){}});
  w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.HTMLElement.prototype.getContext=()=>null;
  const code=Array.from(w.document.scripts,s=>fs.readFileSync(path.join(dir,s.getAttribute('src').split('?')[0]),'utf8')).join('\n');
  const api='Object.assign(window,{progress,QUESTIONS,TUTORIALS,gradeSummary,catSummary,go,recordResult,weakList,startPractice,data'+(legacy?',docJson,mergeIn':'')+'});';
  w.eval(code.replace('window.__boki =',api+'window.__boki ='));
  w.$=s=>w.document.querySelector(s);
  w.question=id=>w.QUESTIONS.find(q=>q.id===id);
  return w;
}
function send(w,key,value){
  w.localStorage.setItem(key,value);
  w.dispatchEvent(new w.StorageEvent('storage',{key,newValue:value,storageArea:w.localStorage}));
}
const relay=(a,b,key)=>send(b,key,a.localStorage.getItem(key));
async function check(){
  const a=open(true), b=open(false);
  assert.equal(a.QUESTIONS.length,153);
  for (const q of a.QUESTIONS) {
    const other=b.question(q.id);
    assert(other && other.grade===q.grade && other.cat===q.cat && other.type===q.type);
    assert(/^[23]-s?\d{2}$/.test(q.id));
  }
  assert.equal(a.gradeSummary(3).done,2);
  assert.equal(b.gradeSummary(3).done,3);
  assert.equal(b.gradeSummary(2).done,1);
  assert.equal(b.data.history.length,0);
  for (const w of [a,b]){
    w.go('cats');
    assert(w.$('[data-arg="tut-ins"] .tut-done'));
    assert(w.$('[data-arg="tut-final"] .tut-done'));
    const st=w.progress.stats['3-01'];
    assert.equal(st.a,3);assert.equal(st.c,1);assert.equal(st.h,'010');
    assert.equal(st.last,false);assert(w.weakList(3).some(q=>q.id==='3-01'));
    assert.equal(w.catSummary(3,'cash').rate,25);
    assert(w.$('.progress-sync').textContent.includes('自動同期（オン）'));
    w.go('history');
    assert(w.$('.progress-sync'));
  }
  // 新版の保存は旧版の成績・外部同期用の本文に書き込まれない。
  b.recordResult(b.question('3-02'),true,null);
  relay(b,a,modern);
  assert.equal(a.progress.stats['3-02'].h,'01');
  assert.equal(a.progress.stats['3-02'].last,true);
  assert.deepEqual(JSON.parse(a.docJson()).stats,initial[old]);
  assert.deepEqual(JSON.parse(b.localStorage.getItem(old)),initial[old]);
  assert(!JSON.parse(b.localStorage.getItem(modern))['2-01']);
  // 両版を交互に使い、同じ通知を再送しても直近5回が重複しない。
  for(const [from,to,key,ok] of [[a,b,old,false],[b,a,modern,true],[a,b,old,true]]){
    from.recordResult(from.question('3-02'),ok);
    relay(from,to,key);relay(from,to,key);
  }
  for(const w of [a,b]){
    assert.equal(w.progress.stats['3-02'].h,'01011');
    assert.equal(w.progress.stats['3-02'].a,5);
    assert.equal(w.progress.stats['3-02'].c,3);
  }
  // オフにしても削除せず、それぞれの記録に戻る。
  b.$('[data-act="toggleProgress"]').click();
  relay(b,a,'boki.linkProgress');
  assert.equal(b.gradeSummary(2).done,0);
  assert.equal(a.progress.stats['3-02'].a,3);
  assert.equal(b.progress.stats['3-02'].a,2);
  a.$('[data-act="toggleProgress"]').click();
  relay(a,b,'boki.linkProgress');
  assert.equal(b.gradeSummary(2).done,1);
  assert.equal(b.progress.stats['3-02'].a,5);
  // 旧版側の端末同期を模擬。解答中の入力や表示は変えない。
  b.startPractice([b.question('3-01')],'練習',false);
  const input=b.$('.je-d input');
  input.value='8750';
  a.mergeIn({stats:{'3-03':sample('1',999)},history:[]});
  relay(a,b,old);
  assert.equal(b.$('.je-d input'),input);
  assert.equal(input.value,'8750');
  assert.equal(b.progress.stats['3-03'].last,true);
  b.go('history');
  b.$('[data-act="reset"]').click();
  b.$('#modal [data-m="1"]').click();
  await Promise.resolve();
  relay(b,a,modern);
  assert.equal(b.gradeSummary(3).done,3);
  assert.equal(b.progress.stats['3-02'].a,3);
  assert.equal(a.progress.stats['3-02'].a,3);
  assert.deepEqual(JSON.parse(b.localStorage.getItem(modern)),{});
  assert.equal(a.localStorage.getItem(old),b.localStorage.getItem(old));
  assert.equal(b.progress.stats['basic-sale'],undefined);
  const c=open(false,{[old]:initial[old],'boki.resetAt':200});
  assert.equal(c.gradeSummary(3).done,0);
  assert.equal(c.gradeSummary(2).done,1);
  send(c,old,'invalid');
  assert.equal(c.gradeSummary(2).done,0);
  send(c,old,JSON.stringify(initial[old]));
  assert.equal(c.gradeSummary(2).done,1);
  console.log('OK: both grades, shared lessons, independent totals, live updates, toggle, input, reset, invalid data, cloud isolation');
}
check().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>tabs.forEach(w=>w.close()));
