"""アプリの基本2問と動画の応用2問から、ローカルで採点する1枚の復習シートを作る。"""
import json,re
from pathlib import Path
ep = Path(__file__).resolve().parent
root = ep.parents[2]
src = (root/'js/data.js').read_text(encoding='utf-8')
out = root/'video/out'/ep.name
questions=[]
for key,choices in [('3-15','現金 買掛金 前受金 仕入 前払金'),('3-67','前払金 売上 現金 前受金 売掛金')]:
    block = src.split("id: '"+key+"'",1)[1].split('exp:',1)[0]
    q = re.search(r"q: '([^']+)'",block).group(1)
    parts=[]
    for tag in ['debit:', 'credit:']:
        segment=block.split(tag,1)[1].split(']]')[0]+']]'
        parts.append(re.findall(r"\['([^']+)', '\{(\w+)\}'\]",segment))
    assert all(parts)
    values={'a':300000,'d':50000,'r':250000}
    assert [sum(values[k] for n,k in row) for row in parts]==[300000,300000]
    assert {n for row in parts for n,k in row}.issubset(choices.split())
    questions.append(dict(text=q,choices=choices.split(),parts=parts))
html=(ep/'practice.html').read_text(encoding='utf-8')
(out/'復習問題.html').write_text(html.replace('__EXTRA__',(ep/'problems.js').read_text(encoding='utf-8')).replace('__QUESTIONS__',json.dumps(questions,ensure_ascii=False)),encoding='utf-8')
(out/'narration/questions.json').write_text(json.dumps(questions,ensure_ascii=False),encoding='utf-8')

