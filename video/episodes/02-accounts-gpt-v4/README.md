# 第2回　勘定科目は丸暗記しない

[本編](../../out/02-accounts-gpt-v4/narration/video.mp4) ／ [オーブンの解説だけ見る](../../out/02-accounts-gpt-v4/オーブンの解説.mp4) ／ [概要欄](../../out/02-accounts-gpt-v4/YouTube概要欄案.txt) ／ [字幕](../../out/02-accounts-gpt-v4/narration/subtitles.srt)

## 変更した場面

- 1分18秒から、オーブンを購入したときの一括払いと、使う期間に分けて費用にする理由を対比。耐用年数5年、残存価額0円、定額法の例。4年後の帳簿価額と売値を比べる。
- 4分23秒と5分13秒では、同じパンを売ったときの借方が受け取ったもので変わる。各行は別の例。
- 5分54秒では、一つの取引についてジャムが届いた日と支払った日の仕訳を順に表示。
- 8分32秒に税金を納めた日の仕訳、10分06秒に仕入諸掛りと土地の仲介手数料を含めた仕訳、11分31秒にジャムの代金を一部前払いしたときの複合仕訳を追加。
- 終了画面は最後の20秒間の右半分が空いている。次回の候補は [第3回の演習見本](../../out/03-practice-gpt/narration/video.mp4)。

## 再出力

VOICEVOXを起動し、このディレクトリで順に実行する。ナレーションを変えたら、音声生成後に readings.txt を確認し、timing.json に合わせて description.txt の目次時刻を調整する。

```powershell
python voice.py narration.json
python mix.py
node render.mjs
python finish.py
python excerpt.py
```

動画と概要欄に音声クレジットを記載。抜粋は確認用。本編の音声は VOICEVOX:四国めたん。
