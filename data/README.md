# 大川内山のゲーム用地形データ

## 道路・水系・農地・建物

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。データベースの配布場所は [kawasymantec/inaka の data ディレクトリ](https://github.com/kawasymantec/inaka/tree/main/data)です。osm.json および layout.json の OSM 由来の加工データを ODbL 1.0 で提供します。public/surface.png は同じデータから生成した地面の材質マスクです。

- [OSM の対象地域](https://www.openstreetmap.org/#map=15/33.236/129.892)の中心付近を原点とする近似平面座標で、x が東、z が南を示します。単位はメートル。緯度経度への変換係数と境界は osm.json 内の origin、scale、bounds にあります。
- roads の各要素は way ID、折れ線、highway、幅、名称、舗装、橋のフラグです。幅の指定がない道は道路種別から推定しました。water は way ID、折れ線、推定幅、名称。fields は way ID、外周、土地利用の種別です。buildings は way ID と外周です。範囲に交差する線やポリゴンは境界の外まで含むことがあります。
- layout.json は建物の簡略化した向き付き外接矩形と、道路や宅地を避けて生成した樹木の座標。建物の形、軒高、民家や店の外観、橋の意匠、川幅などは現地の実測値ではありません。farmland は作物の登録がないため水田として演出しています。
- ミニマップと散策図は OSM データから独自に描画しています。OSM の地図画像を取得したり、プレイ中に地図 API を呼んだりしません。

## 標高

出典は国土地理院「[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)」の[標高タイル](https://maps.gsi.go.jp/development/demtile.html)（dem、ズーム14）です。ゲーム内の地面の起伏を作るために補間・平滑化・量子化して使用しています。height.json の値は 0.1 m 単位、北西端から東に351点、南に501行の順。4 m 間隔で補間した格子で、元データの測量精度を意味しません。測量、移動経路の判断、実地の案内に利用できません。

## 再生成

ゲームのビルドには生成済みファイルを利用できます。地形を再生成するときだけ Python 3、NumPy、SciPy、Pillow が必要です。作業用の空フォルダーに [OSM API の抽出 XML](https://api.openstreetmap.org/api/0.6/map?bbox=129.879,33.225,129.904,33.252) を map.osm として保存し、そこで python3 /path/to/inaka/tools/extract.py を実行します。標高は次の URL の X を 14102〜14104、Y を 6585〜6587 に置き換えた9タイルを X-Y.txt として保存して python3 /path/to/inaka/tools/dem.py を実行します。

    https://cyberjapandata.gsi.go.jp/xyz/dem/14/X/Y.txt

更新されたデータを取得すると道路や建物とイベント配置がずれることがあります。npm test とゲーム画面での確認を行ってください。
