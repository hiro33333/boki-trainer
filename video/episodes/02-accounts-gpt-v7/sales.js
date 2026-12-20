// ４つの例を１枚の表に積み重ねる。中央の矢印は読み取る向き。
function buildSales(){
 const intro=title('パン屋の販売先')+`<div class="channels">
 <div>${pic('shop')}店頭で販売</div>
 <div ${at('trade@ホテル')}>${pic('hotel')}ホテルの朝食用に納品</div>
 <div ${at('trade@スウパア')}>${pic('market')}スーパーに卸す</div>
 </div>`;
 const docs=title('企業間の決済で受け取るもの<small>取引先が振り出した場合</small>')+
 `<div class="papers">
 <div>${pic('cheque')}<p ${at('cheque')}>銀行に支払いを依頼</p>
 <b ${at('cheque@スグニ')}>すぐに換金できる</b>
 <div ${at('cheque@ゲンキン')}>${mark('現金')}${kind('資産')}</div></div>
 <div>${pic('slip')}<p ${at('bill')}>来月の支払いを約束</p>
 <b ${at('bill@オカネ')}>期日に受け取る権利</b>
 <div ${at('bill@ウケトリテガタ')}>${mark('受取手形')}${kind('資産')}</div></div>
 </div>`+note('振り出す ＝ 作成して相手に渡す　　赤い手は覚えるための目印','paper@コギッテ');
 make.cheque=layer(intro,'','paper-0.4')+layer(docs,'paper');
 const items=[
  ['ホテル','朝食用のパン','cheque','小切手','現金',100000,'売上','今日の納品','hotel','now@ゲンキン','now@ウリアゲ'],
  ['スーパー','先月分の回収','slip','約束手形','受取手形',200000,'売掛金','先月の納品','market','replace@ウケトリテガタ','replace@ウリカケキン'],
  ['イベント会社','来月分の予約','bank','銀行振込','普通預金',50000,'前受金','来月の納品','event','event@フツウヨキン','future@マエウケキン'],
  ['店頭のお客さん','パンの販売','','商品券','受取商品券',500,'売上','今日の販売','store','ticket@ウケトリショオヒンケン','ticket@ウリアゲ']
 ];
 const flow=(key,dir,i)=>`<div class="readTrail ${dir}" ${at(key,'fade',.28)} ${off(key==='how'?'why-0.4':'')}>
   <span class="readShaft" data-trace="${key}" data-delay="${i*.17}"><i></i></span></div>`;
 const bar=(txt,key='',end='')=>`<div class="cMessage" ${at(key,'fade')} ${off(end)}>${txt}</div>`;
 function build(stage){
   const total=stage===1?2:4;
   const rows=items.slice(0,total).map(([name,context,icon,doc,dr,amount,cr,date,start,d,c],i)=>{
    const fresh=stage===(i<2?1:2);
    const receipt=i===1?'replace@ヤクソクテガタ':i===0?'hotel@コギッテ':i===2?'event@ヨヤクキン':'store@ショオヒンケン';
    const cell=(account,cue,side)=>`<div class="cAccount ${side}" ${at(fresh?cue:'','fade')}>
       <b>${stage===3?mark(account,(side==='cDr'?'how':'why')+'+'+(.95+i*.17).toFixed(2)):account}</b>${yen(amount.toLocaleString('ja-JP'))}</div>`;
    return `<div class="caseRow">
      <div class="cName" ${at(fresh?start:'','fade')}>${name}<small>${context}</small></div>
      <div class="cObject" ${at(fresh?receipt:'','fade')}>${icon?pic(icon):'<b class="readTicket">共通券</b>'}<small>${doc}</small></div>
      ${cell(dr,d,'cDr')}
      <div class="cArrows">${stage===3?flow('how','towardDr',i)+flow('why','towardCr',i):''}</div>
      ${cell(cr,c,'cCr')}
      <div class="cDate" ${at(fresh?start:'','fade')}>${stage===3?mark(date,'when@イツ'):date}</div>
    </div>`;
   }).join('');
   const h=stage===3?
    bar('右から読む　　代金を何で受け取った？','','why-0.38')+
    bar('左から読む　　何の代金を受け取った？','why','when-0.4')+
    bar('貸方を決める手がかりは、パンを渡した時期','when'):
    bar('代金を受け取った日の仕訳');
   return `<div class="caseTitle">${h}</div><div class="caseTable">
     <div class="caseRow caseHead"><div>取引相手</div><div>受け取り方</div><div>借方</div><div></div><div>貸方</div><div>渡す時期</div></div>${rows}</div>`;
 }
 const footer=(...parts)=>`<div class="caseFoot">${parts.join('')}</div>`;
 make.chequeBook=build(1)+`<div class="casePrior">
   ${bar('ホテルにパンを納品した日に、代金を小切手で受け取る','hotel','market-0.4')}
   ${bar('スーパーには先月、代金を後払いにしてパンを納品','market','record-0.4')}
   ${bar('先月の仕訳　　<span class="green">売掛金 200,000円</span>　／　<span class="blue">売上 200,000円</span>','record')}
 </div>`+footer(bar('今日の納品なので、売上を記録','now','market-0.38'),bar('先月の売上を、今日もう一度記録すると二重になる','replace@ウリカケキン'));
 make.coupon=build(2)+footer(bar('パンを渡すのは来月。今は渡す義務がある','event','store-0.4'),bar('商店街から受け取る権利と、今日のパンの売上','store'));
 make.couponBook=build(3)+footer(
  bar('ホテルの例　　今日の売上を、小切手で受け取った','how','why-0.4'),
  bar('スーパーは先月分の回収。イベント会社は来月分の予約','why','when-0.4'),
  bar('今日の販売は売上、先月分の回収は売掛金、来月分の予約は前受金','when'));
}
// 卸先と店舗を区別する。
{
 const icon=content=>`<svg viewBox="0 0 300 235" fill="none" stroke="#183638" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><ellipse cx="150" cy="218" rx="144" ry="10" stroke="none" fill="#d9dabe"/>${content}</svg>`;
 const windows=Array.from({length:12},(_,i)=>`<rect x="${70+44*(i%4)}" y="${78+29*Math.floor(i/4)}" width="26" height="18" fill="#a3dae0"/>`).join('');
 art.hotel=icon(`<rect x="48" y="54" width="204" height="161" rx="4" fill="#ffdeb1"/><path d="M39 51h222v14H39Z" fill="#b55836"/><path d="M90 51V13h120v38Z" fill="#204f52"/><text x="150" y="40" font-size="23" text-anchor="middle" fill="#fff3c4" stroke="none" letter-spacing="2">HOTEL</text>${windows}<path d="M110 215v-49h80v49" fill="#74b4bb"/><path d="M150 170v44"/><path d="M100 162h100l14 17H86Z" fill="#d96e52"/><path d="M28 215v-26m243 26v-26"/><g fill="#75bd90"><circle cx="28" cy="174" r="19"/><circle cx="271" cy="174" r="19"/></g>`);
 art.market=icon(`<rect x="20" y="75" width="260" height="139" rx="4" fill="#fff1c9"/><path d="M30 138h240v64H30Z" fill="#95cbdb"/><path d="M113 137h74v78h-74Z" fill="#e1f9fa"/><path d="M150 137v78M70 140v60m162-60v60"/><path d="M8 126h284l-17-40H25Z" fill="#268679"/><path d="M29 97h242" stroke="#ffe2a4" stroke-width="7"/><rect x="48" y="31" width="204" height="52" fill="#fff3d9" rx="8"/><text x="150" y="66" font-size="28" text-anchor="middle" fill="#1d635b" stroke="none" letter-spacing="3">スーパー</text>`);
}
