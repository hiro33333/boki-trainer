# 第3回　手付金と掛けの仕訳4問

[講義版](../../out/03-practice-gpt-v2/narration/video.mp4) ／ [アプリ案内版](../../out/03-practice-gpt-v2/narration/guide.mp4) ／ [復習シート](../../out/03-practice-gpt-v2/復習問題.html) ／ [字幕](../../out/03-practice-gpt-v2/narration/subtitles.srt)

## 投稿用ファイルを選ぶ

- 講義版は問題文とおさらいに四国めたんの立ち絵が登場する。アプリへの誘導は含めない。[講義版の概要欄](../../out/03-practice-gpt-v2/YouTube概要欄案.txt)
- アプリ案内版は全編で立ち絵を使わず、最後に「簿記トレーナー」での操作を案内する。[アプリ案内版の概要欄](../../out/03-practice-gpt-v2/YouTube概要欄案-アプリ案内版.txt)に公開URLを記載。サムネイルも立ち絵のないものを使う想定。
- どちらも音声は VOICEVOX:四国めたん。終了画面の右半分に動画を置けるようにした。概要欄の貼り付け、YouTubeへの投稿、終了画面のリンク設定はしていない。
- [公式Q&A](https://zunko.jp/guideline_qa.html) と [音源利用ガイドライン](https://www.zunko.jp/con_ongen_kiyaku.html) を参照。画像を使う宣伝と、音声のみの利用では条件が異なる。音源規約には情報商材とその宣伝への使用禁止などがある。

## 練習の流れ

問1・2は簿記トレーナーの3級「商品売買」の問題 3-15 と 3-67。商品30万円と手付金5万円にそろえた。問1は注文日の現金払いを仮定し、前払金という資産の発生と受取日の相殺を説明する。

問3では当店負担の引取運賃を仕入に含め、代金の残額と区別する。問4では今日の売上、前受金、先月の売掛金、先方振出の小切手と約束手形を一つの仕訳にまとめる。この2問は動画用のオリジナル。復習シートでは全4問の採点と出題金額の変更ができる。問1・2は最初から別の金額で出題する。

## 再出力

VOICEVOXを起動し、このフォルダ内で実行する。台本を変えたら readings.txt と両方の概要欄の時刻も確認する。復習シートはアプリの js/data.js を読み取り専用で参照して生成する。

```powershell
python voice.py narration.json
python mix.py
node render.mjs
node render.mjs --guide
python finish.py
python finish.py --guide
python practice.py
node check.mjs
```

[立ち絵の表情差分](img/生成メモ.md)
