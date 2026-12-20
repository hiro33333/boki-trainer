// 版ごとの記録は独立させる。表示用の集計は保存も外部送信もしない。
function createProgressView(legacy, data) {
  const setting = 'boki.linkProgress';
  const peerKey = legacy ? 'study.v2.stats' : 'boki.stats';
  const lessonKey = legacy ? 'study.v2.lessons' : 'boki.tutDone';
  const peerName = legacy ? '新版' : '旧版';
  const keys = [setting, peerKey, lessonKey];
  if (!legacy) keys.push('boki.resetAt');
  const common = QUESTIONS.filter(q => /^[23]-s?\d{2}$/.test(q.id));
  let enabled = true, failed = false, signature;
  let peer = {}, lessons = {};
  const view = {stats: {}, refresh, toggle, panel, record, watch, used,
    completed: (id, own) => !!(own[id] || lessons[id])};

  // もう一方の版をこのブラウザで使ったことがあるか（同期の欄を出すかどうかに使う）。
  function used() {
    try { return [peerKey, lessonKey].some(key=>localStorage.getItem(key) !== null); }
    catch { return false; }
  }

  function valid(row) {
    return row && Number.isSafeInteger(row.a) && row.a > 0 &&
      Number.isSafeInteger(row.c) && row.c >= 0 && row.c <= row.a &&
      typeof row.last === 'boolean' && (row.t == null || Number.isSafeInteger(row.t));
  }

  // 古い形式には最後の解答日時しかない。同一の版内の正誤の順は維持する。
  function recent(row) {
    if (!row) return [];
    const h = typeof row.h === 'string' && /^[01]+$/.test(row.h) ?
      row.h.slice(-Math.min(5,row.a)) : (row.last ? '1' : '0');
    const times = Array.isArray(row.times) && row.times.length === h.length ? row.times : [];
    return [...h].map((mark,i) => ({
      mark, time: Number.isSafeInteger(times[i]) ? times[i] : row.t || 0
    }));
  }

  function record(id, ok) {
    const own = data.stats[id];
    const t = Math.max(Date.now(), (own?.t || 0)+1, (peer[id]?.t || 0)+1);
    const tail = recent(own).slice(-4);
    return {
      a: (own?.a || 0)+1, c: (own?.c || 0)+Number(ok), last: ok, t,
      h: tail.map(x=>x.mark).join('') + (ok ? '1' : '0'),
      times: [...tail.map(x=>x.time), t]
    };
  }

  function combine(old, current) {
    // 同時刻なら両画面とも新版を後に置く。
    const latest = (old.t||0) > (current.t||0) ? old : current;
    const tail = [...recent(old), ...recent(current)].sort((a,b)=>a.time-b.time).slice(-5);
    return {...latest, a:old.a+current.a, c:old.c+current.c, h:tail.map(x=>x.mark).join('')};
  }

  function refresh() {
    view.stats = {...data.stats};
    for (const [id, other] of Object.entries(peer)) {
      const own = data.stats[id];
      view.stats[id] = !valid(own) ? other :
        legacy ? combine(own, other) : combine(other, own);
    }
  }

  function read() {
    try {
      const on = localStorage.getItem(setting) !== 'off';
      const raw = on ? keys.slice(1).map(key=>localStorage.getItem(key)) : [];
      const next = JSON.stringify([on,raw]);
      if (!failed && next === signature) return false;
      const [rows={}, done={}, reset=0] = raw.map(value=>value===null ? undefined : JSON.parse(value));
      if (!rows || typeof rows!=='object' || !done || typeof done!=='object') throw Error('invalid progress');
      peer = {};
      for (const {id} of common) {
        const row = rows[id];
        if (!valid(row) || (reset && (row.t||0) <= reset)) continue;
        const marks = recent(row);
        peer[id] = {...row, h:marks.map(x=>x.mark).join(''), times:marks.map(x=>x.time)};
      }
      lessons = {};
      for (const {id} of TUTORIALS) if (id.startsWith('tut-') && done[id]) lessons[id]=true;
      signature = next;
      enabled = on;
      failed = false;
    } catch {
      peer = {}; lessons = {}; failed = true;
    }
    refresh();
    return true;
  }

  function toggle() {
    try { localStorage.setItem(setting, enabled ? 'off' : 'on'); }
    catch { return false; }
    read();
    return true;
  }

  function watch(redraw) {
    const check = () => { if (read()) redraw(); };
    window.addEventListener('storage', e => {
      if (e.key === null || keys.includes(e.key)) check();
    });
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
  }

  function panel(grade) {
    // 旧版を使ったことのない人には、版の違いの説明を出さない。
    if (!legacy && !used()) return '';
    const questions = common.filter(q=>q.grade===grade);
    const n = questions.filter(q=>peer[q.id]).length;
    const status = failed ? 'ほかの版の記録を読み込めません' :
      enabled ? peerName+'と進捗を自動同期（オン）' : '進捗の自動同期（オフ）';
    const detail = enabled && !failed ? `<span>${grade}級の共通問題のうち${peerName}で解いた数　${n} / ${questions.length}問</span>` : '';
    return `<details class="progress-sync">
      <summary><b>${status}</b>${detail}</summary>
      <p>同じ端末・ブラウザで開いた新版と旧版で、共通の問題の正誤とレッスンの完了状況を共有します。両方で解いた問題は1問と数え、最後の解答で正誤を表示します。正答率には両方の解答が入ります。</p>
      <p>各版の記録は別々に保存します。同期をオフにすると、それぞれの記録だけが表示されます。テスト履歴とレッスンの途中経過は各版専用です。新版での解答は、旧版の端末間同期には含まれません。</p>
      ${enabled && !n && !legacy ? '<p>旧版の記録が見つからない場合は、学習したブラウザでこのページを開いてください。旧版で端末間の同期を使っていた方は、<a href="legacy/index.html" target="_blank" rel="noopener">旧版</a>で同期を済ませてから戻ってください。</p>' : ''}
      <button class="btn ghost small" data-act="toggleProgress">両方の版で同期を${enabled?'オフ':'オン'}にする</button>
    </details>`;
  }

  read();
  return view;
}
