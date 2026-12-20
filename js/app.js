(() => {
  'use strict';

  // 記録の保存先は旧版と分け、画面の集計だけを共有する。
  const KEYS = { stats: 'stats', history: 'history', grade: 'grade', lessons: 'lessons', resume: 'resume' };
  function storageWarning() {
    const el = document.getElementById('sync-note');
    if (el) el.textContent = 'このブラウザでは記録を保存できません。ページを閉じると今回の進み具合が消えます。';
  }
  const local = {
    get(k, fallback) {
      try { return JSON.parse(localStorage.getItem('study.v2.' + k)) ?? fallback; }
      catch { storageWarning(); return fallback; }
    },
    set(k, v) {
      try { localStorage.setItem('study.v2.' + k, JSON.stringify(v)); }
      catch { storageWarning(); }
    },
  };
  const data = { stats: local.get(KEYS.stats, {}), history: local.get(KEYS.history, []) };
  const progress = createProgressView(false, data);
  function saveLocal() {
    progress.refresh();
    local.set(KEYS.stats, data.stats);
    local.set(KEYS.history, data.history);
  }

  // ---------- ユーティリティ ----------
  const $app = document.getElementById('app');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl = (s) => esc(s).replace(/\n/g, '<br>');
  const fmt = (n) => Number(n).toLocaleString('ja-JP');
  const parseNum = (s) => {
    const t = String(s == null ? '' : s).replace(/[,，¥￥円\s]/g, '').replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
    if (!/^\d+(?:\.\d+)?$/.test(t) || !Number.isFinite(Number(t))) return null;
    return Number(t);
  };
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const catsOf = (g) => CATEGORIES[g];
  const catName = (g, id) => (catsOf(g).find((c) => c.id === id) || {}).name || id;
  const typeLabel = { journal: '仕訳', choice: '選択', number: '計算', sheet: '総合' };

  // ---------- 状態 ----------
  let state = { grade: local.get(KEYS.grade, 3), view: 'home' };
  let session = null; // 練習・テスト中のデータ
  let timerId = null;
  const choiceCache = {}; // 仕訳問題の勘定科目選択肢（問題ごとに固定）

  function go(view, extra) {
    if (timerId && view !== 'test') { clearInterval(timerId); timerId = null; }
    state = Object.assign({}, state, { view }, extra || {});
    render();
    window.scrollTo(0, 0);
  }

  // ---------- 成績データ ----------
  // 問題ごとの記録：a＝解答回数、c＝正解回数（間違えた回数は a−c）、last＝直近の正誤、h＝直近の正誤の並び（'1'正解／'0'間違い、古い→新しい）
  const RECENT = 5;        // 苦手の判定に使う直近の解答数
  const WEAK_RATE = 0.4;   // 直近の解答のうち、この割合以上を間違えていれば苦手
  const recentOf = (st) => (st ? (st.h || (st.last ? '1' : '0')) : ''); // h のない古い記録は直近1回だけで判断
  const missCount = (st) => recentOf(st).split('').filter((x) => x === '0').length;
  const missRate = (st) => { const h = recentOf(st); return h ? missCount(st) / h.length : 0; };
  const isWeak = (st) => !!st && (st.last === false || missRate(st) >= WEAK_RATE);
  function recordResult(q, ok, ans, guided = false) {
    data.stats[q.id] = {
      ...progress.record(q.id, ok),
      sheet: q.type==='sheet' ? { ...sheetScore(q,ans), guided } : undefined,
      advice: ok ? '' : guided && check(q,ans) ? '全欄一致。次はヒントなしで解きましょう。' : diagnosis(q,ans),
    };
    saveLocal();
  }
  const wrongList = (g) => QUESTIONS.filter((q) => q.grade === g && progress.stats[q.id] && progress.stats[q.id].last === false);
  const weakList = (g) => QUESTIONS.filter((q) => q.grade === g && isWeak(progress.stats[q.id]));
  function gradeSummary(g) {
    const stats = progress.stats;
    const qs = QUESTIONS.filter((q) => q.grade === g);
    let a = 0, c = 0, done = 0, mastered = 0;
    qs.forEach((q) => { const s = stats[q.id]; if (s) { a += s.a; c += s.c; done++; if (s.last) mastered++; } });
    return { total: qs.length, done, mastered, rate: a ? Math.round((c / a) * 100) : null, wrong: wrongList(g).length, weak: weakList(g).length };
  }
  function catSummary(g, cat) {
    const stats = progress.stats;
    const qs = QUESTIONS.filter((q) => q.grade === g && q.cat === cat);
    let mastered = 0, a = 0, c = 0, fresh = 0;
    qs.forEach((q) => { const s = stats[q.id]; if (s) { a += s.a; c += s.c; if (s.last) mastered++; } else fresh++; });
    return { total: qs.length, mastered, fresh, wrong: qs.length - mastered - fresh, rate: a ? Math.round((c / a) * 100) : null };
  }
  // ゲージ：青＝直近の解答が正解、ピンク＝直近の解答が不正解、灰色＝未回答
  function gaugeHtml(ok, ng, total, cls) {
    const w = (n) => (total ? (n / total) * 100 : 0);
    return `<div class="progress gauge ${cls || ''}" title="正解 ${ok}問・間違い ${ng}問・未回答 ${total - ok - ng}問"><div style="width:${w(ok)}%"></div><div class="ng" style="width:${w(ng)}%"></div></div>`;
  }
  const gaugeLegend = '<p class="gauge-legend"><span class="lg-ok"></span>正解<span class="lg-ng"></span>間違い<span class="lg-no"></span>未回答<small>（それぞれ直近の解答）</small></p>';

  // ---------- 出題の選び方（問題数・未回答を優先） ----------
  const PR_KEY = 'boki.practiceOpts';
  const prOpts = Object.assign({ n: 10, order: 'rand' }, local.get(PR_KEY, {}));
  // order: 'rand' = ランダム / 'new' = まだ解いていない問題を先に / 'weak' = 未回答と苦手（間違えた問題）を先に
  //        'worst' = 間違いの割合が多い順（苦手を復習）。足りない分は残りの問題からランダム
  function pickQuestions(list, n, order) {
    const first = (f) => shuffle(list.filter(f)).concat(shuffle(list.filter((q) => !f(q))));
    let out;
    if (order === 'new') out = first((q) => !progress.stats[q.id]);
    else if (order === 'weak') out = first((q) => !progress.stats[q.id] || isWeak(progress.stats[q.id]));
    else if (order === 'worst') {
      const st = (q) => progress.stats[q.id];
      out = shuffle(list).sort((x, y) => (missRate(st(y)) - missRate(st(x))) || ((st(y).a - st(y).c) - (st(x).a - st(x).c)));
    } else out = shuffle(list);
    return n ? out.slice(0, n) : out;
  }
  const PR_COUNTS = [5, 10, 20, 0]; // 0 = 全問
  function practiceOptsHtml() {
    const seg = (name, items, cur) => `<div class="seg compact">${items.map(([v, label]) =>
      `<label><input type="radio" name="${name}" value="${v}" ${String(cur) === String(v) ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div>`;
    return `<div class="card pr-opts">
      <div class="pr-row"><span class="pr-label">問題数</span>${seg('pn', PR_COUNTS.map((n) => [n, n ? `${n}問` : '全問']), prOpts.n)}</div>
      <div class="pr-row"><span class="pr-label">出題</span>${seg('po', [['rand', 'ランダム'], ['new', '未回答を優先'], ['weak', '未回答・間違いを優先']], prOpts.order)}</div>
      <p class="muted small">「未回答を優先」は、まだ解いていない問題から先に出します。「未回答・間違いを優先」は、まだ解いていない問題と、間違えた問題（苦手を復習の対象）を先に出します。足りない分はほかの問題から出します。</p>
    </div>`;
  }

  // ---------- 採点 ----------
  function sumSide(lines) {
    const m = {};
    lines.forEach(([acc, amt]) => { if (!acc) return; m[acc] = (m[acc] || 0) + (amt || 0); });
    Object.keys(m).forEach((k) => { if (m[k] === 0) delete m[k]; });
    return m;
  }
  function sameMap(a, b) {
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => b[k] === a[k]);
  }

  // 科目のない0円の行は、未使用の行として採点・解答数・見直しから除く。
  function unusedJournalLine({a,m}) {
    return !a && (String(m ?? '').trim() === '' || parseNum(m) === 0);
  }
  function journalError(ans) {
    for (const [side,label] of [['d','借方'],['c','貸方']]) {
      const accs=new Set();
      for (const [i,line] of ans[side].entries()) {
        if (unusedJournalLine(line)) continue;
        if (!line.a) return `${label}の${i+1}行目に金額があります。科目を選んでください。`;
        if (!(parseNum(line.m)>0 && Number.isSafeInteger(parseNum(line.m)))) return `${label}の「${line.a}」に1円以上の整数を入力してください。`;
        if (accs.has(line.a)) return `${label}の「${line.a}」が重複しています。金額を合計して1行にまとめてください。`;
        accs.add(line.a);
      }
    }
    return '';
  }
  function diagnosis(q,ans) {
    if (isBlank(q,ans)) return '今回は未解答です。下の解説を読んで、次は自分で試してみましょう。';
    if (q.type==='sheet') {
      const missed=sheetScore(q,ans).missed;
      return `見直す項目　${missed.slice(0,3).join('、')}${missed.length>3?' ほか':''}`;
    }
    if (q.type!=='journal') return q.type==='number' ? '計算に使った数字と単位を、下の手順と照らし合わせましょう。' : '選んだ答えと正解の違いを、解説で確認しましょう。';
    const err=journalError(ans);
    if (err) return err;
    for (const [side,label,expected,opp] of [['d','借方',q.debit,q.credit],['c','貸方',q.credit,q.debit]]) {
      for (const {a,m} of ans[side]) {
        if (!a) continue;
        const line=expected.find(([k])=>k===a);
        if (!line && opp.some(([k])=>k===a)) return `「${a}」の左右が逆です。この取引で${a}がどう変わるかを確認しましょう。`;
        if (!line) return `${label}の「${a}」を見直しましょう。取引の内容に合う科目を下の仕訳で確認できます。`;
        if (line[1]!==parseNum(m)) return `${label}の「${a}」は合っています。金額を確認しましょう。`;
      }
    }
    return '必要な科目が足りません。左右の金額の合計と、取引で変化したものを確認しましょう。';
  }

  function check(q, ans) {
    if (ans == null) return false;
    if (q.type === 'journal') {
      if (journalError(ans)) return false;
      const d = sumSide(ans.d.map((l) => [l.a, parseNum(l.m)]));
      const c = sumSide(ans.c.map((l) => [l.a, parseNum(l.m)]));
      return sameMap(d, sumSide(q.debit)) && sameMap(c, sumSide(q.credit));
    }
    if (q.type === 'choice') return ans === q.answer;
    if (q.type === 'number') return parseNum(ans) === q.answer;
    if (q.type === 'sheet') { const r = sheetScore(q, ans); return r.ok === r.n; }
    return false;
  }
  function isBlank(q, ans) {
    if (ans == null) return true;
    if (q.type === 'journal') return ans.d.concat(ans.c).every(unusedJournalLine);
    if (q.type === 'number') return String(ans).trim() === '';
    if (q.type === 'sheet') return !ans.some((v) => String(v || '').trim() !== '');
    return false;
  }

  // ---------- 総合問題（表に書き込む：財務諸表・勘定記入など） ----------
  // q.sections の各セル：文字列・数値＝表示だけ / { a: 数値 }＝金額の入力欄 / { s: '科目', opts: [...] }＝選択欄

  // 残高試算表で金額を書かない側は、空のままでも得点を与えない。
  // 金額と記入する側が両方合った行を1箇所とする。
  function sheetCellOk(c,v) {
    if ('s' in c) return v === c.s;
    if (c.a === 0) return String(v ?? '').trim() === '' || parseNum(v) === 0;
    return parseNum(v) === c.a;
  }
  function sheetScore(q,ans) {
    let n=0, ok=0, i=0;
    const missed=[];
    for (const sec of q.sections) for (const row of sec.rows) {
      const fields=row.filter(c=>c && typeof c==='object');
      if (!fields.length) continue;
      const flags=fields.map(c=>sheetCellOk(c,ans?.[i++]));
      const paired=fields.some(c=>c.a===0);
      n+=paired?1:fields.length;
      ok+=paired?Number(flags.every(Boolean)):flags.filter(Boolean).length;
      if (flags.includes(false)) {
        const label = row.find(v=>typeof v==='string' && v);
        missed.push(sec.title+(label?'・'+label:''));
      }
    }
    return {ok,n,missed:[...new Set(missed)]};
  }

  // 問題の資料（残高試算表など）と決算整理事項
  function sheetGivenHtml(q) {
    // 決算の中央の資料だけを折りたたむ。横の道具パネルは独立して開閉する。
    const fold = q.cat === 'final3' && (state.view === 'practice' || state.view === 'test');
    return givenTablesHtml(q, fold) + notesBoxHtml(q, fold);
  }
  function sourceBlock(cls, title, body, foldKey) {
    if (!foldKey) return `<div class="${cls}"><h4>${esc(title)}</h4>${body}</div>`;
    const open = !session.foldedSources?.has(foldKey);
    return `<details class="${cls} source-fold" data-source="${esc(foldKey)}" ${open ? 'open' : ''}>
      <summary><h4>${esc(title)}</h4></summary>${body}
    </details>`;
  }
  function givenTablesHtml(q, fold = false) {
    const tbl = (g, i) => sourceBlock('sheet-sec', g.title, `<table class="sheet given">
        <thead><tr>${g.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${g.rows.map((r) => `<tr>${r.map((c) => (typeof c === 'number' ? `<td class="num">${fmt(c)}</td>` : `<td>${esc(c || '')}</td>`)).join('')}</tr>`).join('')}</tbody>
      </table>`, fold && `${q.uid}-given-${i}`);
    return (q.given || []).map(tbl).join('');
  }
  function notesBoxHtml(q, fold = false) {
    if (!q.notes?.length) return '';
    const list = q.notes.map((n,i) => `<li value="${i+1}">${esc(n)}</li>`).join('');
    return sourceBlock('sheet-notes', q.notesTitle || '決算整理事項', `<ol>${list}</ol>`, fold && `${q.uid}-notes`);
  }
  // 解答欄。mode: 'input'（入力）/ 'result'（採点結果）
  function sheetHtml(q, ans, mode) {
    let i = 0;
    const cell = (c, label) => {
      if (c == null || c === '') return '<td></td>';
      if (typeof c === 'number') return `<td class="num">${fmt(c)}</td>`;
      if (typeof c === 'string') return `<td>${esc(c)}</td>`;
      const k = i++, v = ans ? ans[k] : '';
      if (mode === 'result') {
        const ok = sheetCellOk(c, v);
        if (c.a===0 && ok) return '<td class="num"></td>';
        const shown = 'a' in c ? (parseNum(v)!=null ? fmt(parseNum(v)) : (v || '')) : (v || '');
        const right = 'a' in c ? (c.a ? fmt(c.a) : '（空欄）') : c.s;
        return `<td class="${'a' in c ? 'num ' : ''}${ok ? 'c-ok' : 'c-ng'}">${ok ? `${esc(shown || '')}<span class="c-mark">◯</span>`
          : `<span class="c-user">${esc(shown || '未記入')}</span><span class="c-right">${esc(right)}</span>`}</td>`;
      }
      if ('a' in c) return `<td class="num"><input class="amt" data-cell="${k}" inputmode="numeric" autocomplete="off" aria-label="${esc(label)}" value="${esc(v || '')}"></td>`;
      return `<td><select class="acc" data-cell="${k}" aria-label="${esc(label)}"><option value="">（選択）</option>${c.opts.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></td>`;
    };
    return `<div class="sheet-grid">${q.sections.map((sec,si) => `<div class="sheet-sec ${sec.wide ? 'wide' : ''}"><h4>${esc(sec.title)}</h4>
        <table class="sheet ${mode}"><thead><tr>${sec.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${sec.rows.map((r,ri) => `<tr data-row="${si}-${ri}" class="${r.total ? 'total' : ''}">${r.map((c,j)=>cell(c,[sec.title,r.find(x=>typeof x==='string' && x),sec.cols[j]].join(' '))).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}</div>`;
  }

  // ---------- 入力欄 ----------
  function accountChoices(q) {
    const key = q.uid || q.id;
    if (choiceCache[key]) return choiceCache[key];
    const correct = [...new Set(q.debit.concat(q.credit).map((l) => l[0]))];
    const set = new Set(correct.concat(q.dx || []));
    const pool = COST_CATEGORIES.includes(q.cat) ? ACCOUNTS_COST : (q.grade === 2 ? ACCOUNTS_2 : ACCOUNTS_3);
    if (q.cat==='intro') return ['現金','普通預金','売掛金','買掛金','売上','仕入','支払家賃'];
    const target = Math.max(8, set.size + 2);
    for (const a of shuffle(pool)) { if (set.size >= target) break; set.add(a); }
    const rank = (a) => { const i = ACCOUNT_ORDER.indexOf(a); return i < 0 ? Infinity : i; };
    choiceCache[key] = [...set].sort((a, b) => (rank(a) - rank(b)) || a.localeCompare(b, 'ja'));
    return choiceCache[key];
  }

  function inputHtml(q, ans, locked) {
    const dis = locked ? 'disabled' : '';
    if (q.type === 'sheet') return locked ? '' : sheetHtml(q, ans, 'input'); // 解答後は採点結果の表だけを出す
    if (q.type === 'journal') {
      const opts = accountChoices(q);
      // スマホは借方・貸方を縦に並べるので初期行数を減らす（足りなければ「＋」で追加）
      const n = q.cat==='intro' ? 1 : window.matchMedia('(max-width: 640px)').matches ? 2 : 4;
      const a = ans || { d: [], c: [] };
      const line = (l,label,i) => `<div class="je-line">
          <select class="acc" aria-label="${label}${i+1}行目の勘定科目" ${dis}><option value="">（選択）</option>${opts.map((o) => `<option ${o === l.a ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
          <input class="amt" aria-label="${label}${i+1}行目の金額" inputmode="numeric" autocomplete="off" placeholder="0" value="${esc(l.m || '')}" ${dis}>
        </div>`;
      const side = (key, label) => {
        const lines = a[key].slice();
        while (lines.length < n) lines.push({ a: '', m: '' });
        return `<div class="je-side je-${key}" data-side="${key}">
            <div class="je-head"><span>${label}（${key==='d'?'左':'右'}）科目</span><span>金額</span></div>
            <div class="je-lines">${lines.map((l,i)=>line(l,label,i)).join('')}</div>
            <div class="je-foot">
              ${locked ? '<span></span>' : `<button class="btn small ghost" data-act="addrow" data-arg="${key}">＋ ${label}の行を追加</button>`}
              <span class="je-total">合計 <b>0</b></span>
            </div>
          </div>`;
      };
      return `
        <div class="jx" id="je">${side('d', '借方')}${side('c', '貸方')}</div>
        <p class="je-msg" id="je-msg" hidden>借方と貸方の合計が一致していません。</p>
        <p class="hint">科目を選び、金額を円で入力します。同じ側の同じ科目は1行にまとめます。使わない行は科目を選ばず、金額を空欄か0円にします。</p>`;
    }
    if (q.type === 'choice') {
      return `<div class="options">${q.options.map((o, i) => `
        <label class="option ${ans === i ? 'selected' : ''}">
          <input type="radio" name="opt" value="${i}" ${ans === i ? 'checked' : ''} ${dis}>
          <span class="opt-no">${'アイウエオ'[i]}</span><span>${esc(o)}</span>
        </label>`).join('')}</div>`;
    }
    return `<div class="num-input"><input id="num" aria-label="答え（${esc(q.unit||'数値')}）" class="amt big" inputmode="numeric" autocomplete="off" value="${esc(ans || '')}" ${dis}><span>${esc(q.unit || '')}</span></div>`;
  }

  function readAnswer(q) {
    if (q.type === 'sheet') return [...$app.querySelectorAll('.sheet [data-cell]')].map((el) => el.value);
    if (q.type === 'journal') {
      const side = (k) => [...$app.querySelectorAll(`#je [data-side="${k}"] .je-line`)]
        .map((el) => ({ a: el.querySelector('select').value, m: el.querySelector('input').value }));
      return { d: side('d'), c: side('c') };
    }
    if (q.type === 'choice') {
      const r = $app.querySelector('input[name="opt"]:checked');
      return r ? Number(r.value) : null;
    }
    const el = $app.querySelector('#num');
    return el ? el.value : '';
  }

  function entryTable(debit, credit) {
    const n = Math.max(debit.length, credit.length);
    let rows = '';
    for (let i = 0; i < n; i++) {
      const d = debit[i], c = credit[i];
      rows += `<tr><td>${d ? esc(d[0]) : ''}</td><td class="num">${d ? fmt(d[1]) : ''}</td><td>${c ? esc(c[0]) : ''}</td><td class="num">${c ? fmt(c[1]) : ''}</td></tr>`;
    }
    return `<table class="je result"><thead><tr><th>借方科目</th><th>金額</th><th>貸方科目</th><th>金額</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function correctAnswerHtml(q) {
    if (q.type === 'journal') return entryTable(q.debit, q.credit);
    if (q.type === 'choice') return `<p class="ans-text">${'アイウエオ'[q.answer]}．${esc(q.options[q.answer])}</p>`;
    return `<p class="ans-text">${fmt(q.answer)} ${esc(q.unit || '')}</p>`;
  }

  function userAnswerHtml(q, ans) {
    if (isBlank(q, ans)) return '<p class="muted">（未解答）</p>';
    if (q.type === 'journal') {
      const pick = (lines) => lines.filter(l => !unusedJournalLine(l)).map((l) => [l.a || '—', parseNum(l.m) || 0]);
      const d = pick(ans.d), c = pick(ans.c);
      return entryTable(d, c);
    }
    if (q.type === 'choice') return `<p class="ans-text">${'アイウエオ'[ans]}．${esc(q.options[ans])}</p>`;
    const n = parseNum(ans);
    return `<p class="ans-text">${n == null ? esc(ans) : fmt(n)} ${esc(q.unit || '')}</p>`;
  }

  function feedbackHtml(q, ans, ok, guided = false) {
    const matched = guided && check(q,ans);
    return `
      <div class="feedback ${guided ? 'assisted' : ok ? 'ok' : 'ng'}">
        <div class="verdict">${guided ? (matched ? 'ヒント使用・全欄一致' : 'ヒント使用・見直しましょう') : ok ? '◯ 正解' : isBlank(q,ans) ? '未解答' : q.type==='sheet' ? '表を見直しましょう' : '✕ 不正解'}</div>
        ${guided ? '<p class="guide-result">ヒントを使ったので、正解数には含めません。次はヒントなしで解いてみましょう。</p>' : ''}
        ${!ok && !matched?'<p class="advice">'+esc(diagnosis(q,ans))+'</p>':''}
        ${q.type === 'sheet' ? sheetFeedback(q, ans, guided) : `${ok ? '' : `<div class="fb-block"><h4>あなたの解答</h4>${userAnswerHtml(q, ans)}</div>`}
        <div class="fb-block"><h4>正解</h4>${correctAnswerHtml(q)}</div>`}
        ${q.type === 'journal' ? `<div class="fb-block"><h4>仕訳の読み方</h4>${whyHtml(q)}</div>` : ''}
        <details class="fb-block exp-box" ${ok && !toolSide() ? '' : 'open'}><summary><h4>解説</h4></summary>${expHtml(q.exp)}</details>
      </div>`;
  }

  // 解説：「【見出し】」だけの行は見出し、「・」で始まる行は箇条書き、それ以外は段落
  function expHtml(s) {
    const lines = String(s || '').split('\n');
    if (!lines.some((l) => /^【.+】$/.test(l))) return `<p>${nl(s)}</p>`;
    let html = '', list = [];
    const flush = () => { if (list.length) { html += `<ul>${list.join('')}</ul>`; list = []; } };
    lines.forEach((l) => {
      if (/^【.+】$/.test(l)) { flush(); html += `<h5>${esc(l.slice(1, -1))}</h5>`; }
      else if (l.startsWith('・')) list.push(`<li>${esc(l.slice(1))}</li>`);
      else if (l) { flush(); html += `<p>${esc(l)}</p>`; }
    });
    flush();
    return `<div class="exp">${html}</div>`;
  }

  function sheetFeedback(q, ans, guided) {
    const r = sheetScore(q, ans);
    return `<div class="fb-block"><h4>採点（${r.ok} / ${r.n} 箇所${guided ? '一致' : '正解'}）</h4>
        <p class="muted">${q.id==='3-s02'?'金額と記入する側が両方合えば1箇所正解です。空欄だけでは得点になりません。<br>':''}◯は正解。✕の欄は、上があなたの解答、下が正解です。</p>${sheetHtml(q, ans, 'result')}</div>
      ${q.entries && q.entries.length ? `<div class="fb-block"><h4>${esc(q.entriesTitle || '決算整理仕訳')}</h4>${q.entries.map((e) => `<div class="entry"><p class="entry-t">${esc(e.t)}</p>${entryTable(e.d, e.c)}</div>`).join('')}</div>` : ''}`;
  }

  function questionHead(q, label, toolbar = '') {
    return `<div class="q-meta"><span class="tag">${q.grade}級</span><span class="tag">${esc(catName(q.grade, q.cat))}</span><span class="tag type-${q.type}">${typeLabel[q.type]}</span>${label ? `<span class="q-count">${label}</span>` : ''}</div>
      <div class="q-text">${nl(q.q)}</div>${toolbar}
      ${q.type === 'sheet' ? sheetGivenHtml(q) : ''}`;
  }

  // ---------- 画面: ホーム ----------

  // 学ぶ順番。レッスンで考え方を確かめてから、未回答の練習を進める。
  const routes = {
    3: [
      ['簿記の基本', 'intro'],
      ['お店の取引', 'cash', 'sales', 'receivables'],
      ['日々の記録と決算', 'fixed','bad','tax_pay','equity','books','closing'],
      ['表を完成させる', 'ledger3','final3']
    ],
    2: [
      ['商業簿記の基礎','securities','fixed2','provision','forex'],
      ['会社の決算と連結','equity2','revenue','taxeffect','consol','business2'],
      ['工業簿記と原価計算','cost','cost2','factory2']
    ]
  };
  function recommend(g) {
    for (const [, ...ids] of routes[g]) {
      for (const id of ids) {
        const stat = catSummary(g,id);
        if (stat.fresh) {
          const lesson = tutsOf(g,id).find(t => {
            if (resume[t.id] && !progress.completed(t.id, tutDone)) return true;
            const examples = lessonExamples[t.id] || lessonExamples[id] || [];
            return !progress.completed(t.id, tutDone) && (stat.fresh === stat.total || examples.some(qid => !progress.stats[qid]));
          });
          if (lesson) {
            const at = resume[lesson.id] || 0;
            const desc = lesson.id === 'guide-intro' && !at ? 'パン屋さんの一日を追いながら、初めての仕訳に挑戦しましょう。' :
              `${catName(g,id)}　${lesson.steps.length > 1 ? `ステップ ${at+1} / ${lesson.steps.length}` : '例題で考え方を確認します。'}`;
            return [lesson.title, desc, at ? '続きから学ぶ' : 'レッスンを始める','tut',lesson.id];
          }
        }
        if (stat.fresh) return [catName(g,id),`未回答の問題を${Math.min(stat.fresh,5)}問解いてみましょう。解答前に用語と考え方を確認できます。`,'練習を始める','fresh',id];
      }
    }
    if (weakList(g).length) return ['苦手な問題をもう一度','すべての分野に取り組みました。間違いが多い問題から復習しましょう。','復習を始める','review',''];
    return ['時間を計って総仕上げ','総合問題を含む演習で、どこに時間を使うか確かめましょう。','テストを選ぶ','nav','testSetup'];
  }
  function icon(key) {
    const paths = {
      book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14',
      pen:'M15 5l4 4M4 16 17 3a2 2 0 0 1 4 4L8 20l-5 1zM14 20h7',
      review:'M4 10a8 8 0 1 1 2 8M4 4v6h6M12 7v5l3 2',
      clock:'M12 6a8 8 0 1 1 0 16 8 8 0 0 1 0-16M9 2h6M12 2v4M12 14l3-4M18 7l2-2',
      chart:'M4 20V10h3v10zM11 20V4h3v16zm7 0v-7h3v7z'
    };
    return `<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
  }
  function viewHome(){
    const g=state.grade, s=gradeSummary(g), [title,desc,cta,action,arg]=recommend(g);
    const shortcuts=[
      ['pen','分野別に学習','要点と練習問題','nav','cats'],
      ['review','苦手を復習',s.weak?`復習する問題 ${s.weak}問`:'今は復習する問題なし','review',''],
      ['clock','テスト','小問と総合演習','nav','testSetup'],
      ['book','用語を調べる',`用語集・${GLOSSARY.length}語`,'nav','words']
    ];
    return `<div class="study-home">
      <div class="topline"><h1>今日の学習</h1><div class="grade-switch" aria-label="学習する級">${[3,2].map(n=>`<button data-act="grade" data-arg="${n}" aria-pressed="${n===g}" class="${g===n?'active':''}">日商簿記 ${n}級</button>`).join('')}</div></div>
      <section class="spotlight">
        <div><p class="eyebrow"><i></i>次のおすすめ</p><h2>${esc(title)}</h2><p>${esc(desc)}</p>
        <button class="btn" data-act="${action}" data-arg="${arg}">${esc(cta)}　→</button>
        ${SidesGuide.link()}</div>
        <img src="shop.svg" width="320" height="210" alt="">
      </section>
      <div class="shortcuts">${shortcuts.map(([k,t,d,a,v])=>`<button class="shortcut ${k}" data-act="${a}" data-arg="${v}" ${k==='review'&&!s.weak?'disabled':''}><i>${icon(k)}</i><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>
      <section class="learning">
        <div class="topline"><h2>学習の進み具合</h2><button class="quiet" data-act="nav" data-arg="history">${icon('chart')} 成績を見る</button></div>
        <div class="overview"><b>${s.done}<small> / ${s.total} 問に回答</small></b><span>正答率（全解答） <b>${s.rate==null?'—':s.rate+'%'}</b></span></div>
        ${gaugeHtml(s.mastered,s.wrong,s.total)}${gaugeLegend}
        <div class="topline sequence"><h2>おすすめの学習順</h2><span class="muted">好きな分野から始めてもOK</span></div>
        ${routes[g].map(([label,...ids],idx)=>{
          const next=ids.some(id=>arg===id||tutsOf(g,id).some(t=>t.id===arg));
          const stats=ids.map(id=>catSummary(g,id));
          return `<details class="chapter" ${next?'open':''}><summary><span>${String(idx+1).padStart(2,'0')}</span><b>${label}</b><small>${stats.reduce((n,c)=>n+c.total-c.fresh,0)} / ${stats.reduce((n,c)=>n+c.total,0)}問</small></summary>
            ${ids.map((id,i)=>`<div class="chapter-line"><div><b>${catName(g,id)}</b> <small>正解 ${stats[i].mastered}/${stats[i].total}</small>${tutLinksHtml(g,id)}</div>
            <div><button class="btn ghost small" data-act="points" data-arg="${id}">要点</button> <button class="btn small" data-act="practice" data-arg="${id}">練習</button></div></div>`).join('')}</details>`;
        }).join('')}
      </section><p class="muted edition">2026年度の試験範囲に合わせた問題です。2027年4月からの試験範囲の変更には未対応です。</p>
    </div>`;
  }
  function wordList(query) {
    const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
    const key=normalize(query.trim());
    const pair = /^(借方|かりかた)[・、\s]*(貸方|かしかた)$/.test(key);
    const isSide = ([term]) => term==='借方' || term==='貸方';
    const entries=pair ? GLOSSARY.filter(isSide)
      : GLOSSARY.filter(row=>[...row,READINGS[row[0]]||''].some(s=>normalize(s).includes(key)));
    // 説明文だけが一致する用語より、探している用語を先に表示する。
    const rank=([name])=>{
      const words=[normalize(name),READINGS[name]||''];
      return words.includes(key)?0:words.some(word=>word.startsWith(key))?1:2;
    };
    if (key) entries.sort((a,b)=>rank(a)-rank(b));
    // 借方と貸方が両方見つかっても、小話は一度だけ表示する。
    const storyTerm=entries.filter(isSide).pop()?.[0];
    return `<p class="muted" role="status">${entries.length?`${entries.length}件`:'該当する用語がありません。短い言葉で検索してみましょう。'}</p>
      <dl class="terms dictionary">${entries.map(([name,def])=>`<dt>${esc(name)}</dt><dd>${readingHtml(READINGS[name])}${esc(def)}${name===storyTerm ? sidesStoryHtml() : ''}</dd>`).join('')}</dl>`;
  }
  function viewWords() {
    return `<div class="page-head"><button class="back" data-act="nav" data-arg="home">← ホーム</button><h2>用語を調べる</h2></div>
      <div class="card"><input type="search" id="word-search" aria-label="用語、読み方、説明を検索" placeholder="例　売掛金、うりかけきん、後払い">
        <div id="word-list">${wordList('')}</div></div>`;
  }

  // ---------- 画面: 分野一覧 ----------
  function viewCats() {
    const g = state.grade, gs = gradeSummary(g);
    return `
      <div class="page-head"><button class="back" data-act="nav" data-arg="home">← ホーム</button><h2>${g}級　分野別に学習</h2></div>
      ${progress.panel(g)}
      ${practiceOptsHtml()}
      ${gaugeLegend}
      <div class="cat-actions"><button class="btn" data-act="practice" data-arg="all">全分野から練習する</button> <span class="muted small">未回答 ${gs.total - gs.done}問</span></div>
      <div class="cat-list">
        ${catsOf(g).map((c) => {
          const s = catSummary(g, c.id);
          return `<div class="cat-card">
            <div class="cat-top"><h3>${esc(c.name)}</h3><span class="muted">${s.mastered}/${s.total}問 正解${s.wrong ? `・<span class="ng-t">間違い${s.wrong}問</span>` : ''}${s.rate == null ? '' : `・正答率${s.rate}%`}${s.fresh ? `・未回答${s.fresh}問` : ''}</span></div>
            ${gaugeHtml(s.mastered, s.wrong, s.total, 'thin')}
            ${tutLinksHtml(g, c.id)}${sheetLinks(g,c.id)}
            <div class="cat-btns"><button class="btn ghost small" data-act="points" data-arg="${c.id}">要点を見る</button><button class="btn small" data-act="practice" data-arg="${c.id}">練習する</button></div>
          </div>`;
        }).join('')}
      </div>`;
  }

  function sheetLinks(g,id) {
    const list=QUESTIONS.filter(q=>q.grade===g && q.cat===id && q.type==='sheet');
    return list.length ? `<div class="specific-sheets">${list.map(q=>`<button class="link" data-act="one" data-arg="${q.id}">${esc(q.topic)} →</button>`).join('')}</div>`:'';
  }

  function viewPoints() {
    const g = state.grade;
    const c = catsOf(g).find((x) => x.id === state.cat);
    return `
      <div class="page-head"><button class="back" data-act="nav" data-arg="cats">← 分野一覧</button><h2>${esc(c.name)}　要点</h2></div>
      <div class="card"><ul class="points">${c.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>${tutLinksHtml(g, c.id)}${sheetLinks(g,c.id)}</div>
      <div class="center"><button class="btn" data-act="practice" data-arg="${c.id}">この分野を練習する</button></div>`;
  }

  // ---------- チュートリアル（js/tutorial.js） ----------
  // 1ステップずつ説明を読み、問いに答えて進む。答えた結果は画面を離れるまで覚えておく（成績には記録しない）
  const TUT_KEY = KEYS.lessons;
  const resume = local.get(KEYS.resume, {});
  // 保険料の旧ステップ1を4分割。途中の人は元と同じ内容から再開する。
  if (resume['tut-ins'] > 0 && !resume.insIntroExpanded) resume['tut-ins'] += 3;
  const tutDone = local.get(TUT_KEY, {}); // 最後のステップまで進んだチュートリアル
  let tut = null;
  const tutsOf = (g, cat) => (typeof TUTORIALS === 'undefined' ? [] : TUTORIALS).filter((t) => t.grade === g && t.cat === cat);
  function tutLinksHtml(g, cat) {
    const list = tutsOf(g, cat);
    return list.length ? `<div class="tut-links">${list.map((t) =>
      `<button class="tut-link" data-act="tut" data-arg="${t.id}">${resume[t.id] ? '続きから' : 'レッスン'}　${esc(t.short)}${progress.completed(t.id, tutDone) ? '<span class="tut-done">✓</span>' : ''}</button>`).join('')}${cat==='intro' ? SidesGuide.link() : ''}</div>` : '';
  }
  function startTutorial(id, restart = false) {
    const source = TUTORIALS.find(x => x.id === id && x.grade === state.grade);
    if (!source) return;
    // 出題のたびに並べ替え、同じ回の再描画中は位置を変えない。
    const t = { ...source, steps: source.steps.map(st => ({ ...st, qs: (st.qs || []).map(q => {
      // 左右そのものを尋ねるときは、見本と同じ位置にボタンを置く。
      if (!q.o || q.sides) return q;
      const order = shuffle(q.o.map((_, i) => i));
      return { ...q, o: order.map(i => q.o[i]), a: order.indexOf(q.a) };
    }) })) };
    const step = restart ? 0 : Math.min(resume[id] || 0, t.steps.length - 1);
    tut = { t, step, res: t.steps.map((s, i) => s.qs.map(() => ({
      ok: false, shown: i < step, wrong: [], tries: 0, val: ''
    }))) };
    go('tutorial');
  }
  const tutQi = (si) => { const r = tut.res[si]; const i = r.findIndex((x) => !x.ok && !x.shown); return i < 0 ? r.length : i; };
  const tutStepDone = (si) => tutQi(si) >= tut.res[si].length;
  // 表示：at より後のステップでは出す。at のステップでは、問いに全部答えたら「新しく出た行」として出す
  // aq があるものは、そのステップの aq 番目（0から）の問いに答えた時点で出す
  const tutVis = (o, si, done, qd) => {
    const at = o ? o.at : null;
    if (at == null || at < si) return 'on';
    if (at !== si) return '';
    if (o.aq != null) return qd > o.aq ? 'new' : '';
    return done ? 'new' : '';
  };
  function tutCell(c, si, done) {
    let v = c, cls = '';
    if (c && typeof c === 'object') { const s = tutVis(c, si, done, tutQi(si)); if (!s) return '<td></td>'; v = c.v; if (s === 'new') cls = 'new'; }
    if (typeof v === 'number') return `<td class="num ${cls}">${fmt(v)}</td>`;
    return `<td class="${/^[△\d]/.test(v || '') ? 'num ' : ''}${cls}">${esc(v || '')}</td>`;
  }
  function tutItemHtml(it, si, done) {
    if ((it.from != null && si < it.from) || (it.until != null && si > it.until)) return '';
    const qd = tutQi(si); // このステップで答え終えた問いの数
    if (it.k === 'note') {
      return `<div class="sheet-notes"><h4>${esc(it.title)}</h4><ol>${it.items.map((x, i) => `<li class="${it.hl && it.hl[i] === si ? 'tut-use' : ''}">${esc(x)}</li>`).join('')}</ol></div>`;
    }
    if (it.k === 'je') {
      return it.at === si && done ? `<div class="entry tut-je"><p class="entry-t">仕訳：${esc(it.t)}</p>${entryTable(it.d, it.c)}</div>` : '';
    }
    if (it.k === 'table') {
      const rows = it.rows.map((r) => ({ r, s: tutVis(r, si, done, qd) })).filter((x) => x.s);
      if (!rows.length && it.from == null) return '';
      const body = rows.map(({ r, s }) => `<tr class="${r.total ? 'total' : ''} ${s === 'new' ? 'new' : ''} ${r.hl && r.hl.includes(si) ? 'tut-use' : ''}">${r.c.map((c) => tutCell(c, si, done)).join('')}</tr>`).join('');
      const tbl = `<table class="sheet given tut-tbl"><thead><tr>${it.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
      return it.fold ? `<details class="tut-fold" ${si <= (it.openUntil || 0) ? 'open' : ''}><summary>${esc(it.title)}</summary>${tbl}</details>`
        : `<div class="sheet-sec"><h4>${esc(it.title)}</h4>${tbl}</div>`;
    }
    // T字の勘定：借方・貸方とも、出ている行を上から詰めて書く（行数は全部書いたときに合わせて枠をそろえる）
    const side = (lines) => lines.map((l) => ({ l, s: tutVis(l, si, done, qd) })).filter((x) => x.s);
    const d = side(it.d), c = side(it.c), n = Math.max(it.d.length, it.c.length);
    const half = (x) => (x ? `<td class="${x.s === 'new' ? 'new' : ''}">${esc(x.l.dt)}</td><td class="${x.s === 'new' ? 'new' : ''}">${esc(x.l.s)}</td><td class="num ${x.s === 'new' ? 'new' : ''}">${fmt(x.l.m)}</td>` : '<td></td><td></td><td></td>');
    let body = '';
    for (let i = 0; i < n; i++) body += `<tr>${half(d[i])}${half(c[i]).replace('<td', '<td data-mid')}</tr>`;
    const ts = it.tot ? tutVis(it.tot, si, done, qd) : '';
    if (ts) body += `<tr class="total ${ts === 'new' ? 'new' : ''}"><td></td><td>合計</td><td class="num">${fmt(it.tot.m)}</td><td data-mid></td><td>合計</td><td class="num">${fmt(it.tot.m)}</td></tr>`;
    return `<div class="sheet-sec t-wrap"><h4 class="t-name">${esc(it.name)}</h4><table class="sheet t-acct"><colgroup>${'<col class="c-dt"><col class="c-s"><col class="c-m">'.repeat(2)}</colgroup>
        <thead><tr><th colspan="3">借方（左）</th><th colspan="3" data-mid>貸方（右）</th></tr>
          <tr class="ledger-cols"><th>日付</th><th>摘要</th><th>金額</th><th data-mid>日付</th><th>摘要</th><th>金額</th></tr></thead>
        <tbody>${body}</tbody></table></div>`;
  }
  // 入門編は貸借対照表と仕訳を並べて見比べられるようにする。
  function introFigHtml(f, st) {
    const text = s => s ? `<p>${esc(s)}</p>` : '';
    const amount = v => tutFigVal(v, st, '円');
    const balance = ({owner,loan}) => {
      const total = amount(owner+loan);
      return `<table class="intro-table intro-balance">
        <caption>貸借対照表（たいしゃくたいしょうひょう）の見本</caption>
        <thead><tr><th scope="col">左　何を持っている？</th><th scope="col">右　どう用意した？</th></tr></thead>
        <tbody>
          <tr>
            <td rowspan="2"><b>資産</b><span>現金</span><strong>${total}</strong></td>
            <td><b>負債</b><span>借入金（かりいれきん）</span><strong>${amount(loan)}</strong></td>
          </tr>
          <tr><td><b>純資産</b><span>店主が出した元手</span><strong>${amount(owner)}</strong></td></tr>
        </tbody>
        <tfoot><tr><td>合計 ${total}</td><td>合計 ${total}</td></tr></tfoot>
      </table>`;
    };
    const side = lines => `<td>${lines.map(([name,value,why]) =>
      `<div class="intro-post"><div><b>${tutFigVal(name,st)}</b><strong>${amount(value)}</strong></div>
      <small>${esc(why)}</small></div>`).join('')}</td>`;
    const entry = e => `<table class="intro-table intro-entry">
      <caption>${esc(e.title)}</caption>
      <thead><tr>
        <th scope="col">左　借方<small>かりかた</small></th>
        <th scope="col">右　貸方<small>かしかた</small></th>
      </tr></thead>
      <tbody><tr>${side(e.debit)}${side(e.credit)}</tr></tbody>
      ${e.totals ? `<tfoot><tr>${e.totals.map(v=>`<td>合計 ${amount(v)}</td>`).join('')}</tr></tfoot>` : ''}
    </table>`;
    return `<div class="intro-fig">
      ${f.opening ? balance(f.opening) : ''}${text(f.balanceNote)}${text(f.lead)}
      ${(f.entries || []).map(entry).join('')}${text(f.note)}
    </div>`;
  }

  // 決算の図。答えが確定した欄から順に金額や科目を表示する。
  function tutFigHtml(st, done) {
    const f = st.fig;
    if (!f) return '';
    if (f.k === 'intro') return introFigHtml(f, st);
    if (f.k === 'accounts') return `
      <table class="intro-table cash-example">
        <caption>パン屋の現金勘定の見本</caption>
        <thead><tr><th scope="col">入った現金</th><th scope="col">出ていった現金</th></tr></thead>
        <tbody><tr>
          <td><small>4月1日　パンを売った</small><strong>500円</strong></td>
          <td><small>4月2日　袋を買った</small><strong>100円</strong></td>
        </tr></tbody>
      </table>
      <div class="exp"><h5>勘定はいくつある？</h5>
        <p>基本は、使う科目ごとに一つです。お店によって必要な科目が違うので、勘定の数は決まっていません。</p>
        <p>科目は大きく5つに分けられます。ここでは8つの例を見てみましょう。</p>
      </div>` + accountExamplesHtml();
    if (f.k === 'payment') return paymentExamplesHtml(st);
    if (f.k === 'post') return tutPostHtml(f, st);
    const qi=tutQi(tut.step);
    const [first, second] = st.qs.map((q,i) => {
      if (!done && i>=qi) return '？';
      return q.o ? esc(q.o[q.a]) : fmt(q.n);
    });
    const figure = (title, body) => `<figure class="tut-fig"><figcaption>${title}</figcaption>${body}</figure>`;
    const answer = (v) => `<strong class="${v!=='？' ? 'new' : 'tut-blank'}">${v}</strong>`;
    const row = (label, value) => `<div class="tut-fig-row"><span>${label}</span><b>${value}</b></div>`;
    switch (f.k) {
      case 'cost':
        return figure('売上原価の計算（すべて仕入れ値、単位は円）', `
          <div class="tut-stock">
            <div class="tut-use">${row('期首の在庫', fmt(f.opening))}${row('＋ 当期の仕入れ', fmt(f.purchases))}</div>
            ${row('合計', fmt(f.opening + f.purchases))}
          </div>
          <div class="tut-use">${row('− 期末の在庫', fmt(f.closing))}</div>
          <div class="tut-carry">↳ ${tutQi(tut.step) > 0 ? tutFigVal({q:0},st) : '資産'}として次期へ</div>
          <div class="tut-fig-result">${row('＝ 売上原価', answer(second))}</div>`);
      case 'allowance':
        return figure('貸倒引当金の設定額（棒全体）', `
          <span class="tut-use">売掛金 ${fmt(f.receivables)} × ${fmt(f.rate)}%</span> ＝ ${answer(first)}
          <div class="tut-band">
            <div class="tut-use">今の残高<b>${fmt(f.balance)}</b></div>
            <div>当期に繰り入れる差額<b>${answer(second)}</b></div>
          </div>
          貸借対照表では、設定額を<br>売掛金から差し引いて表示する。`);
      case 'depreciation':
        return figure('取得原価を5年に等分して費用にする', `
          備品の取得原価は <span class="tut-use">${fmt(f.cost)}</span> のまま
          <div class="tut-band tut-years">
            <div class="tut-use">前期まで<b>${fmt(f.accumulated)}</b></div>
            <div>当期<b>${answer(first)}</b></div>
            <div class="tut-future">まだ費用にしていない分
              <div><span>1年分</span><span>1年分</span><span>1年分</span></div>
            </div>
          </div>
          <div class="tut-fig-result">整理後の減価償却累計額<br>
            <span class="tut-use">${fmt(f.accumulated)}</span> ＋ ${answer(first)} ＝ ${answer(second)}
          </div>`);
      case 'insurance':
        return figure(`試算表の保険料 <span class="tut-use">${fmt(f.premium)}</span>`, `
          <div class="tut-band tut-premium">
            <div>当期分（費用）<b>${answer(second)}</b></div>
            <div class="tut-use">次期分<b>${fmt(f.next)}</b></div>
          </div>
          <div class="tut-carry-arrow">↓</div>
          <div class="tut-fig-result">${answer(first)}（資産）として次期へ</div>`);
      case 'balance':
        return figure(qi === 1 ? '左側の資産を合計する' : '当期純利益を純資産に加える', `
          <div class="tut-balance">
            <div>
              <b>資産</b>
              <div class="tut-asset-values${qi === 1 ? ' tut-use' : ''}">${f.assets.map(([name, n]) => row(esc(name), fmt(n))).join('')}</div>
              <div class="tut-net">売掛金と備品は<br>控除後の金額</div>
            </div>
            <div>
              <b>負債</b>${row('買掛金', fmt(f.payables))}
              <b>純資産</b>${row('資本金', fmt(f.capital))}
              <div class="tut-retained">繰越利益剰余金
                <div class="${qi === 0 ? 'tut-use' : ''}">${row('試算表', fmt(f.retained))}${row('＋当期純利益', fmt(f.profit))}</div>
                ＝ ${answer(first)}
              </div>
            </div>
          </div>
          <div class="tut-totals"><span>資産合計<br>${answer(second)}</span>＝<span>負債・純資産合計<br>${answer(second)}</span></div>`);
      case 'span': return tutSpanHtml(f, st, figure);
      default: return '';
    }
  }
  // 勘定記入の図の値：数・文字、または { q: 問いの番号 }（その問いに答えるまでは「？」、答えたら黄色で答え）
  function tutFigVal(v, st, unit = '') {
    if (v == null) return '';
    if (typeof v === 'object') {
      const q = st.qs[v.q];
      return tutQi(tut.step) > v.q
        ? `<strong class="new">${q.o ? esc(q.o[q.a]) : fmt(q.n)}</strong>${esc(unit)}`
        : `<strong class="tut-blank">？</strong>${esc(unit)}`;
    }
    return `${typeof v === 'number' ? fmt(v) : esc(v)}${esc(unit)}`;
  }
  // 期間の図：上から下へ時間が進む。左の列が前期・当期・次期、その右に支払いごとの棒（内訳 segs）を並べる
  function tutSpanHtml(f, st, figure) {
    const total = f.axis.reduce((s, a) => s + a.n, 0);
    let h = '', off = 0;
    f.axis.forEach((a) => {
      const rows = `grid-row:${2 + off} / span ${a.n}`;
      if (a.cur) h += `<div class="tut-span-cur" style="${rows}"></div>`;
      h += `<div class="tut-span-p" style="${rows}"><b>${esc(a.t)}</b><span>${esc(a.r)}</span></div>`;
      off += a.n;
    });
    f.bars.forEach((b, i) => {
      h += `<div class="tut-span-h" style="grid-column:${i + 2}">${esc(b.t)}${b.v != null ? `<br>${tutFigVal(b.v, st)}` : ''}</div>`;
      let at = b.at;
      b.segs.forEach((s) => {
        const sub = [s.m != null ? tutFigVal(s.m, st, 'か月') : '', tutFigVal(s.v, st)].filter(Boolean).join(' ');
        h += `<div class="tut-seg ${s.c || ''}" style="grid-column:${i + 2};grid-row:${2 + at} / span ${s.n}"><span>${esc(s.t)}</span>${sub ? `<span>${sub}</span>` : ''}${s.s ? `<small>${esc(s.s)}</small>` : ''}</div>`;
        at += s.n;
      });
    });
    const foot = (f.foot || []).map((x) => (typeof x === 'string' ? esc(x) : tutFigVal(x, st))).join('');
    return figure(esc(f.title), `<div class="tut-span" style="grid-template-columns:4.4em repeat(${f.bars.length}, minmax(0, 1fr));grid-template-rows:auto repeat(${total}, minmax(${f.mh || 12}px, 1fr))">${h}</div>
      <p class="tut-span-key"><span><span class="tut-key use" aria-hidden="true">★</span>注目する期間</span><span><span class="tut-key dim" aria-hidden="true"></span>当期の費用に含めない期間</span></p>
      ${foot ? `<p class="tut-span-foot">${foot}</p>` : ''}`);
  }
  // 勘定の数と、基本の分類の数を区別する。科目名ごとに一つの記録を持つ。
  const ledgerExamples = new Map([
    ['現金','レジに入ったパンの代金500円も、袋を買うためにレジから出した100円も、現金勘定に記録します。'],
    ['普通預金','銀行口座に売上代金が3,000円振り込まれたことも、口座から保険料を支払ったことも、同じ普通預金勘定に記録します。'],
    ['備品','店で長く使うレジや陳列棚などを備品として買ったときや、売って手放したときに記録します。'],
    ['借入金','銀行からいくら借りて、そのうちいくら返したかを記録します。利息は別の科目に記録します。'],
    ['資本金','株主が出資した金額のうち、会社が資本金とした金額を記録します。'],
    ['売上','店頭で現金販売したパンの代金も、後払いで販売したパンの代金も、販売時にこの表に記録します。'],
    ['保険料','店の火災保険料を費用として記録します。現金で払っても、預金から払っても、保険料を記録する表は同じです。'],
    ['支払家賃','店を借りるためにかかった家賃を記録します。4月分も5月分も同じ表に記録します。']
  ]);
  function accountExamplesHtml() {
    const groups = [
      ['資産','持っているお金や物など',['現金','普通預金','備品']],
      ['負債','後で支払う義務など',['借入金']],
      ['純資産','資産から負債を引いた残り',['資本金']],
      ['収益','利益を増やすもと',['売上']],
      ['費用','収益から差し引く金額',['保険料','支払家賃']]
    ];
    const count = groups.reduce((sum,g)=>sum+g[2].length,0);
    return `<div class="ledger-examples">
      <table class="intro-table account-groups">
        <caption>科目名を押すと、何を記録するか分かります</caption>
        <thead><tr><th scope="col">基本の5分類</th><th scope="col">科目の例（${count}つ）</th></tr></thead>
        <tbody>${groups.map(([group,meaning,names])=>`<tr>
          <th scope="row">${esc(group)}<small>${esc(meaning)}</small></th>
          <td>${names.map(name=>`<button type="button" data-act="ledgerExample" data-arg="${esc(name)}" aria-pressed="${name==='現金'}">${esc(name)}</button>`).join('')}</td>
        </tr>`).join('')}</tbody>
      </table>
      <div class="ledger-sample" role="status"><b>現金勘定</b><span>${esc(ledgerExamples.get('現金'))}</span></div>
      <p>この表の${count}つの科目を使うなら、勘定も${count}つです。「現金」と「普通預金」はどちらも資産ですが、金額を別々に調べられるように表を分けます。</p>
    </div>`;
  }

  function paymentExamplesHtml(st) {
    const second = tutFigVal({q:0}, st);
    return `<table class="intro-table payment-examples">
      <caption>支払い方を変えて比べてみよう</caption>
      <thead><tr><th scope="col">普通預金から払う</th><th scope="col">現金で払う</th></tr></thead>
      <tbody>
        <tr><td colspan="2">何のために払った？</td></tr>
        <tr><td>保険料勘定</td><td>保険料勘定</td></tr>
        <tr><td colspan="2">どのお金が減った？</td></tr>
        <tr><td>普通預金勘定</td><td>${second}</td></tr>
      </tbody>
    </table>`;
  }

  // 金額を写す側と、摘要に書く相手科目を別のステップで練習する。
  function tutPostHtml(f, st) {
    const sides = f.mode === 'sides', answered = tutQi(tut.step);
    const entry = {title:'10月1日の仕訳', debit:[['保険料',12000,'費用を記録']],
      credit:[['普通預金',12000,'預金が減った']]};
    const names = [entry.debit[0][0], entry.credit[0][0]];
    const tables = names.map((name,i)=>{
      const pending = sides && answered <= i;
      const line = sides ? '12,000円' :
        `<span>日付　10月1日</span><span>摘要　${tutFigVal({q:i},st)}</span><span>金額　12,000円</span>`;
      const cell = index => {
        return index === i ? `<td class="posted">${line}</td>` : '<td></td>';
      };
      return `<table class="intro-table ledger-post"${answered < names.length && answered !== i ? ' hidden' : ''}>
        <caption>${esc(name)}勘定</caption>
        <thead><tr><th scope="col">借方（左）</th><th scope="col">貸方（右）</th></tr></thead>
        <tbody><tr>${pending ? '<td colspan="2">12,000円を写すのは左右どちら？</td>' : cell(0)+cell(1)}</tr></tbody>
      </table>`;
    });
    return introFigHtml({entries:[entry]},st) +
      `<p class="ledger-direction">${sides?'↓ 同じ名前の表の、同じ側に金額を写します':'↓ 摘要には、仕訳の反対側の科目名を書きます'}</p>
       <div class="ledger-pair">${tables.join('')}</div>`;
  }
  function lessonChart(rows, st) {
    return `<div class="lesson-chart">${rows.map(([name,value])=>{
      const previous = typeof value === 'object';
      const display = previous ? tutFigVal(value,st,st.qs[value.q].u || '') : esc(value);
      return `<div><span>${esc(name)}${previous ? '<small>前の答え</small>' : ''}</span><b>${display}</b></div>`;
    }).join('')}</div>`;
  }

  // 解くための資料を一つに絞る。関連する表全体は資料欄から開ける。
  function lessonSource(q, st, done) {
    const fig = st.fig;
    if (q.guide) {
      const entries = q.guide.entries;
      const sample = entries.length > 1 ? `<details class="lesson-sample"><summary>期首の仕訳と見比べる</summary>
        ${introFigHtml({entries:entries.slice(0,-1)},st)}</details>` : '';
      return sample + introFigHtml({entries:entries.slice(-1)},st);
    }
    if (q.account) {
      const table = tut.t.board.find(it=>it.k==='t' && it.name===q.account);
      return tutItemHtml(table,tut.step,done);
    }
    if (st.chart || q.facts) {
      const rows = q.use ? q.use.map(item=>typeof item === 'number' ? st.chart[item] : item) : q.facts || st.chart;
      return lessonChart(rows,st);
    }
    if (fig?.k==='intro') {
      const {opening,entries}=fig;
      const example = opening && entries ? `<details class="lesson-sample"><summary>開店時の貸借対照表を確認</summary>${introFigHtml({opening},st)}</details>` : '';
      const first = entries?.length > 1 ? `<details class="lesson-sample"><summary>販売日の仕訳を確認</summary>${introFigHtml({entries:entries.slice(0,-1)},st)}</details>` : '';
      return example + first + introFigHtml(entries ? {entries:entries.slice(-1)} : {opening},st);
    }
    return tutFigHtml(st,done);
  }

  // 解答や進捗に関係なく、入門の仕訳と用語集の両方から読める小話。
  function sidesStoryHtml() {
    const {owner,loan} = INTRO_FUNDS;
    const repaid = 300;
    return `<details class="lesson-more sides-story" data-panel="sides">
      <summary><span>小話</span>借りたのに、なぜ「貸方」？</summary>
      <div class="more-body">
        <p>銀行から${fmt(loan)}円を借りたパン屋は、帳簿の右側（貸方）に「借入金」と書きます。ここで、<strong>貸したのは誰か</strong>を考えてみましょう。</p>
        <p>昔の商人は、取引相手の名前ごとに貸し借りを記録しました。相手が借り手なら「借方」、貸し手なら「貸方」。パン屋の取引相手は、お金を貸した銀行です。</p>
        <p>その呼び名が残り、今ではパンを現金で売るときも、帳簿の<strong>左を借方、右を貸方</strong>と呼びます。</p>
        <h4>貸借対照表で見るのは、ある時点の残高</h4>
        <p>パン屋の開店資金は${fmt(owner+loan)}円です。左にはそのお金が今どんな形で残っているか、右にはどう用意したかを示します。</p>
        <table class="intro-table">
          <caption>パン屋の貸借対照表（開店時）</caption>
          <thead><tr>
            <th scope="col">借方（左）<small>何を持っている？</small></th>
            <th scope="col">貸方（右）<small>どう用意した？</small></th>
          </tr></thead>
          <tbody><tr>
            <td><b>資産</b><small>現金 ${fmt(owner+loan)}円</small></td>
            <td><b>負債</b><small>借入金 ${fmt(loan)}円</small><b>純資産</b><small>店主の元手 ${fmt(owner)}円</small></td>
          </tr></tbody>
          <tfoot><tr><td>資金の使い道<br>（運用）</td><td>資金の出どころ<br>（調達）</td></tr></tfoot>
        </table>
        <p>この現金の一部でパンを並べる棚を買うと、左側で「現金」が減り、「備品」が増えます。右側の金額は変わりません。</p>
        <h4>仕訳で見るのは、取引による変化</h4>
        <p>借入金は、借りると増え、返すと減ります。同じ「借入金」でも、書く側が入れ替わります。</p>
        <table class="intro-table">
          <caption>借りたときと返したときの仕訳</caption>
          <thead><tr><th scope="col">借方（左）</th><th scope="col">貸方（右）</th></tr></thead>
          <tbody>
            <tr><th colspan="2" scope="rowgroup">銀行から${fmt(loan)}円を借りた</th></tr>
            <tr><td>現金 ${fmt(loan)}円<small>資産が増えた</small></td><td><b>借入金 ${fmt(loan)}円</b><small>負債が増えた</small></td></tr>
          </tbody>
          <tbody>
            <tr><th colspan="2" scope="rowgroup">借りた${fmt(loan)}円のうち${fmt(repaid)}円を現金で返した</th></tr>
            <tr><td><b>借入金 ${fmt(repaid)}円</b><small>負債が減った</small></td><td>現金 ${fmt(repaid)}円<small>資産が減った</small></td></tr>
          </tbody>
        </table>
        <p>返済の仕訳に書くのは、今回返した<strong>${fmt(repaid)}円</strong>です。返済直後の貸借対照表に載る借入金は、残りの<strong>${fmt(loan-repaid)}円</strong>（${fmt(loan)}円 − ${fmt(repaid)}円）です。</p>
        <h4>借方に書くものは、すべて資産？</h4>
        <p>パン屋が今月分の家賃を払うのは来月です。それでも、今月分の家賃は今月の費用として借方に書きます。<strong>費用は資産に含めません。</strong></p>
        <p>利益は「収益 − 費用」で求めます。お店が利益を得ると純資産が増えます。売上などの収益は利益を増やすので、発生したら純資産が増える側（右）に書きます。家賃などの費用は利益を減らすので、発生したら反対側（左）に書きます。</p>
        ${SidesGuide.link()}
      </div>
    </details>`;
  }

  function lessonReview(t, st, si, done, q) {
    const group = (name,title,content) => content
      ? `<details class="lesson-more" data-panel="${name}"><summary>${esc(title)}</summary><div class="more-body">${content}</div></details>` : '';
    const fig = st.fig;
    const extra = (q?.facts || q?.account || q?.guide) && fig;
    const long = q?.look || fig?.look;
    const reading = long ? expHtml([st.text,fig?.balanceNote,fig?.lead,fig?.note].filter(Boolean).join('\n')) : '';
    const goal = long && st.goal ? `<p class="tut-goal">${esc(st.goal)}</p>` : '';
    const context = goal + reading + (extra ? tutFigHtml(st, done) : '');
    const board = t.board.map(it => it.k==='t' && it.name===q?.account ? '' : tutItemHtml(it,si,done)).join('');
    const details = board ? `<div class="tut-board">${board}</div>` : '';
    const name = fig?.k==='accounts' ? '現金勘定の見本と8つの科目を確認'
      : fig?.k==='cost' ? '売上高と売上原価の違いをペンの例で読む'
      : fig?.k==='span' ? '期間の図と詳しい解説' : 'このステップの考え方を読む';
    const basic = t.cat==='ledger3' && fig?.k!=='accounts'
      ? group('basics','勘定はいくつある？　基本を確認',`<p>「現金」などの項目名が勘定科目、その科目の金額の増減をまとめる表が勘定です。使う科目ごとに一つずつ表を作ります。</p>${accountExamplesHtml()}`) : '';
    if (!q) return expHtml(st.text) + tutFigHtml(st, done) + details + basic;
    return (fig?.sidesStory ? sidesStoryHtml() : '') + group('reading',name,context)
      + group('board',t.cat==='final3' ? '決算の資料を見る（試算表・決算整理事項など）' : '仕訳・勘定の記録を見る',details) + basic;
  }

  function lessonFeedback(q,r,advance='') {
    const answer = q.o ? esc(q.o[q.a]) : `${fmt(q.n)}${esc(q.u || '')}`;
    const result = `<p class="tq-a" role="status">${r.ok?'✓ 正解':'答え'}　${answer}</p>`;
    const row = advance ? `<div class="lesson-result">${result}<div class="next-slot">${advance}</div></div>` : result;
    return row + (q.ex ? `<p class="tq-ex">${esc(q.ex)}</p>` : '');
  }
  function lessonHistory(st, count) {
    if (!count) return '';
    const rows = st.qs.slice(0,count).map((q,i)=>{
      const r=tut.res[tut.step][i];
      const record = q.guide ? introFigHtml({entries:q.guide.entries.slice(-1)},st) : '';
      return `<div class="tq done ${r.ok?'ok':'shown'}"><p class="tq-t">${nl(q.t)}</p>${record}${lessonFeedback(q,r)}</div>`;
    });
    const last = st.qs[count-1], result = tut.res[tut.step][count-1];
    const answer = last.o ? esc(last.o[last.a]) : fmt(last.n)+esc(last.u || '');
    return `<details class="lesson-history" data-panel="answers"><summary>${result.ok?'✓ 前の答え':'前の答え'}　${answer}<span>解説を見る</span></summary>${rows.join('')}</details>`;
  }

  function lessonInputs(q,r) {
    const input = q.o
      ? `<div class="tq-opts${q.sides ? ' intro-sides' : q.o.length===3 && q.o.every(o=>o.length<=4) ? ' short-choices' : ''}">${q.o.map((o, j) => `<button class="btn ghost tq-opt ${r.wrong.includes(j) ? 'wrong' : ''}" data-act="tans" data-arg="${j}" ${r.wrong.includes(j) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`
      : `<div class="num-input tq-num"><input id="tnum" aria-labelledby="lesson-question" class="amt big" inputmode="numeric" autocomplete="off" aria-label="答え" value="${esc(r.val)}"><span>${esc(q.u || '')}</span><button class="btn" data-act="tnum" id="primary">答える</button></div>`;
    const ng = r.tries ? `<p class="tq-ng">✕ ちがいます${!q.o && r.val ? `（${esc(r.val)}）` : ''}。${esc(q.hint || 'もう一度考えてみましょう。')}</p>` : '';
    const show = r.tries >= 2 ? '<button class="link" data-act="tshow">答えを見る</button>' : '';
    return input+ng+show+(q.o ? '' : lessonCalcHtml(r));
  }
  function lessonTask(st,index,done,advance) {
    const q=st.qs[index], r=tut.res[tut.step][index];
    const outcome=done ? (r.ok ? 'done ok' : 'done shown') : 'cur';
    const response=done ? lessonFeedback(q,r,advance) : lessonInputs(q,r);
    const prompt=done && q.guide ? '仕訳を確認しましょう。' : q.t;
    return `<section class="tq lesson-task ${outcome}" data-index="${index}" aria-labelledby="lesson-question">
      <div class="task-question">
        <div class="task-no">問 ${index+1} / ${st.qs.length}</div>
        <h4 class="tq-t" id="lesson-question">${nl(prompt)}</h4>
      </div>
      <div class="task-source">
        <div class="source-heading">${q.look || st.fig?.look
          ? '<span class="tut-star" aria-hidden="true">★</span>ここに注目'
          : '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>問題の資料'}</div>
        <div class="source-copy">${expHtml(q.look || st.fig?.look || st.text)}</div>
        ${lessonSource(q,st,done)}
      </div>
      <div class="task-answer">
        ${done?'':`<p class="answer-label">${q.o?'答えを選ぶ':'答えを入力'}</p>`}
        ${response}
      </div>
    </section>`;
  }
  function viewTutorial() {
    if (!tut) return viewCats();
    const t = tut.t, si = tut.step, st = t.steps[si], n = t.steps.length, done = tutStepDone(si), qi = tutQi(si), last = si === n - 1;
    if (last && done) {
      tutDone[t.id] = Date.now(); local.set(TUT_KEY, tutDone);
      delete resume[t.id];
    } else resume[t.id] = si;
    local.set(KEYS.resume, {...resume, insIntroExpanded:true});
    const current = Math.min(qi, st.qs.length - 1);
    const q = st.qs[current];
    const back = '<button class="btn ghost" data-act="tprev"' + (si ? '' : ' disabled') + '>← 前へ</button>';
    const passed = tut.res[si].length > 0 && tut.res[si].every(r => r.ok);
    const advance = done ? (last
      ? nextFab('guided','練習問題に進む →',passed,t.id)
      : nextFab('tnext','次のステップへ →',passed)) : '';
    const nav = `<div class="btn-row center">${back}
      ${last ? `<button class="btn ghost" data-act="restart" data-arg="${t.id}">最初から</button>`
        : done ? '' : '<button class="btn" data-act="tnext" disabled>次へ →</button>'}
      </div>${q ? '' : advance}`;
    return `
      <div class="page-head"><button class="back" data-act="nav" data-arg="cats">← 分野一覧</button><h2>${esc(t.title)}</h2></div>
      <div class="progress thin"><div style="width:${((si + (done ? 1 : 0)) / n) * 100}%"></div></div>
      <div class="tut lesson-view">
        <div class="lesson-heading"><span class="q-count">ステップ ${si + 1} / ${n}</span>
          <h3 class="tut-step-t">${esc(st.t)}</h3></div>
        ${q ? `<div class="tqs">${lessonHistory(st,current)}${lessonTask(st,current,done,advance)}</div>` : ''}
        <div class="lesson-notes ${q?'':'card'}">${lessonReview(t,st,si,done,q)}</div>
        ${last && done ? '<p class="tut-next-note">✓ レッスン完了。次は自分で解いてみましょう。</p>' : ''}
        ${nav}
      </div>`;
  }
  function tutAfterAnswer() {
    const old=$app.querySelector('.lesson-task');
    const wrong = old && tutQi(tut.step)===Number(old.dataset.index);
    const expanded = wrong ? Array.from(old.querySelectorAll('details'),d=>d.open) : [];
    const panels = new Set(Array.from($app.querySelectorAll('.lesson-notes details[open][data-panel]'), d=>d.dataset.panel));
    render();
    $app.querySelectorAll('.lesson-notes details[data-panel]').forEach(d=>{ d.open=panels.has(d.dataset.panel); });
    const box=$app.querySelector('.lesson-task');
    if (!box) return;
    if (wrong) {
      box.querySelectorAll('details').forEach((d,i)=>{ d.open=expanded[i]; });
      box.querySelector('.task-answer').scrollIntoView({behavior:'smooth',block:'nearest'});
    } else if (!box.classList.contains('done')) {
      const rect=box.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > innerHeight-10) {
        const area=box.closest('.tqs');
        const target=area.offsetHeight+22<=innerHeight ? area : box;
        target.scrollIntoView({behavior:'smooth',block:'start'});
      }
    }
    positionNext();
    const inp = $app.querySelector('#tnum');
    if (inp && toolSide() && !touchFirst) inp.focus({ preventScroll: true });
  }

  // ---------- 練習（1問ずつ採点） ----------
  // レッスンの例と同じ考え方を使う問題を先に出す。
  const lessonExamples={
    intro:['basic-sale','basic-later','basic-collect','basic-stock','basic-bill','basic-pay','basic-deposit','basic-rent'],
    cash:['3-07','3-63','3-01'],sales:['3-18','3-71'],receivables:['3-19','3-20','3-74'],
    'guide-shipping':['3-09','3-65','3-10','3-70'],
    bad:['3-29','3-80','3-78'],fixed:['3-33','3-34'],tax_pay:['3-36','3-84'],closing:['3-89','3-43','3-92'],
    equity:['3-49','3-94'],books:['3-56','3-54','3-98'],
    'tut-ins':['3-s03'],'tut-int':['3-s04'],'tut-final':['3-s01','3-s02'],
    securities:['2-01','2-02','2-04'],fixed2:['2-06','2-11'],provision:['2-13','2-14'],forex:['2-17','2-18','2-19'],
    taxeffect:['2-21','2-22','2-23'],equity2:['2-25','2-26'],revenue:['2-27','2-28'],
    consol:['2-33','2-36'],cost:['2-38','2-40','2-42'],cost2:['2-45'],
    business2:['2-income'],factory2:['2-46','2-profit']
  };
  function startPractice(list, title, isReview, pick) {
    if (!list.length) { ask('対象の問題がありません。', 'OK', null); return; }
    const chosen = pick?.order==='guided' ? list : pick ? pickQuestions(list, pick.n, pick.order) : shuffle(list);
    session = { kind: 'practice', title, isReview, list: chosen.map(makeQuestion), idx: 0, ans: null, answered: false, ok: false, correct: 0 };
    go('practice');
  }

  function viewPractice() {
    const s = session;
    if (s.idx >= s.list.length) {
      const rate = Math.round((s.correct / s.list.length) * 100);
      const tables = s.list.filter(q=>q.type==='sheet');
      const guidedCount = tables.filter(q=>data.stats[q.id]?.sheet?.guided).length;
      return `
        <div class="page-head"><h2>${esc(s.title)}　結果</h2></div>
        <div class="card center result-card">
          <div class="big-score">${s.correct} / ${s.list.length}</div>
          <p>正答率 ${rate}%</p>
          ${tables.length ? `<p class="muted">表はヒントなしで全欄が合うと、1問正解です。${guidedCount ? `ヒントを使った${guidedCount}問は正解数に含めていません。` : ''}</p>${tables.map(sheetSummary).join('')}` : ''}
          <div class="btn-row"><button class="btn ghost" data-act="nav" data-arg="home">ホームへ</button><button class="btn ghost" data-act="retry">全問もう一度</button>
          ${s.correct<s.list.length?'<button class="btn" data-act="mistakes">正解できなかった問題を解き直す</button>':'<button class="btn" data-act="nav" data-arg="cats">次の分野を選ぶ</button>'}</div>
        </div>`;
    }
    const q = s.list[s.idx];
    const tools = q.type !== 'choice' ? toolsHtml(q, s.answered) : '';
    const supported = GUIDE_SHEETS.has(q.id);
    const offer = supported && !s.answered;
    const nextLabel = s.idx + 1 < s.list.length ? '次の問題へ →' : '結果を見る';
    return `
      <div class="page-head"><button class="back" data-act="quit">← やめる</button><h2>${esc(s.title)}</h2></div>
      <div class="progress thin"><div style="width:${(s.idx / s.list.length) * 100}%"></div></div>
      <div class="card question">
        ${questionHead(q, `${s.idx + 1} / ${s.list.length}`, supported ? guideToolbar(q, s.answered) : '')}
        ${s.isReview ? weakNoteHtml(q, s.answered) : ''}
        ${supported ? '' : detailHtml(q, s.detailOpen)}
        ${offer ? `<div class="guide-how">${q.given ? guideButton('guideStart','ヒントを見る（正解数に含めない）') : ''}</div>` : ''}
        ${q.cat==='intro' ? `<p class="intro-tip${s.answered?' after-answer':''}">左の借方と右の貸方に、科目を1つずつ選び、同じ金額を入れてみましょう。<br>資産・費用は借方で増え、負債・純資産・収益は貸方で増えます。</p>`:''}
        <div class="answer-area">${inputHtml(q, s.ans, s.answered)}</div>
        ${s.answered ? `<div class="next-slot">${tools}${nextFab('next', nextLabel, s.ok)}</div>
          ${feedbackHtml(q, s.ans, s.ok, !!s.guide)}
          <div class="btn-row next-end"><button type="button" class="btn" data-act="next">${nextLabel}</button></div>`
          : `${tools}
             ${offer ? '<div class="guide-nav"></div><p class="guide-status"></p>' : ''}
             <div class="practice-submit">
             <p class="hint">「わからない」を押すと解説が開き、不正解として記録されます。</p>
             <div class="btn-row">
               <button class="btn ghost" data-act="skip">わからない</button>
               <button class="btn" data-act="submit" id="primary">解答する</button>
             </div>
           </div>`}
      </div>`;
  }

  // 解答欄が見える間はそこに置き、画面外に出たら同じボタンを画面下に固定する。
  function positionNext() {
    const slot = $app.querySelector('.next-slot');
    if (!slot || (state.view==='practice' && toolSide())) return;
    const bar = slot.querySelector('.next-float');
    const bounds = slot.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(bar).bottom) || 12;
    const toolCovers = !toolSide() && slot.querySelector('.tools.any-on');
    const near = !toolCovers && bounds.top >= 4 && bounds.bottom <= innerHeight - gap;
    bar.classList.toggle('near-answer', near);
  }
  window.addEventListener('scroll',positionNext,{passive:true});
  window.addEventListener('resize',positionNext);
  $app.addEventListener('toggle',positionNext,true);

  // 道具のスクロール領域の外に置く。Enterでも同じボタンを使う。
  function nextFab(action, label, correct, arg) {
    return `<div class="next-float">
      ${correct ? '<span class="next-correct" role="status">✓ 正解</span>' : ''}
      ${correct && action==='next' ? '<button type="button" class="next-review" data-act="explanation">解説</button>' : ''}
      <button type="button" id="primary" class="btn next-fab" data-act="${action}"${arg ? ` data-arg="${esc(arg)}"` : ''}>${esc(label)}</button>
    </div>`;
  }

  // 苦手を復習：この問題のこれまでの記録と、解答後に一覧に残るかどうか
  function weakNoteHtml(q, answered) {
    const st = progress.stats[q.id];
    if (!st) return '';
    const h = recentOf(st), marks = h.split('').map((x) => `<i class="${x === '1' ? 'm-ok' : 'm-ng'}">${x === '1' ? '○' : '×'}</i>`).join('');
    const base = `これまで${st.a}回中${st.c}回正解・直近${h.length}回：${marks}`;
    const after = answered ? (isWeak(st) ? '<b class="ng-t">→ 苦手リストに残ります</b>' : '<b class="ok-t">→ 苦手リストから外れました</b>') : '';
    return `<p class="weak-note">${base} ${after}</p>${!answered && st.sheet ? `<p class="muted">前回は${st.sheet.guided ? 'ヒント使用・' : ''}${st.sheet.ok} / ${st.sheet.n} 箇所一致。${esc(st.advice)}</p>` : ''}`;
  }

  function submitPractice(skip) {
    const s = session, q = s.list[s.idx];
    s.ans = skip ? null : readAnswer(q);
    if (!skip && isBlank(q, s.ans)) { ask('解答を入力してください。わからないときは「わからない」を押すと、正解と解説が表示されます。', 'OK', null); return; }
    if (!skip && q.type==='journal' && journalError(s.ans)) { ask(journalError(s.ans),'入力に戻る', null); return; }
    const submitTop = toolSide() ? $app.querySelector('#primary').getBoundingClientRect().top : null;
    s.ok = !s.guide && check(q, s.ans);
    if (s.ok) s.correct++;
    s.answered = true;
    recordResult(q, s.ok, s.ans, !!s.guide);
    render();
    if (!s.ok) showPracticeFeedback();
    else if (submitTop!==null && submitTop>=0 && submitTop<innerHeight) {
      // 表問題は採点時に入力表が消える。押した位置に「次の問題へ」が残るようにする。
      const delta = $app.querySelector('#primary').getBoundingClientRect().top - submitTop;
      if (Math.abs(delta)>1) window.scrollBy(0, delta);
    }
  }

  function showPracticeFeedback() {
    const feedback = $app.querySelector('.feedback');
    if (!feedback) return;
    feedback.querySelector('.exp-box').open = true;
    feedback.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- 詳細解説（分野別学習・苦手復習の問題文の下） ----------
  function kindOf(a) {
    return Object.keys(ACCOUNT_KIND).find((k) => ACCOUNT_KIND[k].includes(a)) || null;
  }
  function lineMeaning(a, side, q) {
    if (q?.id==='3-96' && side==='d') return '収益の残高を損益に移し、今期の記録を締め切ります。';
    if (q?.id==='3-45' && a==='仕入') return side==='d'?'期首の在庫を仕入に加えます。':'期末に残った在庫を仕入から除きます。';
    if (q?.id==='3-05' && a==='当座預金') return '貸方に残った借越額を当座借越に移します。';
    if (q?.id==='2-21' && a==='法人税等調整額') return '当期の税金費用を減らす調整です。';
    if (ACCOUNT_NOTE[a]) return ACCOUNT_NOTE[a];
    const dr = side === 'd';
    return {
      資産: dr ? '資産の増加' : '資産の減少',
      負債: dr ? '負債の減少' : '負債の増加',
      純資産: dr ? '純資産の減少' : '純資産の増加',
      収益: dr ? '収益の減少' : '収益の発生',
      費用: dr ? '費用の発生' : '費用の減少',
      評価: dr ? '資産のマイナス項目（評価勘定）の減少' : '資産のマイナス項目（評価勘定）の増加',
      原価: dr ? '原価の発生（集計）' : '原価の振替',
    }[kindOf(a)] || '';
  }
  // 解答後に出す「仕訳の読み方」（正解の各行の分類と増減）
  function whyHtml(q) {
    const accounts=[...new Set([...q.debit,...q.credit].map(([a])=>a))].map(accountTerm).filter(Boolean);
    const why = (lines, side) => lines.map(([a, m]) => `<li>
        <span class="side side-${side}">${side === 'd' ? '借方' : '貸方'}</span>
        <span class="why-acc"><b>${esc(a)}</b> ${fmt(m)}</span>
        <span class="why-mean">${esc(lineMeaning(a, side, q))}</span>
      </li>`).join('');
    return `<ul class="why">${why(q.debit, 'd')}${why(q.credit, 'c')}</ul>
      <p class="rule">資産・費用は借方（左）で増え、負債・純資産・収益は貸方（右）で増えます。</p>
      <h4>この仕訳の科目を調べる</h4>${termGroupHtml(accounts)}`;
  }


  // 解き方にも出てくる語を含める。「純資産」の「資産」などは長い語を優先する。
  const termCache = new WeakMap();
  function termsIn(q) {
    if (termCache.has(q)) return termCache.get(q);
    const text=[q.q,...(q.notes||[]),q.way,q.hint,...(q.given||[]).flatMap(g=>g.rows.flat()),...(q.sections||[]).flatMap(s=>s.rows.flat().filter(v=>typeof v==='string'))].join('\n');
    const hits=[];
    GLOSSARY.forEach(([t,d,...aliases])=>{
      for(const k of [t,...aliases]){
        for(let i=text.indexOf(k);i>=0;i=text.indexOf(k,i+k.length)){
          hits.push({t,d,i,end:i+k.length});
        }
      }
    });
    hits.sort((a,b)=>a.i-b.i||b.end-a.end);
    const terms=new Map();
    let end=0;
    for(const hit of hits){
      if(hit.i<end) continue;
      end=hit.end;
      if(!terms.has(hit.t)) terms.set(hit.t,hit);
    }
    if(q.type==='journal'){
      const basic=['借方','貸方','勘定科目'];
      if(q.cat==='intro')basic.push('現金','普通預金','売掛金','買掛金','売上','仕入','支払家賃','収益','資産','負債','費用');
      for(const [t,d] of GLOSSARY) if (basic.includes(t) && !terms.has(t)) terms.set(t,{t,d});
    }
    const found=[...terms.values()];
    termCache.set(q,found);
    return found;
  }

  function readingHtml(kana) {
    return kana ? `<small class="reading">${esc(kana)}</small>` : '';
  }
  function termGroupHtml(terms) {
    return `<div class="term-group">${terms.map(({t,d,reading})=>
      `<details class="definition"><summary>${esc(t)}</summary><p>${readingHtml(reading || READINGS[t])}${esc(d)}</p></details>`
    ).join('')}</div>`;
  }

  // 問題文の下の「解き方・用語解説」（正解は含めない）
  function detailHtml(q, open) {
    const cat = catsOf(q.grade).find((c) => c.id === q.cat);
    const terms = termsIn(q);
    return `<details class="detail-box" ${open ? 'open' : ''}>
        <summary><h4>解き方・用語解説<span>${terms.length}語</span></h4></summary>
        <div class="detail-body">
          ${q.way ? `<h5>解き方</h5><p>${nl(q.way)}</p>` : ''}
          ${q.hint ? `<h5>計算のヒント</h5><p>${nl(q.hint)}</p>` : ''}
          ${terms.length ? `<h5>用語解説</h5>${termGroupHtml(terms)}` : ''}
          <details class="all-points"><summary>分野の要点（${esc(cat.name)}）</summary>
          <ul class="detail-points">${cat.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></details>
        </div>
      </details>`;
  }

  // 総合問題のヒント。入力済みの表は作り直さず、今使う行の表示だけを切り替える。
  function guideTerms(q) {
    const extra = q.cat === 'ledger3' ? [
      ['前期繰越','前の期の終わりに残った金額を、今期の初めに引き継ぐときの摘要です。'],
      ['次期繰越','今期末の残高を次の期に引き継ぐため、締め切りのときに反対側へ記入する摘要です。'],
      ['再振替仕訳','前期末に費用の期間を調整した仕訳の借方と貸方を、今期首に入れ替えて記録することです。'],
      ['締め切り','期末に勘定を区切り、借方と貸方の合計を一致させる作業です。']
    ] : [];
    const terms = new Map(termsIn(q).map(({t,d}) => [t,d]));
    for (const [t,d] of extra) terms.set(t,d);
    return [...terms].sort(([a],[b]) => (READINGS[a] || a).localeCompare(READINGS[b] || b,'ja'));
  }
  function guideToolbar(q, answered) {
    const items = guideTerms(q);
    return `<div class="guide-tools">
      ${answered ? '' : '<button type="button" class="btn small" data-act="guideStart">ヒントで順番に解く</button>'}
      <select class="guide-word" aria-label="この問題の用語を調べる">
        <option value="">用語（${items.length}語）を調べる</option>
        ${items.map(([t],i)=>`<option value="${i}">${esc(t)}</option>`).join('')}
      </select>
      <div class="guide-definition" hidden></div>
      ${answered ? '' : '<small class="guide-warning">ヒントを使うと、全欄が合ってもこの問題は正解数に入りません。用語だけなら成績に影響しません。</small>'}
    </div>${answered ? '' : '<div class="guide-head" tabindex="-1"></div>'}`;
  }
  function guideWord(select) {
    const box = $app.querySelector('.guide-definition');
    box.hidden = select.value === '';
    if (box.hidden) return;
    const [t,d] = guideTerms(session.list[session.idx])[Number(select.value)];
    box.innerHTML = `<button type="button" data-act="guideWordClose">閉じる</button><strong>${esc(t)}</strong> ${readingHtml(READINGS[t])}${esc(d)}`;
  }
  function guideButton(act, label, primary = false) {
    return `<button type="button" class="btn small${primary ? '' : ' ghost'}" data-act="${act}">${label}</button>`;
  }
  function guidePrevious(q, keys) {
    if (!keys.length) return '';
    const values = keys.map(key => {
      const [si,ri] = key.split('-').map(Number), sec = q.sections[si], row = sec.rows[ri];
      const tr = $app.querySelector(`.answer-area [data-row="${key}"]`);
      const label = q.cat === 'ledger3' ? [sec.title, row[0], tr.querySelector('select').value || (ri+1)+'行目'].join(' ')
        : row.total ? sec.title + 'の合計' : row[0];
      const input = tr.querySelector('input');
      const amount = parseNum(input.value);
      return `<span>${esc(label)} <b>${amount == null ? (input.value ? '入力を確認' : '未記入') : fmt(amount)+'円'}</b></span>`;
    });
    return `<div class="guide-previous"><strong>あなたの記入額</strong>${values.join('')}</div>`;
  }
  function guideShow(s, index, whole = false) {
    const q = s.list[s.idx];
    if (s.answered || s.kind !== 'practice' || !GUIDE_SHEETS.has(q.id)) return;
    if (!s.guide) s.guide = buildSheetGuide(q);
    const plan = s.guide, step = plan.steps[index];
    if (!step) return;
    plan.index = index;
    plan.whole = whole;
    const count = plan.steps.length, last = index === count-1;
    const card = $app.querySelector('.question'), head = card.querySelector('.guide-head');
    const goBack = guideButton('guideFocus','手順に戻る');
    const forward = last ? guideButton('guideReview','全体を見直す',true) : guideButton('guideNext','次の手順へ →',true);
    card.classList.toggle('guide-focus', !whole);
    card.classList.add('guide-used');
    head.innerHTML = `<div class="guide-bar"><strong>ヒント使用中　${index+1} / ${count}</strong>
      ${whole ? goBack : guideButton('guideAll','全体を見る')}</div>
      ${whole ? '' : `<div class="guide-route">${esc(plan.route)}</div>
      <select class="guide-step" aria-label="解き方の手順を選ぶ">${plan.steps.map((p,i)=>`<option value="${i}" ${i===index?'selected':''}>${i+1}. ${esc(p.title)}</option>`).join('')}</select>
      <div class="guide-meter"><span style="width:${(index+1)*100/count}%"></span></div>`}`;
    const label = q.notesTitle || '整理事項';
    const refs = step.notes.map(i => label + (i+1)).join('・');
    card.querySelector('.guide-how').innerHTML = whole ? goBack : `<div class="guide-tip">
      <strong>${refs ? esc(refs)+'を使う' : 'ここでの考え方'}</strong><p>${esc(step.how)}</p>
      ${step.formula ? `<div class="guide-formula">${esc(step.formula)}</div>` : ''}
      ${guidePrevious(q,step.previous)}
      </div><div class="guide-write">★ ${q.id==='3-s02' && !last ? '赤枠の側に記入し、反対側は空欄にします' : '赤枠の行に記入します'}</div>`;
    // 本文と、左右に開いた資料の同じ行に印を付ける。
    card.querySelectorAll('.sheet.given tbody, .sheet-notes ol').forEach(box=>{
      const active = box.tagName === 'OL' ? step.notes : step.given;
      [...box.children].forEach((el,i)=>el.classList.toggle('guide-look',active.includes(i)));
    });
    card.querySelectorAll('.answer-area [data-row]').forEach(tr=>{
      const target = step.targets.includes(tr.dataset.row);
      tr.classList.toggle('guide-target',target);
      tr.hidden = !(whole || target || step.showAllRows || Number(tr.dataset.row.split('-')[0]) === step.showSection);
      if (q.id === '3-s02' && !tr.classList.contains('total')) {
        const side = CLOSING_CREDIT.includes(tr.cells[1].textContent) ? 2 : 0;
        tr.cells[side].classList.toggle('guide-side',target);
      }
    });
    card.querySelectorAll('.answer-area .sheet-sec').forEach(sec=>{
      sec.hidden = !sec.querySelector('tbody tr:not([hidden])');
    });
    card.querySelector('.guide-nav').innerHTML = whole ? goBack :
      (index ? guideButton('guidePrev','← 前へ') : '') + forward;
    card.querySelector('#primary').textContent = '問題全体を採点する';
    card.querySelector('.guide-status').textContent = 'ヒント使用済み。この問題は正解数に入りません。';
    calcTarget = null;
    head.focus({preventScroll:true});
    layoutToolColumn(card.querySelector('#tools'));
    head.scrollIntoView({block:'start'});
    guideScrollRefs();
  }
  function guideScrollRefs() {
    if (!session?.guide || session.answered) return;
    $app.querySelectorAll('#tools .ref-tool').forEach(panel=>{
      const marks = panel.querySelectorAll('.guide-look'), mark = marks[0];
      if (!mark || !mark.getClientRects().length) return;
      const body = panel.querySelector('.ref-body');
      const scroller = panel.matches('.float,.slot-l,.tabbed > .tab-current') ? body : panel;
      const top = panel.querySelector('.tool-head').getBoundingClientRect().bottom;
      const rect = mark.getBoundingClientRect();
      if (rect.top < top || marks[marks.length-1].getBoundingClientRect().bottom > scroller.getBoundingClientRect().bottom) {
        scroller.scrollTop += rect.top - top - 10;
      }
    });
  }

  // ---------- ヒント（ヒントあり模擬テスト用） ----------
  const hintCache = {};
  function hintsFor(q) {
    const key = q.uid || q.id;
    if (hintCache[key]) return hintCache[key];
    const cat = catsOf(q.grade).find((c) => c.id === q.cat);
    const hs = [{ title: `分野の要点（${cat.name}）`, html: `<ul>${cat.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` }];
    if (q.type === 'journal') {
      const uniq = (ls) => [...new Set(ls.map((l) => l[0]))];
      const d = uniq(q.debit), c = uniq(q.credit);
      hs.push({ title: '勘定科目の数', html: `<p>借方は${d.length}つ、貸方は${c.length}つの勘定科目を使います。</p>` });
      const names = (xs) => xs.map((x) => `「${esc(x)}」`).join('');
      hs.push({ title: '使う勘定科目', html: `<p>借方：${names(d)}<br>貸方：${names(c)}</p>` });
    } else if (q.type === 'choice') {
      const wrong = shuffle(q.options.map((_, i) => i).filter((i) => i !== q.answer)).slice(0, 2).sort();
      hs.push({ title: '選択肢をしぼる', html: `<p>${wrong.map((i) => `「${'アイウエオ'[i]}」`).join('と')}は不正解です。</p>` });
    }
    if (q.hint) hs.push({ title: '考え方', html: `<p>${nl(q.hint)}</p>` });
    hintCache[key] = hs;
    return hs;
  }
  function hintHtml(q, lv, closed) {
    const hs = hintsFor(q);
    return `<div class="hints">
        ${hs.slice(0, lv).map((h, i) => `<details class="hint-box" data-hint="${i}" ${closed.includes(i) ? '' : 'open'}>
            <summary><h4>ヒント${i + 1}：${esc(h.title)}</h4></summary>
            <div class="hint-body">${h.html}</div>
          </details>`).join('')}
        ${lv < hs.length ? `<button class="btn small ghost" data-act="hint">ヒント${lv + 1}を見る（全${hs.length}）</button>` : ''}
      </div>`;
  }

  // ---------- 道具パネル（電卓・メモ） ----------
  // iPad・PC：画面右側に電卓、その下にメモ（それぞれ表示/非表示）
  // スマホ：右下の［メモ］［電卓］ボタンで開閉（CSSの @media と同じ条件）
  // 総合問題は［試算表］［整理事項］（勘定記入は［資料］）も出し、上へ戻らずに資料を見られるようにする
  //   （スマホは右下のボタン、iPad・PC は右側の列のメモの下）
  const toolsMq = window.matchMedia('(min-width: 641px) and (min-height: 560px)');
  const toolSide = () => toolsMq.matches;
  const toolOpen = {
    side: Object.assign({ calc: true, memo: false, given: false, notes: false }, local.get('boki.toolsSide', {})),
    phone: { calc: false, memo: false, given: false, notes: false },
  };
  // 右列に置いた道具の実際の高さで切り替える。開閉の設定と、いま見ているタブは別に保つ。
  let activeSideTool = 'calc';
  function selectToolTab(t, col) {
    const tabs = [...col.querySelectorAll('[data-tool-tab]')].map(button => {
      const key = button.dataset.toolTab;
      return {button, key, panel: toolEl(t, key)};
    });
    const open = tabs.filter(({panel, key}) => panel.parentElement === col && toolOpen.side[key]);
    if (!open.some(tab => tab.key === activeSideTool)) activeSideTool = open[0].key;
    tabs.forEach(({button, key, panel}) => {
      // 左の試算表と、ドラッグで移動した道具は列の外にある。閉じたらここから再度開ける。
      button.hidden = panel.parentElement !== col;
      button.setAttribute('aria-pressed', String(key === activeSideTool));
      panel.classList.toggle('tab-current', key === activeSideTool);
    });
  }
  function layoutToolColumn(t) {
    const col = t.querySelector('.tools-col');
    // いったん個別表示の寸法を測る。メモの余白を詰めても収まらないときだけまとめる。
    col.classList.remove('tabbed');
    t.querySelector('.tab-current')?.classList.remove('tab-current');
    memoFitHeight();
    if (toolSide() && t.classList.contains('any-on') &&
        col.querySelectorAll('.tool').length > 1 && col.scrollHeight > col.clientHeight + 1) {
      selectToolTab(t, col);
      col.classList.add('tabbed');
      col.scrollTop = 0;
    }
    memoDraw();
  }
  function switchToolTab(button) {
    const k = button.dataset.toolTab;
    if (!toolOpen.side[k]) { toolToggle(k); return; }
    activeSideTool = k;
    selectToolTab(button.closest('#tools'), button.closest('.tools-col'));
    memoDraw();
    guideScrollRefs();
  }
  function toolsApply() {
    const t = document.getElementById('tools');
    if (!t) return;
    const col = t.querySelector('.tools-col');
    const st = toolOpen[toolSide() ? 'side' : 'phone'];
    floatSync();
    // 開いていても、この問題にない道具（試算表のない問題の［試算表］など）は開いていない扱いにする
    const on = (k) => !!st[k] && !!t.querySelector(`.tool-head[data-tool="${k}"]`);
    const names = ['calc', 'memo', 'given', 'notes'];
    names.forEach((k) => t.classList.toggle(k + '-on', on(k)));
    // iPad・PC：右の列から外してウィンドウにした道具（開いているときだけ。閉じると右の列のつまみに戻る）
    const fl = (k) => canFloat() && on(k) && !!toolFloat[k];
    // 横向きの画面（iPad 横・PC）：試算表は最初から左に置く（動かすまで。整理事項などは右の列）
    const sl = (k) => canFloat() && k === 'given' && landMq.matches && on(k) && !toolFloat[k];
    // 左の試算表と移動した道具は、右列のスクロールで切れないように列の外へ出す。
    // 閉じるときや縦向きに戻すときは、同じ要素を元の順番に戻す。
    names.forEach((k, i) => {
      const el = toolEl(t, k);
      if (!el) return;
      if (fl(k) || sl(k)) {
        if (el.parentElement !== t) t.append(el);
      } else if (el.parentElement !== col) {
        const next = names.slice(i + 1).map((n) => toolEl(t, n)).find((n) => n && n.parentElement === col);
        col.insertBefore(el, next || col.querySelector('.tools-reset'));
      }
      el.classList.toggle('float', fl(k));
      el.classList.toggle('slot-l', sl(k));
      if (fl(k)) { floatClamp(toolFloat[k]); floatPlace(el, toolFloat[k], k); }
      else ['left', 'top', 'width', 'height', 'maxHeight', 'zIndex'].forEach((p) => { el.style[p] = ''; });
    });
    // any-on：右の列に開いている道具がある（問題欄の右に列の幅を空ける）
    const anyOn = names.some((k) => on(k) && !fl(k) && !sl(k));
    t.classList.toggle('any-on', anyOn);
    // 左の試算表のぶん、問題欄の左も空ける（問題欄が狭くなりすぎるときは空けずに重ねる）
    let leftRes = false;
    if (sl('given')) {
      const lw = toolEl(t, 'given').offsetWidth;
      document.documentElement.style.setProperty('--lw', lw + 'px');
      leftRes = window.innerWidth - (lw + 32) - (anyOn ? col.offsetWidth + 32 : 80) >= 440;
    }
    t.classList.toggle('left-res', leftRes);
    t.classList.toggle('has-float', canFloat() && Object.keys(toolFloat).length > 0);
    t.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-expanded', String(!!st[b.dataset.tool])));
    memoShowMode();
    positionNext();
  }
  // iPad 縦・PC：メモの高さを電卓と同じにする（電卓を隠していても同じ高さのまま）。
  // 電卓とメモが画面に入りきらないときは、電卓の下の残りの高さにする（最低 200px）。
  // 実際に使うかどうかは CSS の @media で決まる（--memo-h を使う画面だけ効く）
  function memoFitHeight() {
    const t = document.getElementById('tools');
    if (!t || !toolSide() || !t.classList.contains('memo-on') || t.querySelector('.memo-tool.float')) return;
    const calc = t.querySelector('.calc-tool');
    const maxH = parseFloat(getComputedStyle(t.querySelector('.tools-col')).maxHeight) || window.innerHeight - 88;
    if (calc.classList.contains('float')) { // 電卓をウィンドウにしているときは、右の列の上からメモを置く
      t.style.setProperty('--memo-h', Math.max(200, Math.min(420, maxH - 60)) + 'px');
      return;
    }
    const shown = t.classList.contains('calc-on');
    if (!shown) t.classList.add('calc-on'); // 隠しているときも一瞬だけ開いた状態にして高さを測る（画面には出ない）
    const calcH = calc.offsetHeight;
    if (!shown) t.classList.remove('calc-on');
    t.style.setProperty('--memo-h', Math.max(200, Math.min(calcH, maxH - calcH - 10)) + 'px');
  }
  function toolToggle(name) {
    const side = toolSide(), st = toolOpen[side ? 'side' : 'phone'];
    st[name] = !st[name];
    if (!side && st[name]) Object.keys(st).forEach((k) => { if (k !== name) st[k] = false; }); // スマホは画面が狭いので1つずつ
    if (side) {
      if (st[name] && !toolFloat[name] && !(name === 'given' && landMq.matches)) activeSideTool = name;
      local.set('boki.toolsSide', toolOpen.side);
    }
    toolsApply();
    // iPad・PC：右の列の下のほうにある試算表・整理事項を開いたら、列をスクロールして見えるようにする
    const t = document.getElementById('tools'), el = t && t.querySelector('.ref-' + name);
    if (side && st[name] && el && el.parentElement.matches('.tools-col:not(.tabbed)')) {
      const col = el.parentElement, top = el.offsetTop;
      col.scrollTop = Math.min(top, Math.max(col.scrollTop, top + el.offsetHeight - col.clientHeight));
    }
    if (side || (st[name] && el)) guideScrollRefs();
    const w = t && toolEl(t, name);
    if (w && (w.classList.contains('float') || w.classList.contains('slot-l'))) w.style.zIndex = ++floatZ; // 開いたウィンドウをいちばん手前に
  }
  window.addEventListener('resize', toolsApply);

  // ----- iPad・PC：電卓・メモ・試算表・整理事項をウィンドウのように動かす・大きさを変える -----
  // 見出しをドラッグすると右の列から外れ、好きな場所に置ける。位置と大きさは保存し、［配置を元に戻す］で右の列に戻す。
  // PC（マウス）は端（左・右・下・左下・右下）のドラッグで大きさも変えられる（電卓は幅に合わせて倍率を変え、高さは中身に合わせる）。
  // iPad（指）は動かすだけ（端のつまみは出さない。大きさは右の列にあったときのまま）
  const floatMq = window.matchMedia('(min-width: 641px) and (min-height: 560px) and (pointer: fine)'); // 大きさを変えられる画面
  const canFloat = () => toolsMq.matches;
  // 位置と大きさは画面の向き（縦 p／横 l）ごとに覚える（iPad を回したとき、それぞれの置き方に戻る）
  const landMq = window.matchMedia('(orientation: landscape)');
  let floatAll = local.get('boki.toolsFloat', {}) || {};
  if (!floatAll.p && !floatAll.l) floatAll = Object.keys(floatAll).length ? { l: floatAll } : {}; // 前の形（向きなし）は横向きとして使う
  let floatO = '', toolFloat = {};
  function floatSync() {
    const o = landMq.matches ? 'l' : 'p';
    if (o !== floatO) { floatO = o; toolFloat = floatAll[o] || (floatAll[o] = {}); }
  }
  let floatZ = 40, fdrag = null, fdragAt = 0, fdragK = '';
  const toolEl = (t, k) => { const h = t.querySelector(`.tool-head[data-tool="${k}"]`); return h && h.closest('.tool'); };
  const FLOAT_MIN = { w: 220, h: 140 };
  // 画面の外に出ないようにする（ブラウザの窓を小さくしたときも見出しが画面に残るように）
  function floatClamp(r) {
    const vw = window.innerWidth, vh = window.innerHeight;
    if (r.w) r.w = Math.max(FLOAT_MIN.w, Math.min(r.w, vw - 16));
    if (r.h) r.h = Math.max(FLOAT_MIN.h, Math.min(r.h, vh - 16));
    r.x = Math.round(Math.min(Math.max(r.x, 0), vw - Math.min(r.w || 160, 160)));
    r.y = Math.round(Math.min(Math.max(r.y, 0), vh - 48));
  }
  function floatPlace(el, r, k) {
    if (floatFits(k)) return floatFit(el, r);
    el.style.left = r.x + 'px';
    el.style.top = r.y + 'px';
    if (k !== 'calc') { el.style.width = r.w + 'px'; el.style.height = r.h + 'px'; } // 電卓の幅は倍率で決まる
  }
  // iPad の試算表・整理事項：大きさは変えられないので、中身に合わせた大きさにして（CSS）、
  // 画面からはみ出さないところまで寄せる（はみ出すほど長いときだけ中でスクロール）
  const floatFits = (k) => !floatMq.matches && (k === 'given' || k === 'notes');
  function floatFit(el, r) {
    const vw = window.innerWidth, vh = window.innerHeight;
    ['width', 'height', 'maxHeight'].forEach((p) => { el.style[p] = ''; });
    el.style.left = r.x + 'px';
    el.style.top = r.y + 'px';
    const w = el.offsetWidth, h = el.offsetHeight;
    r.x = Math.round(Math.max(0, Math.min(r.x, vw - w - 8)));
    r.y = Math.round(Math.max(0, Math.min(r.y, vh - h - 8)));
    el.style.left = r.x + 'px';
    el.style.top = r.y + 'px';
    el.style.maxHeight = (vh - r.y - 8) + 'px';
  }
  $app.addEventListener('pointerdown', (e) => {
    if (!canFloat() || e.button !== 0) return;
    const tool = e.target.closest && e.target.closest('#tools .tool');
    if (!tool) return;
    if (tool.classList.contains('float') || tool.classList.contains('slot-l')) tool.style.zIndex = ++floatZ; // 触ったウィンドウを手前に
    const k = tool.querySelector('.tool-head').dataset.tool;
    const rs = floatMq.matches && e.target.closest('.rs'), head = e.target.closest('.tool-head');
    // 隠しているつまみ・見出しのボタンや［閉じる］は動かさない（クリックとして扱う）
    if (!toolOpen.side[k] || (!rs && (!head || e.target.closest('button, .tool-tg')))) return;
    const r = tool.getBoundingClientRect();
    fdrag = { k, tool, el: rs || head, pid: e.pointerId, mode: rs ? rs.dataset.rs : 'move', sx: e.clientX, sy: e.clientY, o: { x: r.left, y: r.top, w: r.width, h: r.height }, moved: false, slop: e.pointerType === 'mouse' ? 5 : 10 };
    e.preventDefault(); // 文字の選択を始めない
  });
  $app.addEventListener('pointermove', (e) => {
    const d = fdrag;
    if (!d || e.pointerId !== d.pid) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved) {
      if (Math.abs(dx) + Math.abs(dy) < d.slop) return; // 少し動かしただけならクリック（開閉）のまま
      d.moved = true;
      if (!toolFloat[d.k]) { // 右の列（横向きの試算表は左の置き場所）から外す（今の位置・大きさのまま）
        toolFloat[d.k] = d.k === 'calc' ? { x: d.o.x, y: d.o.y } : { x: d.o.x, y: d.o.y, w: d.o.w, h: d.o.h };
        toolsApply();
      }
      // 要素の親を変えるとキャプチャが解除されるため、移動後に指やマウスを追う。
      try { d.el.setPointerCapture(d.pid); } catch (err) { /* 取れなくても動く */ }
      d.tool.style.zIndex = ++floatZ;
      document.body.classList.add('tool-dragging', d.mode === 'move' ? 'drag-move' : 'drag-rs-' + d.mode);
    }
    const r = toolFloat[d.k], o = d.o, m = d.mode;
    if (m === 'move') { r.x = o.x + dx; r.y = o.y + dy; }
    else if (d.k === 'calc') {
      // 電卓：幅から倍率を決める（左の端を動かしたときは右の端をそのままにする）
      const tw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tw')) || 326;
      zoomTo('calc', Math.round(((m.includes('w') ? o.w - dx : o.w + dx) / tw) * 100));
      if (m.includes('w')) r.x = o.x + o.w - d.tool.getBoundingClientRect().width;
    } else {
      if (m.includes('e')) r.w = Math.max(FLOAT_MIN.w, o.w + dx);
      if (m.includes('w')) { r.w = Math.max(FLOAT_MIN.w, o.w - dx); r.x = o.x + o.w - r.w; }
      if (m.includes('s')) r.h = Math.max(FLOAT_MIN.h, o.h + dy);
    }
    floatClamp(r);
    floatPlace(d.tool, r, d.k);
    if (d.k === 'memo' && m !== 'move') memoDraw();
  });
  function fdragEnd(e) {
    const d = fdrag;
    if (d && e && e.pointerId !== d.pid) return; // 別の指が離れただけ
    fdrag = null;
    if (!d || !d.moved) return;
    document.body.classList.remove('tool-dragging', 'drag-move', 'drag-rs-' + d.mode);
    local.set('boki.toolsFloat', floatAll);
    fdragAt = Date.now(); fdragK = d.k; // ドラッグの終わりのクリック（タップ）で、動かした道具を開閉しない
    toolsApply();
  }
  $app.addEventListener('pointerup', fdragEnd);
  $app.addEventListener('pointercancel', fdragEnd);
  function floatReset(k) {
    // 列へ戻した道具がほかのタブの裏に隠れないようにする。
    const returning = (k ? [k] : Object.keys(toolFloat)).find(name =>
      toolOpen.side[name] && !(name === 'given' && landMq.matches));
    if (returning) activeSideTool = returning;
    if (k) delete toolFloat[k]; else { floatAll = {}; floatO = ''; floatSync(); }
    local.set('boki.toolsFloat', floatAll);
    toolsApply();
  }
  // 端をつかんで大きさを変える場所（PC で開いている道具だけ CSS で出す。iPad は出さない）
  // ウィンドウの見出しの［右に戻す］（ウィンドウにしているときだけ CSS で出す）
  // ウィンドウの［元に戻す］（右の列、横向きの試算表は左の置き場所へ）。iPad の試算表・整理事項は文字なしの U ターンの印（CSS で切り替える）
  const dockHtml = (k) => `<button type="button" class="dock-btn" data-dock="${k}" title="元の場所に戻す" aria-label="元の場所に戻す"><span class="dock-tx">元に戻す</span><svg class="dock-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg></button>`;
  const rsHtml = () => ['e', 'w', 's', 'se', 'sw'].map((m) => `<span class="rs rs-${m}" data-rs="${m}" aria-hidden="true"></span>`).join('');
  // スマホでメモにキーボード入力するとき：キーボードで画面の下が隠れるので、
  // 見えている範囲（visualViewport）にメモを収めて［全部消す］まで見えるようにする
  const vv = window.visualViewport;
  let vvFull = vv ? vv.height : 0, vvW = vv ? vv.width : 0;
  function memoKbFit() {
    const t = document.getElementById('tools');
    if (!vv || !t) return;
    const ta = document.getElementById('memo-text');
    const typing = !toolSide() && !!ta && document.activeElement === ta;
    if (vv.width !== vvW) { vvW = vv.width; vvFull = typing ? 0 : vv.height; } // 画面の向きが変わった
    if (!typing) vvFull = Math.max(vvFull, vv.height);
    const kb = typing && vv.height < vvFull - 120; // 見える高さが大きく減った＝キーボードが出ている
    t.classList.toggle('kb', kb);
    if (kb) {
      t.style.setProperty('--kb-top', Math.round(vv.offsetTop + 8) + 'px');
      t.style.setProperty('--kb-h', Math.round(vv.height - 16) + 'px');
    }
  }
  if (vv) { vv.addEventListener('resize', memoKbFit); vv.addEventListener('scroll', memoKbFit); }
  $app.addEventListener('focusin', memoKbFit);
  $app.addEventListener('focusout', () => setTimeout(memoKbFit, 0));
  // ［1つ戻す］［全部消す］などを押してもメモからフォーカスが外れない（キーボードが閉じて位置がずれない）ようにする
  $app.addEventListener('mousedown', (e) => {
    if (e.target.closest && e.target.closest('#tools .memo-actions button, #tools .seg-mini button, #tools .zoom button') && document.activeElement && document.activeElement.id === 'memo-text') e.preventDefault();
  });
  [toolsMq, landMq].forEach((mq) => { if (mq.addEventListener) mq.addEventListener('change', toolsApply); else if (mq.addListener) mq.addListener(toolsApply); });

  // ----- メモ（手書き／キーボード） -----
  const touchFirst = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const memo = { strokes: [], text: '', mode: local.get('boki.memoMode', null) || (touchFirst ? 'hand' : 'text') };
  let drawing = null;

  // ----- 電卓・メモの大きさ（倍率ボタン、5%刻み） -----
  // 電卓は全体を拡大縮小、メモはキーボード入力の文字だけ（手書きは対象外）。
  // 試算表・整理事項（ref）は中身の表・文章を拡大縮小（2つで同じ倍率。iPad・PC の右の列だけ）。
  // スマホ・iPad のメモは 100% 未満にすると入力時に画面が勝手に拡大されるので 100% から
  const ZOOM_MIN = { calc: 50, memo: touchFirst ? 100 : 50, ref: 50 }, ZOOM_MAX = 200;
  const zoom = Object.assign({ calc: 100, memo: 100, ref: 100 }, local.get('boki.zoom', {}));
  zoom.memo = Math.max(zoom.memo, ZOOM_MIN.memo);
  // 倍率は <html> に CSS 変数で入れる（電卓の幅に合わせて問題欄の右の余白も変えるため）
  const zoomVars = () => { ['calc', 'memo', 'ref'].forEach((n) => document.documentElement.style.setProperty('--' + n + '-z', String(zoom[n] / 100))); };
  zoomVars();
  const zoomHtml = (name, label) => `<span class="zoom" data-zoom-box="${name}" role="group" aria-label="${label}の大きさ">
      <button type="button" data-zoom="${name}:-5" aria-label="${label}を小さく">−</button><button type="button" class="zoom-v" data-zoom="${name}:0" aria-label="${label}の大きさを100%に戻す">${zoom[name]}%</button><button type="button" data-zoom="${name}:5" aria-label="${label}を大きく">＋</button></span>`;
  function zoomSet(name, d) {
    zoomTo(name, d === 0 ? 100 : zoom[name] + d);
  }
  function zoomTo(name, v) {
    zoom[name] = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN[name], v));
    local.set('boki.zoom', zoom);
    zoomVars();
    const t = document.getElementById('tools');
    if (!t) return;
    t.querySelectorAll(`[data-zoom-box="${name}"] .zoom-v`).forEach((b) => { b.textContent = zoom[name] + '%'; });
    layoutToolColumn(t);
  }

  function memoShowMode() {
    const t = document.getElementById('tools');
    if (!t) return;
    t.querySelectorAll('[data-memo="hand"],[data-memo="text"]').forEach((b) => b.classList.toggle('on', b.dataset.memo === memo.mode));
    t.querySelector('#memo-canvas').hidden = memo.mode !== 'hand';
    t.querySelector('#memo-text').hidden = memo.mode !== 'text';
    t.querySelector('[data-memo="undo"]').hidden = memo.mode !== 'hand';
    t.querySelector('[data-zoom-box="memo"]').hidden = memo.mode !== 'text';
    layoutToolColumn(t);
  }
  function memoCtx(cv) {
    const ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.2; ctx.strokeStyle = '#1f2933'; ctx.fillStyle = '#1f2933';
    return ctx;
  }
  // 見えているときにキャンバスの大きさを合わせて全部描き直す
  function memoDraw() {
    const cv = document.getElementById('memo-canvas');
    if (!cv || !cv.offsetWidth) return;
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const ctx = memoCtx(cv);
    ctx.clearRect(0, 0, w, h);
    memo.strokes.forEach((s) => memoStroke(ctx, s, 0));
  }
  function memoStroke(ctx, s, from) {
    if (s.length === 1) { ctx.beginPath(); ctx.arc(s[0][0], s[0][1], 1.3, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.beginPath();
    ctx.moveTo(s[Math.max(0, from - 1)][0], s[Math.max(0, from - 1)][1]);
    for (let i = Math.max(1, from); i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
    ctx.stroke();
  }
  function memoAct(k) {
    if (k === 'hand' || k === 'text') { memo.mode = k; local.set('boki.memoMode', k); memoShowMode(); return; }
    if (k === 'undo') { memo.strokes.pop(); memoDraw(); return; }
    if (k === 'clear') {
      if (memo.mode === 'hand') { memo.strokes = []; memoDraw(); }
      else { memo.text = ''; const ta = document.getElementById('memo-text'); if (ta) ta.value = ''; }
    }
  }
  const memoPt = (cv, e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  $app.addEventListener('pointerdown', (e) => {
    const cv = e.target.closest && e.target.closest('#memo-canvas');
    if (!cv || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
    drawing = { id: e.pointerId, cv, pts: [memoPt(cv, e)] };
    memo.strokes.push(drawing.pts);
    memoStroke(memoCtx(cv), drawing.pts, 0);
  });
  $app.addEventListener('pointermove', (e) => {
    if (!drawing || e.pointerId !== drawing.id) return;
    e.preventDefault();
    const n = drawing.pts.length;
    (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach((ev) => drawing.pts.push(memoPt(drawing.cv, ev)));
    if (drawing.pts.length === n) drawing.pts.push(memoPt(drawing.cv, e));
    memoStroke(memoCtx(drawing.cv), drawing.pts, n);
  });
  // iPhone で手書き欄を続けてタップしたとき、文字の選択・拡大・長押しメニューが出ないようにする
  const memoNoGesture = (e) => { if (e.target.closest && e.target.closest('#memo-canvas')) e.preventDefault(); };
  ['touchstart', 'touchmove', 'touchend', 'dblclick', 'contextmenu', 'selectstart'].forEach((t) => $app.addEventListener(t, memoNoGesture, { passive: false }));
  $app.addEventListener('dblclick', (e) => { if (e.target.closest && e.target.closest('#tools') && !e.target.closest('#memo-text')) e.preventDefault(); });
  const memoEnd = (e) => { if (drawing && e.pointerId === drawing.id) drawing = null; };
  $app.addEventListener('pointerup', memoEnd);
  $app.addEventListener('pointercancel', memoEnd);

  function memoHtml() {
    return `<section class="tool memo-tool" aria-label="メモ">
        <div class="tool-head" data-tool="memo" role="button" tabindex="0"><h4>メモ</h4>
          <span class="seg-mini"><button type="button" data-memo="hand">手書き</button><button type="button" data-memo="text">キーボード</button></span>
          ${dockHtml('memo')}<span class="tool-tg"></span></div>
        <div class="tool-body">
          <canvas id="memo-canvas" class="memo-canvas" aria-label="手書きメモ"></canvas>
          <textarea id="memo-text" class="memo-text" placeholder="計算の途中や気づいたことをメモ" aria-label="メモ">${esc(memo.text)}</textarea>
          <div class="memo-actions">${zoomHtml('memo', 'メモの文字')}<button type="button" class="btn small ghost" data-memo="undo">1つ戻す</button><button type="button" class="btn small ghost" data-memo="clear">全部消す</button></div>
        </div>
        ${rsHtml()}
      </section>`;
  }

  // ----- 電卓 -----
  const calc = { expr: '', prev: '', done: false, err: false };
  const CALC_OPS = '+−×÷';

  // 式を計算する（×÷を先に計算）。式が空なら null、0で割ったら NaN
  function calcEval(expr) {
    const s = expr.replace(/[+−×÷]$/, '');
    if (!s || s === '−') return null;
    const parts = s.split(/([+−×÷])/);
    const val = (t) => { const p = t.endsWith('%'); const n = Number((p ? t.slice(0, -1) : t) || 0); return p ? n / 100 : n; };
    const terms = [val(parts[0])], ops = [];
    for (let i = 1; i < parts.length; i += 2) {
      const op = parts[i], n = val(parts[i + 1]);
      if (op === '×') terms.push(terms.pop() * n);
      else if (op === '÷') { if (n === 0) return NaN; terms.push(terms.pop() / n); }
      else { ops.push(op); terms.push(n); }
    }
    let r = terms[0];
    ops.forEach((op, i) => { r = op === '+' ? r + terms[i + 1] : r - terms[i + 1]; });
    return Number(r.toFixed(8)); // 0.1+0.2 のような誤差をならす
  }
  const calcFmt = (n) => n.toLocaleString('ja-JP', { maximumFractionDigits: 8 });
  const calcExprFmt = (e) => e.replace(/(\d+)(\.\d*)?/g, (m, i, d) => Number(i).toLocaleString('ja-JP') + (d || ''));
  const calcToExpr = (n) => (n < 0 ? '−' : '') + String(Math.abs(n));

  function calcKey(k) {
    if (k === 'put') { calcPut(); return; }
    if (k === 'c') { Object.assign(calc, { expr: '', prev: '', done: false, err: false }); calcShow(); return; }
    if (calc.done && k === '=') { calcShow(); return; }
    if (calc.done) {
      // 計算後：数字なら新しい計算、演算子なら答えの続きから
      const keep = CALC_OPS.includes(k) || k === '%';
      Object.assign(calc, { expr: keep && !calc.err ? calc.expr : '', prev: '', done: false, err: false });
      if (k === 'bs') { calcShow(); return; }
    }
    let e = calc.expr;
    const cur = (e.match(/[\d.]*%?$/) || [''])[0];
    const last = e.slice(-1);
    if (/^\d$/.test(k) || k === '00') {
      if (cur.endsWith('%') || cur.replace('.', '').length >= 12) return calcShow();
      if (cur === '0') e = e.slice(0, -1) + (k === '00' ? '0' : k);
      else e += (k === '00' && cur === '') ? '0' : k;
    } else if (k === '.') {
      if (cur.includes('.') || cur.endsWith('%')) return calcShow();
      e += cur === '' ? '0.' : '.';
    } else if (CALC_OPS.includes(k)) {
      if (e === '' || e === '−') e = k === '−' ? '−' : '';
      else if (CALC_OPS.includes(last)) e = e.slice(0, -1) + k;
      else e += k;
    } else if (k === '%') {
      if (/\d/.test(last)) e += '%';
    } else if (k === 'bs') {
      e = e.slice(0, -1);
    } else if (k === '=') {
      const r = calcEval(e);
      if (r == null) return calcShow();
      calc.prev = calcExprFmt(e) + ' =';
      calc.done = true;
      calc.err = isNaN(r);
      e = calc.err ? '' : calcToExpr(r);
    }
    calc.expr = e;
    calcShow();
  }

  function calcShow() {
    const ex = document.getElementById('calc-expr'), v = document.getElementById('calc-val');
    if (!ex || !v) return;
    if (calc.done) {
      ex.textContent = calc.prev;
      v.textContent = calc.err ? 'エラー（0では割れません）' : calcFmt(calcEval(calc.expr));
    } else {
      ex.textContent = calcExprFmt(calc.expr);
      const cur = (calc.expr.match(/[\d.]*%?$/) || [''])[0];
      v.textContent = cur ? calcExprFmt(cur) : (calc.expr === '−' ? '−' : '0');
    }
    v.classList.toggle('err', calc.err);
    const put = $app.querySelector('.lesson-calc .calc-put');
    if (put) {
      put.disabled = !calc.expr || calc.expr==='−' || calc.err;
      document.getElementById('calc-note').textContent='';
    }
  }

  // 計算結果（計算途中ならそこまでの値）を解答欄に入れる
  // 仕訳問題では、最後に選んだ金額欄に入れる
  let calcTarget = null;
  function resetCalc() {
    Object.assign(calc, { expr: '', prev: '', done: false, err: false });
    calcTarget = null;
  }
  $app.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches('#je input.amt, .sheet input.amt')) calcTarget = e.target; });
  function calcPut() {
    const je = $app.querySelector('#je') || $app.querySelector('.answer-area .sheet-grid');
    const el = je ? (calcTarget && je.contains(calcTarget) ? calcTarget : null) : $app.querySelector('#num, #tnum');
    const lesson = $app.querySelector('.lesson-calc');
    if (lesson && !calc.done) calcKey('=');
    const note = document.getElementById('calc-note');
    if (je && !el) { if (note) note.textContent = '先に、入れたい金額欄をタップしてください。'; return; }
    const r = calcEval(calc.expr);
    if (!el || el.disabled || r == null || isNaN(r)) return;
    if (note) note.textContent = je ? '最後にタップした金額欄に入ります。' : '';
    if (lesson && r<0) {
      note.textContent = 'この問題の解答欄には、0以上の数を入れてください。';
      return;
    }
    el.value = calcFmt(r);
    el.dispatchEvent(new Event('input', { bubbles: true })); // 貸借の合計を更新
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
    if (lesson) {
      if (!toolSide()) lesson.open=false;
      if (!touchFirst) el.focus({preventScroll:true});
      el.closest('.tq-num').scrollIntoView({block:'nearest'});
    }
  }

  // 練習とレッスンでキーの配置と計算方法を共通にする。
  function calcPadHtml() {
    const keys = [['C', 'c', 'fn'], ['⌫', 'bs', 'fn'], ['%', '%', 'fn'], ['÷', '÷', 'op'],
      '7', '8', '9', ['×', '×', 'op'], '4', '5', '6', ['−', '−', 'op'],
      '1', '2', '3', ['+', '+', 'op'], '0', '00', '.', ['=', '=', 'eq']];
    return `<div class="calc-disp"><div class="calc-expr" id="calc-expr"></div><div class="calc-val" id="calc-val">0</div></div>
          <div class="calc-keys">${keys.map((k) => {
            const [label, key, cls] = Array.isArray(k) ? k : [k, k, ''];
            return `<button type="button" class="${cls}" data-calc="${key}" aria-label="${key === 'bs' ? '1文字消す' : key === 'c' ? 'クリア' : label}">${label}</button>`;
          }).join('')}</div>`;
  }

  // レッスンでは入力中の設問だけで使う。誤答時は同じ回答記録を使って式を残す。
  function lessonCalcHtml(response) {
    if (toolsQ !== response) {
      toolsQ = response;
      resetCalc();
    }
    return `<details id="calc" class="lesson-calc" ${toolSide()?'open':''}>
      <summary><svg width="19" height="22" viewBox="0 0 20 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
        <rect x="2" y="1" width="16" height="22" rx="3"/><path d="M6 6h8M6 11h.2m3.8 0h.2m3.8 0h.2M6 15h.2m3.8 0h.2m3.8 0v4M6 19h.2m3.8 0h.2"/>
      </svg>電卓</summary>
      <div class="lesson-pad">
        ${calcPadHtml()}
        <button type="button" class="btn ghost calc-put" data-calc="put" aria-label="計算結果を解答欄に入れる">解答欄に入れる</button>
      </div>
      <p id="calc-note" role="status"></p>
    </details>`;
  }

  function calcHtml(q, locked) {
    const je = q.type === 'journal' || q.type === 'sheet';
    return `<section class="tool calc-tool" id="calc" aria-label="電卓">
        <div class="tool-head" data-tool="calc" role="button" tabindex="0"><h4>電卓</h4>${zoomHtml('calc', '電卓')}${dockHtml('calc')}<span class="tool-tg"></span></div>
        <div class="tool-body calc-body">
          ${calcPadHtml()}
          <div class="calc-put-row"><button type="button" class="calc-c2" data-calc="c" aria-label="クリア">C</button>${locked ? '<button type="button" class="btn small ghost calc-put void" tabindex="-1" aria-hidden="true" disabled>計算結果を入れる</button>'
            : `<button type="button" class="btn small ghost calc-put" data-calc="put">${je ? '計算結果を金額欄に入れる' : '計算結果を解答欄に入れる'}</button>`}</div>
          <!-- .calc-c2：PC だけ「0」の下にもう1つ C を出す（ほかの画面では出さない） -->
          ${je && !locked ? '<p class="calc-note" id="calc-note">最後にタップした金額欄に入ります。</p>' : '<p class="calc-note void" aria-hidden="true">最後にタップした金額欄に入ります。</p>'}
          <!-- .void：iPad 縦・PC では見えない形で場所だけ取り、問題の種類や解答後でも電卓の高さを変えない（ほかの画面では出さない） -->
        </div>
        ${rsHtml()}
      </section>`;
  }

  // 電卓とメモをまとめた道具パネル（位置はCSSで画面に合わせる）
  // 別の問題に移ったら、電卓とメモを空にする（同じ問題で解答・答え合わせをしたときはそのまま）
  let toolsQ = null;
  // スマホの［試算表］［整理事項］：問題文の下の資料と同じものを、それぞれ別のパネルで前面に出す
  // （パネルの見出しに資料の名前を出すので、中の見出しは CSS で隠す）
  function refParts(q) {
    if (q.type !== 'sheet') return [];
    const parts = [], g = q.given || [];
    if (g.length) {
      const name = g.length === 1 ? g[0].title : '問題の資料';
      parts.push({ key: 'given', name, fab: g.every((x) => x.title.includes('試算表')) ? '試算表' : '資料', html: givenTablesHtml(q) });
    }
    if (q.notes && q.notes.length) {
      const name = q.notesTitle || '決算整理事項';
      parts.push({ key: 'notes', name, fab: name === '決算整理事項' ? '整理事項' : name, html: notesBoxHtml(q) });
    }
    return parts;
  }
  function refHtml(p) {
    return `<section class="tool ref-tool ref-${p.key}" aria-label="${esc(p.name)}">
        <div class="tool-head" data-tool="${p.key}" role="button" tabindex="0"><h4><span class="nm-long">${esc(p.name)}</span><span class="nm-short">${esc(p.fab)}</span></h4>${zoomHtml('ref', '資料')}${dockHtml(p.key)}<span class="tool-tg"></span></div>
        <div class="tool-body ref-body${p.key === 'given' && p.name !== '問題の資料' ? ' one' : ''}">${p.html}</div>
        ${rsHtml()}
      </section>`;
  }
  function toolsHtml(q, locked) {
    if (q !== toolsQ) {
      toolsQ = q;
      const has = refParts(q).map((p) => p.key);
      ['given', 'notes'].forEach((k) => { if (!has.includes(k)) toolOpen.phone[k] = false; });
      resetCalc();
      memo.strokes = [];
      memo.text = '';
    }
    const refs = refParts(q);
    return `<div class="tools" id="tools">
        <div class="tools-col">
          <div class="tool-tabs" role="group" aria-label="表示する道具">
            <button type="button" data-tool-tab="calc">電卓</button>
            <button type="button" data-tool-tab="memo">メモ</button>
            ${refs.map(p => `<button type="button" data-tool-tab="${p.key}">${esc(p.fab)}</button>`).join('')}
          </div>
          ${calcHtml(q, locked)}
          ${memoHtml()}
          ${refs.map(refHtml).join('')}
          <button type="button" class="tools-reset" data-tools-reset>配置を元に戻す</button>
        </div>
        <div class="fab-row">
          ${refs.map((p) => `<button type="button" class="fab${p.fab.length >= 4 ? ' fab-sm' : ''}" data-tool="${p.key}" aria-label="${esc(p.name)}">${esc(p.fab)}</button>`).join('')}
          <button type="button" class="fab" data-tool="memo" aria-label="メモ">メモ</button>
          <button type="button" class="fab" data-tool="calc" aria-label="電卓">電卓</button>
        </div>
      </div>`;
  }

  // ---------- 模擬テスト ----------

  const smallPool=g=>QUESTIONS.filter(q=>q.grade===g&&q.type!=='sheet'&&q.cat!=='intro');
  function viewTestSetup() {
    const g=state.grade, total=smallPool(g).length, three=g===3;
    return `<div class="page-head"><button class="back" data-act="nav" data-arg="home">← ホーム</button><h2>${g}級　テスト</h2></div>
      <div class="card">
        <h3>小問テスト</h3>
        <p class="muted">仕訳・計算・選択問題が対象です。入門と総合問題は含みません。制限時間はテスト全体で計ります。</p>
        <h3>出題数</h3>
        <div class="seg" id="seg-n">${[10,20,total].map((n,i)=>`<label><input type="radio" name="n" value="${n}" ${i===0?'checked':''}><span>${n===total?'全':''}${n}問</span></label>`).join('')}</div>
        <h3>時間の目安</h3>
        <div class="seg" id="seg-t">
          <label><input type="radio" name="t" value="3" checked><span>1問3分</span></label>
          <label><input type="radio" name="t" value="2"><span>1問2分</span></label>
          <label><input type="radio" name="t" value="0"><span>制限なし</span></label>
        </div>
        <h3>出題順</h3>
        <div class="seg" id="seg-o">
          <label><input type="radio" name="o" value="rand" checked><span>ランダム</span></label>
          <label><input type="radio" name="o" value="new"><span>未回答を優先</span></label>
          <label><input type="radio" name="o" value="weak"><span>未回答・苦手を優先</span></label>
        </div>
        <h3>ヒントと記録</h3>
        <div class="seg" id="seg-mode">
          <label><input type="radio" name="mode" value="exam" checked><span>ヒントなし・記録する</span></label>
          <label><input type="radio" name="mode" value="hint"><span>ヒントあり・記録しない</span></label>
        </div>
        <div class="center"><button class="btn" data-act="startTest" id="start-small">小問テストを開始（30分）</button></div>
      </div>
      <div class="card mock-card">
        <h3>総合演習　${three?'60分・大問3つ':'90分・大問5つ'}</h3>
        <p>${three?'第1問　仕訳15問（45点）<br>第2問　勘定記入（20点）<br>第3問　決算（35点）':'第1問　商業簿記の仕訳5問（20点）<br>第2問　連結または株主資本（20点）<br>第3問　損益計算書（20点）<br>第4問　工業簿記の仕訳3問と原価計算（28点）<br>第5問　利益計画または差異分析（12点）'}</p>
        <p class="muted">試験時間に合わせたオリジナル演習です。上の小問テストの設定は使いません。ヒントなしで成績を記録します。表には正解した割合に応じて部分点を付けます。出題内容・採点方法は本試験と異なります。</p>
        <div class="center"><button class="btn" data-act="startMock">総合演習を開始（${three?60:90}分）</button></div>
      </div>`;
  }
  function startTest(mock=false) {
    const g=state.grade, val=k=>$app.querySelector(`input[name="${k}"]:checked`).value;
    const hint=!mock && val('mode')==='hint', list=[];
    let min;
    if(mock) {
      min=g===3?60:90;
      const pool=smallPool(g).filter(q=>q.type==='journal');
      const journals=(group,industrial,count,points)=>{
        const chosen=shuffle(pool.filter(q=>COST_CATEGORIES.includes(q.cat)===industrial)).slice(0,count);
        chosen.forEach((q,i)=>list.push({...makeQuestion(q),group,sub:i+1,points}));
      };
      const sheet=(group,points,cat)=>{
        const q=QRAND.pick(QUESTIONS.filter(x=>x.type==='sheet'&&x.grade===g&&(cat?x.cat===cat:x.group===group)));
        list.push({...makeQuestion(q),group,points});
      };
      if(g===3){
        journals(1,false,15,3); sheet(2,20,'ledger3'); sheet(3,35,'final3');
      } else {
        journals(1,false,5,4); sheet(2,20); sheet(3,20); journals(4,true,3,4); sheet(4,16); sheet(5,12);
      }
    } else {
      const n=Number(val('n'));
      list.push(...pickQuestions(smallPool(g),n,val('o')).map(makeQuestion));
      min=Number(val('t'))*list.length;
    }
    const start=Date.now();
    session={kind:'test',mock,hint,hintLv:list.map(()=>0),hintClosed:list.map(()=>[]),list,idx:0,answers:list.map(()=>null),start,endAt:min?start+min*60000:null};
    go('test');
  }
  const testName=s=>s.mock?'総合演習':s.hint?'小問テスト（ヒントあり）':'小問テスト';
  const testLabel=(q,i)=>q.group?`第${q.group}問 ${q.sub?`仕訳${q.sub}`:'総合'}・${q.points}点`:`第${i+1}問`;
  function pointsEarned(q,ans,correct) {
    if (q.type!=='sheet') return correct?q.points:0;
    const r=sheetScore(q,ans);
    return Math.floor(q.points*r.ok/r.n);
  }
  function groupTable(s) {
    const groups={};
    s.list.forEach((q,i)=>{
      const row=groups[q.group]??={max:0,score:0};
      row.max+=q.points;
      row.score+=pointsEarned(q,s.answers[i],s.results[i]);
    });
    return `<div class="card"><h3>大問ごとの得点</h3><table class="simple">${Object.entries(groups).map(([k,v])=>`<tr><td>第${k}問</td><td class="num">${v.score} / ${v.max}点</td></tr>`).join('')}</table><p class="muted">表の得点は配点に正解箇所の割合を掛け、小数点以下を切り捨てています。成績の正解数では、表は全箇所が合うと1問正解です。</p></div>`;
  }

  function saveTestAnswer() {
    if (!session || session.kind !== 'test' || state.view !== 'test') return;
    const q = session.list[session.idx];
    session.answers[session.idx] = readAnswer(q);
  }

  function viewTest() {
    const s = session, q = s.list[s.idx];
    const answeredCount = s.answers.filter((a, i) => !isBlank(s.list[i], a)).length;
    return `
      <div class="test-bar">
        <span>${state.grade}級 ${testName(s)}</span>
        <span>解答済み ${answeredCount}/${s.list.length}</span>
        <span id="timer" class="timer">${s.endAt ? '' : '時間制限なし'}</span>
      </div>
      <div class="qnav ${s.mock?'mock-nav':''}">${s.list.map((qq, i) => `<button class="${i === s.idx ? 'cur' : ''} ${isBlank(qq, s.answers[i]) ? '' : 'done'}" data-act="jump" data-arg="${i}">${s.mock ? qq.group+(qq.sub?'-'+qq.sub:qq.group===4?'-表':'') : i+1}</button>`).join('')}</div>
      <div class="card question">
        ${questionHead(q, testLabel(q,s.idx))}
        ${s.hint ? hintHtml(q, s.hintLv[s.idx], s.hintClosed[s.idx]) : ''}
        <div class="answer-area">${inputHtml(q, s.answers[s.idx], false)}</div>
        ${q.type !== 'choice' ? toolsHtml(q, false) : ''}
        <div class="btn-row">
          <button class="btn ghost" data-act="prev" ${s.idx === 0 ? 'disabled' : ''}>← 前へ</button>
          ${s.idx + 1 < s.list.length ? '<button class="btn ghost" data-act="testNext">次へ →</button>' : ''}
          <button class="btn" data-act="finish">提出して採点</button>
        </div>
      </div>
      <div class="center"><button class="link" data-act="abort">テストを中断する</button></div>`;
  }

  function tickTimer() {
    const el = document.getElementById('timer');
    if (!session || !session.endAt) return;
    const rest = Math.max(0, session.endAt - Date.now());
    if (el) {
      const m = Math.floor(rest / 60000), sec = Math.floor((rest % 60000) / 1000);
      el.textContent = `残り ${m}:${String(sec).padStart(2, '0')}`;
      el.classList.toggle('warn', rest < 60000);
    }
    if (rest <= 0) { saveTestAnswer(); finishTest(true); }
  }

  function finishTest(timeup) {
    const s = session;
    if (timerId) { clearInterval(timerId); timerId = null; }
    const results = s.list.map((q, i) => check(q, s.answers[i]));
    const correct = results.filter(Boolean).length;
    const score = s.mock ? s.list.reduce((sum,q,i)=>sum+pointsEarned(q,s.answers[i],results[i]),0) : Math.round((correct / s.list.length) * 100);
    if (!s.hint) { // ヒントありテストは成績・苦手リスト・履歴に記録しない
      results.forEach((ok, i) => recordResult(s.list[i], ok,s.answers[i]));
      data.history = data.history.concat([{ date: Date.now(), grade: state.grade, mock:s.mock, score, correct, total: s.list.length, sec: Math.round((Date.now() - s.start) / 1000) }]).slice(-100);
      saveLocal();
    }
    closeModal(false);
    session = Object.assign({}, s, { kind: 'testResult', results, correct, score, timeup });
    go('testResult');
  }

  function viewTestResult() {
    const s = session;
    const pass = s.score >= 70;
    const byCat = {};
    s.list.forEach((q, i) => { const b = byCat[q.cat] || (byCat[q.cat] = { n: 0, c: 0 }); b.n++; if (s.results[i]) b.c++; });
    return `
      <div class="page-head"><h2>${testName(s)}　結果</h2></div>
      <div class="card center result-card ${pass ? 'pass' : 'fail'}">
        ${s.timeup ? '<p class="muted">時間切れのため自動で採点しました。</p>' : ''}
        ${s.hint ? `<p class="muted">ヒントありのテストなので、成績・苦手リスト・テスト履歴には記録していません。<br>ヒントを使った問題：${s.hintLv.filter((n) => n > 0).length}問</p>` : ''}
        <div class="big-score">${s.score}<small>点</small></div>
        <div class="pass-label">${pass ? '目標の70点に到達しました' : '目標の70点まであと' + (70 - s.score) + '点'}</div>
        <p>${s.correct} / ${s.list.length}問 正解${s.mock?'（表は全欄正解で1問）':''}</p>
        <p class="muted">この得点は学習の目安です。検定の合否を判定するものではありません。</p>
      </div>
      ${s.mock?groupTable(s):''}
      <div class="card">
        <h3>分野別の正解数</h3>
        <table class="simple">${Object.keys(byCat).map((c) => `<tr><td>${esc(catName(state.grade, c))}</td><td class="num">${byCat[c].c}/${byCat[c].n}</td><td class="bar-cell"><div class="progress thin"><div style="width:${(byCat[c].c / byCat[c].n) * 100}%"></div></div></td></tr>`).join('')}</table>
      </div>
      <div class="card">
        <h3>問題ごとの見直し</h3>
        ${s.list.map((q, i) => `
          <details class="review-item ${s.results[i] ? 'ok' : 'ng'}">
            <summary><span class="mark">${s.results[i] ? '◯' : '✕'}</span>${testLabel(q,i)}　${esc(q.q.split('\n')[0].slice(0, 40))}${q.q.length > 40 ? '…' : ''}${s.hint && s.hintLv[i] ? `<span class="tag hint-tag">ヒント${s.hintLv[i]}</span>` : ''}</summary>
            <div class="review-body">${questionHead(q)}${feedbackHtml(q, s.answers[i], s.results[i])}</div>
          </details>`).join('')}
      </div>
      <div class="btn-row center"><button class="btn ghost" data-act="nav" data-arg="home">ホームへ</button><button class="btn ghost" data-act="nav" data-arg="testSetup">もう一度テスト</button>${!s.hint && s.correct<s.list.length?'<button class="btn" data-act="mistakes">今回の間違いを解き直す</button>':''}</div>`;
  }

  // ---------- 成績 ----------
  function sheetSummary(q) {
    const r = data.stats[q.id].sheet;
    return `<div class="sheet-summary"><b>${esc(q.topic || catName(q.grade,q.cat))}　${r.guided ? 'ヒント使用・' : ''}${r.ok} / ${r.n}箇所${r.guided ? '一致' : '正解'}</b>
      <button class="btn ghost small" data-act="one" data-arg="${q.id}">解き直す</button>
      ${r.missed.length ? `<p class="muted">見直す項目　${esc(r.missed.join('、'))}</p>` : ''}</div>`;
  }
  function recentSheets(g) {
    const items=QUESTIONS.filter(q=>q.grade===g && data.stats[q.id]?.sheet).sort((a,b)=>data.stats[b.id].t-data.stats[a.id].t);
    if(!items.length) return '';
    return `<div class="card"><h3>総合問題の直近の記録${progress.used() ? '（新版）' : ''}</h3>${items.map(sheetSummary).join('')}</div>`;
  }
  function viewHistory() {
    const g = state.grade;
    const hist = data.history.filter((h) => h.grade === g).slice().reverse();
    const d = (t) => { const x = new Date(t); return `${x.getMonth() + 1}/${x.getDate()} ${x.getHours()}:${String(x.getMinutes()).padStart(2, '0')}`; };
    return `
      <div class="page-head"><button class="back" data-act="nav" data-arg="home">← ホーム</button><h2>${g}級　成績</h2></div>
      ${progress.panel(g)}
      <div class="card">
        <h3>分野別の進み具合</h3>
        <table class="simple">${catsOf(g).map((c) => { const s = catSummary(g, c.id); return `<tr><td>${esc(c.name)}</td><td class="num">${s.mastered}/${s.total}</td><td class="num">${s.rate == null ? '—' : s.rate + '%'}</td><td class="bar-cell">${gaugeHtml(s.mastered, s.wrong, s.total, 'thin')}</td></tr>`; }).join('')}</table>
        ${gaugeLegend}
        <p class="muted">「3/5」は、その分野の5問のうち、直近の解答が正解だった問題が3問あるという意味です。正答率には過去の解答も含めます。</p>
        <p class="muted">「苦手を復習」には、前回間違えた問題と、直近${RECENT}回のうち${WEAK_RATE*100}％以上間違えた問題が入ります。${RECENT}回未満の場合は、これまでの解答で計算します。</p>
      </div>
      ${recentSheets(g)}
      <div class="card">
        <h3>テスト履歴</h3>
        ${hist.length ? `<table class="simple"><tr><th>日時</th><th>得点</th><th>正解</th><th>所要時間</th></tr>${hist.map((h) => `<tr><td>${d(h.date)}<br>${h.mock?'総合演習':'小問'}</td><td class="num ${h.score >= 70 ? 'pass-t' : ''}">${h.score}点</td><td class="num">${h.correct}/${h.total}</td><td class="num">${Math.floor(h.sec / 60)}分${h.sec % 60}秒</td></tr>`).join('')}</table>` : '<p class="muted">まだ受けていません。</p>'}
      </div>

      <div class="card backup">
        <h3>記録のバックアップ</h3>
        <p class="muted">学習記録はこのブラウザの中だけに保存しています。ブラウザのデータを消したときや機種を変えたときに備えて、ときどきファイルに書き出しておくと安心です。書き出したファイルを別のブラウザや端末で読み込むと、記録を移せます。</p>
        <div class="btn-row"><button class="btn ghost small" data-act="backupSave">ファイルに書き出す</button><button class="btn ghost small" data-act="backupLoad">ファイルから読み込む</button></div>
      </div>

      <div class="center"><button class="link danger" data-act="reset">学習記録を両方の級から消去する</button></div>`;
  }

  // ---------- 記録のバックアップ ----------
  // このアプリの記録（study.v2.* と旧版の boki.*）だけを扱う。同じサイトのほかのデータには触れない。
  // 旧版の端末間同期のトークン（boki.gist）は秘密の情報なので、書き出しにも読み込みにも含めない。
  const BACKUP_FORMAT = 'boki-trainer-backup';
  const isBackupKey = (k) => /^(study\.v2\.|boki\.)/.test(k) && k !== 'boki.gist';
  function backupKeys() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (isBackupKey(k)) keys.push(k); }
    return keys.sort();
  }
  function backupText() {
    const saved = {};
    for (const k of backupKeys()) saved[k] = localStorage.getItem(k);
    return JSON.stringify({ format: BACKUP_FORMAT, version: 1, savedAt: new Date().toISOString(), data: saved });
  }
  function downloadFile(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function backupSave() {
    let text;
    try { text = backupText(); }
    catch { ask('記録を読み出せませんでした。ブラウザでこのサイトのデータ保存を許可してください。', '閉じる', null); return; }
    const d = new Date(), pad = (n) => String(n).padStart(2, '0');
    const name = `boki-trainer-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.json`;
    const blob = new Blob([text], { type: 'application/json' });
    // iPhone・iPad では共有シートの「"ファイル"に保存」で保存するのが確実。
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const file = apple && typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).catch((e) => { if (e?.name !== 'AbortError') downloadFile(blob, name); });
      return;
    }
    downloadFile(blob, name);
  }
  function parseBackup(text) {
    const b = JSON.parse(text);
    if (!b || b.format !== BACKUP_FORMAT || !b.data || typeof b.data !== 'object' || Array.isArray(b.data)) throw Error('format');
    const entries = Object.entries(b.data);
    for (const [k, v] of entries) {
      if (!isBackupKey(k) || typeof v !== 'string') throw Error('key ' + k);
      JSON.parse(v);
    }
    return { savedAt: new Date(b.savedAt), entries };
  }
  function restoreBackup(text) {
    let b;
    try { b = parseBackup(text); }
    catch { ask('このファイルは簿記トレーナーの記録として読み込めません。「成績」の画面の「ファイルに書き出す」で保存したファイルを選んでください。', '閉じる', null); return; }
    const t = b.savedAt, when = isNaN(t) ? '' : `${t.getFullYear()}年${t.getMonth() + 1}月${t.getDate()}日 ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}に書き出した`;
    ask(`${when}記録を読み込みます。このブラウザの今の記録は、ファイルの内容に置き換わります。よろしいですか？`, '読み込む').then((y) => {
      if (!y) return;
      let before = [];
      try {
        before = backupKeys().map((k) => [k, localStorage.getItem(k)]);
        before.forEach(([k]) => localStorage.removeItem(k));
        b.entries.forEach(([k, v]) => localStorage.setItem(k, v));
      } catch {
        // 容量不足などで途中まで書いた場合は、読み込む前の記録に戻す。
        try { backupKeys().forEach((k) => localStorage.removeItem(k)); before.forEach(([k, v]) => localStorage.setItem(k, v)); } catch { /* 戻せない */ }
        ask('記録を保存できませんでした。ブラウザの空き容量やデータ保存の設定を確認してください。', '閉じる', null);
        return;
      }
      location.reload();
    });
  }
  function backupLoad() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', () => {
      const f = input.files && input.files[0];
      if (!f) return;
      if (f.size > 5e6) { ask('ファイルが大きすぎます。「成績」の画面の「ファイルに書き出す」で保存したファイルを選んでください。', '閉じる', null); return; }
      f.text().then(restoreBackup, () => ask('ファイルを読み込めませんでした。', '閉じる', null));
    });
    input.click();
  }
  // ---------- 確認ダイアログ（alert/confirm は埋め込み表示で使えないため自前） ----------
  let modalDone = null;
  function ask(message, okLabel, cancelLabel) {
    closeModal(false);
    const box = document.createElement('div');
    box.id = 'modal';
    box.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true">
        <p>${esc(message)}</p>
        <div class="btn-row">
          ${cancelLabel === null ? '' : `<button class="btn ghost" data-m="0">${esc(cancelLabel || 'キャンセル')}</button>`}
          <button class="btn" data-m="1">${esc(okLabel || 'OK')}</button>
        </div></div>`;
    document.body.appendChild(box);
    box.querySelector('[data-m="1"]').focus();
    return new Promise((resolve) => { modalDone = resolve; });
  }
  function closeModal(result) {
    const box = document.getElementById('modal');
    if (box) box.remove();
    if (modalDone) { const f = modalDone; modalDone = null; f(result); }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#modal [data-m]');
    if (b) closeModal(b.dataset.m === '1');
    else if (e.target.id === 'modal') closeModal(false);
  });

  // ---------- 描画 ----------
  function render() {
    const views = { home: viewHome, words:viewWords, cats: viewCats, points: viewPoints, practice: viewPractice, testSetup: viewTestSetup, test: viewTest, testResult: viewTestResult, history: viewHistory, tutorial: viewTutorial };
    $app.innerHTML = (views[state.view] || viewHome)();
    if (state.view === 'test' && session && session.endAt && !timerId) timerId = setInterval(tickTimer, 500);
    if (state.view === 'test') tickTimer();
    updateTotals();
    toolsApply();
    calcShow();
    positionNext();
  }

  // 仕訳入力の借方・貸方の合計（正誤は出さず、貸借のずれだけ知らせる）
  function updateTotals() {
    const je = $app.querySelector('#je');
    if (!je) return;
    const sums = {};
    je.querySelectorAll('.je-side').forEach((side) => {
      const sum = [...side.querySelectorAll('input.amt')].reduce((t, i) => t + (parseNum(i.value) || 0), 0);
      sums[side.dataset.side] = sum;
      side.querySelector('.je-total b').textContent = fmt(sum);
    });
    const off = sums.d > 0 && sums.c > 0 && sums.d !== sums.c;
    je.classList.toggle('unbalanced', off);
    $app.querySelector('#je-msg').hidden = !off;
  }
  $app.addEventListener('input', (e) => {
    if (state.view==='test' && e.target.closest('.answer-area')) {
      saveTestAnswer();
      const s=session;
      $app.querySelector('.test-bar span:nth-child(2)').textContent='解答済み '+s.answers.filter((a,i)=>!isBlank(s.list[i],a)).length+'/'+s.list.length;
      $app.querySelector('.qnav .cur').classList.toggle('done',!isBlank(s.list[s.idx],s.answers[s.idx]));
    }
    if (e.target.id === 'word-search') $app.querySelector('#word-list').innerHTML=wordList(e.target.value);
    if (e.target.closest('#je')) updateTotals();
    if (e.target.id === 'memo-text') memo.text = e.target.value;
  });

  $app.addEventListener('change', (e) => {
    if (e.target.matches('.guide-word')) guideWord(e.target);
    if (e.target.matches('.guide-step')) guideShow(session, Number(e.target.value));
  });

  // ヒントをたたんだ・ひらいた状態を覚えておく（問題を移動して戻っても保つ）
  $app.addEventListener('toggle', (e) => {
    const d = e.target;
    if (d.matches?.('.source-fold') && session) {
      // 採点や総合演習の問題移動で画面を描き直しても、この出題の開閉状態を保つ。
      const key = d.dataset.source;
      if (d.open) session.foldedSources?.delete(key);
      else (session.foldedSources ??= new Set()).add(key);
      return;
    }
    if (d.matches?.('.lesson-calc[open]') && !toolSide()) {
      d.scrollIntoView({block:'nearest'});
      return;
    }
    if (d.classList && d.classList.contains('detail-box') && session) { session.detailOpen = d.open; return; }
    if (!d.classList || !d.classList.contains('hint-box') || !session || !session.hintClosed) return;
    const i = Number(d.dataset.hint);
    const list = session.hintClosed[session.idx].filter((x) => x !== i);
    if (!d.open) list.push(i);
    session.hintClosed[session.idx] = list;
  }, true);

  // ---------- イベント ----------
  $app.addEventListener('click', (e) => {
    const ck = e.target.closest('[data-calc]');
    if (ck) { calcKey(ck.dataset.calc); return; }
    const mk = e.target.closest('[data-memo]');
    if (mk) { memoAct(mk.dataset.memo); return; }
    const zk = e.target.closest('[data-zoom]');
    if (zk) { const [n, d] = zk.dataset.zoom.split(':'); zoomSet(n, Number(d)); return; }
    if (e.target.closest('[data-tools-reset]')) { floatReset(); return; }
    const dk = e.target.closest('[data-dock]');
    if (dk) { floatReset(dk.dataset.dock); return; }
    const tab = e.target.closest('[data-tool-tab]');
    if (tab) { switchToolTab(tab); return; }
    const tk = e.target.closest('[data-tool]');
    if (tk) {
      if (tk.dataset.tool === fdragK && Date.now() - fdragAt < 350) return;
      if (tk.closest('.tool.float') && !e.target.closest('.tool-tg')) return; // ウィンドウは見出しを押しても閉じない（［閉じる ✕］で閉じる）
      toolToggle(tk.dataset.tool);
      return;
    }
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const act = el.dataset.act, arg = el.dataset.arg;
    switch (act) {
      case 'toggleProgress': {
        if (!progress.toggle()) { ask('同期設定を保存できませんでした。ブラウザでこのサイトのデータ保存を許可してください。', '閉じる', null); break; }
        render();
        const panel=$app.querySelector('.progress-sync');
        if (panel) { panel.open=true; panel.querySelector('button').focus(); }
        break;
      }
      case 'sidesGuide': SidesGuide.open(); break;
      case 'ledgerExample': {
        const box = el.closest('.ledger-examples');
        if (!box || !ledgerExamples.has(arg)) break;
        box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
        box.querySelector('.ledger-sample b').textContent = arg + '勘定';
        box.querySelector('.ledger-sample span').textContent = ledgerExamples.get(arg);
        break;
      }
      case 'nav': go(arg); break;
      case 'grade': state.grade = Number(arg); local.set(KEYS.grade, state.grade); render(); break;
      case 'points': go('points', { cat: arg }); break;
      case 'one': {
        const q=QUESTIONS.find(q=>q.id===arg && q.grade===state.grade);
        if(q) startPractice([q],catName(state.grade,q.cat),false);
        break;
      }
      case 'guided': {
        const lesson = TUTORIALS.find(t=>t.id===arg);
        const ids=lessonExamples[arg] || lessonExamples[lesson.cat];
        const list=ids.map(id=>QUESTIONS.find(q=>q.id===id));
        startPractice(list,lesson.short,false,{order:'guided'}); break;
      }
      case 'fresh': {
        const qs=QUESTIONS.filter(q=>q.grade===state.grade && q.cat===arg && !progress.stats[q.id]);
        startPractice(qs,catName(state.grade,arg),false,{n:5,order:'new'}); break;
      }
      case 'practice': {
        const g = state.grade;
        const list = QUESTIONS.filter((q) => q.grade === g && (arg === 'all' || q.cat === arg));
        startPractice(list, arg === 'all' ? `${g}級 全分野` : catName(g, arg), false, prOpts);
        break;
      }
      case 'review': {
        startPractice(weakList(state.grade), `${state.grade}級 苦手復習`, true, { n: 0, order: 'worst' });
        break;
      }
      case 'addrow': {
        const box = $app.querySelector(`#je [data-side="${arg}"] .je-lines`);
        const row = box.querySelector('.je-line').cloneNode(true);
        row.querySelector('select').value = '';
        row.querySelector('input').value = '';
        const name=(arg==='d'?'借方':'貸方')+(box.children.length+1)+'行目の';
        row.querySelector('select').setAttribute('aria-label',name+'勘定科目');
        row.querySelector('input').setAttribute('aria-label',name+'金額');
        box.appendChild(row);
        row.querySelector('select').focus();
        break;
      }
      case 'tut': startTutorial(arg); break;
      case 'restart': startTutorial(arg, true); break;
      case 'tans': case 'tnum': case 'tshow': {
        if (!tut) break;
        const si = tut.step, i = tutQi(si), q = (tut.t.steps[si].qs || [])[i], r = tut.res[si][i];
        if (!q) break;
        if (act === 'tshow') r.shown = true;
        else if (act === 'tans') { const j = Number(arg); if (j === q.a) r.ok = true; else { r.wrong.push(j); r.tries++; } }
        else {
          const el = $app.querySelector('#tnum'), v = el ? el.value : '', num = parseNum(v);
          if (num == null) { if (el) el.focus(); break; }
          r.val = v;
          if (num === q.n) r.ok = true; else r.tries++;
        }
        tutAfterAnswer();
        break;
      }
      case 'tnext': if (tut && tutStepDone(tut.step) && tut.step < tut.t.steps.length - 1) { tut.step++; render(); window.scrollTo(0, 0); } break;
      case 'tprev': if (tut && tut.step > 0) { tut.step--; render(); window.scrollTo(0, 0); } break;
      case 'explanation': showPracticeFeedback(); break;
      case 'guideWordClose': {
        const select = $app.querySelector('.guide-word');
        select.value = ''; guideWord(select); select.focus(); break;
      }
      case 'guideStart': guideShow(session, 0); break;
      case 'guidePrev': guideShow(session, session.guide.index - 1); break;
      case 'guideNext': guideShow(session, session.guide.index + 1); break;
      case 'guideFocus': guideShow(session, session.guide.index); break;
      case 'guideAll': guideShow(session, session.guide.index, true); break;
      case 'guideReview':
        guideShow(session, session.guide.index, true);
        $app.querySelector('.answer-area').scrollIntoView({block:'start'}); break;
      case 'submit': submitPractice(false); break;
      case 'skip': submitPractice(true); break;
      case 'next': Object.assign(session, { idx: session.idx + 1, ans: null, answered: false, ok: false, guide: null, detailOpen: false }); render(); window.scrollTo(0, 0); break;
      case 'mistakes': {
        const wrong=session.list.filter((q,i)=>session.results ? !session.results[i] : data.stats[q.id]?.last===false);
        startPractice(wrong,'今回の解き直し',false);break;
      }
      case 'retry': startPractice(session.list, session.title, session.isReview); break;
      case 'quit': ask('練習を終了しますか？（ここまでの解答は記録されています）', '終了する').then((y) => { if (y) go(session.isReview ? 'home' : 'cats'); }); break;
      case 'startTest': startTest(); break;
      case 'startMock': startTest(true); break;
      case 'hint': saveTestAnswer(); session.hintLv[session.idx]++; render(); break;
      case 'jump': saveTestAnswer(); session.idx = Number(arg); render(); break;
      case 'prev': saveTestAnswer(); session.idx--; render(); window.scrollTo(0, 0); break;
      case 'testNext': saveTestAnswer(); session.idx++; render(); window.scrollTo(0, 0); break;
      case 'finish': {
        saveTestAnswer();
        const blank = session.answers.filter((a, i) => isBlank(session.list[i], a)).length;
        ask(blank ? `未解答が${blank}問あります。提出して採点しますか？` : '提出して採点しますか？', '提出する').then((y) => { if (y && session && session.kind === 'test') finishTest(false); });
        break;
      }
      case 'abort': ask('テストを中断しますか？（解答は記録されません）', '中断する').then((y) => { if (y && session && session.kind === 'test') { session = null; go('home'); } }); break;
      case 'backupSave': backupSave(); break;
      case 'backupLoad': backupLoad(); break;
      case 'reset':
        ask(`両方の級の成績・復習リスト・テスト履歴・レッスンの記録を消去します。${progress.used() ? '旧版の記録は残ります。' : ''}書き出したファイルがなければ、消した記録は元に戻せません。よろしいですか？`, '消去する').then((y) => {
          if (!y) return;
          Object.keys(tutDone).forEach(k => delete tutDone[k]);
          Object.keys(resume).forEach(k => delete resume[k]);
          local.set(TUT_KEY, tutDone);
          local.set(KEYS.resume, resume);
          tut = null;
          data.stats = {};
          data.history = [];
          saveLocal();
          render();
        });
        break;
    }
  });

  // 選択肢のハイライト
  $app.addEventListener('change', (e) => {
    if (['n','t'].includes(e.target.name) && state.view==='testSetup') {
      const min=Number($app.querySelector('input[name="n"]:checked').value)*Number($app.querySelector('input[name="t"]:checked').value);
      $app.querySelector('#start-small').textContent='小問テストを開始（'+(min?min+'分':'時間制限なし')+'）';
    }
    if (e.target.name === 'pn' || e.target.name === 'po') {
      if (e.target.name === 'pn') prOpts.n = Number(e.target.value); else prOpts.order = e.target.value;
      local.set(PR_KEY, { n: prOpts.n, order: prOpts.order });
    }
    if (e.target.name === 'opt') {
      $app.querySelectorAll('.option').forEach((o) => o.classList.toggle('selected', o.querySelector('input').checked));
    }
  });

  // 金額をカンマ区切りに整形
  $app.addEventListener('focusout', (e) => {
    if (e.target.classList && e.target.classList.contains('amt')) {
      const n = parseNum(e.target.value);
      if (n != null) e.target.value = fmt(n);
    }
  });

  // Enterキーで解答・次へ（練習モード）
  document.addEventListener('keydown', (e) => {
    if (document.getElementById('modal')) { if (e.key === 'Escape') closeModal(false); return; }
    if (e.key !== 'Enter' || (state.view !== 'practice' && state.view !== 'tutorial') || e.isComposing) return;
    if (e.target.closest('summary') || e.target.tagName === 'SELECT' || e.target.tagName === 'BUTTON' || e.target.tagName === 'TEXTAREA' || e.target.closest('#tools')) return;
    if (state.view==='practice' && !session.answered && session.guide && !session.guide.whole && e.target.closest('.answer-area')) {
      e.preventDefault(); e.target.blur(); return;
    }
    const btn = document.getElementById('primary');
    if (btn) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); btn.click(); }
  });

  // 電卓をキーボードでも操作（入力欄にいるときは入力欄を優先）
  document.addEventListener('keydown', (e) => {
    if (e.target.classList && e.target.classList.contains('tool-head') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); toolToggle(e.target.dataset.tool); return;
    }
    if (e.target.closest && e.target.closest('[data-zoom]')) return; // 倍率ボタンの Enter はボタンとして押す
    const box = document.getElementById('calc');
    if (!box || document.getElementById('modal') || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (box.classList.contains('lesson-calc')) {
      if (!box.open || (e.key==='Enter' && e.target.closest('summary,button'))) return;
    } else if (!toolOpen[toolSide() ? 'side' : 'phone'].calc || box.matches('.tabbed > :not(.tab-current)')) return;
    const t = e.target, inCalc = box.contains(t);
    if (!inCalc && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    const map = { '+': '+', '-': '−', '*': '×', '/': '÷', '%': '%', '.': '.', '=': '=', Backspace: 'bs', Delete: 'c', Escape: 'c' };
    let k = /^[0-9]$/.test(e.key) ? e.key : map[e.key];
    if (e.key === 'Enter') { if (!inCalc) return; k = '='; }
    if (!k) return;
    e.preventDefault();
    calcKey(k);
  });

  window.addEventListener('beforeunload', (e) => {
    if (state.view === 'test') { e.preventDefault(); e.returnValue = ''; }
  });

  document.getElementById('logo').addEventListener('click', () => {
    if (state.view === 'test') return;
    session = null;
    go('home');
  });

  // 別タブでの解答を反映する。入力中の問題や設定の内容は消さない。
  progress.watch(() => {
    if (!['home','cats','points','history'].includes(state.view)) return;
    if (document.querySelector('#modal') || $app.querySelector('#gist-token')?.value) return;
    const open = $app.querySelector('.progress-sync')?.open;
    render();
    const panel = $app.querySelector('.progress-sync');
    if (panel && open) panel.open=true;
  });

  // 動作確認用（画面には影響しない）
  window.__boki = { session: () => session };

  render();

})();
