// 時刻から絵を復元できるので、途中のフレームも単独で書き出せる。
const {clamp,easeOut,easeInOut}=Ease;
const phase=(t,at,dur)=>easeInOut(clamp((t-at)/dur));
const baseRender = render;
const sceneTimings=Object.fromEntries(TIMING.scenes.map(s=>[s.id,s]));
const elFor = id=>document.querySelector(`[data-id="${id}"]`);
function when(id,key,word=''){
 const ln=sceneTimings[id].lines.find(l=>l.k===key);
 if(!word)return ln.start;
 const m=ln.morae;
 const idx=m.findIndex((_,i)=>m.slice(i).map(q=>q[1]).join('').startsWith(word));
 if(idx<0)throw Error('missing animation cue '+id+' '+word);
 return m[idx][0];
}
const purchases=[when('buy','land','トチ'),when('buy','shop','タテモノ'),when('buy','shop','オオブン')];
const travelStart=when('mirror','ours','ハッピャク');
const bankStart=when('mirror','other');
const clockStart=sceneTimings.quiz.lines.at(-1).end;
function animate(t){
 for(const {scene,path,time} of accents){
   if(elFor(scene).style.display!=='none') path.style.strokeDashoffset=1-easeOut(clamp((t-time)/.74));
 }
 const sale=elFor('sale');
 if(sale.style.display!=='none'){
    const p=phase(t,when('sale','open','パンガ')-.32,1.42);
    sale.querySelector('.saleArt .pic:last-child').style.transform='translateX('+(1-p)*230+'px) rotate('+((1-p)*122)+'deg)';
    sale.querySelector('.saleArt .pic:first-child').style.transform='translateX('+(p-1)*230+'px)';
 }
 const el=elFor('intro');
 if(el.style.display!=='none'){
   const local=t-sceneTimings.intro.start;
   el.querySelector('.coverPic').style.transform=`translateY(${(1-easeOut(clamp(local/1.15)))*40}px)`;
   const sky=el.querySelector('.coverPic .pic');
   sky.style.scale=.91+.09*easeOut(clamp(local/1.9));
    const bill=el.querySelector('.introBill');
    const p=phase(t,when('intro','loan','ギンコオ'),1.04);
    bill.style.transform=`translate(${-250*(1-p)}px,${-93*Math.sin(p*Math.PI)}px) rotate(${-34*(1-p)}deg)`;
 }
 const mirror=elFor('mirror');
 if(mirror.style.display!=='none'){
   const enter=phase(t,when('mirror','extract')-.86,.82);
   mirror.querySelector('.flow').style.transform='translateY('+(1-enter)*251+'px) scale('+(1.15-.15*enter)+')';
   // パン屋の説明中は銀行の欄を薄く見せておく。
   const bank=mirror.querySelector('.ledger:last-child');
   bank.style.opacity=Number(bank.style.opacity)*(.38+.62*phase(t,bankStart,.5));
   // 貸し手の銀行（右）から借り手のパン屋（左）へ。両方の帳簿は同じ列に固定。
   const p=phase(t,travelStart,1.48);
   const tr=mirror.querySelector('.travel');
   tr.style.opacity=clamp(Math.min(p,1-p)*6);
   tr.style.left=(1-p)*100+'%';
   tr.style.transform=`translate(-50%,${26*Math.sin(p*Math.PI)}px) rotate(${(.5-p)*24}deg)`;
 }
 const history=elFor('history');
 if(history.style.display!=='none'){
   const split=phase(t,when('history','japan')-.94,.91);
   history.querySelector('.volume').style.transform='translateX('+(1-split)*427+'px)';
   history.querySelector('.timeline b').style.transform='translateX('+(1-split)*352+'px)';
 }
 const profit=elFor('profit');
 if(profit.style.display!=='none'){
   const p=phase(t,when('profit','up')-.78,.74);
   profit.querySelector('.profitLine').style.transform='translateX('+(1-p)*293+'px)';
 }
 const buy=elFor('buy');
 if(buy.style.display!=='none'){
   let cash=2000;
   [800,900,100].forEach((amount,i)=>{
     const n=Math.round(amount*phase(t,purchases[i],.86));
     const cat=['land','building','equipment'][i];
     buy.querySelector('.bar .'+cat).style.width=(n/20)+'%';
     buy.querySelector('.account.'+cat+' .n').firstChild.data=n.toLocaleString('ja-JP');
     cash-=n;
   });
   buy.querySelector('.account.cash .n').firstChild.data=cash.toLocaleString('ja-JP');
 }
 const quiz=elFor('quiz');
 if(quiz.style.display!=='none'){
    const p=clamp((t-clockStart-.22)/3.26);
    quiz.querySelector('.timerBar').style.scale=`${1-p} 1`;
    quiz.querySelector('.count').textContent=Math.ceil((1-p)*3)||'';
 }
}
const farewell=sceneTimings.end.lines.at(-1).pages.at(-1);
let previous='';
window.render=function(t) {
  const time=Math.min(t,TIMING.total-.001);
  baseRender(time);
  document.querySelector('footer').style.opacity=time>=sceneTimings.end.start ?
    phase(time,sceneTimings.end.start+.22,.25) : 1;
  // お礼の字幕は最後のベルの余韻まで表示する。
  if(time >= farewell.end){
    const sub=document.querySelector('.subtitle');
    sub.innerText=farewell.t.replaceAll('／','\n');
    delete sub.dataset.html;
    sub.style.opacity=1;
  }
  animate(time);
  // CSS の実時間アニメーションを使わず、表示に関係する属性の差分だけで静止区間を検出する。
  const visible=[...stage.children].filter(e=>e.style.display!=='none');
  const snapshot=visible.map(e=>[e.dataset.id,e.style.cssText,...[...e.querySelectorAll('[style]')].map(q=>q.style.cssText),e.innerText].join('|')).join('~')+document.querySelector('footer').outerHTML;
  const change=previous!==snapshot;
  previous=snapshot;
  return change;
};
// 赤鉛筆で印をつける。答え、取引額、合計の一致だけに使用。
const accents = [];
function outline(scene,selector,start,delay=0) {
 elFor(scene).querySelectorAll(selector).forEach((node,i)=>{
   node.insertAdjacentHTML('beforeend',`<svg class="inkCircle" viewBox="0 0 300 110" preserveAspectRatio="none">
   <path pathLength="1" stroke-dasharray="1" d="M245 12C183 -3 34 4 9 45 C-19 90 107 111 201 101 S327 50 261 23 Q226 8 149 8"/></svg>`);
   accents.push({scene,path:node.querySelector('.inkCircle path'),time:start+delay*i});
 });
}
outline('buy','.sum',when('buy','total','サユウ'),.44);
outline('intro','.openRows .credit',when('intro','word','ミギ'));
outline('end','.recapEntry .credit',when('end','reason','ミギ'));
outline('pay','.entrySide:first-child .itemSlot',when('pay','answer','カリカタ'));
outline('pay','.entryData .n',when('pay','amount','ヒャクマン'),.32);
