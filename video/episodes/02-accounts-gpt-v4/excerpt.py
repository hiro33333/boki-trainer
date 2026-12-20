"""第2回のオーブンの箇所を確認用に切り出す。"""
import json,subprocess
from pathlib import Path
ep=Path(__file__).resolve().parent
dest=ep.parents[1]/'out'/ep.name
out=dest/'narration'
t=json.loads((out/'timing.json').read_text(encoding='utf-8'))
g=next(s for s in t['scenes'] if s['id']=='gain')
target=dest/'オーブンの解説.mp4'
start=g['start']+.43
duration=g['end']-start
subprocess.run(['ffmpeg','-y','-v','error','-ss',str(start),'-i',str(out/'video.mp4'),'-t',str(duration),
    '-map','0:v','-map','0:a','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-crf','16',
    '-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=オーブンの減価償却と売却',
    '-metadata','comment='+t['speakers']['N']['credit'],str(target)],check=True)
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams','-show_format',str(target)]))
assert info['format']['tags']['comment']==t['speakers']['N']['credit']
assert len(info['streams'])==2 and all(abs(float(st['duration'])-duration)<.08 for st in info['streams'])
print('Oven clip',info['format']['duration'],'s')
