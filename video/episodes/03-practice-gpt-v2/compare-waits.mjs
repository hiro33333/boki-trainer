// 第3回の問1だけを使った待ち時間の試写。本編とその素材には書き込まない。
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import {dirname,resolve,join,basename} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {once} from 'node:events';
const ep=dirname(fileURLToPath(import.meta.url));
const root=resolve(ep,'../../out',basename(ep)), test=join(root,'待ち時間の比較'), audio=join(root,'narration','mix.wav');
mkdirSync(test,{recursive:true});
const timing=JSON.parse(readFileSync(join(root,'narration','timing.json'),'utf8'));
const cue=timing.scenes[0].lines.find(l=>l.k==='pause');
const begin=cue.end-cue.pause,end=cue.end,from=3.6,to=20.1;
const browser=await chromium.launch({channel:'msedge'});
try{
const page=await browser.newPage({viewport:{width:1920,height:1080}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(t=>{window.TIMING=t;window.APP_GUIDE=false},timing);
await page.goto(pathToFileURL(join(ep,'index.html')).href);
await page.evaluate(async({begin,end})=>{
 await document.fonts.ready;
 await Promise.all([...document.images].map(im=>im.decode()));
 const photo=document.querySelector('[data-id=exam] .teacher');
 const aside=document.querySelector('.dial');
 aside.style.display='none';
 const bar=document.createElement('div');
 bar.style.cssText='position:absolute;z-index:10;top:901px;left:0;width:1920px;height:7px;background:#46716c;transform-origin:right;pointer-events:none';
 const dot=document.createElement('div');
 dot.style.cssText='position:absolute;z-index:10;top:943px;left:70px;width:100px;height:100px;pointer-events:none;';
 dot.innerHTML=`<svg viewBox="0 0 100 100" fill="none">
   <circle cx="50" cy="50" r="42" stroke="#426260" stroke-width="5"/>
   <circle id="arc" cx="50" cy="50" r="42" stroke="#f2ce84" stroke-width="5" pathLength="1" transform="rotate(-90 50 50)" stroke-linecap="round"/>
   <g transform="rotate(41 50 50)" stroke="#e3ece3" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
     <path d="M43 63V32q0-4 4-4h6q4 0 4 4v31l-7 10zM43 37h14M43 62h14"/>
   </g></svg>`;
 document.body.append(bar,dot);
 const arc=dot.querySelector('#arc');
 const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
 window.showTrial=({t,mode})=>{
   const changed=window.render(t);
   // 問題文を読み始める段階で「考え中」にする。待ち始めの変化は一つに絞る。
   photo.dataset.face=t<4.16?'normal':t<end?'think':'smile';
   const p=Math.max(0,Math.min(1,(t-begin)/(end-begin)));
   const alpha=smooth((t-begin+.18)/.55)*smooth((end+.24-t)/.48);
   dot.style.opacity=mode==='A'?alpha:0;
   arc.style.strokeDasharray=(1-p)+' 1';
   bar.style.transform='scaleX('+p+')';
   bar.style.opacity=mode==='B'?smooth((t-begin)/.32)*smooth((end+.78-t)/.64):0;
   return changed || (t>=begin-.25&&t<=end+.85) || (t>4.12&&t<4.24);
 };
},{begin,end});
if(errors.length)throw Error(errors.join('\n'));
for(const mode of ['A','B','C']){
 const skip=mode==='C'?3:0;
 const fps=30,n=Math.round((to-from-skip)*fps);
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-i',audio,
 '-filter_complex',skip?'[1:a]atrim=start=3.6:end=10.5,asetpts=PTS-STARTPTS[a];[1:a]atrim=start=13.5:end=20.1,asetpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=0:a=1[aud]':'[1:a]atrim=start=3.6:end=20.1,asetpts=PTS-STARTPTS[aud]',
 '-map','0:v','-map','[aud]','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-preset','veryfast','-c:a','aac','-b:a','160k','-metadata','comment='+timing.speakers.N.credit,'-movflags','+faststart',join(test,mode+'.mp4')],{stdio:['pipe','ignore','inherit']});
 const done=once(ff,'close');
 let jpg;
 for(let f=0;f<n;f++){
   const local=from+f/fps,t=local+(local>=10.5?skip:0);
   const changed=await page.evaluate(args=>showTrial(args),{mode,t});
   if(!jpg || changed)jpg=await page.screenshot({type:'jpeg',quality:96});
   if(!ff.stdin.write(jpg))await once(ff.stdin,'drain');
 }
 ff.stdin.end();
 if((await done)[0]!==0)throw Error('ffmpeg');
 console.log(mode,n/fps);
}
if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
