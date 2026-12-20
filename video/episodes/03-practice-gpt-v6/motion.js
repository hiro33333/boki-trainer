// 時刻から絵を復元できるので、途中のフレームも単独で書き出せる。
const {clamp,easeOut,easeInOut}=Ease;
const phase=(t,at,dur)=>easeInOut(clamp((t-at)/dur));
const baseRender = render;
const sceneTimings=Object.fromEntries(TIMING.scenes.map(s=>[s.id,s]));
const farewell=sceneTimings.end.lines.at(-1).pages.at(-1);

// 問題用紙の4問だけに鉛筆の円を表示。説明途中の短い問いは間を取る。
const questions=['exam','reverse','q3','q4'].map(id=>{
 const line=sceneTimings[id].lines.find(l=>l.pause>0);
 return {id, prompt:line.start+.28, start:line.end-line.pause, end:line.end,
   node:document.querySelector(`[data-id="${id}"] .teacher`)};
});
const pen=document.createElement('aside');
pen.className='writingTime';
pen.innerHTML=`<svg viewBox="0 0 100 100" fill="none">
 <circle cx="50" cy="50" r="42" stroke="#426260" stroke-width="5"/>
 <circle class="arc" cx="50" cy="50" r="42" stroke="#f2ce84" stroke-width="5" pathLength="1" transform="rotate(-90 50 50)" stroke-linecap="round"/>
 <g transform="rotate(41 50 50)" stroke="#e3ece3" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M43 63V32q0-4 4-4h6q4 0 4 4v31l-7 10zM43 37h14M43 62h14"/>
 </g></svg>`;
document.body.append(pen);
const arc=pen.querySelector('.arc');
const closingTeacher=document.querySelector('[data-id="end"] .teacher');
const closingSmile=sceneTimings.end.lines.find(l=>l.k==='thanks').start;
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
function drawWait(time){
 const active=questions.find(p=>time>=p.start-.18 && time<p.end+.24);
 pen.hidden=!active;
 if(active){
   const {start,end}=active;
   const t=clamp((time-start)/(end-start));
   pen.style.opacity=smooth((time-start+.18)/.55)*smooth((end+.24-time)/.48);
   arc.style.strokeDasharray=(1-t)+' 1';
 }
 if(closingTeacher)closingTeacher.dataset.face=time<closingSmile?'normal':'smile';
 for(const q of questions) {
   const node=q.node;
   if(!node)continue;
   const elapsed=time-q.end;
   node.dataset.face=time<q.prompt?'normal':elapsed<0?'think':'aha';
   const bang=node.querySelector('.realized');
   if(elapsed<0)continue;
   const enter=smooth(elapsed/.16),settle=smooth((elapsed-.16)/.12);
   bang.style.opacity=smooth(elapsed/.095);
   bang.style.transform=`translateY(${(1-enter)*9}px) rotate(13deg) scale(${.56+.52*enter-.08*settle})`;
 }
 return (active?time:'')+questions.map(q=>q.node?.dataset.face).join('-')+(closingTeacher?.dataset.face||'');
}
let previous='';
window.render=function(t) {
  const time=Math.min(t,TIMING.total-.001);
  baseRender(time);
  const countdown=drawWait(time);
  const paid=sceneTimings.orderBook.lines.find(l=>l.k==='paid');
  const progress=phase(time,paid.start+.62,1.63);
  document.querySelector('.movingCash').style.transform='translateX('+(progress*530)+'px)';
  document.querySelector('footer').style.opacity=time>=sceneTimings.end.start ?
    phase(time,sceneTimings.end.start+.22,.25) : 1;
  // お礼の字幕は最後のベルの余韻まで表示する。
  if(time >= farewell.end){
    const sub=document.querySelector('.subtitle');
    sub.innerText=farewell.t.replaceAll('／','\n');
    delete sub.dataset.html;
    sub.style.opacity=1;
  }

  // CSS の実時間アニメーションを使わず、表示に関係する属性の差分だけで静止区間を検出する。
  const visible=[...stage.children].filter(e=>e.style.display!=='none');
  const snapshot=visible.map(e=>[e.dataset.id,e.style.cssText,...[...e.querySelectorAll('[style]')].map(q=>q.style.cssText),e.innerText].join('|')).join('~')+document.querySelector('footer').outerHTML+'|'+countdown;
  const change=previous!==snapshot;
  previous=snapshot;
  return change;
};
