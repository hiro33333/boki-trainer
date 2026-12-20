// 画面とサムネイルを同じ版で描く。寸法はすべて viewBox の単位。
const art = (() => {
  const ink = '#173b3d', jade = '#197563', light = '#84c5a7', blue = '#406ab7', sun = '#f7ba46';
  const svg = (w,h,body,sw=3) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;
  const rect = (x,y,w,h,c,r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
  const path = (d,c='none') => `<path d="${d}" fill="${c}"/>`;
  const circ = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const rep = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const at = (x,y,s,b,rot=0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${b}</g>`;
  const loaf = path('M10 53 C-7 32 13 10 29 10 Q43 -2 60 7 Q78 4 88 20 Q99 36 85 52 L80 67 H16Z','#cd722c')+
      path('M11 47 C-4 27 11 6 29 9 C36 2 49 1 59 7 C86 2 101 32 81 47Z','#ffc967')+
      '<path d="M24 12q-9 7-8 16M48 9Q35 15 36 28M72 13Q58 17 57 32" stroke="#fff4cd" stroke-width="7"/>'+
      '<path d="M20 56h49" stroke="#ffb751" stroke-width="4"/>';
  const roll = path('M2 30Q0 14 15 7Q31 -1 55 8Q72 13 70 30Q59 42 18 39Q3 38 2 30Z','#f3a53e')+
      '<path d="M19 9l6 9m7-12 6 10m7-9 6 10" stroke="#ffebac" stroke-width="5"/>';
  const ground='<ellipse cx="200" cy="281" rx="193" ry="13" fill="#d7d6b9" stroke="none"/>';
  const tree=path('M41 250V179m0 57-17-22m17 10 16-23','#fff')+
    path('M34 234Q4 226 11 203Q1 186 20 179Q18 153 43 155Q60 154 61 176Q84 183 70 205Q79 223 49 233Z','#75b489')+
    path('M41 250v-58m0 26-14-16m14 8 12-19')+circ(27,181,5,sun)+circ(57,214,5,sun)+
    path('M19 247H64L58 280H26Z','#dd7344')+rect(16,241,51,9,'#ffb477',2);
  const shop=ground+
    rect(290,27,24,60,'#de8251')+rect(285,24,34,9,'#ffd597')+
    rect(60,64,280,209,'#fff2d3')+rect(60,229,280,44,'#ebb774')+
    rect(50,51,300,14,jade,3)+rect(55,38,290,16,'#fff7d6',4)+
    rect(67,66,266,27,'#f8cc86')+
    rect(152,11,96,72,jade,20)+rect(159,17,82,59,'#fff7da',16)+at(168,23,.68,loaf)+
    '<g stroke="#be7442" stroke-width="2"><path d="M76 78h37m-18-6h25m152 8h27m6-7h18m-249 173h15m96 11h25m105-14h20"/></g>'+
    rect(77,132,145,104,jade,3)+rect(83,138,133,90,'#7bb9b2')+
    path('M85 147H214V159H85Z','#559590')+
    '<g stroke="#ecfff1" stroke-width="3.5"><path d="M91 177l12-12m-2 17 10-10m62 1 11-11m3 5 4-4"/></g>'+
    at(90,191,.86,roll)+at(150,181,.63,loaf)+
    path('M149 140v87M83 220h133')+
    rect(71,233,157,10,'#fff7d2',2)+
    rect(239,131,84,141,jade)+rect(247,146,67,76,'#9fdacc')+rect(248,230,64,34,'#175c51')+
    path('M266 170l16-14 16 14')+rect(256,171,49,23,'#fff7d6',2)+
    '<text x="281" y="187" stroke="none" fill="#19483e" font-family="Georgia" font-weight="bold" font-size="13" text-anchor="middle">OPEN</text>'+
    circ(311,217,4,sun)+rect(49,271,305,10,'#fff1d1',2)+
    rep(9,i=>{const x=56+i*32,X=38+i*36;return path(`M${x} 86h32L${X+36} 128v8a18 16 0 0 1-36 0v-8Z`,i%2?'#fff9df':jade)})+
    '<path d="M40 128h320" stroke-width="2"/>'+tree+
    at(317,207,1,path('M10 0H61L75 74H65L57 21 51 74H0Z','#d69b56')+path('M10 1H61L52 74H0Z','#ffcb71')+path('M15 8H54L48 62H7Z',ink)+at(13,19,.5,roll)+'<path d="M18 46h22m-23 7h16" stroke="#fff4c9" stroke-width="2"/>');
  const bank=ground+rect(53,100,294,163,'#9fc2d8')+rect(53,102,294,25,'#6b92b7')+
    path('M159 260V179A41 41 0 0 1 241 179V260Z','#40719c')+
    rect(171,188,58,65,'#285580')+'<path d="M200 188v63m-12-30v8m24-8v8" stroke="#fff2bf"/>'+
    [63,113,255,305].map(x=>rect(x,111,32,144,'#fff9df')+rect(x-4,110,40,12,'#f9db9b')+rect(x-4,241,40,12,'#f9db9b')+
    `<path d="M${x+11} 132v96m10 0v-96" stroke="#d9d5b9" stroke-width="4"/>`).join('')+
    rect(38,253,324,13,'#fff3cf')+rect(24,266,352,15,'#e8cc98')+rect(37,91,326,20,'#fff6d6')+
    path('M23 92L200 14L377 92Z',blue)+path('M60 82L200 24L340 82Z','#719aca')+
    circ(200,58,30,sun)+circ(200,58,23,'#ffdf7a')+path('M188 46l12 14 12-14m-12 14v13m-11-13h22m-22 6h22');
  const coin=circ(53,53,48,'#db8a24')+circ(50,49,45,'#ffdd79')+circ(50,49,36,'#ffc345')+
    path('M32 28l18 22 18-22M50 50v23M32 49h36M32 59h36');
  const cash = at(2,0,1,rect(9,33,129,66,'#64ad87',4)+rect(9,26,129,66,'#9cd5a5',4)+rect(9,18,129,66,'#6dbc95',4)+
      rect(9,10,129,66,'#c2e6b4',4)+path('M28 18h91q0 11 11 11v28q-11 0-11 11H28q0-11-11-11V29q11 0 11-11Z','#8bcea5')+
      circ(74,43,20,'#e3f6c7')+path('M65 33l9 10 9-10m-9 10v12m-9-12h18m-18 5h18')+
      rect(34,10,15,88,'#fff1c8'))+at(95,55,.56,coin);
  const oven = rect(16,99,17,15,ink)+rect(94,99,17,15,ink)+rect(7,6,112,100,'#6a98a2',6)+
    rect(7,6,112,26,'#cee3d8',5)+rect(16,43,94,54,ink,5)+rect(21,47,84,42,'#ffe095',4)+
    at(25,57,.58,roll)+at(64,57,.53,roll)+rect(18,39,90,9,'#e6f2ea',4)+circ(95,19,6,sun)+circ(76,19,6,'#d9643e')+path('M18 18h29');
  const west=rect(20,12,132,164,'#a35432',6)+rect(13,15,135,156,'#ffe3aa',7)+path('M12 153h129m-119 9h120')+
    rect(10,5,132,146,'#924932',5)+rect(18,5,12,146,'#ae6943')+rect(38,14,94,127,'#773b2d')+
    '<g stroke="#edbf77" stroke-width="1.8"><path d="M49 27h72M49 129h72M85 36l34 42-34 42-34-42Z"/><circle cx="85" cy="78" r="24"/><path d="M64 90l21-36 21 36Z"/></g>';
  const east=rect(10,10,134,165,'#fff3d2',4)+rect(10,5,134,164,'#2e5061',3)+rect(86,17,39,118,'#ffedbe')+
    '<path d="M21 6v162m-9-149h10M12 63h10m-10 46h10m-10 44h10" stroke="#ffdd92" stroke-width="3"/>'+
    '<text x="105" y="31" style="writing-mode:vertical-rl;font:700 23px Yu Mincho" fill="#223840" stroke="none">帳合之法</text>';
  const spark=path('M18 1Q20 16 35 18Q20 20 18 35Q16 20 1 18Q16 16 18 1Z',sun);
  return {shop:svg(400,300,shop),bank:svg(400,300,bank),cash:svg(164,118,cash),coin:svg(106,106,coin,4),oven:svg(126,120,oven),bread:svg(100,73,loaf,3.6),
    west:svg(162,185,west),east:svg(154,185,east),spark:svg(36,36,spark,1.6),
    sky:svg(700,620,`<g stroke="none">${circ(350,306,284,'#f8d77f')}${circ(495,137,65,'#fff2b9')}
      ${path('M0 524V400h48v-37l46-42 46 42v36h24V296h27v-38l36-25v296ZM474 528V320h50v29l55-38 53 38v80h57v99Z','#b2cdb6')}
      ${path('M20 219h211q-4-18-33-19-27-65-82-19-43-6-48 22-33-5-48 16M447 252h245q-10-19-54-19-19-46-65-25-6-9-31-6-12 1-23 26-35-3-72 24','#fffdf2')}</g>
      <path d="M204 112q16-5 28 12 4-16 24-17m22-48q13 0 18 12 8-15 19-13M34 554h633m-575 16h145m299 4h66" stroke-width="4"/>`),
    town:svg(700,620,at(9,37,1.7,shop)),
    bundle:svg(360,195,at(43,27,1.35,cash,-8)+at(190,63,1.1,coin,6)+at(278,28,.84,spark)+at(20,59,.6,spark))
  };
})();
function pic(id,cls=''){return `<span class="pic ${cls}">${art[id]}</span>`}
