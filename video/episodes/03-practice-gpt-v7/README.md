# 第3回　手付金と掛けの仕訳4問

[約29秒で表情と声を確認する](../../out/03-practice-gpt-v7/表情と声の確認.mp4) ／ [アプリ案内版](../../out/03-practice-gpt-v7/narration/guide.mp4) ／ [講義版](../../out/03-practice-gpt-v7/narration/video.mp4)

前の版の問題・解説を引き継ぎ、moriokiの声と黒髪ボブの先生で作った。両版とも約9分52秒。最後の約12秒に「簿記トレーナー」の練習先を表示するかどうかだけが異なる。案内は画面表示のみ。終了画面では、次の動画を置けるよう右半分を空けてある。

## 試写と資料

- [問1の出題と考える時間](../../out/03-practice-gpt-v7/問1_待ち時間と表情.mp4) ／ [問3の送料と立替金](../../out/03-practice-gpt-v7/問3_送料と立替金.mp4)
- [おさらいとアプリ案内](../../out/03-practice-gpt-v7/最後のおさらい-アプリ案内版.mp4) ／ [おさらいのみ](../../out/03-practice-gpt-v7/最後のおさらい.mp4)
- [字幕](../../out/03-practice-gpt-v7/narration/subtitles.srt) ／ [読みの一覧](../../out/03-practice-gpt-v7/narration/readings.txt) ／ [復習問題](../../out/03-practice-gpt-v7/復習問題.html)
- [アプリ案内版の概要欄案](../../out/03-practice-gpt-v7/YouTube概要欄案-アプリ案内版.txt) ／ [講義版の概要欄案](../../out/03-practice-gpt-v7/YouTube概要欄案.txt)

## 立ち絵と声

[先生の表情差分](../../assets/README.md)を参照。元の透過PNGは全身。画面では上から48%だけを表示し、下端を字幕帯または終了画面の罫線に合わせる。

- 出題は正面から始め、考える時間に入る前に先生も問題を読む。待ち時間は問1から順に6秒、7.5秒、7.5秒、9秒。鉛筆のまわりの円が消えると先生の目が開き、右上に「！」が出る。
- 解説中は図と帳簿に集中できるように立ち絵を外す。おさらいで再登場し、お礼のセリフで目を閉じた笑顔に切り替える。
- 音声は全編 AivisSpeech の morioki（ノーマル）。速度1.04。音声の無音部分と句読点を対応付けて字幕を切り替える。句の中で図を出す時刻はモーラ数からの推定値。

## 再出力

このフォルダで実行する。PythonにNumPy、動画フォルダにplaywright-core、PCにEdgeとffmpegが必要。新規の音声合成にはmoriokiを導入したAivisSpeech Engineを127.0.0.1の10101番で起動する。同じ設定の音声は出力先の voices フォルダから再利用する。

~~~powershell
python -X utf8 voice.py narration.json
python -X utf8 mix.py
python -X utf8 practice.py
node check.mjs
node render.mjs --both
python -X utf8 finish.py
python -X utf8 finish.py --guide
~~~

台本や音声を変えたら、生成された時刻表に合わせて description.txt と guide.txt の目次を更新する。静止画の例は `node render.mjs --stills 2,11,16.3,589`。案内版の静止画には `--guide` を追加する。
