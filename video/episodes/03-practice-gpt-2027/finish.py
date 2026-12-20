"""目次を MP4 に入れ、映像・音声・字幕とチャプターの対応を確認する。"""
import json, re, subprocess, sys
from pathlib import Path

ep = Path(__file__).resolve().parent
out = ep.parents[1] / 'out' / ep.name / 'narration'
timing = json.loads((out/'timing.json').read_text(encoding='utf-8'))
script = json.loads((ep/'narration.json').read_text(encoding='utf-8'))
guide = '--guide' in sys.argv
src = out/('guide.mp4' if guide else 'video.mp4')
work = out/('with-chapters-guide.mp4' if guide else 'with-chapters.mp4')
desc = (ep/('guide.txt' if guide else 'description.txt')).read_text(encoding='utf-8')
chapters = re.findall(r'^(\d\d):(\d\d) (.+)$',desc,re.MULTILINE)
scenes = timing['scenes']
assert len(chapters)==len(scenes)
# 問４の解説とのクロスフェードが終わってから、終了画面用に20秒確保する。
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
(out.parent/('YouTube概要欄案-アプリ案内版.txt' if guide else 'YouTube概要欄案.txt')).write_text(desc.split('\n\n',1)[1],encoding='utf-8')
print('Verified:',v['nb_frames'],'frames,',len(subs),'subtitles,',len(chapters),'chapters.')
print('Video:',v['duration'],'s, audio:',a['duration'],'s. Size:',src.stat().st_size,'bytes.')


if not guide and '--recap-only' not in sys.argv:
    target=out.parent/'問1_待ち時間と表情.mp4'
    subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i',str(src),'-t',str(scenes[1]['lines'][0]['pages'][1]['start']-.12),
      '-map','0:v','-map','0:a','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-crf','16',
      '-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=第3回　問1の待ち時間と表情',
      '-metadata','comment='+timing['speakers']['N']['credit'],str(target)],check=True)

if not guide and '--recap-only' not in sys.argv:
    # 問３の元の仕訳を出したところから応用まで抜粋する。
    chapter={sc['id']:sc for sc in scenes}
    start=chapter['a3']['start']+.405
    duration=chapter['q4']['start']-start
    target=out.parent/'問3_送料と立替金.mp4'
    subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-ss',str(start),'-i',str(src),'-t',str(duration),
       '-map','0:v','-map','0:a','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-crf','16',
       '-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=問3　送料と立替金',
       '-metadata','comment='+timing['speakers']['N']['credit'],str(target)],check=True)
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams','-show_format',str(target)]))
    assert len(info['streams'])==2 and all(abs(float(st['duration'])-duration)<.08 for st in info['streams'])
    assert info['format']['tags']['comment']==script['speakers']['N']['credit']
    print('Freight clip:',info['format']['duration'],'s')

# どちらの版も、おさらいから最後まで単独で確認できるようにする。
target=out.parent/('最後のおさらい-アプリ案内版.mp4' if guide else '最後のおさらい.mp4')
start=scenes[-1]['start']+.405
subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-ss',str(start),'-i',str(src),
   '-map','0:v','-map','0:a','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-crf','16',
   '-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=おさらい　前払金と売掛金はなぜ貸方？',
   '-metadata','comment='+timing['speakers']['N']['credit'],str(target)],check=True)
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams','-show_format',str(target)]))
assert len(info['streams'])==2 and all(abs(float(st['duration'])-(timing['total']-start))<.08 for st in info['streams'])
assert info['format']['tags']['comment']==script['speakers']['N']['credit']
print('Recap clip:',info['format']['duration'],'s')


if guide and '--recap-only' not in sys.argv:
    # 4つの表情と音声を本編と同じ速さで確認する。
    target=out.parent/'表情と声の確認.mp4'
    first=round(scenes[0]['end']*30)/30
    last=round((scenes[-1]['lines'][-2]['start']-.25)*30)/30
    subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-t',str(first),'-i',str(src),
       '-ss',str(last),'-i',str(src),'-filter_complex',
       '[0:v:0][0:a:0][1:v:0][1:a:0]concat=n=2:v=1:a=1[v][a]',
       '-map','[v]','-map','[a]','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-crf','16',
       '-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=第3回　問1と最後のお礼',
       '-metadata','comment='+timing['speakers']['N']['credit'],str(target)],check=True)
    length=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration',
        '-of','csv=p=0',str(target)]))
    assert abs(length-(first+timing['total']-last))<.11
    print('Expression reel:',length,'s')

if guide:
    start=next(s['start'] for s in scenes if s['id']=='q4')+.45
    target=out.parent/'問4_普通預金と電子記録債権.mp4'
    subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-ss',str(start),'-i',str(src),
       '-t',str(scenes[-1]['start']-start),'-map','0:v','-map','0:a','-map_chapters','-1',
       '-c:v','libx264','-preset','veryfast','-crf','16','-c:a','aac','-b:a','192k',
       '-movflags','+faststart','-metadata','title=問4　普通預金と電子記録債権',
       '-metadata','comment='+timing['speakers']['N']['credit'],str(target)],check=True)
