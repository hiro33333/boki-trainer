# パン屋の帳簿でわかる借方・貸方（第4版）

[完成動画](../../out/01-sides-gpt-v4/narration/video.mp4) ・ [字幕](../../out/01-sides-gpt-v4/narration/subtitles.srt) ・ [サムネイル](../../out/01-sides-gpt-v4/thumbs/cover.png) ・ [概要欄と出典](description.txt)

アプリの `js/sides-guide.js` をもとに構成した、全19場面、18チャプターの図解動画。パンを現金500円で売る例は `js/study.js` に合わせた。ナレーションは VOICEVOX:四国めたん。ベルとクイズの合図はプログラムで合成している。

## 第4版の変更

- [0分56秒から](../../out/01-sides-gpt-v4/narration/stills/t0068.2.png)　貸し借りに由来する呼び名が帳簿の左右を指すようになった経緯を示す。
- [1分09秒から](../../out/01-sides-gpt-v4/narration/stills/t0078.5.png)　パンを売って現金を受け取った場合と、今月分の給料を現金で支払った場合を見比べる。答えの前に1秒の間を置き、[現金の増減と記入する側](../../out/01-sides-gpt-v4/narration/stills/t0092.9.png)を示す。
- [1分34秒から](../../out/01-sides-gpt-v4/narration/stills/t0112.6.png)　今、呼び名を変える場合に必要な修正と、学ぶ人が読み替える手間を並べる。用語が残った歴史的な理由を変更コストと断定しない。
- 返済クイズは4分18秒、早見表は5分45秒から。概要欄の目次と動画のチャプターも更新した。
- サムネイルの吹き出しを「取引相手に注目！」「現金に注目！」に変更した。[3案の比較](../../out/01-sides-gpt-v4/thumbs/preview.png)

## 第3版で変更した図

- [0分28秒](../../out/01-sides-gpt-v4/narration/stills/t0028.0.png)　「取引相手の名前」の下に、パン屋がAさんに100万円を貸した例とBさんから100万円を借りた例を順に表示する。別々の取引であることを見出しで示す。
- [0分32秒](../../out/01-sides-gpt-v4/narration/stills/t0032.9.png)　左にパン屋、右に銀行を置き、800万円が銀行からパン屋に渡る様子を左向きの矢印とお札で示す。帳簿はそれぞれの真下に表示する。
- [0分41秒](../../out/01-sides-gpt-v4/narration/stills/t0041.8.png)　パン屋の帳簿で、銀行が貸し手であることを示す。貸方の800万円の下に「銀行からの借入金」を添える。銀行の帳簿は説明が始まるまで薄く表示する。
- [0分54秒](../../out/01-sides-gpt-v4/narration/stills/t0054.2.png)　銀行の帳簿では借方の800万円の下に「パン屋への貸付金」を添える。ここでは人名勘定の考え方を現代の例で示している。

図の見出しは `narration.json` に、表示のタイミングは `scenes.js` と `motion.js` に記載した。

## 第2版から引き継いだ内容

- 冒頭はパン屋の帳簿を開き、借入金を記入した貸方の欄を赤く囲む。
- 立ち絵は `../01-sides/img/metan_blouse_e.png` のコピー。元のサムネイル3案と同じ絵を、冒頭、用語の解説、クイズ、終幕の4場面に使った。新版のサムネイルは [借り入れ](../../out/01-sides-gpt-v4/thumbs/cover.png)、[パンの販売](../../out/01-sides-gpt-v4/thumbs/saleCover.png)、[返済クイズ](../../out/01-sides-gpt-v4/thumbs/repay.png) の3案。

## 再出力

`video` フォルダで実行する。VOICEVOX は 127.0.0.1 のポート 50021 で起動する。Python、Node.js、playwright-core、Edge、ffmpeg、ffprobe を使用する。

```powershell
python episodes/01-sides-gpt-v4/voice.py episodes/01-sides-gpt-v4/narration.json
python episodes/01-sides-gpt-v4/mix.py
node episodes/01-sides-gpt-v4/render.mjs
python episodes/01-sides-gpt-v4/finish.py
node tools/thumb.mjs episodes/01-sides-gpt-v4/thumb.html
```

- 台本の `hold` は場面の最後の発話後に置く秒数。`hold_after` は個々のセリフのあとで字幕を残して待つ追加秒数。
- `scenes.js` の表示時刻は台本の行名と発音に対応する。`paper.css` は画面のレイアウト、`art.js` は図版、`motion.js` は金額の変化や赤鉛筆などの動きを担当する。共通の `lib/engine.js` はそのまま読み込む。
- `render.mjs --stills 28,32.9,41.8,54.2,63,68.2,78.5,92.9,112.6,121,268,358,370` で見本の静止画、`render.mjs --from 55.976 --to 113.923` で変更部分のプレビューを作れる。どちらも上記の node コマンドにオプションを付ける。
- `finish.py` は概要欄の目次と本編の時刻を照合して、再圧縮せずにチャプターを追加する。台本の長さを変えたら、`timing.json` の各場面の開始秒に合わせて `description.txt` の目次も調整する。終幕は早見表のチャプターに含める。
- 映像には字幕を焼き込んでいる。SRTは字幕の編集用にも利用できる。音声と画面の素材はすべてローカルで生成する。
