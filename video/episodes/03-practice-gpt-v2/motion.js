// 時刻から絵を復元できるので、途中のフレームも単独で書き出せる。
const {clamp,easeOut,easeInOut}=Ease;
const phase=(t,at,dur)=>easeInOut(clamp((t-at)/dur));
const baseRender = render;
const sceneTimings=Object.fromEntries(TIMING.scenes.map(s=>[s.id,s]));
const farewell=sceneTimings.end.lines.at(-1).pages.at(-1);

// 休止区間をタイムラインから拾い、フレームを前後に移動しても同じ残り時間を描く。
const pauses=TIMING.scenes.flatMap(s=>s.lines.filter(l=>l.pause>0).map(l=>({
  id:s.id, start:l.end-l.pause, end:l.end, length:l.pause,
  large:['exam','reverse','q3','q4'].includes(s.id)
})));
const dial=document.createElement('aside');
dial.className='dial';
dial.innerHTML=`<svg viewBox="0 0 300 300">
  <circle cx="150" cy="150" r="145" fill="#102c36" stroke="#224956" stroke-width="6"/>
  <g transform="rotate(-90,150,150)" fill="none">
    <circle cx="150" cy="150" r="122" stroke="#39525a" stroke-width="28" pathLength="60" stroke-dasharray=".71 .29"/>
    <circle class="ticks" cx="150" cy="150" r="122" stroke="currentColor" stroke-width="28" pathLength="60" stroke-dasharray=".71 .29"/>
    <circle class="track" cx="150" cy="150" r="99" stroke="currentColor" stroke-width="4" pathLength="100"/>
  </g>
  <text x="150" y="186" text-anchor="middle"></text>
 </svg>`;
document.body.append(dial);
const timerDigits=dial.querySelector('text'), track=dial.querySelector('.track'), ticks=dial.querySelector('.ticks');
const cast=[...document.querySelectorAll('.teacher')].map(node=>{
 const sceneId=node.parentElement.dataset.id;
 return {node, pause:pauses.find(p=>p.id===sceneId)};
});
function drawWait(time){
 const p=pauses.find(p=>time>=p.start && time<p.end+.35);
 for(const {node,pause} of cast){
   node.dataset.face=pause?(time<pause.start?'normal':time<pause.end?'think':'smile'):
    (time>=sceneTimings.end.lines.find(l=>l.k==='test').start?'smile':'normal');
 }
 dial.hidden=!p;
 if(!p)return 'off';
 const left=Math.max(0,p.end-time);
 const part=left/p.length;
 dial.className='dial'+(p.large&&!window.APP_GUIDE?'':' mini')+(left<=2?' amber':'');
 dial.style.opacity=clamp((time-p.start)/.10)*clamp((p.end+.35-time)/.18);
 ticks.style.clipPath=`polygon(50% 50%, ${Array.from({length:65},(_,i)=>{
   const a=2*Math.PI*part*i/64;
   return (50+50*Math.cos(a))+'% '+(50+50*Math.sin(a))+'%';
 }).join(',')})`;
 track.style.strokeDasharray=`${100*part} 100`;
 timerDigits.textContent=Math.ceil(left);
 return time;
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
  const snapshot=visible.map(e=>[e.dataset.id,e.style.cssText,...[...e.querySelectorAll('[style]')].map(q=>q.style.cssText),e.innerText].join('|')).join('~')+document.querySelector('footer').outerHTML+'|'+countdown+cast.map(c=>c.node.dataset.face).join('_');
  const change=previous!==snapshot;
  previous=snapshot;
  return change;
};
