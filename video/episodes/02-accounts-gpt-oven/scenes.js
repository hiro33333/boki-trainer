const stage=document.querySelector('#stage');
const make={};
const at=(cue,anim='up',dur=.45)=>cue?`data-at="${cue}" data-anim="${anim}" data-dur="${dur}"`:'';
const off=cue=>cue?`data-out="${cue}"`:'';
const layer=(html,start='',stop='',cls='')=>`<div class="layer ${cls}" ${at(start,'fade')} ${off(stop)}>${html}</div>`;
const show=(txt,cue,cls='',anim='up')=>`<span class="${cls}" ${at(cue,anim)}>${txt}</span>`;
const mark=(txt,cue='')=>`<em class="marker" ${cue?'data-k="'+cue+'"':''}>${txt}</em>`;
const title=(s,cue)=>`<h2 ${at(cue)}>${s}</h2>`;
const note=(s,cue)=>`<div class="note" ${at(cue)}>${s}</div>`;
const kind=(s,cue)=>show(s,cue,'kind '+('資産 費用'.includes(s)?'dr':'cr'),'pop');
// 読み上げが終わってから、答えを考えるための目盛りを1つずつ消す。
const clock=(key)=>`<div class="thinking" data-line="${key}"><i></i><i></i><i></i></div>`;
const question=(text,start,end)=>`<div class="askBox" ${at(start,'fade')} ${off(end)}>${text}</div>`;
const intro=title('売る日に、帳簿にいくら残っている？')+`
 <div class="bookOven">${pic('oven')}<p>お店の備品</p><span class="cost">オーブン</span></div>
 <div class="basis">
  <div ${at('oven')}><b>買った金額</b><strong>15万円</strong></div>
  <section class="years" ${at('depr@カッタ')} ${off('left-0.35')}>
   <p>たとえば、5年で均等に分けると</p>
   <div class="portions">${[1,2,3,4,5].map((n,i)=>`<div ${at('depr@ツカウネン+'+(i*.28).toFixed(2),'grow-y')}>${n}年目<b>3万円</b></div>`).join('')}</div>
   ${show('毎年 3万円 を費用にする','depr@スコシ')}
   ${show(mark('減価償却'),'depr@ゲンカ','name')}
  </section>
  <div class="paid" ${at('left')}><b>4年分の費用 <small>（3万円 × 4年）</small></b><strong>12万円</strong></div>
  <div class="remaining" ${at('left@チョオボニ')}><b>帳簿に残る金額</b>${show('<strong>3万円</strong>','left@サンマン')}</div>
  <div class="example" ${at('left@チョオボカ')}>この金額が「${mark('帳簿価額')}」</div>
 </div>`;
const compare=title('同じオーブン、売値が違うと？')+`
 <div class="bookOven">${pic('oven')}<p>売る日の帳簿価額</p><span>${mark('3万円')}</span></div>
 <div class="compareIntro" ${off('plus-0.4')}><span>売値</span> と <span>帳簿価額</span> を比べる<p ${at('compare@サンマン')}>いくらで売れたら、売却益が出る？</p></div>
 <div class="prices">${[
 ['plus','4','高い','益','収益','イチマン','コテエ','シュウエキ'],
 ['minus','2','安い','損','費用','イチマン','コテエ','ヒヨオ']
 ].map(([start,price,how,last,cat,diff,word,finish],i)=>{
  const reply=i?'explain':'plus';
  return `<div ${at(start)}>
    <div class="priceLine"><b>${price}万円で売却</b>
     ${show('1万円'+how,reply+'@'+diff,'delta')}
     ${i?question('どうなる？','minus+0.55','explain-0.35'):''}
    </div>
    <div class="priceResult">${show('固定資産売却'+mark(last),reply+'@'+word)}${kind(cat,reply+'@'+finish)}</div>
   </div>`;}).join('')}</div>${clock('minus')}`;

stage.innerHTML=`<section class="scene paper" data-id="gain"><header>${pic('bread')}パン屋の帳簿 <i>第２回</i><span class="section">${TIMING.scenes[0].chapter}</span><i class="audioCredit">${TIMING.speakers.N.credit}</i></header>
 ${layer(intro,'','compare-0.35')}${layer(compare,'compare')}</section>`;