// パン屋の道具と取引相手。第1回の線幅・色に合わせた SVG。
(() => {
 const ink='#183638',green='#2a8978',cream='#fff3ce',red='#ce4a37',gold='#fac352',ice='#b8e3df',white='#fffef7',blue='#4773aa';
 function svg(name,s,w=160,h=140){art[name]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke="${ink}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`}
 const r=(x,y,w,h,c,k=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${k}" fill="${c}"/>`;
 const c=(x,y,z,f)=>`<circle cx="${x}" cy="${y}" r="${z}" fill="${f}"/>`;
 const p=(d,f='none')=>`<path d="${d}" fill="${f}"/>`;
 const berry=p('M80 80 C60 63 46 85 72 104 Q80 111 88 104 C110 85 100 66 80 80Z',red)+p('M80 81 Q65 80 69 70 L79 76 Q78 64 86 67 L84 76 L95 71 Q94 80 80 81',green)+'<path d="M71 88h.1m9 7h.1m8-8h.1" stroke="#fff1a2"/>';
 const jar=r(37,22,86,25,ice,6)+r(32,35,96,97,ice,16)+r(38,45,84,81,'#aa3431',11)+r(33,62,94,52,cream,6)+berry+r(32,14,96,21,red,6)+p('M33 27h94v16q-8 9-16 0-8 9-16 0-8 9-16 0-8 9-16 0-8 9-16 0-8 9-14 0Z',white)+'<path d="M46 29h15v14q-7 8-15 0zm32 0h15v14q-7 8-15 0zm32 0h15v14q-7 8-15 0" fill="#eb675b" stroke="none"/>';
 svg('jam',jar);
 svg('factory',r(0+18,57,222,104,'#ffe0ac')+r(193,25,29,82,'#eb9a66')+r(186,20,43,13,cream)+p('M14 78V53L86 17V53L158 17V53L237 54V78Z',red)+r(12,72,234,14,cream)+r(30,102,62,55,green)+p('M31 120h60m-60 18h60')+r(104,102,66,30,ice)+p('M126 103v28m21-28v28')+r(10,154,238,12,cream)+`<g transform="translate(145 61) scale(.85)">${jar}</g>`,280,180);
 svg('land',p('M8 89L64 49L151 69V96L93 132L8 115Z','#ce8950')+p('M8 89L64 49L151 69L93 109Z','#96ca8d')+p('M93 109v23M35 82l9-7m65 9 8-6')+r(70,47,10,36,'#a9784a')+r(38,17,76,40,cream)+p('M50 30h51m-49 12h31'));
 svg('phone',r(41,6,78,128,green,12)+r(48,18,64,96,ice,5)+c(80,124,3,white)+p('M80 82l-13 10 2-10h-8q-8 0-8-9V48q0-8 9-8h36q9 0 9 8v25q0 9-8 9Z',white)+p('M64 55h31M64 66h21'));
 svg('pen',r(29,15,85,113,'#d87a52',5)+r(36,8,85,114,cream,5)+p('M48 34h53M48 53h52M48 72h43M48 91h28')+p('M86 114L125 27L143 35L103 122L84 135Z',gold)+p('M87 114l17 7m18-84 16 7m-4-13 5-10',red));
 svg('ad',p('M48 81L56 119L79 118L68 76',blue)+r(12,54,59,34,green,9)+p('M52 52L117 23V114L52 89Z',cream)+r(108,15,15,107,red,7)+p('M134 43l12-15M137 67h18m-20 24 14 13'));
 svg('water',p('M56 15 C44 40 9 73 20 97 C34 136 99 124 93 80Z','#7ec8e2')+p('M35 88q1 14 16 17')+p('M105 16H143L122 57H147L87 129L104 76H82Z',gold));
 svg('umbrella',p('M80 8v105q0 24 19 17 8-3 7-12')+p('M10 76Q16 15 80 15Q144 15 150 76Q135 57 115 76Q97 57 80 76Q59 57 45 76Q27 57 10 76Z',red)+p('M45 76Q47 30 80 15Q113 31 115 76Q96 59 80 76Q64 58 45 76Z',cream)+p('M80 15V76'));
 svg('person',p('M19 128v-17Q19 79 80 75Q141 80 141 111V128Z',blue)+p('M49 81l30 45 31-45Z',white)+p('M69 85l11 14-7 15 7 12 8-12-8-15 11-14Z',red)+c(80,51,35,'#ffdca6')+p('M45 58C29 9 64 5 86 9C113 8 124 35 114 55L105 35Q83 50 57 38L47 58Z','#845a42')+p('M68 55v3m23-3v3m-18 10q7 5 14 0'));
 svg('pay',r(13,33,129,90,'#edbf7e')+r(47,7,88,98,'#a1d7a1')+c(91,54,27,cream)+p('M79 38l12 15 12-15M91 53v17M79 54h24M79 62h24')+p('M13 43l65 41 64-41v80H13Z','#f6c475')+p('M13 122l48-49m81 49L95 73')+c(78,84,12,red));
 svg('calendar',r(18,23,124,107,white,10)+r(18,23,124,34,'#ed7853',7)+r(42,9,11,29,cream,5)+r(107,9,11,29,cream,5)+p('M40 80h15m16 0h15m17 0h15m-78 23h15m16 0h15')+c(110,104,12,red));
 svg('slip',r(8,9,286,134,cream)+r(15,16,272,120,white)+p('M30 58h241M30 80h162m-162 22h142m-142 15h119')+'<text x="150" y="47" font-size="24" fill="#183638" stroke="none" font-weight="700" text-anchor="middle">約 束 手 形</text>'+c(248,100,23,'#fff0e8')+'<g stroke="#c54e36">'+c(248,100,20,'none')+p('M239 89v20m6-19v18m7-18v18m6-18v18m-17-8h15')+'</g>',302,152);
})();

// 右端の手のシルエットは手形を覚えるための図解用の目印。
(()=>{
 const open=`<svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#193739" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">`;
 const text=(x,y,size,str,fill='#173638')=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="Yu Gothic, sans-serif" font-weight="bold" font-size="${size}" fill="${fill}" stroke="none">${str}</text>`;
 art.cheque=open+`<rect x="7" y="12" width="306" height="136" rx="5" fill="#aedbe3"/><path d="M17 22h286v116H17Z" fill="#f7fdfc"/><path d="M29 64h262M28 121h152"/><g fill="#6eabbf"><path d="M212 86l37-19 37 19Z"/><path d="M218 94h62m-56 1v23m17-23v23m17-23v23m17-23v23m-58 0h64m-68 6h73"/></g>${text(160,53,29,'小　切　手')}${text(110,103,23,'銀行に支払依頼')}</svg>`;
 art.slip=open+`<rect x="7" y="8" width="306" height="144" rx="8" fill="#f8c866"/><rect x="16" y="17" width="288" height="126" rx="3" fill="#fffcf1"/><path d="M29 62h165M28 128h165"/>${text(110,51,29,'約束手形')}${text(110,89,21,'支払期日')}${text(110,119,27,'来月末','#ad3b29')}
 <path d="M208 18v124" stroke-dasharray="3 7" stroke="#dcad51"/>
 <g transform="translate(210 29) scale(.85)" fill="#cc5134" stroke="none">
 <path d="M27 67C18 55 12 46 5 52C0 56 4 65 9 72L27 97C32 104 35 108 36 114L76 114C77 107 81 101 86 94C93 84 94 70 97 59L103 35C105 26 94 23 91 31L80 55L85 16C86 5 73 4 71 14L63 51V8C63 -3 49 -3 49 8L48 50L41 16C39 6 26 8 28 20L33 62Q32 70 27 67Z"/>
 </g></svg>`;
})();
