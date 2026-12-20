// 時刻から絵を復元できるので、途中のフレームも単独で書き出せる。
const {clamp,easeOut,easeInOut}=Ease;
const phase=(t,at,dur)=>easeInOut(clamp((t-at)/dur));
const baseRender = render;
const sceneTimings=Object.fromEntries(TIMING.scenes.map(s=>[s.id,s]));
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

  // CSS の実時間アニメーションを使わず、表示に関係する属性の差分だけで静止区間を検出する。
  const visible=[...stage.children].filter(e=>e.style.display!=='none');
  const snapshot=visible.map(e=>[e.dataset.id,e.style.cssText,...[...e.querySelectorAll('[style]')].map(q=>q.style.cssText),e.innerText].join('|')).join('~')+document.querySelector('footer').outerHTML;
  const change=previous!==snapshot;
  previous=snapshot;
  return change;
};
