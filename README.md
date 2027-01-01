# 西武新宿線 サイコロ途中下車の旅

全29駅の駅別ガイド（各6軒）。駅をタップすると詳細が展開します。出発方向、途中下車、飲み屋の3種類のサイコロを同じ器で振れます。GitHub Pages の main ブランチ /docs から公開する静的サイトです。

- データ: `data/stations.json`
- ビルド: `python3 scripts/build.py`
- ローカル確認: `python3 -m http.server 8000 --directory docs`

写真は Wikimedia Commons の公開ライセンス画像。原典、撮影者、ライセンスは各駅のページとデータに記載。

3Dサイコロは Three.js（MIT）と cannon-es（MIT）を使用しています。依存を更新した場合は `npm ci`、`npm run build` で再ビルド。WebGL非対応端末と動きの軽減設定では2D表示へ切り替わります。
