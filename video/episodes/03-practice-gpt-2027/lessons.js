function buildLessons(){
 const head=label=>`<header>${pic('bread')}パン屋の帳簿 <i>第３回</i><span class="section">${label}</span></header>`;
 const line=(txt,from='',to='')=>`<div class="readout" ${at(from,'fade')} ${off(to)}>${txt}</div>`;
 const val=(acc,amt,from='',ink='')=>`<div class="piece" ${at(from)}><b>${ink?mark(acc,ink):acc}</b><span>${amt}円</span></div>`;
 const row=(label,dr,cr,cue='')=>`<div class="bookline" ${at(cue,'fade')}><b>${label}</b><div>${dr}</div><div>${cr}</div></div>`;
 const header=`<div class="bookline bookLabels"><b>日付</b><div>借方</div><div>貸方</div></div>`;
 make.orderBook=head('問１　注文日の記録')+`<h2>ジャムが届く前に、手付金を払ったら？</h2>
  <div class="preFlow">
   <div>${pic('shop')}パン屋</div>
   <div class="funds">
    <div class="orderJar" ${off('paid-0.35')}>${pic('jam')}販売用のジャムを注文</div>
    <div class="fundLabel" ${at('paid')}>手付金 50,000円 ${show('（現金と仮定）','paid@ゲンキン')}</div>
    <div class="cashLine" ${at('paid','fade',.45)}></div>
    <div class="movingCash" ${at('paid','fade')} ${off('cash-0.4')}>${pic('cash')}</div>
    <div class="backLine" ${at('right@ソノカワリ','fade',.45)}></div>
    <div class="backLabel" ${at('right@ソノカワリ')}>ジャムを受け取る権利</div>
   </div>
   <div>${pic('factory')}ジャムの仕入先</div>
  </div>
  <div class="daybook oneDay" ${at('cash')}>${header}${row('注文日',val('前払金','50,000','asset@カリカタ','swap@マエバライキン'),val('現金','50,000','cash@カシカタ','swap@ゲンキン'))}</div>
  <div class="dailyNote">${line('商品はまだ届いていないので、仕入はこの日に記録しない','right','asset-0.36')}
   ${line('後で商品を受け取る権利も、お店の資産','asset','swap-0.36')}
   ${line('現金が 50,000円 減り、前払金が 50,000円 増える','swap')}</div>`;
 make.balance=head('問１　注文日から今日まで')+`<h2>前払金の残高は、いつゼロになる？</h2>
  <div class="daybook twoDays">${header}
  ${row('注文日',val('前払金','50,000','','first@マエバライキン'),val('現金','50,000'))}
  ${row('届いた日',val('仕入','300,000'),val('前払金','50,000','','take@カシカタ')+val('買掛金','250,000'),'take')}
  </div>
  <div class="balanceRow" ${at('first@ザンダカ')}>この取引の前払金　<span class="green">50,000円</span>${show('−　50,000円','take@カシカタ','blue')}${show('＝　'+mark('0円'),'take@ゼロ')}</div>
  <div class="dailyNote">${line('注文日　先に払った分だけ、商品を受け取る権利が増える','first','take-0.38')}
  ${line('届いた日　先に払った分を、仕入代金に充てる','take','once-0.38')}
  ${line('手付金と相殺　　今回、現金をもう一度払う必要はない','once')}</div>`;
 const step=(title,formula,amount,from,reveal,under='')=>`<div class="amountRow" ${at(from)}>
    <span>${title}${under?'<small>'+under+'</small>':''}</span><b>${formula}</b>${show(amount,reveal,'calcAnswer')}</div>`;
 make.parts3=head('問３　引取運賃はどこに含める？')+`<h2>仕入と買掛金は、別々に計算する</h2>
   <div class="mathPage freight">
    ${step('仕入','180,000円 ＋ 4,000円','184,000円','cost','cost@シイレニ','商品代金 ＋ 引取運賃')}
    ${step('買掛金','180,000円 − 30,000円','150,000円','rest@ショオヒンダイキン','rest@ジュウゴマン','商品代金 − 手付金')}
    <div class="freightWhy" ${at('why')}>${pic('shop')}パン屋<span>現金 4,000円　→</span>${pic('cash')}運送会社</div>
   </div><div class="dailyNote">${line('仕入に含めた送料は、すでに現金で支払い済み','why@シハライ')}</div>`;
 make.parts4=head('問４　売上と入金額の違い')+`<h2>今日売った分と、先月売った分を分ける</h2>
  <div class="mathPage combined">
   ${step('今日の売上','今日納品したパン','240,000円','now','now@ニジュウヨン')}
   ${step('今日の残額','240,000円 − 前受金 40,000円','200,000円','less','less@ニジュウマン')}
   ${step('今回の精算額','200,000円 ＋ 売掛金 100,000円','300,000円','old','old@サンジュウ')}
   ${step('来月末の受取分','300,000円 − 振込額 120,000円','180,000円','paper','paper@ジュウハチ')}
  </div><div class="dailyNote">${line('普通預金に入ったのは、今日の振込額 120,000円','paper@ジュウニ')}</div>`;
 make.deposit=head('問４　電子記録債権')+`<h2>30万円のうち、今日口座に入ったのは？</h2>
   <div class="receipts">
    <div class="receipt" ${at('bank','fade')}>
      ${pic('bank')}<div>今日、口座に入金<b>120,000円</b></div>
      <span ${at('bank@フツウ')}>→</span><div ${at('bank@フツウ')}>すでに入金された金額<b>普通預金</b></div>
    </div>
    <div class="receipt" ${at('record','fade')}>
      ${pic('electronic')}<div>来月末に入金予定<b>180,000円</b></div>
      <span ${at('record@デンシ')}>→</span><div ${at('record@デンシ')}>発生記録で生じた権利<b ${at('right@デンシ')}>${mark('電子記録債権','right@デンシ')}</b></div>
    </div>
   </div>
   <div class="dueSummary" ${at('right@アトデ')} ${off('later-0.4')}>普通預金も、後でお金を受け取る権利も、パン屋の資産</div>
   <div class="dueBook" ${at('later','fade')}>
    <div>来月末の仕訳</div>
    <div ${at('later@フツウ')}><b>借方</b>普通預金 ↑　180,000円</div>
    <div ${at('later@デンシ')}><b>貸方</b>電子記録債権 ↓　180,000円</div>
   </div>`;
 function advanced(i,fill){
  const q=extra[i];
  const cues=i?{1:['sales@ウリアゲ',0],3:['first',1],4:['first',1],6:['sales@センゲツ',2],7:['sales@センゲツ',2],9:['cash',0],11:['cash@デンシ',2]}:
                {1:['buy',0],4:['first',1],6:['later',2],8:['paid',0]};
  let token=0;
  const stem=q.lines.map(parts=>parts.map(word=>{
    const text=wordValues(word,q.base);
    const tr=cues[token++];
    return fill&&tr?`<span class="line line${tr[1]}" data-k="${tr[0]}">${text}</span>`:text;
  }).join('')).join('<br>');
  const keys=i?[['first@マエウケキン','cash@フツウヨキン','cash@デンシキロク'],['sales@ウリアゲ','sales@ウリカケキン']]:
   [['buy@シイレ'],['first@マエバライキン','later@カイカケキン','paid@ゲンキン']];
  const answer=q.entries(q.base);
  const cells=(side,j)=>{
    const data=answer[side][j],k=keys[side][j];
    return [0,1].map(n=>`<td class="${side?'credit':'debit'}">${fill&&data?show(n?data[n].toLocaleString('ja-JP'):data[n],n?k+'+0.35':k,'entry','grow-x'):''}</td>`).join('');
  };
  const reason=i?
    strip('今日の売上と先月の売掛金を、貸方に分けて記録','sales','first-0.38')+
    strip('パンを渡したので、負債の前受金が減る','first','cash-0.38')+
    strip('今日の入金は普通預金、来月末に受け取る権利は電子記録債権','cash','sum-0.38')+
    strip('左右の合計は 340,000円　　今日の売上は 240,000円','sum'):
    strip('仕入 ＝ 商品代金 180,000円 ＋ 引取運賃 4,000円','buy','first-0.38')+
    strip('前払金が減り、残額は買掛金になる','first','paid-0.38')+
    strip('現金の送料も加えると、貸方の合計は 184,000円','paid');
  return `<div class="examPlus"><article class="sheetHead">
   <div class="smallPrint"><span>簿記３級　仕訳練習</span><span>応用問題</span></div>
   <div class="instruction"><b>問 ${i?'４':'３'}</b>次の取引を三分法により一つの仕訳にまとめなさい。</div>
   <div class="stem">${stem}</div></article>
   ${fill?reason:`<div class="subjects">〔勘定科目〕　${q.choices.join('　　')}</div>`}
   <div class="answerArea ${fill?'fill':''}"><div class="unit">（単位：円）</div>
   <table><colgroup><col><col><col><col></colgroup>
   <thead><tr><th>借方科目</th><th>金　額</th><th>貸方科目</th><th>金　額</th></tr></thead>
   <tbody>${[0,1,2].map(j=>`<tr>${cells(0,j)}${cells(1,j)}</tr>`).join('')}</tbody></table></div></div>`;
 }
 make.q3=advanced(0,false); make.a3=advanced(0,true);
 make.q4=advanced(1,false); make.a4=advanced(1,true);
 for(const id of ['exam','reverse','q3','q4']){
   make[id]=`<div class="examPaper">${make[id]}</div>${teacher()}`;
 }
}
