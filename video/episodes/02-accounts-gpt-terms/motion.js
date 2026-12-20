const base=window.render;
const quiz=['quizone','resquiz','topup'].map(id=>{
 const ask=records[id].lines.find(l=>l.k==='ask');
 return {id,ask,node:document.querySelector('[data-id="'+id+'"] .teacher')};
});
const pen=document.querySelector('aside'),arc=pen.querySelector('.arc');
const closing=document.querySelector('[data-id=end] .teacher');
let prev='';
window.render=t=>{
 base(t);
 let timer='';
 pen.hidden=true;
 for(const q of quiz){
  const a=q.ask,progress=(t-a.end+a.pause)/a.pause;
  if(progress>=0&&progress<1){
    pen.hidden=false;
    arc.style.strokeDasharray=(1-progress)+' 1';
    pen.style.opacity=Math.min(1,progress*6,(1-progress)*9);
    timer=progress;
  }
  if(q.node)q.node.dataset.face=t<a.start+1?'normal':t<a.end?'read':t<a.end+.92?'aha':'normal';
 }
 const thanks=records.end.lines.at(-1);
 closing.dataset.face=t>=thanks.start?'smile':'normal';
 if(t>thanks.end){const el=document.querySelector('.subtitle');el.innerHTML=thanks.pages[0].t;el.style.opacity=1;delete el.dataset.html;}
 const visible=[...stage.children].filter(n=>n.style.display!=='none');
 const now=visible.map(n=>[n.dataset.id,n.style.opacity,n.querySelector('.teacher')?.dataset.face,...[...n.querySelectorAll('[data-at],[data-k]')].map(a=>a.style.cssText)].join('|')).join('~')+document.querySelector('.subtitle').outerHTML+timer;
 const delta=prev!==now;prev=now;return delta;
};
