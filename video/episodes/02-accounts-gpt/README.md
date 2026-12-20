# 第2回　勘定科目は丸暗記しない

[本編](../../out/02-accounts-gpt/narration/video.mp4) ・ [字幕](../../out/02-accounts-gpt/narration/subtitles.srt) ・ [概要欄案](../../out/02-accounts-gpt/YouTube概要欄案.txt) ・ [サムネイル比較](../../out/02-accounts-gpt/thumbs/preview.png)

5分02秒、全14場面。第1回と同じパン屋で、売り物のジャムと店で使うオーブンの違いをたどる。立ち絵は提供素材の `metan_blouse_e.png`。音声は VOICEVOX:四国めたん。アプリの広告は含めていない。

## 見どころ

- [0分22秒](../../out/02-accounts-gpt/narration/stills/t0048.0.png)　5つの分類を復習する。純資産には店主の元手や、お店に残した利益が含まれる。仕訳の左右は科目の分類と増減を組み合わせて判断する。
- [1分49秒](../../out/02-accounts-gpt/narration/stills/t0132.0.png)　受取利息と受取手形を例に、名前だけで判断しにくいケースを説明する。
- [2分14秒](../../out/02-accounts-gpt/narration/stills/t0160.7.png)　ジャムと代金の向きを矢印で示す。今月と来月の動きを実線と破線で描き分けた。売り手の売掛金と買い手の買掛金はどちらも500円。
- [2分57秒](../../out/02-accounts-gpt/narration/stills/t0200.1.png)　「前」と「未」を、今の取引とあとに残る権利・義務に分けて確認する。
- [3分36秒](../../out/02-accounts-gpt/narration/stills/t0227.2.png)　ジャムとオーブンの代金が後払いのときに使う4つの科目を見比べる。
- [4分06秒](../../out/02-accounts-gpt/narration/stills/t0276.5.png)　早見表を表示する。[4分39秒](../../out/02-accounts-gpt/narration/stills/t0288.0.png)からの二択クイズは左半分だけを使用。最後の20秒の右半分に、YouTubeの終了画面で次の動画を配置できる。設定と投稿は未実施。

## 出力物

サムネイルは[本編タイトル](../../out/02-accounts-gpt/thumbs/cover.png)、[買掛金と未払金](../../out/02-accounts-gpt/thumbs/which.png)、[手形のクイズ](../../out/02-accounts-gpt/thumbs/bill.png)の3案。動画の音声クレジットは終了画面の左下と概要欄に入れた。MP4には字幕を焼き込み、チャプターも設定している。

[台本](narration.json)と[読み](../../out/02-accounts-gpt/narration/readings.txt) ・ [タイトルと参考資料](description.txt) ・ [冒頭の画面](../../out/02-accounts-gpt/narration/check0.png) ・ [取引の画面](../../out/02-accounts-gpt/narration/check8.png) ・ [まとめの画面](../../out/02-accounts-gpt/narration/check16.png)

## 再出力

共通の `tools` をもとにした第1回GPT版の `voice.py`、`render.mjs` をこのフォルダにコピーし、クイズの待ち時間、効果音、静止区間の描画、字幕の検査に対応した。`index.html` から共通の `lib/engine.js` を読み込む。図の出し方は `scenes.js` と `motion.js`、新しい図版は `goods.js` に記載した。

VOICEVOXをポート50021で起動し、`video` から次を実行する。

```powershell
python episodes/02-accounts-gpt/voice.py episodes/02-accounts-gpt/narration.json
python episodes/02-accounts-gpt/mix.py
node episodes/02-accounts-gpt/render.mjs --stills 5.9,11.8,20,48,69.2,78.8,89.4,97.8,108.8,132,143.9,152.9,160.7,174.6,185.3,200.1,215.1,227.2,236,245.5,276.5,288,299
node episodes/02-accounts-gpt/render.mjs
python episodes/02-accounts-gpt/finish.py
node tools/thumb.mjs episodes/02-accounts-gpt/thumb.html
```

台本の長さを変えた場合は、`timing.json` を見て `description.txt` の目次を更新する。`finish.py` は目次の照合、チャプターの埋め込み、全編の映像と音声の復号検査、投稿用の概要欄案の出力を行う。
