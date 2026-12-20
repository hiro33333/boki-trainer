"""AivisSpeech の音声と読みをセリフ単位で保存。時刻は実音声から求める。"""
import hashlib,json,urllib.parse,urllib.request,sys
from pathlib import Path

EP=Path(__file__).resolve().parent
CACHE=EP.parents[1]/'out'/EP.name/'voices'
HOST='http://127.0.0.1:10101'
HZ=48000

def post(endpoint,params,body=None):
    url=HOST+endpoint+'?'+urllib.parse.urlencode(params)
    req=urllib.request.Request(url,b'' if body is None else json.dumps(body).encode(),
          headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=180) as resp:
        return resp.read()

def prepare(text,speaker,query_only=False):
    CACHE.mkdir(parents=True,exist_ok=True)
    options=dict(speedScale=speaker['speed'],pitchScale=0.,intonationScale=speaker['intonation'],
                 pauseLengthScale=.93,tempoDynamicsScale=1.,prePhonemeLength=.08,
                 postPhonemeLength=.12,outputSamplingRate=HZ,outputStereo=False)
    key=hashlib.sha256(json.dumps([text,speaker['id'],options],sort_keys=True).encode()).hexdigest()[:18]
    meta=CACHE/(key+'.json')
    audio=CACHE/(key+'.wav')
    if not meta.exists():
        q=json.loads(post('/audio_query',dict(text=text,speaker=speaker['id'])))
        q.update(options)
        meta.write_text(json.dumps(q,ensure_ascii=False),encoding='utf8')
    q=json.loads(meta.read_text(encoding='utf8'))
    if not query_only and not audio.exists():
        buf=post('/synthesis',dict(speaker=speaker['id']),q)
        if not buf.startswith(b'RIFF'):raise ValueError(text)
        audio.write_bytes(buf)
    return audio,[m for ph in q['accent_phrases'] for m in ph['moras']]

if __name__=='__main__':
    d=json.loads((EP/'narration.json').read_text(encoding='utf8'))
    sp=d['speakers']['N']
    with urllib.request.urlopen(HOST+'/speakers') as r:
        assert any(s['name']==sp['name'] and s['styles'][0]['id']==sp['id'] for s in json.load(r))
    for scene in d['scenes']:
        for ln in scene['lines']:
            p,ms=prepare(ln.get('y',ln['t']).replace('｜','').replace('／',''),sp,'--query' in sys.argv)
            print(scene['id']+'/'+ln['k'],''.join(m['text'] for m in ms),flush=True)
