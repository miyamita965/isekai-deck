# やねおに（仮）

屋根から屋根へ走って飛ぶ、一人称のパルクール鬼ごっこ。ブラウザだけで、みんなでも、ひとり（CPU）でも遊べる。

- 遊ぶ: `npm start` のあと http://localhost:8000/yaneoni/ を開く
- テスト: 先に `../shokudo` で `npm ci`、そのあと `npm test`
- 手元でのオンライン試験: `../shokudo/tools/hub.mjs` の中継サーバーを立て、`?hub=ws://127.0.0.1:ポート` を付けて開く（localhost だけで有効）
- 公開前: `sh tools/stamp.sh 版番号`

| ファイル | 役割 |
|---|---|
| `src/net.js` | 通信。エテモンと同じ公開の中継サーバー（MQTT）と暗号化。位置は速い中継だけに送る |
| `src/session.js` | 1つの部屋。親の自動交代、位置の補間、タッチの判定、CPUの世話 |
| `src/skills.js` | キャラごとの特技、鬼のとびつき |
| `src/rate.js` | 「みんなで遊ぶ」のレート。計算も保存も自分の端末 |
| `src/rank.js` | 全国ランキング。署名つきの成績を中継サーバーに残し、見た人の端末が補う |
| `src/rules.js` | ふつう鬼、ふえ鬼、こおり鬼、鬼パワー、ステージ選び。親の端末だけが進める |
| `src/world.js` | 4つのステージと当たり判定 |
| `src/phys.js` | 走る、飛ぶ、登る、壁走り、すべる |
| `src/bot.js` | CPUの道さがしと、鬼の作戦（分担、先回り） |
| `src/view.js` `src/sound.js` `src/main.js` | 描画、音、画面と操作 |

`../shokudo/vendor`（three.js, MQTT.js）と `../shokudo/assets`（KayKit のキャラ、CC0）を共用しているので、`shokudo` を消したり動かしたりすると動かなくなる。
