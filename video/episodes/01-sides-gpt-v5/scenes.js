// 各 cue の @ 以降は、実際に発音したカナで指定する。
const stage = document.querySelector('#stage');
const at = (cue,anim='up',dur=.51) => cue ? `data-at="${cue}" data-anim="${anim}" data-dur="${dur}"` : '';
const out = cue => cue ? `data-out="${cue}"` : '';
const title = (text,cue,until) => `<h2 ${at(cue)} ${out(until)}>${text}</h2>`;
const note = (text,cue,until) => `<div class="note" ${at(cue)} ${out(until)}>${text}</div>`;
const price = (n,u='万円') => `<span class="n">${n}<small class="unit">${u}</small></span>`;
const mark = text => `<span class="mark">${text}</span>`;
const heroShop = () => `<div class="coverPic">${pic('sky')}${pic('town')}</div>`;
const teacher = (cue='') => `<div class="teacher" ${at(cue,'fade',.52)}><img src="img/metan_blouse_e.png" alt="四国めたん"></div>`;
const heading = (scene,i) => {
 return `<header>${pic('bread')}パン屋の帳簿<span class="section">${scene.chapter}</span><span class="pages">${String(i+1).padStart(2,'0')} <i>/ ${TIMING.scenes.length-1}</i></span></header>`;
};
const templates = {};
templates.intro=`<div ${out('open-0.37')}>${heroShop()}
 <div class="hero">
 <div class="price" ${at('loan@ギンコオ','left')}>銀行から ${price(800)}</div>
 <h1>借りたのに、<br>なぜ <span class="mark"><b>貸方</b></span>？</h1>
 <div class="under"><span class="green">借方</span>・<span class="blue">貸方</span>のしくみと歴史</div>
 </div>
 <div class="introBill" ${at('loan@ギンコオ','up')}>${pic('cash')}</div></div>
 ${teacher('open')}
 <div class="openingEntry" ${at('open','up')}>
   <h2>${pic('shop')}パン屋の帳簿</h2>
   <div class="openRows">
     <div class="debit">借方 <small>左</small></div>
     <div class="credit">貸方 <small>右</small></div>
     <div class="openAmount" ${at('open@チョオボ')}>現金${price(800)}</div>
     <div class="openAmount" ${at('word@カリイレキン','right')}><b class="blue">借入金</b>${price(800)}</div>
   </div>
   <p ${at('why')}>なぜ <span class="green">借方</span> ではないの？</p>
 </div>`;

const loans = [
  ['left@ヒダリ','かりかた','借方','左','Aさん','に100万円を貸した','person@ラン','借り手','key@カリテ'],
  ['left@ミギ','かしかた','貸方','右','Bさん','から100万円を借りた','person@キロク','貸し手','key@カシテ']
];
templates.names=`${title('パン屋の帳簿<small>２つの取引例</small>')}
 <div class="book" ${at('scene','up',.45)}>
   ${loans.map(([cue,ruby,side,dir,name,verb,exampleCue,role,roleCue],i)=>`
    <div class="leaf ${i?'r':'l'}">
      <div class="side" ${at(cue,i?'right':'left')}><small>${ruby}</small>${side}<strong>${dir}</strong></div>
      <div class="personLine" ${at('person@トリヒキ','grow-x',.85)}>取引相手の名前</div>
      <div class="example" data-k="${exampleCue}"><b>${name}</b>${verb}</div>
      <div class="role" ${at(roleCue)}>${name}は <b class="mark">${role}</b></div>
    </div>`).join('')}
 </div>
 ${note('相手ごとに作る欄を'+mark('人名勘定')+'と呼ぶ','key@ジンメイ')}`;
function ledger(first) {
 const cue=first?'debt':'claim', moment=first?'debt@ミギ':'claim@ヒダリ';
 const label=first?'銀行からの'+mark('借入金'):'パン屋への'+mark('貸付金');
 const amount=`<b class="${first?'blue':'green'}" ${at(moment)}>${price(800)}<em data-k="${first?'debt@カシカタ':'claim@ハッピャク'}">${label}</em></b>`;
 return `<div class="ledger" ${at('extract+0.36',first?'left':'right')}>
    <h3>${pic(first?'shop':'bank')}${first?'パン屋':'銀行'}の帳簿</h3>
    <p ${at(first?'shop@アイテ':'other@アイテ')}>${first?'銀行は'+mark('貸し手'):'パン屋は'+mark('借り手')}</p>
    <div class="mini">
      <div class="debit">借方 <small>左</small></div><div class="credit">貸方 <small>右</small></div>
      <div>${first?'':amount}</div>
      <div>${first?amount:''}</div>
    </div>
    <div class="effect" ${at(cue+(first?'@パンヤ':'@ギンコオ'))}>${first?'返す義務':'返してもらう権利'}<b>${first?'債務':'債権'}</b></div>
  </div>`;
}
templates.mirror=`<div class="flow">
 <div class="party">${pic('shop')}パン屋</div>
 <div class="route"><i ${at('ours@ハッピャク','fade',.72)}>${price(800)}</i>
   <div style="width:100%" ${at('ours@ハッピャク','grow-x-rev',.88)}><div class="arrow"></div></div>
   <div class="travel">${pic('cash')}</div>
 </div>
 <div class="party">銀行${pic('bank')}</div>
 </div>
 <div class="excerpt" ${at('extract','fade')}>帳簿は${mark('貸し借りの部分だけ')}を表示（現金の記入は省略）</div>
 <div class="pair">${ledger(true)}${ledger(false)}</div>`;

function volume(west){
 return `<div class="volume" ${at(west?'italy':'japan',west?'left':'right',.65)}>
   ${pic(west?'west':'east')}
   <div class="year">${west?'1494':'1873–1874'}<small>年</small></div>
   <p ${at(west?'italy@スウガク':'japan@フクザワ')}>${west?'数学者  ルカ・パチョーリ':'翻訳者  福澤諭吉'}</p>
   <div class="age" ${at(west?'italy@パチョオリ':'japan@フクザワ')}>${west?'当時40代後半':'1873年に38歳'}</div>
   <h3 ${at(west?'italy@スムマ':'japan@チョオアイ')}>${west?'『スムマ』':'『帳合之法』'}</h3>
   <div class="vnote" ${at(west?'italy@ヴェネツィア':'japan@アメリカ')}>${west?'ヴェネツィア商人の<br>複式簿記を紹介':'アメリカの簿記の<br>教科書を日本語に'}</div>
 </div>`
}
// 読み手が見比べられるよう、記録対象が変わっても列見出しは固定する。
const addedAccounts=[['ゲンキン','現金'],['ショオヒン','商品'],['ウリアゲ','売上'],['キュウリョオ','給料']];
templates.spread=`
 <h2>帳簿に書く科目が増えていく</h2>
 <div class="subjects"><span>人との貸し借り</span>
  ${addedAccounts.map(([kana,name])=>`<span ${at('more@'+kana,'right',.35)}><i>＋</i>${name}</span>`).join('')}
 </div>
 <div class="unchanged">
  <div class="debit"><b>借方</b><i ${at('same@カリカタ','grow-x')}></i></div>
  <div class="credit"><b>貸方</b><i ${at('same@カシカタ','grow-x')}></i></div>
  <div class="record"><p ${out('same@チョオボ-0.4')}>相手が借り手</p><p class="green" ${at('same@チョオボ','left')}>帳簿の左側</p></div>
  <div class="record"><p ${out('same@チョオボ-0.4')}>相手が貸し手</p><p class="blue" ${at('same@チョオボ','right')}>帳簿の右側</p></div>
 </div>
 ${note('貸し借り以外の取引にも、'+mark('同じ呼び名'),'same')}`;
templates.cashDemo=`
 <h2>現金はどちらに書く？</h2>
 <div class="cashCompare">
   <div class="top">パン屋の取引</div><div class="debit">借方<small>左</small></div><div class="credit">貸方<small>右</small></div>
   <div class="event" ${at('sell')}>${pic('bread')}パンを売って<br>現金を受け取る</div>
   <div class="green" ${at('sell@ゲンキンワ','left')}><b>${mark('現金')}</b><small ${at('cash@フエタラ')}>資産が増えた</small></div>
   <div ${at('sell@カリカタ')}><b>売上</b><small ${at('rule@シュルイ')}>収益が発生</small></div>
   <div class="event" ${at('ask')}>${pic('cash')}今月分の給料を<br>現金で払う</div>
   <div ${at('answer@カシカタ')}><b>給料</b><small ${at('rule@シュルイ')}>費用が発生</small></div>
   <div class="blue" ${at('answer@ミギ','right')}><b>${mark('現金')}</b><small ${at('cash@ヘッタラ')}>資産が減った</small></div>
   <p class="guess" ${at('ask@キュウリョオ')} ${out('answer-0.32')}>現金は左？　右？</p>
 </div>
 ${note('① '+mark('科目の種類')+'　　② '+mark('金額の増減'),'rule','cash-0.4')}
 <div class="note answer"><b ${at('cash')}>現金は資産</b>
  <span class="green" ${at('cash@フエタラ')}>増えたら左</span>
  <span class="blue" ${at('cash@ヘッタラ')}>減ったら右</span>
 </div>`;
templates.legacy=`
 ${teacher()}
 <div class="lesson">
  <h2>「<em>借</em>」「<em>貸</em>」の字でわかる？</h2>
  <div class="translate"><div class="debit">借方 ＝ 左</div><div class="credit">貸方 ＝ 右</div></div>
  <div class="case" ${at('change')}><b>今、名前を変えたら</b><span ${at('change@キョオカショ','fade')}>教科書や会計ソフトを修正</span></div>
  <div class="case" ${at('keep')}><b>今のまま使うと</b><span ${at('keep@ハジメテ','fade')}>学ぶ人に読み替えの手間</span></div>
  <div class="burden" ${at('term')}>いわば、言葉に残った${mark('「技術的負債」')}
   <p>ここでは、読み替えの手間を「負債」にたとえています。</p>
  </div>
 </div>`;
templates.history=`${title('複式簿記を伝えた２冊の本')}
 <div class="volumes">${volume(true)}${volume(false)}</div>
 <div class="timeline" ${at('italy','fade',.75)}><b>イタリア</b><b ${at('japan')}>日本</b></div>`;

templates.funds=`${title('パン屋の開店資金')}
 <div class="moneyStory">
   <div class="capital" ${at('owner','left')}>店主の元手<b>${price('1,200')}</b></div>
   <div class="plus" ${at('owner@ギンコオ','pop')}>＋</div>
   <div class="capital" ${at('owner@ギンコオ','right')}>銀行からの借入金<b>${price('800')}</b></div>
 </div>
 <div class="totalCash" ${at('cash','up',.66)}>${pic('bundle')}<div>現金　${price('2,000')}</div></div>
 ${note('どう用意した？　　今、何を持っている？','question','question@コノフタツ-0.4')}
 ${note(mark('貸借対照表')+'　たいしゃくたいしょうひょう','question@コノフタツ')}`;
function balance(purchased){
 const show=(cue,anim)=>purchased?'':at(cue,anim);
 const row=(label,amount,id,cue)=>`<div class="account ${id}" ${at(cue,'fade')}>
   <i></i>${label}${price(amount)}</div>`;
 return `${title('貸借対照表<small>'+(purchased?'土地・建物・備品を購入':'開店資金を用意した直後')+'</small>')}
  <div class="balance">
    <div class="column">
      <div class="debit">借方 <span ${show('use','left')}>資金の使い道（運用）</span></div>
      <div class="bar" ${show('use@シサン','grow-x')}><i class="land"></i><i class="building"></i><i class="equipment"></i><i class="cash"></i></div>
      <div class="rows assets">
       ${purchased?row('土地',800,'land','land@トチ')+row('建物',900,'building','shop@タテモノ')+row('備品 <small>オーブン</small>',100,'equipment','shop@オオブン'):`<div ${at('use@シサン','fade')}>${pic('cash','cashpic')}</div>`}
       ${row('現金','2,000','cash',purchased?null:'use@シサン')}
      </div>
      <div class="sum" ${show('use@シサン')}>資産 ${price('2,000')}</div>
    </div>
    <div class="column">
      <div class="credit">貸方 <span ${show('source','right')}>資金の出どころ（調達）</span></div>
      <div class="bar"><i class="loan" ${show('source@ギンコオ','grow-x')}></i><i class="owner" ${show('capital','grow-x')}></i></div>
      <div class="rows sources">
       ${row('負債 <small>借入金</small>',800,'loan',purchased?null:'source@ギンコオ')}
       ${row('純資産 <small>店主の元手</small>','1,200','owner',purchased?null:'capital')}
      </div>
      <div class="sum" ${show('capital@ジュンシサン')}>負債 ＋ 純資産 ${price('2,000')}</div>
    </div>
  </div>
  ${purchased?note('現金　2,000万円 − 1,800万円 ＝ '+mark('200万円'),'remain','total-0.36')+
    note('変わったのは '+mark('資産の内訳'),'total','eq-0.36')+
    note('<span class="green">資産</span> ＝ <span class="blue">負債 ＋ 純資産</span>','eq'):
    note('現金で持つことも '+mark('資金の運用'),'hand@ゲンキン')}`;
}
templates.before=balance(false);
templates.buy=balance(true);
// 仕訳の用紙。科目と理由の表示時刻をそれぞれ音声に合わせる。
function entry({item,subject,timing,amount,unit='万円',left,right,swap}) {
 const cell = (info,i) => {
  const [name,why,cue,reason] = info;
  const change=swap && i;
  return `<div class="entrySide">
   <div class="${i?'credit':'debit'}">${i?'貸方　右':'借方　左'}</div>
   <div class="entryData" ${at(cue,i?'right':'left')}>
      <div class="itemSlot"><b ${out(change?'if@ヘルノワ':null)}>${name}</b>${change?`<b class="blue" ${at('if@ヘルノワ+0.38')}>普通預金</b>`:''}</div>
      ${price(amount,unit)}
   </div>
   <div class="reason" ${at(reason||cue)}>${why}</div>
  </div>`;
 };
 return `<div class="entry" ${at(timing)}>
   <h2>${pic(item)}${subject}</h2>
   <div class="tform">${cell(left,0)}${cell(right,1)}</div>
 </div>`;
}
templates.borrow=`
 <div class="contrast" ${out('again-0.4')}>
  <h2>残高と変化</h2>
  <div class="defrow"><b>貸借対照表</b><span>今、いくらある？</span><strong>残高</strong></div>
  <div class="defrow" ${at('def@トリヒキ')}><b>仕訳</b><span>いくら変わった？</span><strong>変化</strong></div>
 </div>
 ${entry({item:'bank',subject:'銀行から800万円を借りる',timing:'again',amount:800,
    left:['現金','資産が増えた','left@ゲンキン','left@シサン'],right:['借入金','負債が増えた','right@カリイレキン','right@カエス']})}
 ${note('資金の出どころは '+mark('銀行からの借り入れ'),'right','left-0.4')}
 ${note('受け取ったお金は '+mark('手元の現金に'),'left','two-0.4')}
 ${note('1つの取引を両面から記録する '+mark('複式簿記'),'two')}`;
templates.oven=`${entry({item:'oven',subject:'オーブンを100万円で買う',amount:100,
  left:['備品','資産が増えた','left@ビヒン','left@シサン'],right:['現金','資産が減った','right@ゲンキン','right@シサン'],swap:true})}
  ${note('支払いに使ったのは '+mark('手元の現金'),'right','left-0.37')}
  ${note('使い道は '+mark('オーブン'),'left','both-0.37')}
  ${note('同じ資産でも '+mark('増加は左、減少は右'),'both','if-0.37')}
  ${note('もし '+mark('普通預金')+' から支払ったら？','if')}`;
templates.quiz=`${teacher()}<div class="problem"><span class="q">Q.</span>借入金を書くのはどっち？</div>
  <div class="quizsum" ${at('pay@カリタ')}>借りた800万円のうち、${mark('現金で100万円を返済')}</div>
  <div class="interest" ${at('think')}>利息は考えません</div>
  <div class="choices" ${at('think@カリイレキン')}>
    <div class="debit"><small>左</small>借方</div><div class="credit"><small>右</small>貸方</div>
  </div>
  <div class="timer" ${at('think.end','fade',.22)}>
   <div class="timerBar"></div>
   <div class="count">3</div>
  </div>`;
templates.pay=`${entry({item:'cash',subject:'100万円を現金で返す',amount:100,
 left:['借入金','負債が減った','answer@ヒダリ','answer@カエス'],right:['現金','資産が減った','cash@ゲンキン','cash@ヘル']})}
 ${note('今回の仕訳に書くのは '+mark('100万円'),'amount','remain-0.4')}
 ${note('返済後の残高　800万円 − 100万円 ＝ '+mark('700万円'),'remain')}`;
templates.compare=`${title('同じ借入金が、右にも左にも')}
 <div class="tworows">
  <div></div><div class="debit">借方　左</div><div class="credit">貸方　右</div>
  <div class="action">借りる</div><div ${at('first')}>現金 ${price(800)}</div>
  <div class="blue" ${at('first@フサイ','right')}>${mark('借入金')} ${price(800)}<small>負債が増える</small></div>
  <div class="action" ${at('next')}>返す</div><div class="green" ${at('next@フサイ','left')}>${mark('借入金')} ${price(100)}<small>負債が減る</small></div>
  <div ${at('next')}>現金 ${price(100)}</div>
 </div>
 ${note('借入金は負債。'+mark('増えたら右、減ったら左'),'rule')}`;
templates.sale=`${entry({item:'bread',subject:'パンを現金500円で販売',amount:500,unit:'円',
 left:['現金','資産が増えた','money@ゲンキン','money@フエタ'],right:['売上','収益が発生した','sale@ウリアゲ','sale@シュウエキ']})}
 <div class="saleArt" ${out('money-0.48')}>${pic('bread')}<b>500<small>円</small></b>${pic('coin')}</div>
 ${note('貸し借りがなくても '+mark('借方と貸方')+' を使う','sale@シュウエキ')}`;
templates.profit=`${title('売上はなぜ貸方？')}
 <div class="profitLine" ${at('eq@シュウエキ')}><span class="blue">収益</span> − <span class="green">費用</span> ＝ <b>利益</b><strong ${at('up','grow-x',.7)}>　→　純資産が増える</strong></div>
 <div class="result">
  <div ${at('down','left')}><div class="debit">借方　左</div><p>費用の発生 <b>給料など</b></p><small>利益を減らす</small></div>
  <div ${at('up@ウリアゲ','right')}><div class="credit">貸方　右</div><p>収益の発生 <b>売上など</b></p><small>利益を増やす</small></div>
 </div>
 ${note('支払いが来月でも、今月分の給料は '+mark('今月の費用'),'time')}`;
const groups=[
 ['資産','現金・備品','増加','減少','bs@シサン'],
 ['負債','借入金','減少','増加','bs@フサイ'],
 ['純資産','資本金','減少','増加','bs@ジュンシサン'],
 ['収益','売上','減少','発生','pl@シュウエキ'],
 ['費用','仕入・給料','発生','減少','pl@ヒヨオ']
];
templates.rules=`${title('仕訳の左右を決める早見表')}
 <div class="guide">
   <div class="tr"><div>分類と科目の例</div><div class="debit">借方　左</div><div class="credit">貸方　右</div></div>
   ${groups.map(([cat,example,l,r,cue],i)=>`<div class="tr" ${at('sort+'+(0.6+i*.24))}>
   <div>${cat}<small>${example}</small></div>
   ${[l,r].map((v,side)=>`<div class="${side?'blue':'green'} ${v==='減少'?'minus':'main'}"><span ${at(i<3&&v==='減少'?'bs@ヘッタ':cue,'fade')}>${v}</span></div>`).join('')}
   </div>`).join('')}
 </div>
 ${note('① 科目を分類する　　② 増減を確かめる','end')}`;
// 右半分は YouTube の終了画面用に空ける。
templates.end=`<div class="recap">
 <div class="recapHead">${pic('bread')}パン屋の帳簿<span>おさらい</span></div>
 <h1>借りたのに、なぜ<span class="blue">貸方</span>？</h1>
 <div class="recapEntry" ${at('recall@ギンコオ','fade')}>
  <div class="debit">借方　左</div><div class="credit">貸方　右</div>
  <div>現金 ${price(800)}</div><div>借入金 ${price(800)}</div>
 </div>
 <div class="recapWhy"><b ${at('reason')}>借入金は${mark('負債')}</b>
  <span ${at('reason@フエタ')}>増えたら <strong class="blue">右の貸方</strong></span>
 </div>
 </div>${teacher()}
 <div class="stripes"></div><div class="creditline">${TIMING.speakers.N.credit}</div>`;
stage.innerHTML = TIMING.scenes.map((s,i)=>`<section class="scene paper" data-id="${s.id}">${s.id==='end'?'':heading(s,i)}${templates[s.id]}</section>`).join('');
