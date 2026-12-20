# 第2回「勘定科目は丸暗記しない」改訂版

[本編](../../out/02-accounts-gpt-v2/narration/video.mp4) ・ [比較例の抜粋](../../out/02-accounts-gpt-v2/比較例の抜粋.mp4) ・ [字幕](../../out/02-accounts-gpt-v2/narration/subtitles.srt) ・ [概要欄](../../out/02-accounts-gpt-v2/YouTube概要欄案.txt) ・ [サムネイル3案](../../out/02-accounts-gpt-v2/thumbs/preview.png)

第1版と同じパン屋の取引を使い、現金や建物の分類は短く、判断に迷いやすい例は問いかけと比較を交えて説明する。全9分39秒。22チャプターのうち最後は終了画面を兼ねた問題。2〜4秒考える箇所が11回ある。

## 主な変更

| 時刻 | 例と問いかけ |
|---|---|
| [1分18秒](../../out/02-accounts-gpt-v2/narration/stills/t0104.6.png) | 帳簿の金額が3万円のオーブンを4万円で売った場合と、2万円で売った場合を見比べる。 |
| [2分36秒](../../out/02-accounts-gpt-v2/narration/stills/t0188.0.png) | お客さんが振り出した小切手と約束手形を比較する。どちらも資産で、お金に換えられる時期が異なる。 |
| [3分10秒](../../out/02-accounts-gpt-v2/narration/stills/t0214.0.png) | 商店街の商品券でパンを売る。受取商品券と売上のどちらが収益かを考える。 |
| [4分24秒](../../out/02-accounts-gpt-v2/narration/stills/t0298.0.png) | 先ほどは掛けで仕入れた500円のジャムを、今度は先払いに変える。 |
| [5分59秒](../../out/02-accounts-gpt-v2/narration/stills/t0380.0.png) | 給料から預かった所得税とパン屋の土地の固定資産税は誰の負担かを見直す。 |
| [6分22秒](../../out/02-accounts-gpt-v2/narration/stills/t0413.0.png) | パン屋が負担する送料500円を、仕入れる場合と販売する場合で比べる。 |
| [6分54秒](../../out/02-accounts-gpt-v2/narration/stills/t0448.0.png) | 土地代780万円と仲介手数料20万円の例で、取得原価を考える。第1回の土地800万円と金額を合わせた。 |
| [7分29秒](../../out/02-accounts-gpt-v2/narration/stills/t0484.0.png) | 送料の例とは別の注文。5,000円のジャム代のうち2,000円を先払いし、商品受取後の残額と科目を考える。 |
| [8分06秒](../../out/02-accounts-gpt-v2/narration/stills/t0513.0.png) | 受取日に前払金がなくなる理由と、買掛金が3,000円残る理由を確認する。 |
| [8分34秒](../../out/02-accounts-gpt-v2/narration/stills/t0547.4.png) | 早見表と一緒に「何が残るか」「誰が負担するか」「何のために払うか」を再掲する。 |
| [9分14秒](../../out/02-accounts-gpt-v2/narration/stills/t0576.0.png) | 最後に仕入先の立場で3,000円の科目を考える。 |

## 投稿と再出力

投稿用は本編。抜粋は、小切手と約束手形の章、所得税預り金の説明から土地の取得原価までをつないだ確認用。終了画面は本編の最後の20秒、右半分を使用できる。クレジットは左側と概要欄にあり、音声は VOICEVOX:四国めたん。アプリの広告は含めていない。投稿と終了画面の設定は行っていない。

- [台本](narration.json) では第1〜4場面を速度1.12、以後を1.05にした。問いかけのあとに考える時間を取るには `hold_after`、場面の最後の余韻には `hold` を指定する。[読みの確認表](../../out/02-accounts-gpt-v2/narration/readings.txt) で専門用語と金額を確認できる。
- `scenes.js` に基本の図、`additions.js` に改訂版の比較図と問題を収録した。`paper.css` はレイアウト、`motion.js` は図の動きと待ち時間の表示、`mix.py` は効果音を担当する。
- 共通ツールから派生した第1版のスクリプトをコピーして使用。VOICEVOXをポート50021で起動し、`video` フォルダで実行する。台本の長さを変えたら、最終処理の前に `timing.json` に合わせて [目次と参考資料](description.txt) の時刻も更新する。

```powershell
python episodes/02-accounts-gpt-v2/voice.py episodes/02-accounts-gpt-v2/narration.json
python episodes/02-accounts-gpt-v2/mix.py
node episodes/02-accounts-gpt-v2/render.mjs --stills 16,64,77,95.7,104.6,155,177.9,188,203,214,281.5,298,334,358,365.8,380,403.3,413,427.6,448,466.5,484,499.6,513,552,566,576,547.4
node episodes/02-accounts-gpt-v2/render.mjs
python episodes/02-accounts-gpt-v2/finish.py
python episodes/02-accounts-gpt-v2/review.py
node tools/thumb.mjs episodes/02-accounts-gpt-v2/thumb.html
```
