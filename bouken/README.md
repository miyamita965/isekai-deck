# 骸骨迷宮と宝の山

仲間が迷宮をまっすぐ歩きながら骸骨を倒し、荷車に落ちた宝を手で拾い集める放置ゲーム。組み立て作業なしで GitHub Pages から動きます。

- `src/data.js` 仲間・装備・敵・宝・加護・恒常強化の一覧と数字
- `src/events.js` 道中の出来事と選択肢
- `src/gear3d.js` 装備60種の姿(色と飾り)
- `src/vfx.js` 必殺技・奥義・銘の光
- `src/core.js` 成長、装備、鍛冶、奉納、留守中の稼ぎ、保存データの検査
- `src/battle.js` / `src/run.js` 戦いの動き / 迷宮の進み方・腕試し・大骸骨王（画面なしで動く）
- `src/social.js` 人とのかかわり（ほめる、あいさつ、贈り物、助っ人、交換、腕試し、大骸骨王の合算）
- `src/net.js` 公開の MQTT 中継サーバーを使った通信。内容は一団ごとの鍵で署名
- `src/sync.js` 端末の共有。記録を端末の中で暗号化し、同じ中継サーバーを通して、つないだ端末どうしでそろえる
- `src/view.js` / `src/main.js` 3D表示 / 画面と操作

試す: `npm install` のあと `npm test`、`npm start`。公開前に `sh tools/stamp.sh 版番号`。
成績や品物は各自の端末で計算しています。改造したデータを完全には防げないため、受け取る品の強さと1日の回数に上限を設けています。
QRコード: qrcode-generator（Kazuhiko Arase、MIT。`vendor/qrcode.mjs`）
素材: KayKit（Kay Lousberg、CC0）。`assets/KayKit-LICENSE.txt`
