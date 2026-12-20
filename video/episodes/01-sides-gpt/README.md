# パン屋の帳簿でわかる借方・貸方

[完成動画](../../out/01-sides-gpt/narration/video.mp4) ・ [字幕](../../out/01-sides-gpt/narration/subtitles.srt) ・ [サムネイル](../../out/01-sides-gpt/thumbs/cover.png) ・ [概要欄と出典](description.txt)

アプリの `js/sides-guide.js` をもとに構成した、全16場面の図解動画。パンを現金500円で売る例は `js/study.js` に合わせた。歴史の場面では2冊の本を図案化した。ナレーションは VOICEVOX:四国めたん。ベルとクイズの合図はプログラムで合成している。

## 再出力

`video` フォルダで実行する。VOICEVOX は 127.0.0.1 のポート 50021 で起動する。Python、Node.js、playwright-core、Edge、ffmpeg、ffprobe を使用する。

```powershell
python episodes/01-sides-gpt/voice.py episodes/01-sides-gpt/narration.json
python episodes/01-sides-gpt/mix.py
node episodes/01-sides-gpt/render.mjs
python episodes/01-sides-gpt/finish.py
node tools/thumb.mjs episodes/01-sides-gpt/thumb.html cover
```

- このフォルダの `voice.py` はクイズの待ち時間を場面単位で指定できる。台本の `hold` は最後の発話のあとに置く秒数。
- `scenes.js` の表示時刻は台本の行名と発音に対応する。`paper.css` は画面のレイアウト、`art.js` は図版、`motion.js` は金額の変化や赤鉛筆などの動きを担当する。共通の `lib/engine.js` はそのまま読み込む。
- `render.mjs --stills 55,141,225,245,322` で見本の静止画、`render.mjs --from 211 --to 247` で返済クイズ周辺だけのプレビューを作れる。どちらも上記の node コマンドにオプションを付ける。
- `finish.py` は概要欄の目次と本編の時刻を照合して、再圧縮せずにチャプターを追加する。台本の長さを変えたら、`timing.json` の各場面の開始秒に合わせて `description.txt` の目次も調整する。終幕は早見表のチャプターに含める。
- 映像には字幕を焼き込んでいる。SRTは字幕の編集用にも利用できる。音声と画面の素材はすべてローカルで生成する。
