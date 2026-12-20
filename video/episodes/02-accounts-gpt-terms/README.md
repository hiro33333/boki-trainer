# 第2回補講　のれんって何？　パン屋の仕訳でわかる簿記用語8つ

[用語から再生](../../out/02-accounts-gpt-terms/用語から見る.html) ・ [動画](../../out/02-accounts-gpt-terms/narration/video.mp4) ・ [YouTube概要欄案](../../out/02-accounts-gpt-terms/YouTube概要欄案.txt)

動画2とは独立した補講。3級の減価償却と貸倒引当金を手がかりに、2級の無形固定資産、株式の取得と発行を扱う。紙の手形は[日商の2027年度改定](https://www.kentei.ne.jp/bookkeeping/35697-2)に合わせ、復習の後に旧教材の補足として収録した。

## 再生成

このフォルダで実行する。音声の新規合成には morioki を入れた AivisSpeech Engine（localhost の 10101 番）を使う。ほかに Python と NumPy、Node.js と playwright-core、Edge、FFmpeg と ffprobe を使う。

```powershell
python -X utf8 morioki.py --query
python -X utf8 voice.py narration.json
python -X utf8 mix.py
node render.mjs
python -X utf8 finish.py
node check.mjs
```

- 台本と字幕は `narration.json`。読みを調整した文は `y` にある。出力した `narration/readings.txt` で読みを確認できる。
- 図と表は `lesson.js`、配置は `lesson.css`、表情と待ち時間は `motion.js`。立ち絵は共通の `assets/teacher-black-bob` を参照する。
- `node render.mjs --stills 26.3,181.4,307.2,459,591` で静止画を確認できる。
- `finish.py` はチャプターを付け、映像と音声を最後までデコードして字幕と照合する。概要欄と索引の時刻もここで更新する。金額等を変えた場合は `player.html` と `description.txt` の例も合わせる。
- `check.mjs` は索引の頭出し、出題時の解説非表示、最初からの再生、画面幅を確認する。配布用に索引を移す際は、同じ場所に `narration` フォルダを作り、`video.mp4` と `cover.jpg` をその中に入れる。
- 拡張子 .srt の字幕ファイルは別途利用できる。映像にも日本語字幕を表示している。終了画面の右側には次の動画用の余白がある。
