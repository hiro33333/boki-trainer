const stage=document.querySelector('#stage');
const make={};
const at=(cue,anim='up',dur=.45)=>cue?`data-at="${cue}" data-anim="${anim}" data-dur="${dur}"`:'';
const off=cue=>cue?`data-out="${cue}"`:'';
const show=(txt,cue,cls='',anim='up')=>`<span class="${cls}" ${at(cue,anim)}>${txt}</span>`;
const mark=(txt,cue='')=>`<em class="marker" ${cue?'data-k="'+cue+'"':''}>${txt}</em>`;
const teacher=()=>`<div class="teacher" data-face="normal">
 <img src="../../assets/teacher-black-bob/slacks.png" alt="先生" class="normal">
 <img src="../../assets/teacher-black-bob/slacks-read.png" alt="" class="think">
 <img src="../../assets/teacher-black-bob/slacks-aha.png" alt="" class="aha">
 <svg class="realized" viewBox="0 0 56 104" aria-label="！">
   <g stroke="#653442" stroke-width="4.5" fill="#ffc84a" stroke-linejoin="round">
    <path d="M12 18 Q10 4 28 4 Q46 4 44 18 L36 60 Q35 66 28 66 Q21 66 20 60 Z"/>
    <circle cx="28" cy="86" r="12.5"/>
   </g>
   <path d="M21 19q0-6 7-6" stroke="#fff7d4" stroke-width="4" stroke-linecap="round" fill="none"/>
 </svg>
 <img src="../../assets/teacher-black-bob/slacks-smile.png" alt="" class="smile"></div>`;

const worksheet=(sale,mode)=>{
 const scanning=mode==='scan', solving=mode==='solve';
 const times=scanning?['today@ショオヒン','past@チュウモン','later@ザンガク','no@ソオサイ']:
  solving?(sale?['sales','advance','rest','advance@ギム']:['purchase','offset','credit','offset@ヤクメ']):[];
 const highlight=(i,s)=>times.length?`<span class="line line${i}" data-k="${times[i]}">${s}</span>`:s;
 const trade=sale?'注文を受けていた':'注文していた';
 const action=sale?'を引き渡した':'を受け取った';
 const deposit=sale?'注文時に受け取った':'注文時に支払った';
 const q=trade+highlight(0,'商品¥300,000'+action)+'。<br>代金のうち'+highlight(1,'¥50,000は'+deposit+'手付金')+'と'+highlight(3,'相殺')+'し、<br>'+highlight(2,'残額は掛け')+'とした。';
 const words=sale?['前払金','売上','現金','前受金','売掛金']:['現金','買掛金','前受金','仕入','前払金'];
 return `<article class="sheetHead"><div class="smallPrint"><span>簿記３級　仕訳練習</span><span>手付金と掛け</span></div>
 <div class="instruction"><b>問 ${sale?'２':'１'}</b>次の取引について、三分法により仕訳しなさい。</div>
 <div class="stem">${q}</div></article>`+
 (scanning?scanGuide():(solving?'':`<div class="subjects">〔勘定科目〕　${words.join('　　 ')}</div>`)+table(sale,solving)+(solving?explain(sale):''));
};

function table(sale,fill){
 const left=sale?[['前受金','50,000','advance@カリカタ'],['売掛金','250,000','rest@カリカタ']]:[['仕入','300,000','purchase@カリカタ']];
 const right=sale?[['売上','300,000','sales@カシカタ']]:[['前払金','50,000','offset@カシカタ'],['買掛金','250,000','credit@カシカタ']];
 function cells(a,side){
   const [acc,amt,key]=a||[];
   return [acc,amt].map((word,i)=>`<td class="${side}">${fill&&word?show(word,i?key+'+0.55':key,'entry','grow-x'):''}</td>`).join('');
 }
 return `<div class="answerArea ${fill?'fill':''}"><div class="unit">（単位：円）</div>
 <table><colgroup><col><col><col><col></colgroup>
 <thead><tr><th>借方科目</th><th>金　額</th><th>貸方科目</th><th>金　額</th></tr></thead>
 <tbody>${[0,1].map(i=>`<tr>${cells(left[i],'debit')}${cells(right[i],'credit')}</tr>`).join('')}</tbody></table></div>`;
}
const strip=(txt,key,out='')=>`<div class="reason" ${at(key,'fade')} ${off(out)}>${txt}</div>`;
function explain(sale){
 return sale?
 strip('商品を渡した　→　収益が増える　→　<b class="blue">貸方に売上</b>','sales','advance-0.38')+
 strip('渡す義務がなくなる　→　負債が減る　→　<b class="green">借方に前受金</b>','advance','rest-0.38')+
 strip('後で受け取る権利　→　資産が増える　→　<b class="green">借方に売掛金</b>','rest'):
 strip('仕入に書くのは　<span class="option">30万円</span> と <span class="option">25万円</span> のどちら？','ask','purchase-0.36')+
 strip('受け取った商品すべて　→　<b class="green">仕入 30万円</b>','purchase','offset-0.36')+
 strip('受け取る権利が消える　→　資産が減る　→　<b class="blue">貸方に前払金</b>','offset','credit-0.36')+
 strip('後で払う義務　→　負債が増える　→　<b class="blue">貸方に買掛金</b>','credit','check-0.36')+
 strip('<b class="green">借方　300,000</b>　＝　<b class="blue">貸方　50,000 ＋ 250,000</b>','check');
}
function scanGuide(){
 return `<div class="guide"><h3 ${at('today')}>今日、何が起きた？<small ${at('today@トドイタ')}>三分法では、商品を買ったら「仕入」、売ったら「売上」</small></h3>
 <div ${at('today@ショオヒン')}><u class="track0">商品を受け取った</u><em>→</em><b>今日、30万円分が届いた</b></div>
 <div ${at('past@チュウモン')}><u class="track1">注文時に支払った</u><em>→</em><b><i ${off('no-0.37')}>今日の支払い？</i><i ${at('no')}>5万円は支払い済み</i></b></div>
 <div ${at('later@ザンガク')}><u class="track2">残額は掛け</u><em>→</em><b>残りは後で払う</b></div>
 <p ${at('no@ソオサイ')} ${off('later-0.36')}>相殺（そうさい）　＝　払った分を代金から差し引く</p></div>`;
}
make.exam=worksheet(false,'plain');
make.scan=worksheet(false,'scan');
make.solve=worksheet(false,'solve');
make.reverse=worksheet(true,'plain');
make.answer=worksheet(true,'solve');

make.story=`<header>${pic('bread')}パン屋の帳簿 <i>第３回</i><span class="section">手付金と掛け</span></header>
 <h2>ジャムが届いた日、残りの代金はいくら？</h2>
 <div class="storyline">
  <div>${pic('shop')}<b>注文日</b>${show('手付金 5万円','')}${show('前払金（資産）','','green')}</div>
  <div ${at('arrive','left')}><div class="jams">${[0,1,2].map(i=>show(pic('jam'),'arrive+'+(i*.25).toFixed(1),'','pop')).join('')}</div><b>今日</b>${show('30万円分が届く','arrive@サンジュウ')}${show('商品を受け取る','arrive@ジャム')}</div>
  <div ${at('ask','left')}>${pic('calendar')}<b>後日</b><span>残りを支払う</span><span class="slot"><i ${off('amount@ニジュウ-0.35')}>いくら？</i>${show(mark('25万円'),'amount@ニジュウ','answer','pop')}</span></div>
 </div>
 <div class="storyRule" ${at('arrive')} ${off('ask-0.38')}>注文日には、ジャムを受け取る権利を「前払金」に記録</div>
 <div class="storyRule formula" ${at('ask')}>30万円　−　5万円　＝ <div class="slot"><i ${off('amount@ニジュウ-0.35')}>？</i>${show(mark('25万円'),'amount@ニジュウ')}</div></div>`;
buildLessons();
freightLessons();
make.end=`<div class="recap"><div class="recapHead">${pic('bread')}パン屋の帳簿<span>おさらい</span></div>
 <div class="closingBook">
  <div class="bookSides"><strong>左　借方</strong><strong>右　貸方</strong></div>
  <div class="bookExample" ${at('buy','fade')}>
   <div class="bookLabel">${pic('jam')}ジャムが届く<span ${at('used')}>→　手付金を代金に充てる</span></div>
   <div class="bookPair">
    <div class="bookDebit">
     <div class="entryLine" ${at('buy@ヒダリ')}><span>仕入</span><b>30万円</b></div>
    </div>
    <div class="bookCredit">
     <div class="entryLine" ${at('right@ミギ')}><span>${mark('前払金 ↓','right@マエバライキン')}</span><b>5万円</b></div>
     <div class="entryLine" ${at('later@カシカタ')}><span>買掛金</span><b>25万円</b></div>
    </div>
   </div>
  </div>
  <div class="bookExample" ${at('sell','fade')}>
   <div class="bookLabel">${pic('cash')}掛けで売ったパンの代金を現金で受け取る</div>
   <div class="bookPair">
    <div class="bookDebit">
     <div class="entryLine" ${at('cash@ヒダリ')}><span>${mark('現金 ↑','cash@カリカタ')}</span><b>1万円</b></div>
    </div>
    <div class="bookCredit">
     <div class="entryLine" ${at('paid@ミギ')}><span>${mark('売掛金 ↓','paid@カシカタ')}</span><b>1万円</b></div>
    </div>
   </div>
  </div>
  <div class="bookHints">
   <div ${at('used@マエバライキン')} ${off('later-0.4')}>前払金は資産　<span class="blue">減ったら右の貸方</span></div>
   <div ${at('later@アトデ')} ${off('sell-0.4')}>買掛金は負債　<span class="blue">増えたら右の貸方</span></div>
   <div ${at('cash')} ${off('assets-0.4')}>${show('現金が増える','cash','green')}${show('売掛金が減る','paid','blue')}</div>
   <div ${at('assets')} ${off('rule-0.4')}>${mark('回収しても、資産の合計は変わらない','assets@コノ')}</div>
   <div ${at('rule')}><span class="green">資産が増えたら左</span>${show('資産が減ったら右','rule@ヘッタラ','blue')}</div>
  </div>
 </div>
 </div>${teacher()}<div class="stripes"></div><div class="creditline">${TIMING.speakers.N.credit}</div>`;
if(window.APP_GUIDE){
  document.body.classList.add('appGuide');
  make.end=make.end.replace('</div><div class="stripes">',`</div>
   <div class="invite" ${at('rule','up',.5)}>
    <strong>簿記トレーナーで仕訳練習</strong>
    <div>３級　›　分野別に学習　›　商品売買</div>
    <span>概要欄のリンクから「練習する」へ</span>
   </div><div class="stripes">`);
}
stage.innerHTML=TIMING.scenes.map(s=>`<section class="scene ${['story','end','orderBook','balance','parts3','parts4','deposit','shipQuestion','factoryPays','bakeryPays','payBack','shipCompare'].includes(s.id)?'paper':'sheet'}" data-id="${s.id}">${make[s.id]}</section>`).join('');
