// 時刻 t（秒）を渡すと、その瞬間の画面を描く。同じ t なら必ず同じ画になる。
// CSS の transition / animation は実時間で進むので使わない。動きはすべてここで t から計算する。
//
// 場面: <section class="scene" data-id="..."> … id は台本の場面と一致させる。
// 要素の属性
//   data-at="ex@八百万"  その時刻に現れる          data-anim="up|pop|fade|left|right|grow-x|grow-y"
//   data-out="..."       その時刻に消える          data-dur="0.6"（現れるのにかける秒数）
//   data-k="..."         その時刻から CSS 変数 --k を 0→1 にする（強調などに使う）
// 時刻の書き方（台本のセリフには "k" で名前を付ける）
//   "ex"          セリフ ex の頭          "ex.end"   セリフ ex の終わり
//   "ex@八百万"   セリフ ex で「八百万」と読む瞬間
//   "@八百万"     場面の中で最初に「八百万」と読む瞬間（セリフを問わない）
//   "scene"       場面の頭              末尾に "+0.3" "-0.5" で前後にずらせる
// 場面ごとの細かい動きは Ticks[id] = (t, cue, el) => {...} に書く（t は全体の時刻）。
(() => {
  const T = window.TIMING;
  const clamp = x => Math.max(0, Math.min(1, x));
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeInOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const back = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  window.Ease = { clamp, easeOut, easeInOut, back };
  document.body.classList.add(`mode-${T.mode}`);

  const problems = [];
  // 語の読み始めの時刻。読みはカナ（VOICEVOX）か語（edge-tts）で照合する。
  function wordTime(line, word) {
    const needle = T.kana[word] || word;
    let joined = '';
    const starts = line.morae.map(([s, text]) => { const i = joined.length; joined += text; return [i, s]; });
    const at = joined.indexOf(needle);
    if (at < 0) return null;
    let hit = null;
    for (const [i, s] of starts) if (i <= at) hit = s;
    return hit;
  }
  function cueFor(scene) {
    return function cue(spec) {
      spec = String(spec).trim();
      const m = spec.match(/^([A-Za-z0-9_]*)(\.end)?(?:@([^+\-]+))?([+-][\d.]+)?$/);
      if (!m) throw new Error(`bad cue "${spec}" in ${scene.id}`);
      const [, key, end, word, off] = m;
      let t;
      if (key === 'scene') t = scene.start;
      else if (key) {
        const line = scene.lines.find(l => l.k === key);
        if (!line) { problems.push(`${scene.id}: セリフ "${key}" がない (${spec})`); return 1e9; }
        t = end ? line.end : line.start;
        if (word) {
          const w = wordTime(line, word);
          if (w == null) problems.push(`${scene.id}: "${key}" に「${word}」がない`); else t = w;
        }
      } else if (word) {
        t = null;
        for (const line of scene.lines) { t = wordTime(line, word); if (t != null) break; }
        if (t == null) { problems.push(`${scene.id}: 場面に「${word}」がない`); return 1e9; }
      } else throw new Error(`bad cue "${spec}" in ${scene.id}`);
      return t + (off ? parseFloat(off) : 0);
    };
  }

  const scenes = T.scenes.map(s => {
    const el = document.querySelector(`.scene[data-id="${s.id}"]`);
    if (!el) throw new Error(`scene element missing: ${s.id}`);
    const cue = cueFor(s);
    const items = [...el.querySelectorAll('[data-at],[data-out],[data-k]')].map(node => ({
      node,
      at: node.dataset.at != null ? cue(node.dataset.at) : null,
      out: node.dataset.out != null ? cue(node.dataset.out) : null,
      k: node.dataset.k != null ? cue(node.dataset.k) : null,
      anim: node.dataset.anim || 'up',
      dur: parseFloat(node.dataset.dur || '0.55'),
    }));
    return { ...s, el, cue, items };
  });
  for (const s of scenes) window.Ticks?.[s.id]?.(s.start, s.cue, s.el);   // Ticks 内の時刻指定も確かめる
  window.CueProblems = problems;
  if (problems.length) console.warn('cue problems:\n' + problems.join('\n'));

  // 章の目盛り（画面下の進行バー）
  const bar = document.querySelector('.progress');
  if (bar) {
    const chapters = [];
    for (const s of T.scenes) {
      const last = chapters[chapters.length - 1];
      if (last && last.name === s.chapter) last.end = s.end; else chapters.push({ name: s.chapter, start: s.start, end: s.end });
    }
    bar.innerHTML = chapters.map(c => `<i style="left:${c.start / T.total * 100}%;width:${(c.end - c.start) / T.total * 100}%"></i>`).join('') + '<b></b>';
  }

  function apply(it, t) {
    const s = it.node.style;
    if (it.at != null) {
      const raw = clamp((t - it.at) / it.dur), p = easeOut(raw);
      let op = it.anim === 'pop' ? clamp(raw * 2.5) : p;
      s.translate = s.scale = s.clipPath = '';
      switch (it.anim) {
        case 'up': s.translate = `0 ${(1 - p) * 28}px`; break;
        case 'left': s.translate = `${(1 - p) * -60}px 0`; break;
        case 'right': s.translate = `${(1 - p) * 60}px 0`; break;
        case 'pop': s.scale = String(.6 + .4 * back(raw)); break;
        case 'grow-x': s.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`; op = 1; break;
        case 'grow-x-rev': s.clipPath = `inset(0 0 0 ${(1 - p) * 100}%)`; op = 1; break;
        case 'grow-y': s.clipPath = `inset(${(1 - p) * 100}% 0 0 0)`; op = 1; break;
      }
      if (raw <= 0) op = 0;
      if (it.out != null) op *= 1 - clamp((t - it.out) / .4);
      s.opacity = op;
    } else if (it.out != null) {
      s.opacity = 1 - clamp((t - it.out) / .4);
    }
    if (it.k != null) s.setProperty('--k', easeInOut(clamp((t - it.k) / .45)).toFixed(3));
  }

  const esc = x => x.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const allLines = scenes.flatMap(s => s.lines);
  const sub = document.querySelector('.subtitle');
  const chip = document.querySelector('.chapter');
  const avatars = [...document.querySelectorAll('.avatar[data-s]')];

  // 口の形：話している人の、今読んでいるモーラの母音で決める
  function mouthAt(t, who) {
    for (const l of allLines) {
      if (l.s !== who || t < l.start || t >= l.end) continue;
      let v = 'pau';
      for (const [s, , vowel] of l.morae) { if (s <= t) v = vowel; else break; }
      if (/^[aoAO]$/.test(v)) return 'open';
      if (/^[ieuIEU]$/.test(v)) return 'half';
      return 'closed';
    }
    return 'closed';
  }

  window.render = function render(t) {
    const FADE = .45;
    let current = null;
    for (const s of scenes) {
      const visible = t >= s.start && t < s.end + FADE;
      s.el.style.display = visible ? '' : 'none';
      if (!visible) continue;
      s.el.style.opacity = s.start === 0 ? 1 : easeInOut(clamp((t - s.start) / FADE));
      for (const it of s.items) apply(it, t);
      window.Ticks?.[s.id]?.(t, s.cue, s.el);
      if (t < s.end) current = s;
    }
    if (!current) current = scenes[scenes.length - 1];
    document.body.dataset.scene = current.id;

    // 字幕: 読んでいる行の、今の1枚を出す。行間の無音では直前の1枚を残す。
    let page = null, speaker = null;
    for (const l of allLines) for (const p of l.pages) if (t >= p.start - .12) { page = p; speaker = l.s; }
    if (page && t > page.end + .7) page = null;
    if (sub) {
      const html = page ? esc(page.t).replace(/／/g, '<br>') : '';
      if (sub.dataset.html !== html) { sub.innerHTML = html; sub.dataset.html = html; }
      sub.style.opacity = page ? 1 : 0;
      sub.dataset.s = speaker || '';
      sub.dataset.name = (speaker && T.speakers[speaker]?.name) || '';
    }
    for (const a of avatars) {
      const who = a.dataset.s;
      a.dataset.mouth = mouthAt(t, who);
      // まばたき：人ごとに周期をずらす
      const period = who === 'S' ? 3.3 : 4.1, ph = (t + (who === 'S' ? 1.2 : 0)) % period;
      a.dataset.blink = ph < .12 ? '1' : '0';
      a.classList.toggle('speaking', !!page && speaker === who);
    }
    if (chip) {
      chip.textContent = current.chapter;
      chip.style.opacity = current.chapter ? 1 : 0;
    }
    if (bar) bar.querySelector('b').style.width = `${Math.min(1, t / T.total) * 100}%`;
    return document.fonts.status;
  };
})();
