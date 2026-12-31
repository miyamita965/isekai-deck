// 仲間、武器、敵、宝、加護の一覧。数字の調整はここで行う。
export const RARE = [['並', '#9aa3a8'], ['良品', '#58b368'], ['希少', '#3f9be0'], ['英雄', '#b45fd6'], ['伝説', '#ff9a2e']];
// 武器の種類ごとに、希少さ順の3Dモデル
export const GEAR = [
  { id: 'axe', name: '斧', models: ['Skeleton_Axe', 'axe_1handed', 'axe_1handed', 'axe_2handed', 'axe_2handed'] },
  { id: 'sword', name: '剣', models: ['Skeleton_Blade', 'sword_1handed', 'sword_1handed', 'sword_2handed', 'sword_2handed_color'] },
  { id: 'bow', name: '弩', models: ['crossbow_1handed', 'crossbow_1handed', 'crossbow_1handed', 'crossbow_2handed', 'crossbow_2handed'] },
  { id: 'staff', name: '杖', models: ['wand', 'wand', 'Skeleton_Staff', 'staff', 'staff'] },
  { id: 'dagger', name: '短剣', models: ['dagger', 'dagger', 'dagger', 'dagger', 'dagger'] },
  { id: 'shield', name: '盾', models: ['Skeleton_Shield_Small_A', 'shield_round', 'shield_badge_color', 'shield_square_color', 'shield_spikes_color'] },
];
export const AFFIX = [
  { name: 'するどい', txt: '会心', stat: 'crit', v: [4, 7, 10, 14, 20] }, { name: 'はやい', txt: '速さ', stat: 'spd', v: [4, 7, 10, 14, 20] },
  { name: '吸血の', txt: '吸血', stat: 'leech', v: [1, 2, 3, 5, 8] }, { name: '頑丈な', txt: '体力', stat: 'hp', v: [8, 14, 20, 28, 40] },
  { name: '豪腕の', txt: '攻撃', stat: 'atk', v: [6, 10, 15, 21, 30] }, { name: '金運の', txt: '金貨', stat: 'gold', v: [8, 14, 22, 32, 50] },
];
export const HEROES = [
  { id: 'bard', name: 'バルド', role: '斧の戦士', gear: 0, model: 'Barbarian', tex: 'barbarian', color: '#5b7fa6', join: 1, hp: 130, atk: 12, spd: 0.8, range: 1.5, skill: '大回転', cd: 10, txt: 'まわりの敵をまとめて斬る', says: ['もっと来い！', '宝も、骨も、山積みだ。'] },
  { id: 'leaf', name: 'リーフ', role: '弩の射手', gear: 2, model: 'Rogue', tex: 'rogue', color: '#2f9a63', join: 1, hp: 80, atk: 9, spd: 1.25, range: 6, skill: '乱れ撃ち', cd: 9, txt: '敵に矢を8本打ちこむ', says: ['逃がさないよ！', 'あの宝箱、わたしのね。'] },
  { id: 'gareth', name: 'ガレス', role: '盾の騎士', gear: 1, model: 'Knight', tex: 'knight', color: '#8a939c', join: 3, hp: 190, atk: 9, spd: 0.8, range: 1.5, skill: '鼓舞', cd: 14, txt: '全員を回復し、しばらく守る', says: ['後ろは任せろ！', '全員、無事か！'] },
  { id: 'mira', name: 'ミラ', role: '炎の魔法使い', gear: 3, model: 'Mage', tex: 'mage', color: '#6a5bb0', join: 6, hp: 75, atk: 13, spd: 0.7, range: 5.5, skill: '流星', cd: 12, txt: '敵の群れに炎を落とす', says: ['燃えなさい。', 'ふふ、よく光る宝ね。'] },
  { id: 'shino', name: 'シノ', role: '影の盗賊', gear: 4, model: 'Rogue_Hooded', tex: 'rogue_plum', color: '#b4506e', join: 11, hp: 85, atk: 10, spd: 1.4, range: 1.4, skill: '影討ち', cd: 11, txt: '強敵の背後を突き、宝を盗む', says: ['……もらった。', '……悪くない稼ぎ。'] },
];
export const FOES = [
  { id: 'minion', name: '骨の兵', model: 'Skeleton_Minion', hp: 1, atk: 1, spd: 0.8, range: 1.4, move: 1.9 },
  { id: 'rogue', name: '骨の盗賊', model: 'Skeleton_Rogue', hond: 'Skeleton_Blade', hp: 0.8, atk: 1.2, spd: 1.2, range: 1.4, move: 3 },
  { id: 'mage', name: '骨の魔術師', model: 'Skeleton_Mage', hond: 'Skeleton_Staff', hp: 0.7, atk: 1.5, spd: 0.6, range: 5.5, move: 1.7 },
  { id: 'warrior', name: '骨の戦士', model: 'Skeleton_Warrior', hond: 'Skeleton_Axe', hp: 2.2, atk: 1.3, spd: 0.7, range: 1.5, move: 1.7 },
];
// 宝: [モデル, 名前, 置いたときの半径, 高さ, 倍率, 価値, 出やすさ, 出はじめる階]
export const LOOT = [
  ['coin', '金貨', .2, .1, 1, 1, 30, 1], ['coin_stack_small', '小銭の山', .42, .38, .8, 3, 24, 1], ['bone_A', '骨', .3, .2, 1, 1, 7, 1], ['bottle_A_brown', '薬びん', .2, .7, .8, 2, 10, 1], ['bottle_C_green', '秘薬', .3, .65, .8, 3, 7, 3],
  ['trunk_small_A', '小箱', .34, .45, .9, 4, 10, 1], ['key', '古い鍵', .35, .14, .9, 3, 6, 2], ['plate_stack', '銀の皿', .4, .5, .8, 4, 7, 2], ['skull', 'どくろ', .4, .7, .8, 3, 7, 3], ['coin_stack_medium', '金貨の山', .5, .55, 1, 8, 14, 4],
  ['shield_round', '古い盾', .45, .28, 1, 6, 7, 4], ['sword_1handed', '騎士の剣', .5, .18, 1, 7, 7, 5], ['spellbook_closed', '魔導書', .3, .3, 1.1, 8, 6, 6], ['trunk_medium_B', '旅の箱', .5, .7, .78, 10, 7, 6], ['barrel_small', '酒だる', .5, .85, .62, 9, 5, 7],
  ['candle_triple', '銀の燭台', .28, .75, 1, 9, 5, 8], ['coin_stack_large', '金貨の大山', .75, 1, .85, 22, 8, 9], ['trunk_large_C', '商人の箱', .7, .95, .72, 20, 5, 11], ['axe_2handed', '巨人の斧', .7, .22, 1, 24, 4, 13], ['chest', '宝箱', .85, .9, .66, 36, 4, 5],
  ['sword_shield_gold', '黄金の紋章', .85, .3, .85, 60, 2, 16], ['chest_gold', '黄金の宝箱', .9, 1, .8, 120, 1.5, 10], ['pumpkin_orange_jackolantern', '笑うかぼちゃ', .7, 1.1, .6, 40, 1.5, 14], ['sword_2handed_color', '王の大剣', .9, .22, 1, 90, 1.2, 20],
].map(([m, name, r, h, s, v, w, f]) => ({ m, name, r, h, s, v, w, f }));
export const BLESS = [
  ['fury', '怒りの紋', '攻撃 +25%', { atk: .25 }], ['wind', '風の羽', '攻撃の速さ +20%', { spd: .2 }], ['wall', '石の心', '体力 +35%', { hp: .35 }], ['fang', 'こうもりの牙', '与えた傷の4%を吸収', { leech: .04 }],
  ['eye', '鷹の目', '会心の確率 +12%', { crit: .12 }], ['hour', '砂時計', '必殺技が30%早くたまる', { cd: .3 }], ['bomb', '破裂の骨', '倒れた敵が爆発する', { boom: .6 }], ['thorn', 'いばらの鎧', '受けた傷の40%を返す', { thorn: .4 }],
  ['luck', '宝の地図', '宝が30%多く落ちる', { loot: .3 }], ['chain', '雷の輪', '攻撃が近くの敵へ飛び火', { chain: .3 }], ['heart', '命の泉', '敵の群れを倒すたび20%回復', { regen: .2 }], ['gold', '黄金の手', '金貨 +40%', { gold: .4 }],
].map(([id, name, txt, fx]) => ({ id, name, txt, fx }));
// 恒常強化。奉納しても消えない。b:最初の値段 g:1段ごとの値上がり max:上限(なければ無制限)
export const PERM = [
  { id: 'walk', name: '歩みの速さ', b: 30, g: 1.7, max: 50, f: l => 1 + 0.1 * l }, { id: 'spd', name: '戦いの速さ', b: 60, g: 2.1, max: 40, f: l => 1 + 0.05 * l },
  { id: 'atk', name: '剛力', b: 80, g: 2.5, f: l => 1.25 ** l, unit: '攻撃' }, { id: 'hp', name: '頑健', b: 80, g: 2.5, f: l => 1.25 ** l, unit: '体力' },
  { id: 'gold', name: '金脈', b: 100, g: 3, f: l => 1.25 ** l, unit: '金貨' }, { id: 'loot', name: '宝を呼ぶ鈴', b: 120, g: 2.4, f: l => 1 + 0.25 * l, unit: '宝の数' },
  { id: 'cd', name: '必殺のひらめき', b: 100, g: 1.9, max: 30, f: l => 1 + 0.05 * l, unit: 'たまる速さ' }, { id: 'away', name: '留守番上手', b: 150, g: 2, max: 20, f: l => 1 + 0.1 * l, unit: '留守の稼ぎ' },
];
export const PLACES = [['骨の地下道', '#ffb060'], ['苔むした水路', '#8fd68a'], ['氷の墓所', '#8fc4ff'], ['赤い祭壇', '#ff7a6a'], ['忘れられた王宮', '#e9b3ff']];
