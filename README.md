# 大川内山 ｜ ばあちゃんの夏休み

佐賀県伊万里市の大川内山を題材にした、小さなオープンワールドの3Dゲーム。八月の風鈴まつりを前に、ハルばあちゃんが軽トラと徒歩で集落を巡ります。

## 遊び方

WebGL 2 対応のブラウザで開きます。黄色い「！」をたどり、源さんの近くで E を押してください。水色の「？」は寄り道です。物語の進行、頼まれごと、所持金をブラウザの localStorage に記録します。リロードすると出発地点から再開します。音は最初の操作から鳴ります。

| 操作 | キー |
| --- | --- |
| 歩く・走る | WASD・Shift |
| 見回す | ドラッグ・矢印キー |
| 話す・調べる | E または画面の表示をクリック |
| ジャンプ | Space |
| 軽トラに乗る・降りる | 車のそばで F |
| 運転 | W 前進、S 後退、A D 旋回、Shift 加速、Space ブレーキ |
| 投石・警笛 | Q |
| 地図・メニュー | M・Esc |

スマートフォンは左スティックと右側のボタンを使用。画面をスワイプして見回せます。操作に困ったらメニューの「出発地点に戻る」を選んでください。木箱や空き缶を壊すと駐在さんが追いかけてきます。捕まると手配度に応じて修理代を支払います。

## GitHub Pages

公開用の静的ファイルは docs/ にあります。GitHub の Settings → Pages → Build and deployment で「Deploy from a branch」、main、/docs を選び Save。公開後の URL は https://kawasymantec.github.io/inaka/ です。設定前はこの URL から遊べません。全素材を相対パスで読み込みます。

## 開発

Node.js 22.12 以降を推奨。npm ci で準備し、npm run dev で起動。変更後は npm run build で docs/ を再生成し、ソースと両方をコミットします。ビルド済みの確認は python3 -m http.server 3000 --directory docs などの静的サーバーを利用してください。

## 舞台と制作

[伊万里市観光協会の大川内山散策コース](https://imari-kankou.com/course/ookawachiyama_course/)と佐賀県公式観光サイトの[鍋島藩窯橋](https://www.asobo-saga.jp/spots/detail/81d92e52-23a9-47d4-8d32-10ab0b6bd00e)、[秘窯の里 大川内山](https://www.asobo-saga.jp/spots/detail/6f1d92bf-01fe-44ed-aaf9-59a1c55b40d7)を参考にしました。道、距離、方角、建物、祭りの演出はゲーム用に再構成しています。物語・登場人物は架空です。現地の案内地図には使えません。

Three.js を使用（public/THREE-LICENSE.txt）。山並み・木・建物・素材のテクスチャは画像生成で制作。立体物はコードで生成し、効果音は Web Audio で合成しています。外部のゲーム素材は使用していません。
