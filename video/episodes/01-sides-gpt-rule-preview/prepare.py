"""第3版の音声生成処理を利用して、左右の決め方を説明する試作だけを書き出す。"""
import asyncio
import json
from pathlib import Path
import subprocess
import sys

ep = Path(__file__).resolve().parent
sys.path.insert(0, str(ep.parent / '01-sides-gpt-v3'))
sys.dont_write_bytecode = True
import voice

script = ep/'narration.json'
data = json.loads(script.read_text(encoding='utf-8'))
ask = next(l for s in data['scenes'] for l in s['lines'] if l['k']=='ask')
question, _ = voice.synth_voicevox(voice.plain(ask['y']), data['speakers']['N'])
read_pcm = voice.pcm_of

def clip_with_pause(path):
    # 答えを出す前に考える時間を取る。音声キャッシュには無音を加えない。
    pcm = read_pcm(path)
    return pcm + bytes(voice.RATE_HZ*2) if path == question else pcm

voice.pcm_of = clip_with_pause
asyncio.run(voice.main(script))
out = voice.ROOT/'out'/ep.name/script.stem
subprocess.run(['ffmpeg','-v','error','-y','-i',str(out/'narration.wav'),
                '-af','volume=8.7dB,alimiter=limit=0.78:attack=5:release=60:level=false:latency=true',
                '-c:a','pcm_s16le',str(out/'mix.wav')],check=True)
