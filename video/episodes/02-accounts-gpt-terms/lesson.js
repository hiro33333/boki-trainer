// 音声の行名、*で2枚目の字幕、@で語の開始に合わせる。
const stage=document.querySelector('#stage');
const records=Object.fromEntries(TIMING.scenes.map(sc=>[sc.id,sc]));
let focus;
const set=(id)=>focus=id;
function cue(k){
 if(!k)return '';
 const m=/^(\w+)\*(.*)$/.exec(k);
 if(!m)return k;
 const ln=records[focus].lines.find(x=>x.k===m[1]);
 return m[1]+'+'+(ln.pages[1].start-ln.start+Number(m[2]||0)).toFixed(3);
}
const at=(k,anim='up')=>k?'data-at="'+cue(k)+'" data-anim="'+anim+'" data-dur="0.37"':'';
const box=(k,cls,html,anim)=>'<div class="'+cls+'" '+at(k,anim)+'>'+html+'</div>';
const u=(k,html)=>'<span '+at(k)+'>'+html+'</span>';
const flow=(...els)=>box('','flow',els.join(''));
const unit=(k,icon,title,value,foot='')=>box(k,'unit',(icon?pic(icon):'')+'<span class="title">'+title+'</span><strong>'+value+'</strong>'+(foot?'<small>'+foot+'</small>':''));
const op=(k,txt='→')=>box(k,'operator',txt,'fade');
const strip=(k,txt,cls='')=>box(k,'strip '+cls,txt);
const note=(k,txt)=>strip(k,txt,'note');
const punch=(k,txt)=>strip(k,txt,'keynote');
const item=(k,icon,label,caption)=>box(k,'',(icon?pic(icon):'')+'<strong>'+label+'</strong><small>'+caption+'</small>');
const two=(a,b)=>box('','side',a+b);
const ledger=(k,a,b,c)=>box(k,'ledgerline','<strong>'+a+'</strong><div>'+b+'</div><b>→</b><div>'+c+'</div>');
const rail=(k,n,a)=>box(k,'rail '+(n>5?'ten':''),Array.from({length:n},(_,i)=>'<div class="'+(!i?'spent':'')+'"><small>'+(i+1)+'年目</small>'+a+'</div>').join(''),'grow-x');
function je(k,title,d,c,compact=false) {
 const rows=es=>'<div>'+es.map(([atKey,name,amt])=>box(atKey,'row','<span class="'+(name.length>7?'long':'')+'">'+name+'</span><b>'+amt+'</b>')).join('')+'</div>';
 return box(k,'je'+(compact?' compact':''),(title?'<div class="jeTitle">'+title+'</div>':'')+'<div class="cols"><div>借 方</div><div>貸 方</div></div><div class="entries">'+rows(d)+rows(c)+'</div>','fade');
}
function teacher(face='normal'){
 return '<div class="teacher" data-face="'+face+'">'+['normal','read','aha','smile'].map(x=>'<img alt="" src="../../assets/teacher-black-bob/slacks'+(x==='normal'?'':'-'+x)+'.png" class="'+x+'">').join('')+'<div class="bang">!</div></div>';
}
const number=s=>String(s).padStart(2,'0');
function add(group,label,title,body,kind=''){
 const page=TIMING.scenes.findIndex(s=>s.id===focus)+1;
 const top='<header>'+pic('bread')+'パン屋の帳簿<i>'+group+'</i><b>'+label+'</b><span>'+number(page)+' / '+TIMING.scenes.length+'</span></header>';
 const inside=kind==='cover'?body:'<h2>'+title+'</h2>'+(kind==='closing'?body:'<div class="content">'+body+'</div>')+(kind==='quiz'?teacher():'');
 stage.insertAdjacentHTML('beforeend','<section class="scene '+kind+'" data-id="'+focus+'">'+top+inside+'</section>');
}
const opt=(k,letter,name,solKey,sol)=>box(k,'option','<b>'+letter+'</b>'+name+'<em '+at(solKey)+'>'+sol+'</em>');
set('open');
add('第２回 補講','簿記用語 ８選','',
 '<div class="hero"><h1>パン屋の「のれん」が<br><em>200万円</em> ？</h1>'+
 box('route','','<p><strong><mark>仕訳でわかる簿記用語８つ</mark></strong></p>')+
 box('help','','<p>３級のおさらい　／　２級の先取り</p>')+'</div>'+
 '<div class="homeArt">'+pic('shop')+'</div>'+teacher(),'cover');

set('deal');
add('事業を引き継ぐ','２級の先取り','パン屋の事業には、どれだけの価値がある？',
 flow(unit('value','land','土地','600万円'),op('value@タテモノ','＋'),unit('value@タテモノ','shop','建物','300万円'),op('debt','−'),unit('debt','bank','引き継ぐ借入金','100万円'),op('debt*','＝'),unit('debt*','pen','正味の資産','<mark>800万円</mark>'))+
 strip('price','事業の買値　<strong>1,000万円</strong>','box big')+
 note('price*','差額の200万円は、何に払ったのだろう？'));
set('reason');
add('事業を引き継ぐ','２級の先取り','お店を丸ごと買う理由',
 flow(unit('fans','person','毎朝通う','常連客'),op('fans*','＋'),unit('fans*','bread','職人の','チームワーク'),op('hope'),unit('hope','shop','買い手が期待するもの','将来の利益'))+
 strip('gap','買値 1,000万円　−　正味の資産 800万円'+u('gap*','＝　<mark>のれん 200万円</mark>'),'box')+
 note('caution','自分の店の評判だけでは、のれんは計上しない'));
set('dealbook');
add('買い手の帳簿','２級の先取り','のれんは、形のない資産',
 je('right','事業を引き継いだ日　<span>金額は引継時の時価に基づく</span>',
 [['left@トチ','土地','600万円'],['left@タテモノ','建物','300万円'],['plus@ノレン','<mark>のれん</mark>','200万円']],
 [['right@フツウ','普通預金','1,000万円'],['right*','借入金','100万円']])+
 strip('plus*','<span class="green">借方合計 1,100万円</span>　＝　<span class="blue">貸方合計 1,100万円</span>'));

set('oven');
add('償却の考え方','３級の復習','オーブンを使うのは、買った年だけ？',
 strip('back*',pic('oven')+'オーブン 15万円　'+u('use','使う期間は５年'),'big')+
 note('why','最初の年に全額を費用にすると、１年目だけに負担が集中')+
 strip('split','15万円 ÷ ５年 ＝ 年３万円','box')+
 rail('split*',5,'３万円')+
 note('word','償却（しょうきゃく）　使う期間に合わせて費用を配分'));
set('ovenbook');
add('初めての決算','３級の復習','減価償却　<small>げんかしょうきゃく</small>',
 strip('method*',pic('oven')+'間接法（かんせつほう）　備品の取得時の金額を残す')+
 je('entry','１年目の決算　<span>定額法・残存価額０円・期首から使用</span>',[['entry@ヒダリ','減価償却費','３万円']],[['entry*','備品減価償却累計額','３万円']])+
 strip('after','備品 15万円 − 累計額 ３万円 ＝ <mark>帳簿価額 12万円</mark>')+
 note('cash','決算で費用にしても、ここで現金は動かない'));
set('soft');
add('自社で使う予約管理ソフト','２級の先取り','ソフトウェアにも、使える期間がある',
 strip('order',pic('electronic')+'予約管理ソフト 30万円　'+u('order*','作業費の削減が確実'))+
 je('book','期首に購入　<span>買い切り・購入日から使用</span>',[['book@ヒダリ','ソフトウェア','30万円']],[['book*','普通預金','30万円']],true)+
 strip('year','30万円 ÷ ５年 ＝ 年６万円'+u('post*','　／　残高 24万円'))+
 je('post','１年目の決算　<span>直接法で資産を減らす</span>',[['post@ヒダリ','ソフトウェア償却','６万円']],[['post*','ソフトウェア','６万円']],true));
set('compare');
add('事業を引き継いだ後','２級の先取り','のれん200万円を、どう費用にする？',
 note('period','日本基準　原則、効果が続く期間で償却（20年以内）')+
 strip('example','この例では 200万円 ÷ 10年'+u('example*','＝ 年20万円'),'big')+
 rail('example*',10,'20万円')+
 je('post','１年分の償却',[['post@ヒダリ','のれん償却','20万円']],[['post@ミギ','のれん','20万円']],true)+
 note('post*','のれんの残高　200万円 − 20万円 ＝ 180万円'));
set('quizone');
add('ミニ問題 １','資産と費用','今年の費用を表す科目はどちら？',
 strip('ask',pic('electronic')+'予約管理ソフト　30万円・５年使用')+
 opt('ask','A','ソフトウェア','answer*','資産　24万円')+
 opt('ask','B','ソフトウェア償却','answer','正解　６万円')+
 note('answer*','資産のうち今年使った分を、費用に移す。'),'quiz');
set('shares');
add('株式を買う会社の帳簿','２級の先取り','有価証券　<small>ゆうかしょうけん</small>',
 flow(unit('intro','shop','新しい株式を発行','パン屋'),op('side','→'),unit('side','pen','株式を取得','買い手の会社'),op('side*','／'),unit('side*','bank','有価証券の例','株式・国債'))+
 strip('purpose','短期の売買で利益を得る目的　'+u('purpose@ヒトカブ','１株１万円 × 10株'))+
 je('entry','買い手の仕訳　<span>手数料は考慮しない</span>',[['entry@ヒダリ','売買目的有価証券','10万円']],[['entry*','普通預金','10万円']],true)+
 note('why','同じ株式でも、持つ目的で科目が変わる'));
set('offer');
add('株式を発行するパン屋の帳簿','２級の先取り','株式申込証拠金　<small>かぶしき もうしこみ しょうこきん</small>',
 flow(unit('turn','person','先ほどの会社','10株'),op('turn*','＋'),unit('turn*','person','ほかの申込者','90株'),op('sum','→'),unit('sum','shop','１株１万円 × 100株','100万円'))+
 strip('name','申込締切後　'+u('name*','<mark>出資予定のお金</mark>')+'　→　払込期日はまだ先')+
 je('book','全員に割り当て　<span>受け取ったお金を銀行の別段預金へ</span>',[['book','別段預金','100万円']],[['book*','株式申込証拠金','100万円']],true));
set('capital');
add('払込期日のパン屋の帳簿','２級の先取り','資本準備金　<small>しほんじゅんびきん</small>',
 je('paid','① 預金の移動　<span>同じ100万円を移す</span>',[['same','当座預金','100万円']],[['same@ミギ','別段預金','100万円']],true)+
 je('split','② 出資の内訳　<span>この例では半分ずつ</span>',[['book','株式申込証拠金','100万円']],[['book*','資本金','50万円'],['book@シホンジュンビキン','資本準備金','50万円']],true)+
 note('meaning','資本金と資本準備金は、どちらも純資産'));
set('resquiz');
add('ミニ問題 ２','資産と純資産','資本準備金50万円は、別の預金口座にある？',
 strip('ask',pic('bank')+'出資を受けたパン屋の帳簿')+
 opt('ask','A','別の口座に取り分けてある','answer','')+
 opt('ask','B','出資の内訳を示している','answer','正解')+
 note('answer*','お金の置き場所は当座預金。資本準備金は純資産。'),'quiz');
set('loss');
add('売掛金の回収を見積もる','３級の復習','お客さんから、全額を回収できる？',
 flow(unit('sell','shop','掛けで販売','パン屋'),op('sell','→'),unit('sell*','bread','未回収の代金','売掛金 20万円'),op('risk','→'),unit('risk','person','回収できなくなること','貸倒れ','かしだおれ'))+
 strip('expect','売掛金 20万円 × 実績率 ２％'+u('expect*','＝ <mark>4,000円</mark>'),'box big')+
 strip('name','回収できない見込み額を記録　→　貸倒引当金')+
 note('name','かしだおれ ひきあてきん'));
set('topup');
add('決算のミニ問題','３級の復習','貸倒引当金は、いくら追加する？',
 strip('before','すでに残っている金額　1,000円')+
 strip('ask','決算で必要な残高　4,000円','box big')+
 box('ask','topbar',box('before','','すでにある分<strong>1,000円</strong>')+box('add','','今回の追加分<strong>3,000円</strong>','grow-x'))+
 strip('add*','差額補充法　必要な残高まで、不足分を追加')+
 note('word','繰入（くりいれ）　今回、新たに加えること'));
set('allow');
add('決算の仕訳','３級の復習','貸倒引当金繰入　<small>かしだおれ ひきあてきん くりいれ</small>',
 je('left','追加する3,000円の仕訳',[['left','貸倒引当金繰入','3,000円']],[['right','貸倒引当金','3,000円']])+
 strip('where','貸倒引当金の残高　1,000円 ＋ 3,000円 ＝ 4,000円')+
 strip('where*','売掛金 200,000円 − 4,000円 ＝ <mark>196,000円</mark>','box')+
 note('no','回収見込み額の調整なので、預金は動かない'));
set('recap');
add('３つの読み分け方','おさらい','似た名前は、何が違う？',
 ledger('one*','償却','ソフトウェア<small>使い続ける資産</small>','ソフトウェア償却<small>今年の費用</small>')+
 ledger('two','株式','買った会社<small>有価証券は資産</small>','発行した会社<small>資本金・資本準備金は純資産</small>')+
 ledger('three','繰入','今回の繰入額<small>3,000円</small>','引当金の残高<small>4,000円</small>'));
set('old');
add('旧教材を読むために','補足','不渡手形　<small>ふわたりてがた</small>',
 punch('scope*','日商簿記　2027年度から紙の手形の項目を削除')+
 flow(unit('bill','person','取引先が振り出す','約束手形'),op('bill','→'),unit('bill','pen','パン屋が受け取る','受取手形 ５万円'),op('bill*','→'),unit('bill*','calendar','支払期日','<em>入金なし</em>'))+
 strip('name','資金不足で支払われなかった　→　<mark>不渡り</mark>')+
 note('name*','それでも、支払いを求める権利は残る'));
set('reclass');
add('旧教材を読むために','補足','期日に入金がなかったら、もう損失？',
 note('move','振出人に支払いを求める　／　立替費用なし')+
 je('move*','パン屋の仕訳',[['move*','不渡手形','５万円']],[['move@ミギ','受取手形','５万円']])+
 strip('why','<mark>不渡手形</mark>　相手に支払いを求める権利（資産）')+
 punch('loss','期日に入金なし　≠　回収できないことが確定'));
set('end');
const terms=[['reason','のれん'],['oven','償却'],['soft','ソフトウェア'],['shares','有価証券'],['offer','株式申込証拠金'],['capital','資本準備金'],['topup','繰入'],['old','不渡手形（補足）']];
function stamp(s){const t=Math.round(records[s].start);return Math.floor(t/60)+':'+number(t%60)}
add('第２回 補講','索引','もう一度見たい言葉は？',
 '<div class="index">'+terms.map(([id,w])=>'<div><span>'+stamp(id)+'</span>'+w+'</div>').join('')+'</div>'+
 teacher()+'<div class="credit">'+TIMING.speakers.N.credit+'</div>','closing');
