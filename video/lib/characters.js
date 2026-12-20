// 対話形式の登場人物（オリジナル）。台本の mode が "dialogue" のときだけ画面の左下と右下に置く。
// 口（m-closed / m-half / m-open）とまばたき（eyes-open / eyes-closed）は engine.js が切り替える。
(() => {
  const MOUTH = (cy, line) => `
    <path class="m-closed" d="M100 ${cy} q10 7 20 0" stroke="${line}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <ellipse class="m-half" cx="110" cy="${cy + 1}" rx="8" ry="4.5" fill="#8a3a32"/>
    <g class="m-open"><ellipse cx="110" cy="${cy + 3}" rx="10" ry="9" fill="#8a3a32"/><ellipse cx="110" cy="${cy + 8}" rx="6.5" ry="3.5" fill="#e27d74"/></g>`;

  // 先生：眼鏡、ボブヘア、緑のカーディガン
  const TEACHER = `<svg viewBox="0 0 220 250" aria-hidden="true">
    <path d="M48 104 C44 42 88 26 112 28 C152 28 178 56 172 104 L178 176 C162 186 142 180 132 170 L88 170 C76 180 56 186 42 176 Z" fill="#4a3226"/>
    <path d="M24 250 C28 202 62 182 110 182 C158 182 192 202 196 250 Z" fill="#2f8f83"/>
    <path d="M86 184 L110 222 L134 184 Z" fill="#fff"/>
    <path d="M110 222 v28" stroke="#247268" stroke-width="3"/>
    <path d="M96 150 h28 v38 h-28z" fill="#efc3a3"/>
    <ellipse cx="110" cy="108" rx="54" ry="60" fill="#f8d9c2"/>
    <path d="M55 106 C50 58 80 38 112 38 C148 38 172 62 166 106 C160 84 146 70 128 64 C118 80 96 90 72 92 C64 96 58 100 55 106 Z" fill="#4a3226"/>
    <g class="eyes-open"><ellipse cx="88" cy="114" rx="6" ry="8" fill="#2b211c"/><ellipse cx="132" cy="114" rx="6" ry="8" fill="#2b211c"/>
      <circle cx="90" cy="111" r="2.2" fill="#fff"/><circle cx="134" cy="111" r="2.2" fill="#fff"/></g>
    <g class="eyes-closed" stroke="#2b211c" stroke-width="3" stroke-linecap="round" fill="none"><path d="M81 115 q7 5 14 0"/><path d="M125 115 q7 5 14 0"/></g>
    <path d="M78 97 q10 -6 20 -1 M122 96 q10 -5 20 1" stroke="#4a3226" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <g fill="none" stroke="#33485c" stroke-width="3"><rect x="71" y="101" width="34" height="26" rx="10"/><rect x="115" y="101" width="34" height="26" rx="10"/><path d="M105 112 h10"/></g>
    <ellipse cx="76" cy="136" rx="8" ry="4" fill="#f3a8a0" opacity=".55"/><ellipse cx="144" cy="136" rx="8" ry="4" fill="#f3a8a0" opacity=".55"/>
    ${MOUTH(144, '#9a4a3a')}
  </svg>`;

  // ハル（生徒）：短い髪、オレンジのパーカー
  const STUDENT = `<svg viewBox="0 0 220 250" aria-hidden="true">
    <path d="M24 250 C28 200 64 180 110 180 C156 180 192 200 196 250 Z" fill="#f08a24"/>
    <path d="M66 188 C80 212 140 212 154 188" fill="none" stroke="#cf6c0c" stroke-width="7" stroke-linecap="round"/>
    <path d="M98 204 v26 M122 204 v26" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M97 150 h26 v36 h-26z" fill="#f0c6a6"/>
    <ellipse cx="110" cy="110" rx="56" ry="58" fill="#fde2cd"/>
    <path d="M52 110 C44 56 80 36 112 36 C150 36 178 60 168 112 C164 94 158 84 148 78 C138 90 122 94 104 90 C108 82 108 76 104 70 C94 86 74 94 58 98 C56 102 54 106 52 110 Z" fill="#8a5a2b"/>
    <path d="M110 40 C112 24 126 18 136 20 C126 26 122 34 120 42 Z" fill="#8a5a2b"/>
    <g class="eyes-open"><ellipse cx="88" cy="116" rx="8" ry="10.5" fill="#3a2414"/><ellipse cx="132" cy="116" rx="8" ry="10.5" fill="#3a2414"/>
      <circle cx="91" cy="112" r="3" fill="#fff"/><circle cx="135" cy="112" r="3" fill="#fff"/></g>
    <g class="eyes-closed" stroke="#3a2414" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M79 117 q9 6 18 0"/><path d="M123 117 q9 6 18 0"/></g>
    <path d="M78 98 q10 -5 19 0 M123 98 q10 -5 19 0" stroke="#8a5a2b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="74" cy="136" rx="9" ry="5" fill="#f59c8e" opacity=".6"/><ellipse cx="146" cy="136" rx="9" ry="5" fill="#f59c8e" opacity=".6"/>
    ${MOUTH(144, '#9a4a3a')}
  </svg>`;

  if (window.TIMING?.mode !== 'dialogue') return;
  const stage = document.querySelector('.stage');
  for (const [s, svg] of [['T', TEACHER], ['S', STUDENT]]) {
    const a = document.createElement('div');
    a.className = 'avatar';
    a.dataset.s = s;
    a.innerHTML = svg + `<span class="tag">${window.TIMING.speakers[s]?.name ?? ''}</span>`;
    stage.appendChild(a);
  }
})();
