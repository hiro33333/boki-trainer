"""第2回の小切手・約束手形と商品券の場面を確認用に切り出す。"""
import json,subprocess
from pathlib import Path
ep=Path(__file__).resolve().parent
dest=ep.parents[1]/'out'/ep.name
out=dest/'narration'
t=json.loads((out/'timing.json').read_text(encoding='utf-8'))
sc={s['id']:s for s in t['scenes']}
target=dest/'４つの取引を両側から読む.mp4'
start=sc['cheque']['start']+.42
duration=sc['couponBook']['end']-start
subprocess.run(['ffmpeg','-y','-v','error','-ss',str(start),'-i',str(out/'video.mp4'),'-t',str(duration),
    '-map','0:v','-map','0:a','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-crf','16',
    '-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=４つの取引を両側から読む',
    '-metadata','comment='+t['speakers']['N']['credit'],str(target)],check=True)
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams','-show_format',str(target)]))
assert info['format']['tags']['comment']==t['speakers']['N']['credit']
assert len(info['streams'])==2 and all(abs(float(st['duration'])-duration)<.08 for st in info['streams'])
print('Sales clip',info['format']['duration'],'s')

# 第2回改訂箇所。直前の「費」から、売ったときの「益」と「損」の結論まで。
target=dest/'オーブンを売ったら益か損か.mp4'
start=sc['shape']['start']+.41
duration=sc['gain']['end']-start
subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-ss',str(start),'-i',str(out/'video.mp4'),'-t',str(duration),
    '-map','0:v','-map','0:a','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-crf','16',
    '-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=オーブンを売ったら益か損か',
    '-metadata','comment='+t['speakers']['N']['credit'],str(target)],check=True)
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams','-show_format',str(target)]))
assert len(info['streams'])==2 and all(abs(float(st['duration'])-duration)<.08 for st in info['streams'])
assert info['format']['tags']['comment']==t['speakers']['N']['credit']
print('Oven clip',info['format']['duration'],'s')
