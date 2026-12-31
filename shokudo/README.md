# 冒険者の食堂（仮）

冒険者たちが働く食堂を育てる放置ゲーム。いまは段階3（訪問、いいね、差し入れ）。

- 遊ぶ: `npm start` のあと http://localhost:8000 を開く
- テスト: `npm test`
- オンラインの試験: `tools/hub.mjs` の手元の中継サーバーを立て、`?hub=ws://127.0.0.1:ポート` を付けて開く（localhost だけで有効）
- 公開前: `sh tools/stamp.sh 版番号`
- 素材の作り直し: `python3 tools/recolor.py 素材フォルダ assets` のあと `node tools/build-assets.mjs 素材フォルダ`（素材フォルダは KayKit 3パックの gltf を1か所に集めたもの）

| ファイル | 役割 |
|---|---|
| `src/layout.js` | 間取り、家具、買うと増える物 |
| `src/sim.js` | キャラと客の動き（描画なしで動く） |
| `src/game.js` | コイン、値段、留守番、保存データの検査 |
| `src/store.js` | 端末への保存と控え |
| `src/net.js` | オンライン。公開の中継サーバー（MQTT）に署名つきの内容を残し、見た人の端末が補い合う |
| `src/social.js` | 店の名前、いいね・差し入れの数え方 |
| `src/path.js` | 家具をよける経路探索 |
| `src/view.js` | 3D描画 |
| `src/main.js` | 画面の操作 |

3D素材: KayKit Adventurers / Furniture Bits / Restaurant Bits（Kay Lousberg, CC0）。描画: three.js（MIT）。通信: MQTT.js（MIT）。
