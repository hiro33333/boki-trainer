# 簿記学習動画：資料の場所（GPT-Astra 向け）

このフォルダ（`C:\Users\summe\Desktop\claude\簿記アプリ\video\`）では、簿記の初学者向けの動画を作っている。
HTMLで図解アニメーションを作り、1コマずつ撮影して MP4 にする仕組み。第1回「借方・貸方のしくみと歴史」は Claude が作った。第2回「勘定科目は丸暗記しない」の Claude 版は `episodes/02-accounts/` にあり、完成した動画は `out/02-accounts/narration/video.mp4`（約4分36秒）。
以下のパスは、すべてこのフォルダから見た相対パス。

## 最初に読むもの

- `PLAN.md`：方針、道具の構成、作る手順、VOICEVOX の利用条件、決まったことと未決のこと。
- このファイル。

## 作業の前に守ってほしいこと

- **第1回のフォルダは上書きしない**。`episodes/01-sides/` を別名のフォルダにコピーして作る（例：`episodes/01-sides-astra/`）。
  - 出力先はフォルダ名から決まる（`out/<フォルダ名>/`）。そのため、別名にすれば出力も分かれる。
- `tools/` と `lib/` は第1回と共通。変えたいときは、コピーしたものを使う。
- `video/` は git にコミット済み（`out/` と `node_modules/` は `.gitignore` で除外）。コミットと push は、ユーザーに頼まれたときだけ行う。
- アプリ本体（`../index.html`、`../js/`）は参照するだけにする。変更しない。

## 第1回の資料（episodes/01-sides/）

| ファイル | 中身 |
|---|---|
| `narration.json` | 台本。場面（`scenes`）ごとにセリフが並ぶ。`t` は字幕、`y` は読ませる文で、`｜` は字幕の改ページ、`／` は字幕の改行。`t` と `y` の `｜` の数はそろえる |
| `index.html` | 場面ごとの画（`<section class="scene" data-id="…">`）。`data-at` などで、セリフの言葉に合わせて現れる |
| `thumb.html` | サムネイル案。採用は `t1`（疑問で引く）、`t2`（歴史で引く）、`t3`（実用で引く）。`d…` は途中の案 |
| `description.txt` | YouTube の概要欄（目次、クレジット、出典） |
| `dialogue.json` | 対面形式の台本。不採用で、更新していない |
| `img/pacioli_real.png`、`img/fukuzawa_real.png` | 動画とサムネで使う人物。本物の肖像画と写真（パブリックドメイン）。原本は `img/ref/` にある |
| `img/metan_blouse_e.png` | サムネの先生役（四国めたん、二次創作）。`metan_blouse_f.png` は別の絵柄の予備 |
| `img/ref/metan_official.png` | 四国めたんの公式立ち絵（VOICEVOX の /speaker_info から取得）。絵を作るときの参考 |
| `img/pacioli.png`、`img/fukuzawa.png`、`img/metan_*`（上以外） | AI で作った旧版や途中の案。今は使っていない |

アプリと共通の素材として、`../shop.svg` などのアイコンがある。アプリの図解・用語・金額・配色は `../index.html` と `../js/` にあり、動画もこれにそろえている。

## 仕組み

| パス | 役割 |
|---|---|
| `lib/engine.js` | 時刻 t の画面を描く。冒頭のコメントに、`data-at="セリフ名@言葉+0.3"` などの書き方がある |
| `lib/base.css` | 全回共通の見た目 |
| `lib/characters.js` | 対面形式で使うキャラクター（今は使っていない） |
| `tools/voice.py` | 台本から音声・時刻・字幕を作る |
| `tools/render.mjs` | 画を撮影して MP4 にする。`--stills 10,42.5` で指定した秒の静止画だけを作れる |
| `tools/thumb.mjs` | サムネイルを PNG にする |

作る手順（このフォルダで実行する）：

```
python tools/voice.py episodes/<回>/narration.json      # 音声・timing.json・字幕
node tools/render.mjs episodes/<回>/narration.json      # out/<回>/narration/video.mp4（約6分かかる）
node tools/render.mjs episodes/<回>/narration.json --stills 120,240   # 確認用の静止画
node tools/thumb.mjs episodes/<回>/thumb.html t1,t2,t3  # out/<回>/thumbs/*.png
```

## 出来上がったもの（out/01-sides/）

- `narration/video.mp4`：第1回の完成版（約5分53秒）。
- `narration/narration.wav`、`timing.json`：音声と、セリフ・言葉ごとの時刻。
- `narration/subtitles.srt`：字幕ファイル。
- `narration/subtitles_review.html`：字幕を一覧で確認するページ。
- `narration/readings.txt`：VOICEVOX の読み（カナ）の確認用。
- `thumbs/t1.png`〜`t3.png`：採用したサムネイル3案。
- `v1-edge/`：最初の版（edge-tts の声）。ユーザーの評価は85点。

## 動かすのに必要なもの

- **VOICEVOX エンジン**：`127.0.0.1:50021` で起動しておく。止まっていたら、次のコマンドで起動する。
  ```
  C:\Users\summe\AppData\Local\Microsoft\WinGet\Packages\HiroshibaKazuyuki.VOICEVOX.CPU_Microsoft.Winget.Source_8wekyb3d8bbwe\VOICEVOX\vv-engine\run.exe --host 127.0.0.1 --port 50021
  ```
- **Microsoft Edge**：playwright-core から使う。`node_modules/` に導入済み。
- **ffmpeg**：PATH に入っている。
- **Python 3.13**：標準ライブラリだけで動く。

## 参考：第1回で決まったこと

Claude 版でユーザーと決めたこと。同じにするかどうかは、ユーザーの指示に従ってほしい。

- **形式**：ナレーター1人（四国めたん、VOICEVOX）の解説形式。最後の画面の右下に「VOICEVOX:四国めたん」と出す（利用条件で必須）。
- **字幕**：読む文章として書く。読点は減らしてよく、話す文（`y`）と一致させなくてよい。
- **人物**：「名前＋その時の年齢」と肩書きを添える（例：数学者ルカ・パチョーリ、福澤諭吉 38歳）。
- **人物の絵**：本物の肖像画や写真（パブリックドメイン）を使う。AI で作った人物の絵は使わない。
- **歴史の表現**：正確にする。1494年はパチョーリが本で紹介した年で、複式簿記の起源ではない。
- **取引の説明**：起きた順に説明する。仕訳は「借方＝お金の使い道、貸方＝お金の出どころ」の見方で、「もし〜なら」の例を添える。
- **費用の例**：仕入・給料（支払家賃は使わない）。
- **画面**：「簿記トレーナー」の表記は出さない。アプリの紹介も今は入れない。
- **サムネイル**：AI っぽさを避ける。
  - ぼかした影、角丸カード、無地の背景、対句のコピーは使わない。
  - 箱に入っていない大きな文字は傾けない。
