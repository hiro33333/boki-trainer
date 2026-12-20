# 借方・貸方の左右を決める例

[音声付き試作](../../out/01-sides-gpt-rule-preview/narration/video.mp4) ・ [字幕](../../out/01-sides-gpt-rule-preview/narration/subtitles.srt)

第3版の0分56秒から1分41秒までを差し替える場合の検討用。第3版の本編は変更していない。音声は VOICEVOX:四国めたん。立ち絵は第3版と同じ二次創作の画像を使っている。

| 試作内の時刻 | 内容 |
| --- | --- |
| 0分06秒 | 記録の対象が広がり、借方と貸方が左右を表す用語として定着したことを示す。[神戸大学・中野常男「借方」と「貸方」](https://mba.kobe-u.ac.jp/business_keyword/7986/) |
| 0分19秒 | パンの販売と今月分の給料の支払いを比較。現金は資産なので増加を借方、減少を貸方に記す。[麗澤大学「簿記とは？」](https://www.reitaku-u.ac.jp/journal/1777865/) |
| 0分43秒 | 今、用語を変えた場合の修正作業を仮定して説明する。歴史上の理由は断定しない。「技術的負債」は学ぶ人が負う読み替えの手間を伝えるための比喩。 |

再出力するときは、VOICEVOXを起動し、`video` フォルダで次のコマンドを実行する。

```powershell
python episodes/01-sides-gpt-rule-preview/prepare.py
node episodes/01-sides-gpt-rule-preview/render.mjs
```
