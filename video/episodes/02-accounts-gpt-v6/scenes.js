const stage=document.querySelector('#stage');
const make={};
const at=(cue,anim='up',dur=.45)=>cue?`data-at="${cue}" data-anim="${anim}" data-dur="${dur}"`:'';
const off=cue=>cue?`data-out="${cue}"`:'';
const layer=(html,start='',stop='',cls='')=>`<div class="layer ${cls}" ${at(start,'fade')} ${off(stop)}>${html}</div>`;
const show=(txt,cue,cls='',anim='up')=>`<span class="${cls}" ${at(cue,anim)}>${txt}</span>`;
const mark=(txt,cue='')=>`<em class="marker" ${cue?'data-k="'+cue+'"':''}>${txt}</em>`;
const endTeacher=()=>`<div class="teacher" data-face="normal">
 <img src="img/metan_blouse_e.png" alt="四国めたん" class="normal">
 <img src="img/think.png" alt="" class="think">
 <img src="img/smile.png" alt="" class="smile"></div>`;
const teacher=()=>'<div class="teacher"><img src="img/metan_blouse_e.png" alt="四国めたん"></div>';
const title=(s,cue)=>`<h2 ${at(cue)}>${s}</h2>`;
const note=(s,cue)=>`<div class="note" ${at(cue)}>${s}</div>`;
const kind=(s,cue)=>show(s,cue,'kind '+('資産 費用'.includes(s)?'dr':'cr'),'pop');
const pathIcon=(cue,icon,reverse=false)=>`<div class="rail ${reverse?'reverse':''}" ${at(cue,'fade')}>
 <div class="track" data-cue="${cue}">${pic(icon)}</div></div>`;
const revealPlate=(icon,word,cue)=>`<div class="plate" ${at('intro','fade',.6)}>${pic(icon)}<div class="reveal"><i ${off(cue+'-0.33')}>？</i><b ${at(cue)}>${word}</b></div></div>`;
const plate=(icon,word,cue)=>`<div class="plate" ${at(cue)}>${pic(icon)}<b>${word}</b></div>`;
const heading=(s,i)=>`<header>${pic('bread')}パン屋の帳簿 <i>第２回</i><span class="section">${s.chapter}</span><span class="count">${String(i+1).padStart(2,'0')} <small>/ ${TIMING.scenes.length-1}</small></span></header>`;
const choose=(a,b,c)=>`<div class="choice" ${at(c,'fade')}><span>${a}</span><span>${b}</span></div>`;

buildExamples();
make.title=layer(`<div class="heroArt" data-k="scene" data-dur="2.4">${pic('sky')}${pic('town')}</div>
 <div class="open"><h1>パンを現金で売ったら？</h1>
 <div class="openRow"><div ${at('open@ゲンキン','left')}>${pic('cash')}${mark('現金')}</div><div ${at('open@ウリアゲ','right')}>${pic('bread')}${mark('売上')}</div></div>
 <div class="bracket" ${at('open@ナマエ','grow-x')}></div><strong ${at('open@カンジョオ','pop')}>勘定科目</strong></div>`,'','many-0.36')+
 layer(`<div class="pile"><div class="listHead">勘定科目一覧</div>${['現金','建物','売掛金','借入金','前受金','資本金','給料','未払金','支払手数料','買掛金','受取利息','売上','水道光熱費','備品','広告宣伝費','通信費','未収入金','前払金','土地','受取手形','支払利息','預り金','消耗品費','貸付金'].map((w,i)=>show(w,'many+'+(0.3+i*.095),'','left')).join('')}</div>`,'many-0.15','plan-0.4','pileLayer')+
 layer(`<div class="titleBlock">
 <p>簿記入門　 第２回</p><h1>勘定科目は<br>${mark('丸暗記しない','plan@テガカリ')}</h1>
 <div ${at('plan@トリヒキ')}>名前に隠れた分類のヒント</div>
 </div>`,'plan-0.15','','titleLayer')+layer(teacher(),'many-0.15');

const kinds=[
 ['cash','資産','財産や受け取る権利','増加','減少','bs@シサン'],
 ['pay','負債','お金や物を渡す義務','減少','増加','bs@フサイ'],
 ['shop','純資産','店主の元手や残した利益','減少','増加','bs@ジュンシサン'],
 ['bread','収益','利益を増やす','減少','発生','pl@シュウエキ'],
 ['water','費用','利益を減らす','発生','減少','pl@ヒヨオ']
];
make.kinds=title('勘定科目の５つの分類')+`<div class="matrix five">
 <div class="dark">分類</div><div class="dark">どんなもの？</div><div class="dr">借方　左</div><div class="cr">貸方　右</div>
 ${kinds.map(([icon,n,desc,d,c,k],i)=>`<div>${show(pic(icon)+n,'five@イツツ+'+(i*.20),'leftName','left')}</div><div>${show(desc,k)}</div>
 <div>${show(d,'why+'+(i*.14),d==='減少'?'pale':'green')}</div><div>${show(c,'why+'+(i*.14),c==='減少'?'pale':'blue')}</div>`).join('')}
 </div>`+note('① 科目を分類する　　 ② 増減を確かめる','why@ゾオゲン');
make.obvious=title('パン屋にあるものを見てみよう')+`<div class="things">
 ${[['cash','現金','ゲンキン'],['shop','建物','タテモノ'],['land','土地','トチ'],['oven','備品','ビヒン']].map(([icon,w,k])=>revealPlate(icon,w,'things@'+k)).join('')}
 <div class="thingKind" ${at('things@シサン')}>お店が持つもの${kind('資産')}</div></div>
 <div class="otherKinds">
 ${[['pay','給料・水道光熱費','営業にかかる','費用','キュウリョオ','ヒヨオ'],['bread','売上','利益を増やす','収益','ウリアゲ','シュウエキ'],['bundle','資本金','店主の元手','純資産','シホンキン','ジュンシサン']].map(([icon,w,h,n,start,finish])=>`<div ${at('others@'+start)}>${pic(icon)}<div>${w}<small>${h}</small></div>${kind(n,'others@'+finish)}</div>`).join('')}</div>`;
make.shape=layer(title('最後の一文字は何でしょう？')+`<div class="suffix">
 ${[['phone','通信','ツウシン'],['pen','消耗品','ショオモオ'],['ad','広告宣伝','コオコク']].map(([icon,w,k])=>revealPlate(icon,w+mark('費','hi@サイゴ'),'hi@'+k)).join('')}</div>
 <div class="keyLine" ${at('hi@サイゴ')}>最後に ${mark('費')} がつく<span class="arrowWord">→</span>${kind('費用','hi@ヒヨオ')}</div>`);
function column(name,k,a,b,c){
 return `<div class="dualCell" ${at(a)}><div class="clue">${mark(name)}${kind(k,b)}</div>
  <p ${at(c)}>${mark(name)}手数料</p></div>`;
}
make.pair=title('「受取」と「支払」が手がかり')+`<div class="twins">
 ${column('支払','費用','pair@シハライ','pair@ヒヨオ','pair@シハライテスウ')}
 ${column('受取','収益','pair@ウケトリ','pair@シュウエキ','pair@ウケトリテスウ')}</div>
 <div class="interest" ${at('interest')}>
  <div>${pic('shop')}<p>パン屋</p>${show(mark('支払')+'利息','interest@シハライリソク','green')}</div>
  <div class="payRail"><b>借入金の利息</b>${pathIcon('interest@ハラウト','coin')}</div>
  <div>${pic('person')}<p>お金を貸した側</p>${show(mark('受取')+'利息','interest@ウケトリリソク','blue')}</div></div>`;
make.except=title('「受取」「支払」の例外は？')+`<div class="paperRow">
 ${[['受取','受け取る権利','資産','ウケトリテガタ'],['支払','払う義務','負債','シハライ']].map(([pre,why,n,y],i)=>`<div class="billSide ${i?'rightBill':''}" ${at('but@'+y)}>
 <b>${pre}${mark('手形')}</b>
 <p ${at('kind@'+y)}>代金を${why}</p>${kind(n,'kind@'+(i?'フサイ':'シサン'))}</div>`).join('')}
 <div class="bill" ${at('but@レエガイ')}>${pic('slip')}<span ${at('what')}>決まった日に<br>代金を払う約束</span></div>
 </div>`+note(show('受取'+mark('利息')+' は <b class="blue">収益</b>','tip')+show('受取'+mark('手形')+' は <b class="green">資産</b>','tip@ウケトリテガタ'),'tip');
function deal(isLoan){
 const parties=isLoan?
 [['person','貸した側','返してもらう権利','貸付金','資産','loan@カシタガワ','loan@カシタガワ+0.9','loan@シサン'],['shop','借りた側','返す義務','借入金','負債','loan@カリタガワ','loan@カリタガワ+0.9','loan@フサイ']]:
 [['factory','ジャムの仕入先','500円を受け取る権利','売掛金','資産','sell@シイレサキ','sell@ウリカケキン','sell@シサン'],['shop','パン屋','500円を払う義務','買掛金','負債','buy@アトデ','buy@カイカケキン','buy@フサイ']];
 const send=isLoan?'loan+0.4':'buy@ジャム';
 return `<div class="parties">${parties.map(([icon,name,why,account,n,a,b,c],i)=>`<div class="party">
 ${pic(icon)}<b>${name}</b>
 <div class="position" ${at(a,i?'right':'left')}>
  <span>${why}</span><div>${show(mark(account),b)}${kind(n,c)}</div>
 </div></div>`).join('')}</div>
 <div class="pass"><div ${at(send)}>${isLoan?'貸したお金':'今月　ジャム'}${pathIcon(send,isLoan?'cash':'jam')}</div>
 <div ${at(isLoan?'loan@カリタガワ':'buy@ライゲツ')}>${isLoan?'あとで返す':'来月　500円を払う'}<div class="later"></div></div>
 </div>`;
}
make.side=title('同じジャムの売り買い')+deal(false)+
 layer(`<div class="definition">${pic('calendar')}<div>品物は今、代金はあとで${show('掛け（かけ）','kake@カケ','defWord')}</div></div>`,'kake','buy-0.42');
make.loan=title('お金の貸し借りも、立場で見分ける')+deal(true);
const timeIntro=layer(title('名前の最初に「前」と「未」')+`<div class="timingIntro">
 <div ${at('intro@オカネ')}>${pic('cash')}<b>${mark('前')}</b>${show('先に払う・もらう','intro@サキニ')}</div>
 <div ${at('intro@シナモノ')}>${pic('calendar')}<b>${mark('未')}</b>${show('まだ払っていない・もらっていない','intro@マダ')}</div></div>`,'','maebarai-0.4');
function timeline(early){
 const arr=early?[
 ['jam','ジャムを仕入れる','500円を払う','ジャムを受け取る','権利','前払金','資産','maebarai','マエバライキン','ジャムオウケトル','シサン'],
 ['bread','パンの予約を受ける','代金をもらう','パンを渡す','義務','前受金','負債','maeuke','マエウケキン','パンオワタス','フサイ']]:
 [['oven','お店の備品','オーブンを買う','代金を払う','義務','未払金','負債','mibarai','ミバライキン','ハラウギム','フサイ'],
 ['oven','古い備品','オーブンを売る','代金を受け取る','権利','未収入金','資産','mishu','ミシュウニュウキン','ウケトルケンリ','シサン']];
 return title(early?'「前」　先にお金が動く':'「未」　お金はまだ動いていない')+
 `<div class="timegrid"><div class="timehead"><span>パン屋の取引</span><span>今</span><span>あとに残るもの</span><span>分類</span></div>
 ${arr.map(([icon,why,now,next,basis,account,n,k,a,b,c])=>`<div class="timebody" ${at(k)}>
 <div>${pic(icon)}<small>${why}</small></div>
 <div class="now"><span>${now}</span>${show(mark(account.slice(0,1))+account.slice(1),(k==='maebarai'?'right':k)+'@'+a,'account')}</div>
 <div class="future" ${at((k==='maebarai'?'right':k)+'@'+b,'left')}><div class="pointer">→</div>${next}<b>${mark(basis)}</b></div>
 <div>${kind(n,(k==='maebarai'?'right':k)+'@'+c)}</div></div>`).join('')}</div>`;
}
make.timing=timeIntro+layer(timeline(true),'maebarai-0.16')+clock('maebarai')+question('何が残る？','maebarai@コノ','right-0.4');
make.unpaid=timeline(false);
make.diff=title('代金はあとで。何を売り買いした？')+`<div class="matrix compare">
 <div class="dark">取引の対象</div><div class="dr">売った側 <small>受け取る権利</small></div><div class="cr">買った側 <small>払う義務</small></div>
 ${[['jam','売り物の商品','ジャム','売掛金','買掛金','ミセデウル','ウリカケキン','カイカケキン'],['oven','お店の備品','オーブン','未収入金','未払金','オミセデツカウ','ミシュウニュウキン','ミバライキン']].map(([icon,n,example,d,c,k,x,y])=>`<div>${show(pic(icon)+'<span>'+n+'<small>'+example+'</small></span>',(icon==='jam'?'jam@ジャム':'jam@オオブン'),'leftName')}</div>
 <div>${show(mark(d),'diff@'+x,'green')}</div><div>${show(mark(c),'diff@'+y,'blue')}</div>`).join('')}</div>`;
make.rule=layer(title('後ろの言葉が変わっても同じ')+`<div class="extend">
 ${[['umbrella','保障を受ける権利','前払','保険料','資産','ケンリ','マエバライ'],['coin','利息を支払う義務','未払','利息','負債','ギム','ミバライ']].map(([icon,n,pre,word,cat,k,w])=>`<div ${at('rule@'+k)}>${kind(cat)}<div ${at('rule@'+w)}>${pic(icon)}<b>${mark(pre)}${word}</b><p>${n}</p></div></div>`).join('')}</div>`,'','azukari-0.4')+
 layer(title('給料から預かった所得税は？')+`<div class="tax">
 ${plate('pay','従業員の給料','azukari@キュウリョオ')}
 <div class="taxMid" ${at('azukari@サシヒイタ')}>差し引いた所得税${pathIcon('azukari@サシヒイタ','coin')}</div>
 ${plate('shop','パン屋が預かる','azukari@ショトクゼエ')}</div>
 <div class="keyLine" ${at('azukari@アトデ')}>後で納める義務<span class="arrowWord">→</span>${kind('負債','azukari@フサイ')}${show(mark('所得税預り金'),'azukari@アズカリキン')}</div>`,'azukari-0.15');
make.summary=title('勘定科目を見分ける早見表')+`<div class="matrix cheat">
 <div class="dark">手がかり</div><div class="dr">借方　左 <small>増加・発生</small></div><div class="cr">貸方　右 <small>増加・発生</small></div>
 ${[['利益への影響','費・損・支払','費用','益・受取','収益','pl','pl@エキ'],['例外に注意','受取手形','資産','支払手形','負債','pl@テガタ','pl@テガタ+0.25'],['権利と義務','前払・未収','資産','前受・未払・預り','負債','bs','bs@マエウケ']].map(([name,d,n,c,m,k,h])=>`<div>${show(name,k)}</div><div>${show(d+kind(n),k,'cell')}</div><div>${show(c+kind(m),h,'cell')}</div>`).join('')}</div>`+
 `<div class="lookBack" ${off('last@ブンルイ-0.4')}>${show(mark('何が残る？'),'last@ナニガ')}${show(mark('誰が負担する？'),'last@ダレガ')}${show(mark('何のために払う？'),'last@ナニノタメ')}</div>`+
 note('名前から分類を考え、'+mark('増減')+' を確認','last@ブンルイ');
make.end=`<div class="recap"><div class="recapHead">${pic('bread')}パン屋の帳簿<span>おさらい</span></div>
 <h1>仕入先から見たら？</h1>
 <div class="lastArt">${pic('jam')}<b>ジャムを販売${show('来月 3,000円を受け取る','ask@ライゲツ')}</b></div>
 ${choose('売掛金','未収入金','which')}
 
 </div>${endTeacher()}<div class="stripes"></div><div class="creditline">${TIMING.speakers.N.credit}</div>`;
buildBooks();
stage.innerHTML=TIMING.scenes.map((s,i)=>`<section class="scene paper" data-id="${s.id}">${s.id==='end'?'':heading(s,i)}${make[s.id]}</section>`).join('');

