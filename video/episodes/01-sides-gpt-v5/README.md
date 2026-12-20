# パン屋の帳簿でわかる借方・貸方（第5版）

[本編](../../out/01-sides-gpt-v5/narration/video.mp4) ・ [変更箇所の確認用](../../out/01-sides-gpt-v5/変更箇所の確認用.mp4) ・ [字幕](../../out/01-sides-gpt-v5/narration/subtitles.srt) ・ [サムネイル3案](../../out/01-sides-gpt-v5/thumbs/preview.png) ・ [YouTube概要欄案](../../out/01-sides-gpt-v5/YouTube概要欄案.txt)

簿記トレーナーの `js/sides-guide.js` をもとにした解説動画。パン屋の取引を例に、借方・貸方の由来と仕訳の左右を決める考え方を解説する。全6分32秒。解説18場面と最後のおさらいで19チャプター。

## 第5版の変更

- [0分29秒からの図](../../out/01-sides-gpt-v5/narration/stills/t0058.6.png)でパン屋と銀行の帳簿を並べた。現金の動きを矢印で示し、0分34秒からは現金の記入を省いて貸し借りの部分だけを抜き出したことを音声と画面で説明する。パン屋の仕訳全体は冒頭、3分25秒からの章、最後のおさらいに登場する。
- [1分54秒の「技術的負債」](../../out/01-sides-gpt-v5/narration/stills/t0116.2.png)に、学ぶ人の読み替えの手間を指す比喩だと明記した。用語が定着した歴史的な原因を変更コストと断定しない。
- [5分49秒からの早見表](../../out/01-sides-gpt-v5/narration/stills/t0366.8.png)を見せてから、[6分11秒におさらい](../../out/01-sides-gpt-v5/narration/stills/t0386.2.png)に切り替える。パン屋の借入金が貸方にくる理由を問い、間を置いて答える。

## 投稿用のファイル

本編は `narration/video.mp4`。確認用の短い動画は3か所をつないだ抜粋。どちらにも字幕を焼き込んだ。見出しと出典入りの原稿は [description.txt](description.txt) にある。投稿用の概要欄案にはタイトルを含めていない。

- 終了画面を使う場合は最後の20秒の右半分におすすめ動画などを配置できる。おさらいの仕訳、めたん、字幕、クレジットは左半分に収めた。YouTube側の設定は行っていない。
- 立ち絵は `../01-sides/img/metan_blouse_e.png` と同じもの。音声は VOICEVOX:四国めたん。ベルとクイズの効果音はプログラムで合成している。第4版の[借り入れ](../../out/01-sides-gpt-v5/thumbs/cover.png)、[パンの販売](../../out/01-sides-gpt-v5/thumbs/saleCover.png)、[返済クイズ](../../out/01-sides-gpt-v5/thumbs/repay.png)のサムネイルを引き継いだ。
- アプリの宣伝、ダウンロードへの誘導は含めていない。

## 再出力

`video` フォルダで実行する。VOICEVOX は 127.0.0.1 のポート 50021 で起動する。Python、Node.js、playwright-core、Edge、ffmpeg、ffprobe を使用する。

```powershell
python episodes/01-sides-gpt-v5/voice.py episodes/01-sides-gpt-v5/narration.json
python episodes/01-sides-gpt-v5/mix.py
node episodes/01-sides-gpt-v5/render.mjs
python episodes/01-sides-gpt-v5/finish.py
python episodes/01-sides-gpt-v5/review.py
node episodes/01-sides-gpt-v5/render.mjs --stills 28,31.1,35.1,46.2,58.6,116.2,366.8,373.1,377.6,382.2,386.2,391.4
node tools/thumb.mjs episodes/01-sides-gpt-v5/thumb.html
```

- 台本の `hold` は場面の最後の発話後に置く秒数。`hold_after` は個々のセリフのあとで字幕を残して待つ追加秒数。
- `scenes.js` で図と発話を対応づける。`paper.css` はレイアウト、`art.js` は図版、`motion.js` は金額の変化や赤鉛筆などの動きを担当する。共通の `lib/engine.js` はそのまま読み込む。
- 台本を変えた場合は `timing.json` に合わせて `description.txt` の目次、本文と静止画の時刻を見直す。`finish.py` は映像を再圧縮せずにチャプターを追加し、映像・音声のデコード、字幕と目次、クレジット、終了画面の時間を確認してから概要欄案を出力する。