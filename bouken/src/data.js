// データの入口。中身は分野ごとに分けてある。新しい要素は、それぞれの列の最後に足すだけで、図鑑・画面・通信にも出る。
//   arms.js  装備(希少さ・種類・一族・特徴・銘)   cast.js  仲間・敵・必殺技の型・強敵
//   goods.js 宝・遺物・加護・恒常強化            world.js 場所・奥義・進化・開くもの   events.js 道中の出来事
// 3D素材の名前は packs.js にある(tools/build-packs.mjs が書き出す)。素材は、使うときに初めて読みこむ。
export * from './arms.js?v=18';
export * from './cast.js?v=18';
export * from './goods.js?v=18';
export * from './world.js?v=18';
