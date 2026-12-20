// 矢印は仕訳を読む向き。借方と貸方の位置・金額を変えず、問いの向きを切り替える。
function buildSales(){
 const until=(a,b,children,cls='')=>`<div class="readStep ${cls}" ${at(a,'fade',.32)} ${off(b)}>${children}</div>`;
 const flow=(from,to,key,dir,delay=0)=>`<div class="readTrail ${dir}" ${at(from,'fade',.22)} ${off(to)}>
   <span class="readShaft" data-trace="${key}" data-delay="${delay}"><i></i></span></div>`;
 const call=(cue,stop,txt)=>until(cue,stop,txt,'readingQuestion');
 const money=(txt,amount,cue='',highlight='')=>`<div class="readEntry" ${at(cue,'up')}>
 <b>${highlight?mark(txt,highlight):txt}</b>${yen(amount)}</div>`;
 function sale(bill){
  const back=bill?'why':'reverse';
  const result=bill?'reply':'origin';
  const arrow=bill?'bill@ダイキン':'sale@ヤジルシ';
  const first=bill?'bill':'sale';
  const issue=bill?'bill@ライゲツ':'cash';
  const asset=bill?'受取手形':'現金';
  const how=bill?'claim@ウケトリテガタ':'cash@ゲンキン';
  const doc=bill?'来月が期日の約束手形':'お客さんの小切手';
  const why=bill?'来月、500円を受け取れるのはなぜ？':'現金500円は、どうやって手に入れた？';
  const summary=bill?'パンを売って、来月500円を受け取る権利を得た':'この現金500円は、パンを売って得た代金';
  return `<div class="reading">
   ${call('',back+'-0.36',`<strong class="blue">売上</strong>から読む<span>代金を何で受け取った？</span>`)}
   ${call(back,'',`<strong class="green">${asset}</strong>から読む<span>${why}</span>`)}
   <div class="readPair">
    <div class="readSide">
     ${until('',issue+'-0.36','<b class="readBlank">？</b>','readMystery')}
     ${until(issue,'',pic(bill?'slip':'cheque')+`<p>${doc}</p>`,'readGraphic')}
    </div>
    <div class="readBetween">
     ${until(arrow,back+'-0.36','受け取り方','readLabel')}
     ${until(back,'','何をして得た？','readLabel')}
     ${flow(arrow,back+'-0.36',arrow,'towardDr')}
     ${flow(back,'',back,'towardCr',bill ? .35 : .7)}
    </div>
    <div class="readSide">
     ${until('',back+'-0.36',pic('bread')+'<p>パンを売った</p>','readGraphic')}
     ${until(back,result+'-0.36','<b class="readBlank">？</b>','readMystery')}
     ${until(result,'',pic('bread')+'<p>'+mark('パンを売った',result)+'</p>','readGraphic')}
    </div>
   </div>
   <div class="readBook">
    <section><h3>借方</h3>${money(asset,500,how,back)}</section>
    <section><h3>貸方</h3>${money('売上',500,first+'+0.65',result+'@ウリアゲ')}</section>
   </div>
   ${until('',issue+'-0.36','500円のパンを売った日の仕訳','readFoot')}
   ${until(issue,back+'-0.36',bill?'パンの代金を、約束手形で受け取った':'パンの代金を、小切手で受け取った','readFoot')}
   ${until(back,result+'-0.36',bill?'この受取手形は、何の代金？':'この現金は、何の代金？','readFoot')}
   ${until(result,'',summary,'readFoot')}
  </div>`;
 }
 make.chequeBook=layer(sale(false),'','bill-0.34')+layer(sale(true),'bill')+clock('reverse')+clock('why')+clock('bill');
 const ways=[['cheque','お客さんの小切手','現金'],['slip','約束手形','受取手形'],['','商店街の商品券','受取商品券']];
 make.couponBook=`<div class="reading readSummary">
  ${call('','how-0.38','500円のパンを売ったときの３つの例')}
  ${call('how','why-0.38','売った代金を、何で受け取った？')}
  ${call('why','','この資産は、どうやって手に入れた？')}
  <div class="ways">
   <div class="wayTop"><b>借方</b><span>${until('','why-0.38','受け取り方')}${until('why','','何をして？')}</span><b>貸方</b></div>
   ${ways.map(([icon,desc,acc],i)=>`<div class="wayLine">
    <section>
     <div class="wayObject">${icon?pic(icon):'<span class="readTicket">商品券</span>'}<small>${desc}</small></div>
     ${money(acc,500,i===2?'ticket@ウケトリショオヒンケン':'','how+'+(.45+i*.31).toFixed(2))}
    </section>
    <div class="wayArrows">
     ${i===2?flow('ticket@ショオヒンケン','how-0.35','ticket@ウリアゲ','towardDr'):''}
     ${flow('how','why-0.35','how','towardDr',i*.31)}
     ${flow('why','','why','towardCr',i*.31)}
    </div>
    <section>${pic('bread')}${money('売上',500,i===2?'ticket@ウリアゲ':'','why+'+(.45+i*.31).toFixed(2))}</section>
    </div>`).join('')}
  </div>
  ${until('','how-0.36','商品券で受け取ったのも、パンの代金','readFoot')}
  ${until('how','why-0.36','小切手、約束手形、商店街の商品券','readFoot')}
  ${until('why@パンオ','','どれも、お客さんにパンを売って得たもの','readFoot')}
 </div>`;
}

