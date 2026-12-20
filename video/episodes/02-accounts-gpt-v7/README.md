# 第2回　勘定科目は丸暗記しない

[本編](../../out/02-accounts-gpt-v7/narration/video.mp4) ／ [４つの取引の比較](../../out/02-accounts-gpt-v7/４つの取引を両側から読む.mp4) ／ [概要欄](../../out/02-accounts-gpt-v7/YouTube概要欄案.txt)

1分18秒から、オーブンを売ったときの「益」と「損」を先に提示する。15万円で買って4年使い、4万円で売ったときの仕訳を考えるため、減価償却と帳簿価額をたどる。2分55秒付近で最初の例に戻り、売値と帳簿価額の比較を行う。

[導入から答えまでの抜粋](../../out/02-accounts-gpt-v7/オーブンを売ったら益か損か.mp4)

4分10秒から小切手と手形を扱う。4分43秒からホテル、スーパー、イベント会社、店頭のお客さんの順に１枚の表に仕訳を記入。5分57秒から両方向の矢印で比較する。赤い手は図解用の目印。

9か所の設問で、考える間だけ残り時間の光輪を表示する。最後のクイズでは四国めたんの表情が変わる。[表情差分の生成メモ](../03-practice-gpt-v3/img/生成メモ.md)

再出力時はVOICEVOXを起動し、このフォルダで順に実行する。

```powershell
python voice.py narration.json
python mix.py
node render.mjs
python finish.py
python excerpt.py
```
