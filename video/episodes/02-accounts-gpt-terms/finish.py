"""目次を MP4 に入れ、映像・音声・字幕とチャプターの対応を確認する。"""
import json, re, subprocess
from pathlib import Path

ep = Path(__file__).resolve().parent
out = ep.parents[1] / 'out' / ep.name / 'narration'
timing = json.loads((out/'timing.json').read_text(encoding='utf-8'))
script = json.loads((ep/'narration.json').read_text(encoding='utf-8'))
src = out/'video.mp4'
work = out/'with-chapters.mp4'
scenes = timing['scenes']
def clock(t):
    m, s = divmod(round(t), 60)
    return f'{m:02d}:{s:02d}'

toc = '\n'.join(f"{clock(s['start'])} {s['chapter']}" for s in scenes)
desc = (ep / 'description.txt').read_text(encoding='utf-8').replace('{chapters}',toc).replace('{credit}',timing['speakers']['N']['credit'])
chapters = re.findall(r'^(\d\d):(\d\d) (.+)$',desc,re.MULTILINE)
assert len(chapters)==len(scenes)
# 本編から索引への切り替えが終わってから、終了画面用に20秒確保する。
assert scenes[-1]['id']=='end'
assert timing['total']-scenes[-1]['start']>=20.45
meta = [';FFMETADATA1']
for i,(scene,(m,s,title)) in enumerate(zip(scenes,chapters)):
    assert abs(scene['start']-int(m)*60-int(s))<.6, scene['id']
    end = scene['end']
    meta.extend(['[CHAPTER]', 'TIMEBASE=1/1000',f"START={round(1000*scene['start'])}",
                 f'END={round(1000*end)}','title='+title.strip()])
meta = '\n'.join(meta)+'\n'
subprocess.run(['ffmpeg','-v','error','-y','-i',str(src),'-f','ffmetadata','-i','pipe:0',
                '-map','0:v:0','-map','0:a:0','-map_metadata','0','-map_chapters','1',
                '-c','copy','-movflags','+faststart',str(work)],input=meta.encode('utf-8'),check=True)

data = json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams',
                                           '-show_format','-show_chapters',str(work)]))
v = next(st for st in data['streams'] if st['codec_type']=='video')
a = next(st for st in data['streams'] if st['codec_type']=='audio')
assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'])==('h264',1920,1080,'30/1')
assert abs(int(v['nb_frames'])-round(timing['total']*30))<=1
assert a['codec_name']=='aac' and int(a['sample_rate'])==48000
assert max(abs(float(st['duration'])-timing['total']) for st in (v,a))<.05
assert [c['tags']['title'] for c in data['chapters']]==[c[2] for c in chapters]
assert all(abs(float(ch['start_time'])-sc['start'])<.002 for ch,sc in zip(data['chapters'],scenes))
assert data['format']['tags']['comment']==script['speakers']['N']['credit']
pages = [p for s in timing['scenes'] for l in s['lines'] for p in l['pages']]
assert all(p['start']<p['end']<=q['start'] for p,q in zip(pages,pages[1:]))
assert pages[-1]['end']<=timing['total']
subs = (out/'subtitles.srt').read_text(encoding='utf-8').strip().split('\n\n')
assert [s.split('\n',2)[2] for s in subs]==[p['t'].replace('／','\n') for p in pages]
subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(work),'-map','0:v:0','-map','0:a:0',
                '-f','null','-'],check=True)
work.replace(src)
assert desc.startswith(script['title']+'\n\n')
(out.parent/'YouTube概要欄案.txt').write_text(desc.split('\n\n',1)[1],encoding='utf-8')
print('Verified:',v['nb_frames'],'frames,',len(subs),'subtitles,',len(chapters),'chapters.')
print('Video:',v['duration'],'s, audio:',a['duration'],'s. Size:',src.stat().st_size,'bytes.')
subprocess.run(['ffmpeg','-v','error','-y','-ss',str(scenes[0]['end']-.7),'-i',str(src),'-frames:v','1',
                '-q:v','2',str(out/'cover.jpg')],check=True)
starts = {s['id']: s['start'] for s in scenes}
questions = [[s['start'], next(l['start'] for l in s['lines'] if l['k'] in ('answer','add'))]
             for s in scenes if s['id'] in ('quizone','resquiz','topup')]
player = (ep/'player.html').read_text(encoding='utf-8').replace('{questions}',json.dumps(questions))
for key, t in starts.items():
    player = player.replace('{' + key + '}', str(t)).replace('{time.' + key + '}',clock(t))
assert not re.search(r'\{(?:time\.)?\w+\}', player)
(out.parent/'用語から見る.html').write_text(player,encoding='utf-8')
