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

const transfers=[...stage.querySelectorAll('.track')].map(node=>{
 const scene=node.closest('section');
 const [line,word]=node.dataset.cue.split('@');
 const [key,delta]=line.split('+');
 return {scene,node,at:when(scene.dataset.id,key,word)+Number(delta||0)};
});
const pauses=[...stage.querySelectorAll('.thinking')].map(el=>{
 const scene=el.closest('section');
 const l=sceneTimings[scene.dataset.id].lines.find(l=>l.k===el.dataset.line);
 return {el,scene,start:l.end-l.pause,end:l.end};
});
const quizLine=sceneTimings.end.lines.find(l=>l.k==='which');
const quizBar=elFor('end').querySelector('.wait');
const traces=[...stage.querySelectorAll('[data-trace]')].map(node=>{
 const scene=node.closest('.scene');
 const [line,word]=node.dataset.trace.split('@');
 return {node,scene,start:when(scene.dataset.id,line,word)+Number(node.dataset.delay)};
});
function animate(t){
 for(const {node,scene,start} of traces){
   if(scene.style.display==='none') continue;
   const p=phase(t,start,1.12);
   node.style.width=(p*100).toFixed(3)+'%';
   node.style.opacity=Math.min(p*8,1).toFixed(3);
 }
 for(const {node,scene,at} of transfers){
   if(scene.style.display==='none')continue;
   const p=phase(t,at,1.56);
   node.style.left=(p*66+5)+'%';
   node.style.transform=`translate(-50%,calc(-50% - ${Math.sin(p*Math.PI)*19}px)) rotate(${-12*Math.sin(p*Math.PI*2)}deg)`;
 }
 if(elFor('end').style.display!=='none')quizBar.style.setProperty('--k',clamp((t-quizLine.end+quizLine.pause)/quizLine.pause));

 for(const {el,scene,start,end} of pauses){
   if(scene.style.display==='none')continue;
   const p=clamp((t-start)/(end-start));
   el.style.opacity=t>=start&&t<end?1:0;
   [...el.children].forEach((light,i)=>{light.style.opacity=p<(i+1)/3?1:.19});
 }
 for(const {scene,path,time} of accents){
    if(elFor(scene).style.display!=='none'){path.style.visibility=t<time?"hidden":"visible";path.style.strokeDashoffset=1-easeOut(clamp((t-time)/.72));}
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

outline('end','.choice>span:first-child',when('end','answer','ウリカケキン'));
