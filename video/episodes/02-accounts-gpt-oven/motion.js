// 時刻から絵を復元できるので、途中のフレームも単独で書き出せる。
const {clamp,easeOut,easeInOut}=Ease;
const phase=(t,at,dur)=>easeInOut(clamp((t-at)/dur));
const baseRender = render;
const sceneTimings=Object.fromEntries(TIMING.scenes.map(s=>[s.id,s]));
const pauses=[...stage.querySelectorAll('.thinking')].map(el=>{
 const scene=el.closest('section');
 const l=sceneTimings[scene.dataset.id].lines.find(l=>l.k===el.dataset.line);
 return {el,scene,start:l.end-l.pause,end:l.end};
});
function animate(t){
 for(const {el,scene,start,end} of pauses){
   if(scene.style.display==='none')continue;
   const p=clamp((t-start)/(end-start));
   el.style.opacity=t>=start&&t<end?1:0;
   [...el.children].forEach((light,i)=>{light.style.opacity=p<(i+1)/3?1:.19});
 }
 }
let previous='';
window.render=function(t) {
  const time=Math.min(t,TIMING.total-.001);
  baseRender(time);
  animate(time);
  // CSS の実時間アニメーションを使わず、表示に関係する属性の差分だけで静止区間を検出する。
  const visible=[...stage.children].filter(e=>e.style.display!=='none');
  const snapshot=visible.map(e=>[e.dataset.id,e.style.cssText,...[...e.querySelectorAll('[style]')].map(q=>q.style.cssText),e.innerText].join('|')).join('~')+document.querySelector('footer').outerHTML;
  const change=previous!==snapshot;
  previous=snapshot;
  return change;
};
