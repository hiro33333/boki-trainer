# パン屋の帳簿でわかる借方・貸方（第3版）

[完成動画](../../out/01-sides-gpt-v3/narration/video.mp4) ・ [字幕](../../out/01-sides-gpt-v3/narration/subtitles.srt) ・ [サムネイル](../../out/01-sides-gpt-v3/thumbs/cover.png) ・ [概要欄と出典](description.txt)

アプリの `js/sides-guide.js` をもとに構成した、全18場面の図解動画。パンを現金500円で売る例は `js/study.js` に合わせた。ナレーションは VOICEVOX:四国めたん。ベルとクイズの合図はプログラムで合成している。

## 第3版で変更した図

- [0分28秒](../../out/01-sides-gpt-v3/narration/stills/t0028.0.png)　「取引相手の名前」の下に、パン屋がAさんに100万円を貸した例とBさんから100万円を借りた例を順に表示する。別々の取引であることを見出しで示す。
- [0分32秒](../../out/01-sides-gpt-v3/narration/stills/t0032.9.png)　左にパン屋、右に銀行を置き、800万円が銀行からパン屋に渡る様子を左向きの矢印とお札で示す。帳簿はそれぞれの真下に表示する。
- [0分41秒](../../out/01-sides-gpt-v3/narration/stills/t0041.8.png)　パン屋の帳簿で、銀行が貸し手であることを示す。貸方の800万円の下に「銀行からの借入金」を添える。銀行の帳簿は説明が始まるまで薄く表示する。
- [0分54秒](../../out/01-sides-gpt-v3/narration/stills/t0054.2.png)　銀行の帳簿では借方の800万円の下に「パン屋への貸付金」を添える。ここでは人名勘定の考え方を現代の例で示している。

第2版の音声、字幕、章の開始時刻、サムネイルを引き継いだ。図の見出しは `narration.json` に、表示のタイミングは `scenes.js` と `motion.js` に記載した。

## 第2版から引き継いだ内容

- 冒頭はパン屋の帳簿を開き、借入金を記入した貸方の欄を赤く囲む。
- 0分56秒からは借方・貸方の見出しを固定し、人との貸し借りから現金販売へ記録対象を切り替える。1分20秒から、昔の呼び名が今の学習者に負担を残したことを「技術的負債」に例える。
- 立ち絵は `../01-sides/img/metan_blouse_e.png` のコピー。元のサムネイル3案と同じ絵を、冒頭、用語の解説、クイズ、終幕の4場面に使った。新版のサムネイルは [借り入れ](../../out/01-sides-gpt-v3/thumbs/cover.png)、[パンの販売](../../out/01-sides-gpt-v3/thumbs/saleCover.png)、[返済クイズ](../../out/01-sides-gpt-v3/thumbs/repay.png) の3案。

## 再出力

`video` フォルダで実行する。VOICEVOX は 127.0.0.1 のポート 50021 で起動する。Python、Node.js、playwright-core、Edge、ffmpeg、ffprobe を使用する。

```powershell
python episodes/01-sides-gpt-v3/voice.py episodes/01-sides-gpt-v3/narration.json
python episodes/01-sides-gpt-v3/mix.py
node episodes/01-sides-gpt-v3/render.mjs
python episodes/01-sides-gpt-v3/finish.py
node tools/thumb.mjs episodes/01-sides-gpt-v3/thumb.html
```

- このフォルダの `voice.py` はクイズの待ち時間を場面単位で指定できる。台本の `hold` は最後の発話のあとに置く秒数。
- `scenes.js` の表示時刻は台本の行名と発音に対応する。`paper.css` は画面のレイアウト、`art.js` は図版、`motion.js` は金額の変化や赤鉛筆などの動きを担当する。共通の `lib/engine.js` はそのまま読み込む。
- `render.mjs --stills 12,63,74,94,258` で見本の静止画、`render.mjs --from 56 --to 101` で用語の説明だけのプレビューを作れる。どちらも上記の node コマンドにオプションを付ける。
- `finish.py` は概要欄の目次と本編の時刻を照合して、再圧縮せずにチャプターを追加する。台本の長さを変えたら、`timing.json` の各場面の開始秒に合わせて `description.txt` の目次も調整する。終幕は早見表のチャプターに含める。
- 映像には字幕を焼き込んでいる。SRTは字幕の編集用にも利用できる。音声と画面の素材はすべてローカルで生成する。
