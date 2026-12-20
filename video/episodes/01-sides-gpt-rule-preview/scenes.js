const stage=document.querySelector('#stage');
const at=(time,anim='up',dur=.45)=>`data-at="${time}" data-anim="${anim}" data-dur="${dur}"`;
const gone=time=>`data-out="${time}"`;
const mark=s=>`<span class="mark">${s}</span>`;
const note=(text,start,end)=>`<div class="note" ${at(start)} ${end?gone(end):''}>${text}</div>`;
const templates={};
const labels=[['ゲンキン','現金'],['ショオヒン','商品'],['ウリアゲ','売上'],['キュウリョオ','給料']];
templates.spread=`
 <h2>帳簿に書く科目が増えていく</h2>
 <div class="subjects"><span>人との貸し借り</span>
  ${labels.map(([kana,name])=>`<span ${at('more@'+kana,'right',.35)}><i>＋</i>${name}</span>`).join('')}
 </div>
 <div class="unchanged">
  <div class="debit"><b>借方</b><i ${at('same@カリカタ','grow-x')}></i></div>
  <div class="credit"><b>貸方</b><i ${at('same@カシカタ','grow-x')}></i></div>
  <div class="record"><p ${gone('same@チョオボ-0.4')}>相手が借り手</p><p class="green" ${at('same@チョオボ','left')}>帳簿の左側</p></div>
  <div class="record"><p ${gone('same@チョオボ-0.4')}>相手が貸し手</p><p class="blue" ${at('same@チョオボ','right')}>帳簿の右側</p></div>
 </div>
 ${note('貸し借り以外の取引にも、'+mark('同じ呼び名'),'same')}`;
templates.cashDemo=`
 <h2>現金はどちらに書く？</h2>
 <div class="compare">
   <div class="top">パン屋の取引</div><div class="debit">借方<small>左</small></div><div class="credit">貸方<small>右</small></div>
   <div class="event" ${at('sell')}>${pic('bread')}パンを売って<br>現金を受け取る</div>
   <div class="green" ${at('sell@ゲンキンワ','left')}><b>${mark('現金')}</b><small ${at('cash@フエタラ')}>資産が増えた</small></div>
   <div ${at('sell@カリカタ')}><b>売上</b><small ${at('rule@シュルイ')}>収益が発生</small></div>
   <div class="event" ${at('ask')}>${pic('cash')}今月分の給料を<br>現金で払う</div>
   <div ${at('answer@カシカタ')}><b>給料</b><small ${at('rule@シュルイ')}>費用が発生</small></div>
   <div class="blue" ${at('answer@ミギ','right')}><b>${mark('現金')}</b><small ${at('cash@ヘッタラ')}>資産が減った</small></div>
   <p class="guess" ${at('ask@キュウリョオ')} ${gone('answer-0.32')}>現金は左？　右？</p>
 </div>
 ${note('① '+mark('科目の種類')+'　　② '+mark('金額の増減'),'rule','cash-0.4')}
 <div class="note answer"><b ${at('cash')}>現金は資産</b>
  <span class="green" ${at('cash@フエタラ')}>増えたら左</span>
  <span class="blue" ${at('cash@ヘッタラ')}>減ったら右</span>
 </div>`;
templates.legacy=`
 <div class="teacher"><img src="../01-sides-gpt-v3/img/metan_blouse_e.png" alt="四国めたん"></div>
 <div class="lesson">
  <h2>「<em>借</em>」「<em>貸</em>」の字でわかる？</h2>
  <div class="translate"><div class="debit">借方 ＝ 左</div><div class="credit">貸方 ＝ 右</div></div>
  <div class="case" ${at('change')}><b>今、名前を変えたら</b><span ${at('change@キョオカショ','fade')}>教科書や会計ソフトを修正</span></div>
  <div class="case" ${at('keep')}><b>今のまま使うと</b><span ${at('keep@ハジメテ','fade')}>学ぶ人に読み替えの手間</span></div>
  <div class="burden" ${at('term')}>いわば、言葉に残った${mark('「技術的負債」')}</div>
 </div>`;
stage.innerHTML=TIMING.scenes.map((s,i)=>`<section class="scene paper" data-id="${s.id}">
 <header>${pic('bread')}パン屋の帳簿<span class="section">${s.chapter}</span><span class="pages">0${i+1} <i>/ 03</i></span></header>
 ${templates[s.id]}</section>`).join('');
