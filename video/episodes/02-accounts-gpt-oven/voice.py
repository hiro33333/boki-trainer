"""台本から、セリフごとの音声・タイミング表・ナレーション音声・字幕を作る。

使い方: python episodes/02-accounts-gpt-oven/voice.py episodes/02-accounts-gpt-oven/narration.json
出力:   out/02-accounts-gpt-oven/narration/ に timing.json, narration.wav, subtitles.srt,
        読みの一覧 readings.txt, 字幕の確認表 subtitles_review.html

台本の書き方（1行＝1つのセリフ）
  "k": 場面の中での名前。図の出るタイミングはこの名前で指定する（index.html の data-at="ex@八百万" など）
  "s": 話す人（speakers のキー）。省略すると最初の人
  "t": 字幕。「｜」で字幕を切り替え、「／」で字幕の中を改行する
  "y": 読ませる文（字幕と読みを変えたいときだけ）。「｜」の数は t と揃える
hold_after はセリフのあとに字幕を表示したまま追加する秒数。
同じ読み・声のセリフは作り直さない（cache/ に保存する）。
"""
import asyncio, hashlib, html, json, re, subprocess, sys, urllib.parse, urllib.request, wave
from pathlib import Path

RATE_HZ = 48000
ROOT = Path(__file__).resolve().parents[2]
VV = "http://127.0.0.1:50021"
CACHE = ROOT / "out" / "cache"


# ---------- 音声エンジン ----------
def vv(path, params=None, body=None):
    url = f"{VV}{path}?{urllib.parse.urlencode(params or {})}"
    data = json.dumps(body).encode() if body is not None else b""
    req = urllib.request.Request(url, data=data, method="POST",
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def vv_query(text, sp):
    q = json.loads(vv("/audio_query", {"text": text, "speaker": sp["id"]}))
    q.update(speedScale=sp.get("speed", 1.0), pitchScale=sp.get("pitch", 0.0),
             intonationScale=sp.get("intonation", 1.0), volumeScale=sp.get("volume", 1.0),
             prePhonemeLength=0.08, postPhonemeLength=0.12, outputSamplingRate=RATE_HZ, outputStereo=False)
    return q


def morae_of(q):
    """音の単位（モーラ）ごとの [開始秒, カナ, 母音]。母音 pau は息継ぎ。"""
    out, t, sp = [], q["prePhonemeLength"], q["speedScale"]
    for ph in q["accent_phrases"]:
        for m in ph["moras"]:
            out.append([t, m["text"], m["vowel"]])
            t += ((m.get("consonant_length") or 0) + m["vowel_length"]) / sp
        if ph.get("pause_mora"):
            out.append([t, "、", "pau"])
            t += ph["pause_mora"]["vowel_length"] / sp
    return out, t


_kana_cache = {}


def kana(text, sp):
    if text not in _kana_cache:
        q = json.loads(vv("/audio_query", {"text": text, "speaker": sp["id"]}))
        _kana_cache[text] = "".join(m["text"] for ph in q["accent_phrases"] for m in ph["moras"])
    return _kana_cache[text]


def synth_voicevox(text, sp):
    key = hashlib.sha1(json.dumps([text, sp], ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:14]
    wav_p, js_p = CACHE / f"vv_{key}.wav", CACHE / f"vv_{key}.json"
    if not (wav_p.exists() and js_p.exists()):
        q = vv_query(text, sp)
        morae, _ = morae_of(q)
        wav_p.write_bytes(vv("/synthesis", {"speaker": sp["id"]}, q))
        js_p.write_text(json.dumps(morae, ensure_ascii=False), encoding="utf-8")
    return wav_p, json.loads(js_p.read_text(encoding="utf-8"))


async def synth_edge(text, sp):
    import edge_tts
    key = hashlib.sha1(json.dumps([text, sp], ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:14]
    mp3, js_p = CACHE / f"edge_{key}.mp3", CACHE / f"edge_{key}.json"
    if not (mp3.exists() and js_p.exists()):
        audio, words = bytearray(), []
        async for ch in edge_tts.Communicate(text, sp["voice"], rate=sp.get("rate", "+0%"), boundary="WordBoundary").stream():
            if ch["type"] == "audio":
                audio += ch["data"]
            elif ch["type"] == "WordBoundary":
                words.append([round(ch["offset"] / 1e7, 3), ch["text"], "a"])
        mp3.write_bytes(audio)
        js_p.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    return mp3, json.loads(js_p.read_text(encoding="utf-8"))


def pcm_of(path: Path) -> bytes:
    return subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", str(RATE_HZ), "-"],
                          check=True, capture_output=True).stdout


# ---------- 補助 ----------
def plain(s):
    return s.replace("｜", "").replace("／", "")


def srt_time(s):
    ms = round(s * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def mmss(s):
    return f"{int(s // 60)}:{s % 60:04.1f}"


def needles(index_html: str):
    """index.html の時刻指定に出てくる「@語」を集める。"""
    # data-at="ex@八百万" のほか、スクリプト内の 'buy@土地' のような文字列も拾う
    return sorted(set(re.findall(r"""["'][A-Za-z0-9_.]*@([^"'+\-]+)(?:[+\-][\d.]+)?["']""", index_html)))


# ---------- 本体 ----------
async def main(script_path: Path):
    script = json.loads(script_path.read_text(encoding="utf-8"))
    ep_dir = script_path.parent
    out = ROOT / "out" / ep_dir.name / script_path.stem
    out.mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    speakers = script["speakers"]
    first = next(iter(speakers))
    engine = script.get("engine", "voicevox")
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
            text = plain(spoken)
            if engine == "voicevox":
                path, morae = synth_voicevox(text, sp)
            else:
                path, morae = await synth_edge(text, sp)
            pcm = pcm_of(path)
            dur = len(pcm) / 2 / RATE_HZ + ln.get("hold_after", 0)
            # 字幕の切り替え時刻：「｜」の前までの読みのモーラ数で決める
            page_starts = [0.0]
            spoken_morae = [m for m in morae if m[2] != "pau"]
            for p in range(1, len(y_pages)):
                prefix = plain("".join(y_pages[:p]))
                if engine == "voicevox":
                    # 前半だけを読んだときのカナの文字数まで、全体のモーラを数え進める
                    target, acc, idx = len(kana(prefix, sp)), 0, len(spoken_morae) - 1
                    for j, m in enumerate(spoken_morae):
                        if acc >= target:
                            idx = j
                            break
                        acc += len(m[1])
                    page_starts.append(spoken_morae[idx][0])
                else:
                    page_starts.append(dur * len(prefix) / len(text))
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
    index_html = (ep_dir / "index.html").read_text(encoding="utf-8")
    if (ep_dir / "scenes.js").is_file():
        index_html += (ep_dir / "scenes.js").read_text(encoding="utf-8")
    kana_map = {}
    if engine == "voicevox":
        for w in needles(index_html):
            # readings.txt の発音を直接指定したものは再変換しない（パチョオリ等）。
            kana_map[w] = w if re.fullmatch(r"[ァ-ヶー]+", w) else kana(w, speakers[first])
    timing = {"title": script["title"], "mode": script.get("mode", "narration"), "total": total,
              "speakers": {k: {"name": v.get("name", ""), "credit": v.get("credit", "")} for k, v in speakers.items()},
              "kana": kana_map, "scenes": scenes}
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
    asyncio.run(main(Path(sys.argv[1]).resolve()))
