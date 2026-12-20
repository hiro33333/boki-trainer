"""台本から、セリフごとの音声・タイミング表・ナレーション音声・字幕を作る。

使い方: python episodes/02-accounts-gpt-terms/voice.py episodes/02-accounts-gpt-terms/narration.json
出力:   out/02-accounts-gpt-terms/narration/ に timing.json, narration.wav, subtitles.srt,
        読みの一覧 readings.txt, 字幕の確認表 subtitles_review.html

台本の書き方（1行＝1つのセリフ）
  "k": 場面の中での名前。図の出るタイミングはこの名前で指定する（index.html の data-at="ex@八百万" など）
  "s": 話す人（speakers のキー）。省略すると最初の人
  "t": 字幕。「｜」で字幕を切り替え、「／」で字幕の中を改行する
  "y": 読ませる文（字幕と読みを変えたいときだけ）。「｜」の数は t と揃える
hold_after はセリフのあとに字幕を表示したまま追加する秒数。
同じ読み・声のセリフは作り直さない（この回の出力先の voices/ に保存する）。
"""
import html, json, sys, wave
from pathlib import Path
import numpy as np
from morioki import prepare, HZ as RATE_HZ
ROOT = Path(__file__).resolve().parents[2]

def spoken_line(ln,sp):
    """各句読点を近くの無音部に対応付け、句の中はモーラ数で補間する。"""
    spoken=ln.get('y',ln['t'])
    y=plain(spoken)
    path,ms=prepare(y,sp)
    with wave.open(str(path),'rb') as w:
        assert w.getframerate()==RATE_HZ and w.getnchannels()==1 and w.getsampwidth()==2
        x=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)
    n=RATE_HZ//100
    envelope=(x[:len(x)//n*n].reshape(-1,n)**2).mean(axis=1)**.5
    silent=envelope<max(45,np.quantile(envelope,.93)*.03)
    runs=np.flatnonzero(np.diff(np.r_[False,silent,False].astype(int))).reshape(-1,2)
    start,end=runs[0,1]/100,runs[-1,0]/100
    gaps=[(a/100,b/100) for a,b in runs[1:-1] if b-a>=8]
    groups=[]
    prev=0
    for i,m in enumerate(ms):
        if m['vowel']=='pau':
            groups.append((prev,i,m['text']))
            prev=i+1
    if prev<len(ms):groups.append((prev,len(ms),''))
    ideal=[.47 if ch in '.?!' else .225 for a,b,ch in groups[:-1]]
    rate=(end-start-sum(ideal))/sum(b-a for a,b,_ in groups)
    # 順序を保ち、句の長さと休止時間の双方から句切りを決める。
    states={start:(0,[])}
    for (a,b,_),pause in zip(groups,ideal):
        new={}
        duration=(b-a)*rate
        for t,(score,history) in states.items():
            predicted=t+duration
            choices=[(x0,x1) for x0,x1 in gaps if x0>t+.03 and abs(x0-predicted)<.85]
            choices.append((predicted+pause*.45,predicted+pause*.45))
            for g,h in choices:
                cost=score+((g-predicted)/(.135+duration*.10))**2
                cost+=((h-g-pause)/.17)**2 if h>g else (4 if pause>.3 else 2)
                if h<end and (h not in new or cost<new[h][0]):
                    new[h]=(cost,history+[(t,g)])
        states=dict(sorted(new.items(), key=lambda z:z[1][0])[:32])
    a,b,_=groups[-1]
    last=min(states,key=lambda t:states[t][0]+((end-t-(b-a)*rate)/.27)**2)
    bounds=states[last][1]+[(last,end)]
    morae=[]
    for (a,b,_),(g,h) in zip(groups,bounds):
        for j,m in enumerate(ms[a:b]):
            morae.append([float(g+(h-g)*j/(b-a)),m['text'],m['vowel']])
        if b<len(ms):morae.append([float(h),'、','pau'])
    # 台本の改ページは必ず句読点の直後に置く。
    times=[0.]
    boundary=0
    for prefix in spoken.split('｜')[:-1]:
        assert prefix[-1] in '、。？'
        boundary+=sum(prefix.count(ch) for ch in '、。？')
        times.append(float(bounds[boundary][0]))
    assert all(t1<t2 for t1,t2 in zip(times,times[1:]))
    # 話者の発話ごとの音量差を抑え、大きなピークはミックス時に制限する。
    rms=(np.mean(envelope[~silent]**2))**.5
    x*=np.clip(4550/rms,.50,1.5)
    x=np.clip(x,-32700,32700).astype('<i2')
    return x.tobytes(),morae,times

# ---------- 補助 ----------
def plain(s):
    return s.replace("｜", "").replace("／", "")


def srt_time(s):
    ms = round(s * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def mmss(s):
    return f"{int(s // 60)}:{s % 60:04.1f}"


# ---------- 本体 ----------
def main(script_path: Path):
    script = json.loads(script_path.read_text(encoding="utf-8"))
    ep_dir = script_path.parent
    out = ROOT / "out" / ep_dir.name / script_path.stem
    out.mkdir(parents=True, exist_ok=True)

    speakers = script["speakers"]
    first = next(iter(speakers))
    assert script["engine"]=="aivis"
    pad_in, gap, gap_turn, pad_out = (script.get("timing", {}).get(k, d) for k, d in
                                      (("pad_in", .7), ("gap", .4), ("gap_turn", .3), ("pad_out", .9)))

    t, clips, scenes, readings = 0.0, [], [], []
    for sc in script["scenes"]:
        start, prev_s = t, None
        t += pad_in
        lines = []
        for i, ln in enumerate(sc["lines"]):
            s = ln.get("s", first)
            sp = {**speakers[s], "speed":ln.get("speed",speakers[s]["speed"])}
            if prev_s is not None:
                t += gap if s == prev_s else gap_turn
            spoken = ln.get("y", ln["t"])
            t_pages, y_pages = ln["t"].split("｜"), spoken.split("｜")
            if len(t_pages) != len(y_pages):
                sys.exit(f"{sc['id']}/{ln.get('k', i)}: 「｜」の数が t と y で違います")
            pcm,morae,page_starts=spoken_line(ln,sp)
            dur=len(pcm)/2/RATE_HZ + ln.get("hold_after", 0)
            pages = []
            for p, txt in enumerate(t_pages):
                st = t + page_starts[p]
                en = t + page_starts[p + 1] if p + 1 < len(t_pages) else t + dur
                pages.append({"t": txt, "start": round(st, 3), "end": round(en, 3)})
            key = ln.get("k", str(i))
            lines.append({"k": key, "pause":ln.get("hold_after",0), "s": s, "start": round(t, 3), "end": round(t + dur, 3),
                          "pages": pages, "morae": [[round(t + m[0], 3), m[1], m[2]] for m in morae]})
            readings.append(f"{sc['id']}/{key}\t{mmss(t)}\t{speakers[s].get('name', s)}\t{plain(ln['t'])}\n\t\t\t"
                            + "".join(m[1] if m[2] != 'pau' else '、' for m in morae))
            clips.append((t, pcm))
            t += dur
            prev_s = s
        # クイズの考える時間、終幕の余韻を場面ごとに調整
        t += sc.get("hold", pad_out)
        scenes.append({"id": sc["id"], "chapter": sc.get("chapter", ""), "start": round(start, 3),
                       "end": round(t, 3), "lines": lines})
        print(f"{sc['id']:10} {mmss(start):>7} - {mmss(t):>7}  ({len(lines)} lines)")

    total = round(t, 3)
    timing = {"title": script["title"], "mode": script.get("mode", "narration"), "total": total,
              "speakers": {k: {"name": v.get("name", ""), "credit": v.get("credit", "")} for k, v in speakers.items()},
              "kana": {}, "scenes": scenes}
    (out / "timing.json").write_text(json.dumps(timing, ensure_ascii=False), encoding="utf-8")

    buf = bytearray(int(total * RATE_HZ + 1) * 2)
    for start, pcm in clips:
        i = int(start * RATE_HZ) * 2
        buf[i:i + len(pcm)] = pcm[:len(buf) - i]
    with wave.open(str(out / "narration.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE_HZ)
        w.writeframes(bytes(buf))

    # 字幕ファイル・読みの一覧・字幕の確認表
    n, srt, rows = 0, [], []
    for sc in scenes:
        for ln in sc["lines"]:
            for p, pg in enumerate(ln["pages"]):
                n += 1
                srt.append(f"{n}\n{srt_time(pg['start'])} --> {srt_time(pg['end'])}\n{pg['t'].replace('／', chr(10))}\n")
                label = f"{sc['id']}/{ln['k']}" + (f" の{p + 1}枚目" if len(ln["pages"]) > 1 else "")
                who = speakers[ln["s"]].get("name", "")
                rows.append(f'<tr><td><code>{html.escape(label)}</code><small>{mmss(pg["start"])}{"　" + html.escape(who) if who and timing["mode"] == "dialogue" else ""}</small></td>'
                            f'<td><div class="frame"><div class="subtitle" data-s="{ln["s"]}" data-name="{html.escape(who)}">'
                            f'{html.escape(pg["t"]).replace("／", "<br>")}</div></div></td></tr>')
    (out / "subtitles.srt").write_text("\n".join(srt), encoding="utf-8")
    (out / "readings.txt").write_text("場面/セリフ\t時刻\t話す人\t字幕\n\t\t\t読み（カナ）\n\n" + "\n".join(readings) + "\n", encoding="utf-8")
    review = f"""<!DOCTYPE html><html lang="ja"><meta charset="utf-8"><title>字幕の確認表 {html.escape(script['title'])}</title>
<link rel="stylesheet" href="../../../lib/base.css">
<style>html,body{{width:auto;height:auto;overflow:auto}} body{{padding:30px;background:#eee}}
h1{{font-size:28px}} p{{font-size:18px}} table{{border-collapse:collapse}} td{{padding:10px;vertical-align:middle;border-bottom:1px solid #ccc;font-size:18px}}
td small{{display:block;color:#666}} .frame{{width:1920px;zoom:.5;display:flex;justify-content:center;padding:6px 0}}
.frame .subtitle{{position:static;translate:none}}</style>
<body class="mode-{timing['mode']}">
<h1>字幕の確認表：{html.escape(script['title'])}</h1>
<p>動画と同じ幅・同じ改行で表示しています。直したいときは、左の名前（場面/セリフ）を添えて伝えるか、台本 {html.escape(script_path.name)} の "t" を直してください。<br>
「｜」で字幕を切り替え、「／」で改行します。</p>
<table>{''.join(rows)}</table></html>"""
    (out / "subtitles_review.html").write_text(review, encoding="utf-8")
    print(f"total {mmss(total)} -> {out}")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
