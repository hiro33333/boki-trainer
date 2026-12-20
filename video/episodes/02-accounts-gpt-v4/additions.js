// 読み上げが終わってから、答えを考えるための目盛りを1つずつ消す。
const clock=(key)=>`<div class="thinking" data-line="${key}"><i></i><i></i><i></i></div>`;
const question=(text,start,end)=>`<div class="askBox" ${at(start,'fade')} ${off(end)}>${text}</div>`;
const yen=n=>`<strong class="money">${n}<small>円</small></strong>`;
function buildExamples(){
const yr=(what,values,begin,style,from)=>`<div class="deRow ${style}" ${at(begin,'fade')}><b>${what}</b>${values.map((n,i)=>`<span ${from?at(from+'+'+(.15*i).toFixed(2),'up',.34):''}>${n}</span>`).join('')}</div>`;
const one=['15万円','0円','0円','0円','0円'];
const callout=(words,from,until='')=>`<p class="deCall" ${at(from,'fade')} ${off(until)}>${words}</p>`;
const split=title('15万円を一度に払ったら、費用も一度に？')+`
 <div class="dePaper">
  <div class="deStart">${pic('oven')}<div>オーブンを購入<b>15万円を一括払い</b></div>
  <div class="deCondition" ${at('why@マイトシ')}>売上も、ほかの費用も毎年同じとする</div></div>
  <section class="deGrid" ${at('oven','fade')}>
   ${yr('使う年',['1年目','2年目','3年目','4年目','5年目'],'','deHead')}
   ${yr('代金の支払い',one,'','dePay')}
   ${yr('初年度に全額を費用に',one,'bias','deBad')}
   ${yr('5年に分けて費用に',Array(5).fill('3万円'),'divide','deGood','divide@サンマン')}
    <div class="bakeyears" ${at('think','fade')} ${off('bias-0.38')}><b>パンを焼く</b>${Array.from({length:5},(_,i)=>show(pic('bread'),i?'why@ライネン+'+(i*.44).toFixed(2):'think','rollYear','pop')).join('')}</div>
  </section>
 </div>
 ${callout('来年も、その次の年も、このオーブンでパンを焼く','why','bias-0.4')}
 ${callout('利益 ＝ 売上 − 費用　　1年目だけ利益が小さく見える','bias@ソノトシ','life-0.4')}
 ${callout(mark('耐用年数')+' ＝ 使えると見込む期間　'+show('この例では 5年','life@ゴネン','deFive'),'life','divide-0.4')}
 ${callout('15万円 ÷ 5年 ＝ '+mark('毎年 3万円'),'divide','benefit-0.4')}
 ${callout('毎年の売上と費用が対応し、利益を比べやすい','benefit','depr-0.4')}
 ${callout('支払いは1回。毎年少しずつ費用にするのが '+mark('減価償却','depr@ゲンカ'),'depr')}`;
const intro=title('4年使って売る日、帳簿にいくら残っている？')+`
 <div class="bookOven">${pic('oven')}<p>お店の備品</p><span class="cost">オーブン</span></div>
 <div class="basis">
  <div><b>買った金額</b><strong>15万円</strong></div>
  <div class="paid" ${at('left@サンマン')}><b>4年分の費用 <small>（3万円 × 4年）</small></b>${show('<strong>12万円</strong>','left@ジュウニマン')}</div>
  <div class="remaining" ${at('left@チョオボニ')}><b>帳簿に残る金額</b>${show('<strong>3万円</strong>','left@キンガクワ')}</div>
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

make.gain=layer(split,'','left-0.36')+layer(intro,'left','compare-0.35')+layer(compare,'compare');
const voucher=`<div class="coupon"><b>商店街　共通商品券</b><span>500<small>円</small></span></div>`;
make.coupon=title('パンを商品券で買ってもらったら？')+`
 <div class="counter">
 <div>${pic('person')}お客さん</div>
 <div class="swap">
  <div class="loafArrow" ${at('bread@パン')}>${pic('bread')}パン 500円分</div>
  <div class="couponArrow" ${at('bread@ショオヒンケン','left',.8)}>${voucher}</div>
 </div>
 <div>${pic('shop')}パン屋</div></div>
 <div class="voucherAsk" ${at('ask')} ${off('answer-0.38')}>${mark('受取商品券')} は 収益？　資産？</div>
 <div class="voucherResult" ${at('answer')}>
 <div>受取商品券　${yen('500')} ${kind('資産','answer@シサン')}<small ${at('answer@アトデ')}>後で500円を受け取る権利</small></div>
 <div ${at('sale')}>売上　${yen('500')} ${kind('収益')}<small>パンを売って得た収益</small></div>
 </div>${clock('ask')}`;
const jarLine=`<div class="jars" ${at('order@ジャム')}>${Array.from({length:10},(_,i)=>show(pic('jam'),'order@ジャム+'+(i*.12),'bottle','pop')).join('')}</div>`;
make.mixed=title('ジャムの代金を一部だけ先に払ったら？')+
 `<div class="order">${jarLine}
  <div ${at('order@ゴヒャク')}>${yen(500)} × 10個 ${show('＝ '+yen('5,000'),'first','total')}</div></div>
 <div class="calendarLine">
  <div ${at('first@チュウモン')}><p>注文日</p><b>${yen('2,000')} 先払い</b>
   <div class="revealSlot">${question('科目は？','first@コノ','firstAnswer-0.34')}
   <div ${at('firstAnswer')}>${mark('前払金')} ${kind('資産')}</div></div></div>
  <div ${at('arrive')}><p>今日</p><b>ジャムが届く</b><div class="revealSlot">${pic('jam')} 10個</div></div>
  <div ${at('arrive@ライゲツ')}><p>来月</p><b>残りを払う</b>
    <div class="revealSlot">${show('金額と科目は？','second','red')}</div></div></div>
  <div class="mixedAsk" ${at('second')}>${yen('5,000')} − ${yen('2,000')} ＝ ${mark('？ 円')}</div>
  ${clock('first')}${clock('second')}`;
make.solution=title('ジャムが届いた日、何が残る？')+`
 <div class="math"><div>${yen('5,000')}<small>ジャム10個分</small></div>
 <div ${at('calc@サキニ')}>−</div><div ${at('calc@ニセン')}>${yen('2,000')}<small>先に払った分</small></div>
 <div ${at('calc@ノコリ')}>＝</div><div class="blue" ${at('calc@サンゼン')}>${yen('3,000')}<small>あとで払う分</small></div></div>
 <div class="remains">
 <div ${at('remove')}><b>前払金</b>${kind('資産')}<p>ジャムを受け取る権利</p><div>${yen('2,000')} ${show('→ '+mark(yen('0')),'clear@ゼロ','green')}</div>
 ${question('どうなる？','remove+1.0','clear-0.35')}</div>
 <div ${at('payable@カイカケキン')}><b>買掛金</b>${kind('負債')}<p>代金を払う義務</p><div>${yen('3,000')}</div><small ${at('check')}>来月、仕入先に支払う</small></div>
 </div>${clock('remove')}`;

// 金額が同じでも、受け取る時期や負担する人によって科目が決まる。
art.cheque=art.slip.replace('約 束 手 形','小　切　手').replaceAll('#fff3ce','#a9dacc');
make.cheque=title('お客さんが振り出したのは？<small>振り出す ＝ 作成して相手に渡す</small>')+
 `<div class="papers">
 <div>${pic('cheque')}<p ${at('start@ギンコオ')}>銀行に支払いを依頼</p>
  <b ${at('issued@スグニ')}>すぐに換金</b>
  <div ${at('issued@ゲンキン')}>${mark('現金')}${kind('資産')}</div></div>
 <div ${at('bill')}>${pic('slip')}<p>来月の支払いを約束</p>
  <b ${at('claim')}>期日に受け取る</b>
  <div ${at('claim@ウケトリテガタ')}>${mark('受取手形')}${kind('資産')}</div>
  ${question('科目は？','bill@ヤクソク','claim-0.35')}</div>
 </div>${note('どちらも資産　　違いは、お金に換えられる時期','again')}${clock('bill')}`;
make.taxes=title('同じ税金でも、誰が負担する？')+`
 <div class="taxPair">
  <div>${pic('pay')}<h3>給料から引いた所得税</h3>
  <p>従業員の分を預かる</p>
  <div>所得税預り金 ${kind('負債')}</div></div>
  <div>${pic('land')}<h3>お店の土地の固定資産税</h3>
  <p ${at('store')}>お店自身が負担する</p>
  <div ${at('store@ソゼイ')}>租税公課 ${kind('費用','store@ヒヨオ')}</div>
  ${question('こちらも預り金？','land@コテエ','store-0.35')}</div>
 </div>${clock('land')}`+note(show('預かった分は '+mark('負債'),'again')+show('この土地の固定資産税は '+mark('費用'),'again@オミセ'),'again');
make.freight=title('同じ送料500円でも、目的は？')+`
 <div class="delivery">
  <div>${pic('factory')}仕入先</div>
  <div>${show('仕入れる','buy@シイレ','dirLabel')}${pathIcon('buy@ヒキトリ','jam')}${show('送料500円','buy@ソオリョオ')}</div>
  <div>${pic('shop')}パン屋</div>
  <div ${at('sell')}>${show('販売する','sell','dirLabel')}${pathIcon('sell@オキャク','jam')}<span>送料500円</span></div>
  <div ${at('sell')}>${pic('person')}お客さん</div>
 </div>
 <div class="costPair">
  <div ${at('cost')}><p>仕入諸掛り <small>しいれしょがかり</small></p>
    <div ${at('sum')}>10,000円 ＋ 500円</div>
    <b ${at('sum@ゴヒャク')}>${mark('仕入')}　10,500円</b></div>
  <div ${at('sell')}><p>販売時の送料</p>
   ${question('どの科目？','sell@ソオリョオ','ship-0.35')}
   <b ${at('ship@ハッソオヒ')}>${mark('発送費')}　500円</b></div>
 </div>${clock('sell')}`+note('どちらもパン屋が送料を負担する例','buy@フタン');
make.estate=title('土地の購入にかかった金額は？')+
 `<div class="estate">
 <div>${pic('land')}<p>土地代</p>${show('780万円','ask@トチダイ')}</div>
 <b ${at('ask@チュウカイ')}>＋</b>
 <div ${at('ask@チュウカイ')}>${pic('person')}<p>購入の仲介手数料</p>${show('20万円','ask@ニジュウ')}</div>
 <b ${at('price')}>＝</b>
 <div class="landTotal" ${at('price')}><p>帳簿の「土地」</p>
 ${question('？ 万円','price','answer@ハッピャク-0.36')}
 ${show(mark('800万円'),'answer@ハッピャク','green','pop')}
 ${show('取得原価','name@シュトク','term')}</div></div>
 <div class="costRule" ${at('recap')}>${pic('jam')}引取運賃 → ${mark('仕入')}<i></i>${pic('land')}購入の仲介手数料 → ${mark('土地')}</div>${clock('price')}`;


}
