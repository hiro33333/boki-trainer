// 入門の読み物。学習の再開位置や解答履歴には触れない。
const SidesGuide = (() => {
  // お金の単位は万円。レッスンの小さな金額の例とは別に、店舗を買う例を使う。
  const owner = 1200, loan = 800, land = 800, building = 900, oven = 100, repayment = 100;
  const total = owner + loan, paid = land + building + oven, cash = total - paid;
  const num = n => n.toLocaleString('ja-JP');
  const money = n => `${num(n)}万円`;

  function link() {
    return `<button type="button" class="sg-link" data-act="sidesGuide" aria-haspopup="dialog"><span>図解</span>借方・貸方のしくみと歴史<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>`;
  }

  // ボタンと説明を同じ順で組にする。選択を変えてもボタンの位置とフォーカスを保つ。
  function compare(label, choices, selected=0) {
    return `<div class="sg-compare">
      <div class="sg-options" role="group" aria-label="${label}">
        ${choices.map(([title],i)=>`<button type="button" data-option="${i}" aria-pressed="${i===selected}">${title}</button>`).join('')}
      </div>
      <div class="sg-examples" aria-live="polite" aria-atomic="true">
        ${choices.map(([,content],i)=>`<div ${i===selected?'':'hidden'}>${content}</div>`).join('')}
      </div>
    </div>`;
  }
  const bank = `<svg viewBox="0 0 148 96" aria-hidden="true" fill="none">
    <ellipse cx="74" cy="85" rx="65" ry="6" fill="#cbdbe7"/>
    <g stroke="#294e61" stroke-width="2" stroke-linejoin="round">
      <path d="M24 34h100v46H24z" fill="#9dbfd3"/>
      <path d="M63 51h22v29H63z" fill="#40768c"/>
      <path d="M74 51v29M67 66h2m10 0h2" stroke="#fff"/>
      <path d="M26 34h10v41H26zM44 34h10v41H44zM94 34h10v41H94zM112 34h10v41h-10z" fill="#fffdf4"/>
      <path d="M20 75h108v5H20zM15 80h118v5H15zM18 30h112v7H18z" fill="#f0f5fa"/>
      <path d="M12 30 74 5l62 25z" fill="#6097ae"/>
      <circle cx="74" cy="21" r="9" fill="#ffcd6b"/>
      <path d="m70 16 4 5 4-5m-4 5v6m-5-6h10m-10 3h10" stroke-width="1.4"/>
    </g></svg>`;

  function record(shop) {
    const other = shop ? '銀行' : 'パン屋';
    const side = shop ? '貸方' : '借方';
    const reason = shop ? 'パン屋は、銀行にお金を返す義務を記録します。'
      : '銀行は、パン屋からお金を返してもらう権利を記録します。';
    const amount = `<td class="sg-mark"><b>${money(loan)}</b></td>`;
    const blank = '<td>―</td>';
    return `<table class="sg-record">
      <caption>${shop?'パン屋':'銀行'}がつける帳簿のうち、${other}についての記録</caption>
      <thead><tr><th scope="col">借方（左）</th><th scope="col">貸方（右）</th></tr></thead>
      <tbody><tr>${shop ? blank+amount : amount+blank}</tr></tbody>
    </table>
    <p class="sg-note"><strong>${other}は${shop?'貸し手':'借り手'}なので、${side}に記入します。</strong>${reason}</p>`;
  }

  function history() {
    return `<h3>借りたのに、なぜ「貸方」？</h3>
      <p>帳簿の左を<strong>借方（かりかた）</strong>、右を<strong>貸方（かしかた）</strong>と呼びます。名前の由来を知る手がかりは、昔の商人が<strong>取引相手ごとに</strong>貸し借りを記録していたことです。</p>
      <figure class="sg-flow">
        <figcaption>銀行がパン屋にお金を貸しました</figcaption>
        <div>${bank}<b>銀行</b><small>貸し手</small></div>
        <div class="sg-arrow">${money(loan)}<svg viewBox="0 0 120 22" preserveAspectRatio="none" aria-hidden="true"><path d="M1 9H99V1l20 10-20 10v-8H1Z" fill="currentColor"/></svg></div>
        <div><img src="shop.svg" width="148" height="96" alt=""><b>パン屋</b><small>借り手</small></div>
      </figure>
      <p>昔の商人のように、<strong>相手が借り手なら左、貸し手なら右</strong>に記入します。下のボタンで帳簿を切り替えて、取引相手の欄を見比べましょう。</p>
      ${compare('誰の帳簿を見る？',[['パン屋の帳簿',record(true)],['銀行の帳簿',record(false)]])}
      <h3>どうして今もこの名前を使うの？</h3>
      <p>商人は「誰からいくら受け取るか」「誰にいくら返すか」を相手の名前ごとに記録しました。このように人の名前をつけた記録の欄を「人名勘定」といいます。</p>
      <p>やがて、現金や商品の増減も同じように左右に分けて記録するようになりました。記録する対象が広がっても、左右の呼び名は残りました。</p>
      <ol class="sg-time">
        <li><b>1494年　イタリアで本に</b>ルカ・パチョーリが数学書『スムマ』で、ヴェネツィアの商人がすでに使っていた複式簿記を紹介しました。複式簿記とは、一つの取引を二つの面から記録する方法です。</li>
        <li><b>1873〜1874年　日本にも広まる</b>福澤諭吉がアメリカの簿記の教科書を翻訳しました。『帳合之法（ちょうあいのほう）』の単式簿記編が1873年に、複式簿記編が翌年に刊行されました。</li>
        <li><b>現在　帳簿の左右を指す言葉に</b>パンを現金で売るときにも借方と貸方を使います。お金の貸し借りがなくても、現金が増え、売上が発生するからです。</li>
      </ol>
      <p class="sg-refs">参考資料　<a href="https://mba.kobe-u.ac.jp/business_keyword/7986/" target="_blank" rel="noopener noreferrer">神戸大学「借方」と「貸方」</a>　<a href="https://libguides.lib.keio.ac.jp/mit_annual_exhibition/24" target="_blank" rel="noopener noreferrer">慶應義塾図書館の展示</a>　<a href="https://www.keio.ac.jp/ja/about/public-relations/stainedglass-1995-2010/253/" target="_blank" rel="noopener noreferrer">福澤諭吉と簿記の翻訳</a></p>`;
  }

  function column(title, description, rows) {
    const sum = rows.reduce((n,[,v])=>n+v,0);
    return `<div class="sg-column">
      <div class="sg-col-title"><b>${title}</b>${description}</div>
      <div class="sg-bar" aria-hidden="true">${rows.filter(([,v])=>v>0).map(([,v,c])=>`<i class="${c}" style="flex:${v}"></i>`).join('')}</div>
      <dl>${rows.map(([name,v,c])=>`<div><dt><i class="${v?c:''}"></i>${name}</dt><dd>${v?money(v):'0円'}</dd></div>`).join('')}</dl>
      <div class="sg-sum">合計 <b>${money(sum)}</b></div>
    </div>`;
  }
  function balance(bought) {
    const assets = [['土地',bought?land:0,'sg-land'],['建物',bought?building:0,'sg-building'],
      ['備品（オーブン）',bought?oven:0,'sg-oven'],['現金',bought?cash:total,'sg-cash']];
    const sources = [['負債（借入金）',loan,'sg-loan'],['純資産（店主の元手）',owner,'sg-owner']];
    return `<figure class="sg-balance">
      <figcaption>貸借対照表　${bought?'買った直後':'資金を用意した直後'}</figcaption>
      ${column('借方（左）','資産の内訳',assets)}
      ${column('貸方（右）','負債と純資産の内訳',sources)}
    </figure>
    <p class="sg-note">${bought
      ? `<strong>現金のうち${money(paid)}が、土地・建物・備品に変わりました。</strong>手元に残った現金は${money(total)} − ${money(paid)} ＝ ${money(cash)}。借入金も店主の元手も変わらないので、右側は購入前と同じです。`
      : `<strong>今は全額が現金です。</strong>銀行からの借入金${money(loan)}と店主の元手${money(owner)}を合わせると、左の現金と同じ${money(total)}になります。`}</p>`;
  }
  function funds() {
    return `<h3>パン屋の開店資金はどこへ？</h3>
      <p>店主が${money(owner)}を出し、銀行から${money(loan)}を借りました。こうして用意した<strong>${money(total)}</strong>のうち、${money(paid)}で土地・建物・オーブンを買いました。</p>
      <p>ある時点でお店が持つ財産と、その資金をどう用意したかを表すのが<strong>貸借対照表（たいしゃくたいしょうひょう）</strong>です。購入の前後を比べましょう。</p>
      ${compare('土地・建物・オーブンを買う前と後',[['購入前',balance(false)],['購入後',balance(true)]],1)}
      <h3>同じ${money(total)}を二つの面から見る</h3>
      <dl class="sg-terms">
        <dt>左　資金の使い道（運用）</dt><dd>今、何を持っているかを示します。土地、建物、備品、手元に残した現金はどれも<strong>資産</strong>です。</dd>
        <dt>右　資金の出どころ（調達）</dt><dd>銀行に返す義務は<strong>負債</strong>です。資産から負債を引いた残りが<strong>純資産</strong>です。この例では店主の元手に当たります。</dd>
      </dl>
      <p class="sg-note"><strong>資産 ＝ 負債 ＋ 純資産</strong>左右は同じお金を別の面から表すので、両方の合計はいつも一致します。</p>
      <p class="sg-refs">参考資料　<a href="https://www.chusho.meti.go.jp/zaimu/kaikei/tools/2008/download/h19kaikei_all.pdf#page=8" target="_blank" rel="noopener noreferrer">中小企業庁「貸借対照表」って、何ですか？（PDF）</a></p>`;
  }

  function entry(title,amount,left,right,note) {
    const cell = ([name,why])=>`<td><b>${name}</b>${money(amount)}<small>${why}</small></td>`;
    return `<table class="sg-record">
      <caption>${title}</caption>
      <thead><tr><th scope="col">借方（左）</th><th scope="col">貸方（右）</th></tr></thead>
      <tbody><tr>${cell(left)}${cell(right)}</tr></tbody>
    </table><p class="sg-note">${note}</p>`;
  }
  function journal() {
    return `<h3>同じ「借入金」が左にも右にも？</h3>
      <p>貸借対照表には<strong>その時点の残高</strong>を載せます。一方、一つの取引で<strong>何がいくら変わったか</strong>を左右に分けて記録するのが仕訳（しわけ）です。</p>
      <p>パン屋の仕訳を、取引ごとに見てみましょう。</p>
      ${compare('パン屋が記録する取引',[
        ['借りる', entry(`銀行から現金${money(loan)}を借りた`,loan,['現金','資産が増えた'],['借入金','負債が増えた'],
          `<strong>借入金が増えたので貸方です。</strong>パン屋は現金を受け取り、同じ額を銀行に返す義務を負います。`)],
        ['買う', entry(`オーブンを現金${money(oven)}で買った`,oven,['備品','資産が増えた'],['現金','資産が減った'],
          '<strong>どちらも資産です。</strong>増えた備品を左に、減った現金を右に書きます。右に書いた現金も資産のままです。')],
        ['返す', entry(`借りた${money(loan)}のうち${money(repayment)}を現金で返した`,repayment,['借入金','負債が減った'],['現金','資産が減った'],
          `<strong>借入金が減ったので借方です。</strong>利息は考えません。仕訳に書くのは今回返した${money(repayment)}。まだ返していない残高は${money(loan)} − ${money(repayment)} ＝ ${money(loan-repayment)}です。`)]
      ])}
      <h3>仕訳の左右を決める早見表</h3>
      <p>まず、現金や借入金などの科目を下の五つに分類します。次に、その科目の金額が増えたか、減ったかを見ます。</p>
      <table class="sg-rule">
        <thead><tr><th scope="col">分類と例</th><th scope="col">借方（左）</th><th scope="col">貸方（右）</th></tr></thead>
        <tbody>${[['資産','現金・備品','増加','減少'],['負債','借入金','減少','増加'],['純資産','資本金','減少','増加'],['収益','売上','減少','発生'],['費用','仕入・給料','発生','減少']].map(([name,example,left,right])=>
          `<tr><th scope="row">${name}<small>${example}</small></th><td>${left}</td><td>${right}</td></tr>`).join('')}</tbody>
      </table>
      <h3>費用も左に書くのはなぜ？</h3>
      <p>利益は「収益 − 費用」で求めます。利益はお店の純資産を増やします。利益を増やす売上が発生したら、純資産が増える側（右）に書きます。利益を減らす仕入や給料が発生したら、反対側（左）に書きます。</p>
      <p class="sg-note"><strong>費用は資産に含めません。</strong>今月分の給料を来月払う場合でも、今月の費用として左に書きます。お金が動く時期だけでは、左右は決まりません。</p>`;
  }

  const pages = [['由来と歴史',history],['貸借対照表',funds],['仕訳の左右',journal]];
  function open() {
    const dialog = document.createElement('dialog');
    dialog.className='sg-dialog';
    dialog.setAttribute('aria-labelledby','sg-title');
    dialog.innerHTML=`<header><h2 id="sg-title">借方・貸方のしくみと歴史</h2>
        <button type="button" data-close autofocus aria-label="図解を閉じる">×</button></header>
      <div class="sg-pages" role="group" aria-label="図解の目次">
        ${pages.map(([name],i)=>`<button type="button" data-page="${i}">${name}</button>`).join('')}
      </div>
      <article></article>`;
    const article=dialog.querySelector('article');
    function show(index) {
      dialog.querySelectorAll('.sg-pages button').forEach((button,i)=>button.setAttribute('aria-pressed',String(index===i)));
      article.innerHTML=pages[index][1]()+`<footer>
        ${index>0 ? `<button type="button" class="btn ghost" data-page="${index-1}">← 前へ</button>`:''}
        ${index+1<pages.length ? `<button type="button" class="btn" data-page="${index+1}">${pages[index+1][0]}へ →</button>`
          : '<button type="button" class="btn" data-close>図解を閉じる</button>'}
      </footer>`;
      article.scrollTop=0;
      const title=article.querySelector('h3');
      title.tabIndex=-1;
      if(dialog.open) title.focus({preventScroll:true});
    }
    show(0);
    // 図解のリンクや見出しで Enter を押しても、背後のレッスンを進めない。
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-close')) dialog.close();
      else if(b.hasAttribute('data-page'))show(Number(b.dataset.page));
      else if(b.hasAttribute('data-option')){
        const box=b.closest('.sg-compare');
        box.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button===b)));
        box.querySelectorAll('.sg-examples > div').forEach((div,i)=>{div.hidden=i!==Number(b.dataset.option)});
      }
    });
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.appendChild(dialog);
    dialog.showModal();
  }
  return {link,open};
})();
