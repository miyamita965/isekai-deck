# 骸骨迷宮と宝の山

仲間が迷宮をまっすぐ歩きながら骸骨を倒し、荷車に落ちた宝を手で拾い集める放置ゲーム。組み立て作業なしで GitHub Pages から動きます。

- 中身の一覧（`src/data.js` からまとめて読む）
  - `src/arms.js` 希少さ・武器の種類・一族・能力・銘・守り
  - `src/cast.js` 仲間・必殺技の種類・敵・強敵の性質
  - `src/goods.js` 宝・遺物・加護・恒常強化
  - `src/world.js` 場所と大将・奥義・必殺技の進化・解放
- `src/assets.js` 3D素材を、使う分だけ読み込む（`src/packs.js` は素材の名簿）
- `src/events.js` 道中の出来事と選択肢
- `src/gear3d.js` 装備の姿(色と飾り)
- `src/vfx.js` 必殺技・奥義・銘の光
- `src/core.js` 成長、装備、鍛冶、奉納、留守中の稼ぎ、保存データの検査
- `src/battle.js` / `src/run.js` 戦いの動き / 迷宮の進み方・腕試し・大骸骨王（画面なしで動く）
- `src/casino.js` / `src/parlor.js` カジノの決まりごと（玉、4つの遊び、格 1〜10 の昇格と降格、走者の手帳） / その画面。玉はゲームの中だけの物で、お金は関わらない
- `src/quality.js` 画面の解像度（自動・6段）と影、演出の量。端末ごとの設定
- `src/prize.js` / `src/shop.js` 玉の使い道（景品くじ 288種、棚、飾り台、玉の強化、使う物） / その画面
- `src/social.js` 人とのかかわり（ほめる、あいさつ、贈り物、助っ人、交換、腕試し、大骸骨王の合算）
- `src/net.js` 公開の MQTT 中継サーバーを使った通信。内容は一団ごとの鍵で署名
- `src/sync.js` 端末の共有。記録を端末の中で暗号化し、同じ中継サーバーを通して、つないだ端末どうしでそろえる
- `src/view.js` / `src/main.js` 3D表示 / 画面と操作

中身を足すときは、一覧の**いちばん後ろ**に足す。記録は並び順で覚えているので、途中に入れたり並べかえたりしない。

試す: `npm install` のあと `npm test`、`npm start`。公開前に `sh tools/stamp.sh 版番号`。
成績や品物は各自の端末で計算しています。改造したデータを完全には防げないため、受け取る品の強さと1日の回数に上限を設けています。
QRコード: qrcode-generator（Kazuhiko Arase、MIT。`vendor/qrcode.mjs`）
素材: The Complete KayKit Collection（Kay Lousberg、www.kaylousberg.com、CC0）。小物3,191点と人物66人。`assets/KayKit-LICENSE.txt`
素材の作り直し: `tools/build-packs.mjs`（小物と人物）、`tools/build-moves.mjs`（動き）。大きさを見る: `tools/dims.mjs`
