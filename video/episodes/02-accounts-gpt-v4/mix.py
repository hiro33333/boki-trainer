"""クイズの合図と店のベルを合成する。声のタイミングは変えない。"""
import array, json, math, subprocess, wave
from pathlib import Path

ep = Path(__file__).resolve().parent
out = ep.parents[1] / 'out' / ep.name / 'narration'
timing = json.loads((out / 'timing.json').read_text(encoding='utf-8'))
sc = {s['id']:s for s in timing['scenes']}
fs = 48000
with wave.open(str(out/'narration.wav'), 'rb') as voice:
    assert voice.getframerate()==fs and voice.getnchannels()==1
    bed = array.array('h',voice.readframes(voice.getnframes()))

def note(t,hz,gain=.037,decay=.21):
    """控えめな木琴の音。倍音は早く減衰させる。"""
    start=round(t*fs)
    for i in range(min(round(decay*7*fs),len(bed)-start)):
        x=i/fs
        a=math.tau*hz*x
        y=math.sin(a)+.24*math.sin(a*2.004)*math.exp(-x*10)+.17*math.sin(a*3.96)*math.exp(-x*15)
        value=round(32767*gain*y*min(1,x/.004)*math.exp(-x/decay))
        bed[start+i]=max(-32768,min(32767,bed[start+i]+value))

for s in ('title','side'):
    note(sc[s]['start']+.07,783.99,.035,.22)
    note(sc[s]['start']+.225,1046.50,.029,.26)
for s in ('kinds','shape','timing','summary'):
    note(sc[s]['start']+.08,523.25,.026,.105)
    note(sc[s]['start']+.205,659.25,.025,.13)
for scene in sc.values():
    for i,ln in enumerate(scene['lines']):
        duration=ln.get('pause',0)
        if not duration: continue
        if scene['id'] in ('coupon','mixed','end'):
            for j in range(3):
                note(ln['end']-duration+.14+j*duration/3,622.25,.024,.074)
        answer=scene['lines'][i+1]['start'] if i+1<len(scene['lines']) else scene['end']+.42
        note(answer-.12,659.25,.023,.14)
        note(answer+.03,987.77,.021,.23)
for i,hz in enumerate([523.25,659.25,783.99,1046.50]):
    note(sc['end']['lines'][-1]['end']+.08+i*.16,hz,.039,.31)
# ラウドネスをそろえ、特に強い子音だけピークを抑える。FFmpeg の先読み遅延を補正。
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(fs),'-ac','1','-i','-',
   '-af','volume=8.7dB,alimiter=limit=0.78:attack=5:release=60:level=false:latency=true',
   '-c:a','pcm_s16le',str(out/'mix.wav')],input=bed.tobytes(),check=True)
