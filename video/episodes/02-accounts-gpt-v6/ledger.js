// 読み上げた順に、パン屋の仕訳帳に科目と金額を書き込む。
function buildBooks(){
 const val = rows => rows.reduce((sum,[,amount])=>sum+amount,0);
 const cell = (entries,side) => `<div class="${side}">${entries.map(([name,n,cue,highlight,why])=>
   `<div class="bookItem" ${at(cue,'fade')}><b>${highlight?mark(name,highlight):name}</b>${yen(n.toLocaleString('ja-JP'))}
   ${why?`<small>${why}</small>`:''}</div>`).join('')}</div>`;
 function journal(heading,label,items,summary,cls=''){
   const rows=items.map(([icon,what,l,r,start])=>{
     if(val(l)!==val(r)) throw Error('金額が一致しません '+heading);
     return `<div class="bookRow" ${at(start,'fade')}>
       <div class="bookAction">${icon?pic(icon):''}<span>${what}</span></div>
       ${cell(l,'bookDr')}${cell(r,'bookCr')}</div>`;
   }).join('');
   return title(heading)+`<div class="journal ${cls} n${items.length}">
     <div class="bookHead"><div>${label}</div><div>借方</div><div>貸方</div></div>${rows}</div>`+summary;
 }
 buildSales();
 make.sideBook=journal('買掛金を、今度は左に書くのはなぜ？','パン屋の取引',[
  ['jam','今月　ジャムが届く',[['仕入',500,'get@カリカタ']],[['買掛金',500,'get@カシカタ','get@カイカケキン','あとで払う義務が増える']]],
  ['cash','来月　現金で払う',[['買掛金',500,'pay@カリカタ','pay@カイカケキン','払う義務がなくなる']],[['現金',500,'pay@カシカタ']],'pay']
 ],note('この取引の買掛金　500円　→　'+mark('0円'),'zero'),'laterBook');
 make.taxesBook=journal('現金で税金を納めた日','納めた税金',[
  ['pay','従業員の所得税',[['所得税預り金',5000,'staff@カリカタ','staff@ショトク','負債が減る']],[['現金',5000,'intro@ゴセン']]],
  ['land','土地の固定資産税',[['租税公課',5000,'store@カリカタ','store@ソゼイ','お店の費用が増える']],[['現金',5000,'intro@ゴセン']]]
 ],note('固定資産税は、納めたときに費用として記録する例','store'),'taxBook');
 make.estateBook=journal('仕入や土地の金額に何を含める？','何を買った？',[
   ['jam','ジャム<small>10,000円 ＋ 送料500円</small>',[['仕入',10500,'jam@カリカタ','jam@シイレワ']],[['現金',10500,'jam@ゲンキン']]],
   ['land','土地<small>780万円 ＋ 手数料20万円</small>',[['土地',8000000,'land@カリカタ','land@ハッピャク']],[['普通預金',8000000,'land@フツウヨキン']],'land']
 ],note('手に入れるためにかかった金額を合計する','land@フクマレ'),'costBook');
 make.solutionBook=journal('今日の仕訳は、貸方が２行','届いた商品',[
   ['jam','ジャム10個<small>500円 × 10個</small>',[['仕入',5000,'debit@カリカタ','sum','受け取った商品全部']],
    [['前払金',2000,'clear@マエバライ','sum','商品を受け取る権利が減る'],['買掛金',3000,'later@カイカケ','sum','後で払う義務が増える']]]
 ],note('<span class="green">借方　5,000円</span>　＝　<span class="blue">貸方　2,000円 ＋ 3,000円</span>','sum'),'totalBook');
}
