const baseRender=window.render;
let previous='';
window.render=t=>{
  baseRender(t);
  const scenes=Array.from(stage.children).filter(s=>s.style.display!=='none');
  const state=scenes.map(s=>[s.dataset.id,s.style.cssText,...[...s.querySelectorAll('[style]')].map(e=>e.style.cssText)].join('|')).join(',')+document.querySelector('footer').outerHTML;
  const changed=previous!==state;
  previous=state;
  return changed;
};
