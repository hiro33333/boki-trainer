// 問３の応用。工場・運送会社・パン屋の並びを固定し、現金の移動を追う。
function freightLessons(){
 art.lorry=`<svg viewBox="0 0 238 146" xmlns="http://www.w3.org/2000/svg" stroke="#183638" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
 <rect x="7" y="11" width="136" height="94" rx="6" fill="#fff6da"/>
 <path d="M143 39H186Q196 39 201 49L223 79V112H143Z" fill="#44a997"/>
 <path d="M156 49H187L206 76H156Z" fill="#dcf3f1"/>
 <path d="M185 50L162 74M198 65L189 75" stroke="white" stroke-width="5"/>
 <path d="M155 86H170M24 45H49M16 58H41M26 71H46" stroke="currentColor"/>
 <path d="M205 92H223V104H205Z" fill="#fabe54"/>
 <rect x="6" y="101" width="223" height="16" rx="4" fill="#315366"/>
 <g fill="#254148"><circle cx="49" cy="117" r="22"/><circle cx="183" cy="117" r="22"/></g>
 <g fill="#fff9e7"><circle cx="49" cy="117" r="10"/><circle cx="183" cy="117" r="10"/></g>
 <g stroke-width="3.1"><rect x="69" y="38" width="43" height="46" rx="8" fill="#bf4040"/>
 <rect x="66" y="30" width="49" height="13" rx="3" fill="#f2b541"/>
 <rect x="68" y="54" width="45" height="20" fill="#fff8d9"/>
 <path d="M84 61Q85 55 91 61Q96 55 99 62Q100 67 91 71Q83 66 84 61" fill="#eb7146"/></g></svg>`;
 const head=s=>`<header>${pic('bread')}パン屋の帳簿 <i>第３回</i><span class="section">問３の応用　${s}</span></header>`;
 const actor=(icon,name)=>`<div class="shipActor">${pic(icon)}<b>${name}</b></div>`;
 const shop=actor('shop','パン屋'), factory=actor('factory','ジャム工場'), truck=actor('lorry','運送会社');
 const still=(label,key)=>`<div class="shipAside" ${at(key,'fade')}>${label}</div>`;
 const wire=(caption,cue,reverse=false,rebate=false)=>`<div class="shipWire ${reverse?'towardLeft':''}" ${at(cue,'fade',.36)}>
  <b>${caption}</b><div class="shipLine"><i></i><span class="shipMoving" data-start="${cue}+0.28" data-dur="${rebate?2.1:1.55}">${pic('cash')}</span></div></div>`;
 const path=(l,r)=>`<div class="shipPath">${factory}${l}${truck}${r}${shop}</div>`;
 const pair=(name,amount,from='',ink='')=>`<div class="shipPair" ${at(from,'fade',.36)}><b>${ink?mark(name,ink):name}</b><span>${amount}</span></div>`;
 const row=(slot,dr,cr,cls='',key='')=>`<div class="shipRow ${cls}" ${at(key,'fade')}><div>${slot}</div><div>${dr}</div><div>${cr}</div></div>`;
 const labels=first=>row(first,'借方','貸方','shipHead');
 const phrase=(txt,from,until='')=>`<div class="shipPhrase" ${at(from,'fade')} ${off(until)}>${txt}</div>`;
 const amount=extra[0].base;
 const fmt=n=>n.toLocaleString('ja-JP')+'円';
 const entry=(side,key,ink='')=>pair(side[0],fmt(side[1]),key,ink);
 const shipping=freightKinds.map(q=>q.entries(amount));
 const direct=shipping[1], front=shipping[2], paid=fmt(amount.f);
 const stamp=`<div class="shipTerms">${pic('jam')}商品代金 ${fmt(amount.a)}<i></i>手付金 ${fmt(amount.d)}<i></i>引取運賃 ${paid}</div>`;
 make.shipQuestion=head('送料の条件を変えたら？')+`<h2>送料を負担するのは、どちら？</h2>
  ${stamp}
  <div class="shipChange">
   <div>${pic('shop')}<div><b>${mark('当店負担','change@トオテン')}</b><small>パン屋が負担</small></div></div>
   <span ${at('change@シイレサキ','fade')}>→</span>
   <div ${at('change@シイレサキ','left')}>${pic('factory')}<div><b>${mark('仕入先負担','deal@フタン')}</b><small ${at('deal@ジャム')}>ジャム工場が負担</small></div></div>
  </div>
  <div class="shipAsk" ${at('issue')}>運送会社に4,000円を払うのは？</div>
  <div class="shipModes" ${at('two')}>①　工場が直接払う<span>②　パン屋が代わりに払う</span></div>`;
 make.factoryPays=head('仕入先負担')+`<h2>①　工場が運送会社に直接払う</h2>
  ${path(wire('現金 4,000円','direct@ゲンキン'),still('送料の支払いなし','book'))}
  <div class="shipLedger">${labels('ジャムの受取日')}
   ${row('パン屋',entry(direct[0][0],'book@シイレ','book@ジュウハチ'),entry(direct[1][0],'same')+entry(direct[1][1],'same@カイカケキン'),'shipDouble')}
  </div>
  <div class="shipBottom">
   ${phrase('パン屋は、送料の仕訳をしない','book','seller-0.36')}
  </div>
  <div class="shipFactory" ${at('seller')}>
    ${row('工場の帳簿（送料）',pair('発送費',paid,'seller@ハッソオヒ','seller@ハッソオヒ'),pair('現金',paid,'seller@コノヨン'),'shipOwner')}
  </div>`;

 make.bakeryPays=head('仕入先負担')+`<h2>②　パン屋が工場の代わりに払う</h2>
  ${path(still('送料の負担は工場','agree'),wire('現金 4,000円','collect@パンヤ',true))}
  <div class="shipLedger">${labels('パン屋の帳簿')}
   ${row('ジャムの受取日',entry(front[0][0],'agree')+entry(front[0][1],'right@タテカエキン','write@タテカエキン'),entry(front[1][0],'agree')+entry(front[1][1],'agree')+entry(front[1][2],'collect@ヨンセン','write@ゲンキン'),'shipTriple')}
  </div>
  <div class="shipBottom low">
    ${phrase('工場が負担するので、仕入に送料は足さない','agree','right-0.4')}
    ${phrase('4,000円を返してもらう権利　'+show('→　'+mark('立替金')+'（資産）','right@シサン'),'right')}
  </div>`;
 make.payBack=head('立替金の精算')+`<h2>後日、工場から4,000円が戻ってきた</h2>
  <div class="shipPath refund">${factory}${wire('立て替えた分を現金で返す','collect@ヨンセン',false,true)}${shop}</div>
  <div class="shipLedger">${labels('送料分だけの仕訳')}
    ${row('立て替えた日',pair('立替金',paid),pair('現金',paid))}
    ${row('返してもらった日',pair('現金',paid,'back@カリカタ'),pair('立替金',paid,'back@カシカタ','back@タテカエキン'),'shipToday','back')}
  </div>
  <div class="shipBottom">
    ${phrase('パン屋の立替金の残高　'+mark('4,000円'),'collect','zero-0.4')}
    ${phrase('立替金　4,000円 − 4,000円 ＝ '+show(mark('0円'),'zero@ゼロ','green','pop'),'zero')}
  </div>`;
 const who=bread=>`<span class="shipWho">${bread?pic('shop'):pic('factory')}${bread?'パン屋':'工場'}</span>`;
 const compare=(k,bearer,payer,expense,subject)=>`<div class="shipGrid" ${at(k)}>
    <div>${who(bearer)}</div><div>${who(payer)}</div><div>${expense}</div><div>${subject}</div></div>`;
 make.shipCompare=head('3つのケースを比較')+`<h2>同じ送料4,000円。パン屋の記録は？</h2>
  <div class="shipMatrix"><div class="shipGrid categories"><div>送料の負担</div><div>運送会社に払う人</div><div>パン屋の処理</div><div>仕入の金額</div></div>
    ${compare('first',true,true,mark('仕入に含める','first@シイレニ'),fmt(shipping[0][0][0][1]))}
    ${compare('direct',false,false,'送料の仕訳なし',fmt(direct[0][0][1]))}
    ${compare('advance',false,true,mark('立替金','advance@タテカエキン')+' 4,000円',fmt(front[0][0][1]))}
  </div>
  <div class="shipTake" ${at('tip')}>「誰が負担？」と「誰が払った？」を分けて読む</div>`;
}

// 動画のシークやコマ送りでも同じ位置に現金を置く。
window.Ticks=window.Ticks||{};
for(const id of ['factoryPays','bakeryPays','payBack']){
 window.Ticks[id]=(time,cue,el)=>{
  const m=el.querySelector('.shipMoving');
  const k=Ease.clamp((time-cue(m.dataset.start))/Number(m.dataset.dur));
  m.style.setProperty('--roll',(k*k*(3-2*k)).toFixed(4));
 };
}
