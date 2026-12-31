// 仲間、武器、敵、宝、加護の一覧。数字の調整はここで行う。
// 希少さ: [名前, 色, 出はじめる階, 強さの倍率]。先の段は、着くまで画面に名前を出さない
export const RARE = [['並', '#9aa3a8', 1, 1], ['良品', '#58b368', 1, 1.32], ['希少', '#3f9be0', 1, 1.64], ['英雄', '#b45fd6', 1, 1.96], ['伝説', '#ff9a2e', 1, 2.28],
  ['神話', '#ff4f55', 20, 3.1], ['古代', '#2fd6a8', 40, 4.3], ['星霜', '#8291ff', 70, 6], ['天上', '#ffeeb0', 110, 8.5], ['幻', '#ff7ae0', 160, 12]];
// 武器の種類ごとに、希少さ順の名前と、もとになる3Dモデル(飾りと色は gear3d.js で付ける)
export const GEAR = [
  { id: 'axe', name: '斧', names: ['骨の斧', '木こりの斧', '鋼の斧', '騎兵の大斧', '雷鳴の大斧', '火竜のあぎと', '巨神の斧', '流星くだき', '天割り', '終わりを告げる斧'], base: ['Skeleton_Axe', 'axe_1handed', 'axe_1handed', 'axe_2handed', 'axe_2handed', 'Skeleton_Axe', 'axe_2handed', 'axe_1handed', 'axe_2handed', 'axe_2handed'] },
  { id: 'sword', name: '剣', names: ['欠けた骨刀', '見習いの剣', '青鋼の剣', '月影の大剣', '獅子王の剣', '紅蓮の魔剣', '忘れられた王の剣', '彗星の剣', '天使の剣', '夢幻の剣'], base: ['Skeleton_Blade', 'sword_1handed', 'sword_1handed', 'sword_2handed', 'sword_2handed_color', 'Skeleton_Blade', 'sword_2handed', 'sword_1handed', 'sword_2handed_color', 'sword_2handed'] },
  { id: 'bow', name: '弩', names: ['骨の弩', '狩人の弩', '青羽の弩', '城攻めの弩', '黄金の鷹', '竜殺しの弩', '森神の弩', '星を射る弩', '天の雷弓', '虹の果て'], base: ['Skeleton_Crossbow', 'crossbow_1handed', 'crossbow_1handed', 'crossbow_2handed', 'crossbow_2handed', 'Skeleton_Crossbow', 'crossbow_2handed', 'crossbow_1handed', 'crossbow_2handed', 'crossbow_2handed'] },
  { id: 'staff', name: '杖', names: ['小枝の杖', '見習いの杖', '骨占いの杖', '紫水晶の杖', '太陽の杖', '炎帝の杖', '世界樹の枝', '銀河の杖', '創世の杖', '夢見る杖'], base: ['wand', 'staff', 'Skeleton_Staff', 'staff', 'staff', 'Skeleton_Staff', 'staff', 'wand', 'staff', 'staff'] },
  { id: 'dagger', name: '短剣', names: ['さびた小刀', '旅人の短剣', '骨抜き', '毒蛇の牙', '王家の短剣', '血染めの爪', '翡翠の牙', '流れ星', '月の雫', '影も残さぬ刃'], base: ['dagger', 'dagger', 'Skeleton_Blade', 'dagger', 'sword_1handed', 'Skeleton_Blade', 'dagger', 'dagger', 'sword_1handed', 'dagger'] },
  { id: 'shield', name: '盾', names: ['骨の小盾', '木の丸盾', '紋章の盾', '城壁の盾', '獅子の盾', '業火の盾', '古竜のうろこ', '星図の盾', '天の扉', '幻の鏡'], base: ['Skeleton_Shield_Small_A', 'shield_round', 'shield_badge_color', 'shield_square_color', 'shield_spikes_color', 'Skeleton_Shield_Large_B', 'shield_round_barbarian', 'shield_badge', 'shield_square', 'shield_spikes'] },
];
export const AFFIX = [
  { name: 'するどい', txt: '会心', stat: 'crit', v: [4, 7, 10, 14, 20, 25, 30, 36, 43, 50] }, { name: 'はやい', txt: '速さ', stat: 'spd', v: [4, 7, 10, 14, 20, 25, 30, 36, 43, 50] },
  { name: '吸血の', txt: '吸血', stat: 'leech', v: [1, 2, 3, 5, 8, 9, 10, 12, 14, 16] }, { name: '頑丈な', txt: '体力', stat: 'hp', v: [8, 14, 20, 28, 40, 55, 70, 90, 115, 150] },
  { name: '豪腕の', txt: '攻撃', stat: 'atk', v: [6, 10, 15, 21, 30, 42, 55, 70, 90, 120] }, { name: '金運の', txt: '金貨', stat: 'gold', v: [8, 14, 22, 32, 50, 70, 95, 130, 180, 250] },
];
// 銘: 伝説以上の装備だけに付く特別な力。v は伝説での値で、1段上がるごとに4分の1ずつ強くなる
export const MARK = [ // 武器
  ['ember', '炎', 1.5, n => `5回に1回、炎がはじけて周りに攻撃の${n}倍`], ['bolt', '雷', 1.8, n => `5回に1回、3体に雷。攻撃の${n}倍`], ['frost', '氷', .12, n => `攻撃が当たると${n}%で敵を凍らせる`], ['twin', '双刃', .2, n => `${n}%でもう一度斬る`],
  ['exec', '処刑', 3, n => `体力が2割を切った敵への傷が${n}倍`], ['dragon', '竜殺し', .6, n => `大将への傷 +${n}%`], ['greed', '貪欲', .25, n => `${n}%で、倒した敵の金貨が3倍`], ['blood', '血', .08, n => `敵を倒すたび体力を${n}%回復`],
  ['star', '星', .5, n => `必殺技の傷 +${n}%`], ['shadow', '影', 1, n => `会心の傷が、さらに +${n}倍`], ['hour', '時', .5, n => `敵を倒すと必殺技が${n}秒早まる`], ['king', '王', .15, n => `仲間全員の攻撃 +${n}%`],
].map(([id, name, v, txt]) => ({ id, name, v, txt }));
export const WARD = [ // 盾
  ['stand', '不屈', .3, n => `倒れるとき、30秒に1度だけ体力${n}%で踏みとどまる`], ['spike', '逆刃', .5, n => `受けた傷の${n}%を返す`], ['aegis', '守護', .2, n => `群れが来るたび、体力の${n}%ぶんの盾を張る`], ['spring', '泉', .015, n => `毎秒、体力を${n}%回復`],
  ['snow', '吹雪', .1, n => `なぐった敵を${n}%で凍らせる`], ['giant', '巨人', .4, n => `体力 +${n}%`], ['bell', '招福', .25, n => `宝が${n}%多く落ちる`], ['flag', '旗印', .15, n => `仲間全員の体力 +${n}%`],
].map(([id, name, v, txt]) => ({ id, name, v, txt }));
export const HEROES = [
  { id: 'bard', name: 'バルド', role: '斧の戦士', gear: 0, model: 'Barbarian', tex: 'barbarian', color: '#5b7fa6', join: 1, hp: 130, atk: 12, spd: 0.8, range: 1.5, skill: '大回転', cd: 10, txt: 'まわりの敵をまとめて斬る', says: ['もっと来い！', '宝も、骨も、山積みだ。'] },
  { id: 'leaf', name: 'リーフ', role: '弩の射手', gear: 2, model: 'Rogue', tex: 'rogue', color: '#2f9a63', join: 1, hp: 80, atk: 9, spd: 1.25, range: 6, skill: '乱れ撃ち', cd: 9, txt: '敵に矢を8本打ちこむ', says: ['逃がさないよ！', 'あの宝箱、わたしのね。'] },
  { id: 'gareth', name: 'ガレス', role: '盾の騎士', gear: 1, model: 'Knight', tex: 'knight', color: '#8a939c', join: 3, hp: 190, atk: 9, spd: 0.8, range: 1.5, skill: '鼓舞', cd: 14, txt: '全員を回復し、しばらく守る', says: ['後ろは任せろ！', '全員、無事か！'] },
  { id: 'mira', name: 'ミラ', role: '炎の魔法使い', gear: 3, model: 'Mage', tex: 'mage', color: '#6a5bb0', join: 6, hp: 75, atk: 13, spd: 0.7, range: 5.5, skill: '流星', cd: 12, txt: '敵の群れに炎を落とす', says: ['燃えなさい。', 'ふふ、よく光る宝ね。'] },
  { id: 'shino', name: 'シノ', role: '影の盗賊', gear: 4, model: 'Rogue_Hooded', tex: 'rogue_plum', color: '#b4506e', join: 11, hp: 85, atk: 10, spd: 1.4, range: 1.4, skill: '影討ち', cd: 11, txt: '強敵の背後を突き、宝を盗む', says: ['……もらった。', '……悪くない稼ぎ。'] },
  // ここから下は、同じ骨組みの部品を組み替えた仲間。look: base 体 / off 外す部品 / add [元, 部品] / tint 色違い / prop [品, 骨, 高さ, 大きさ]
  { id: 'hana', name: 'ハナ', role: '癒しの僧侶', gear: 3, model: 'Mage', color: '#2fa08a', join: 16, hp: 95, atk: 8, spd: 0.8, range: 5.5, skill: '祈り', cd: 15, txt: '全員を45%回復。倒れた仲間も起こす', look: { off: ['Hat', 'Head'], add: [['Rogue', 'Head']], tint: { Mage: 'mage_teal', Rogue: 'rogue_blond' } } },
  { id: 'kuma', name: 'クマル', role: '斧投げの狩人', gear: 0, model: 'Rogue', color: '#c98f2e', join: 22, hp: 90, atk: 11, spd: 1.05, range: 4.6, skill: '斧の雨', cd: 10, txt: '斧を12本、あたりへ投げまくる', look: { add: [['Barbarian', 'Hat']], tint: { Rogue: 'rogue_mustard' } } },
  { id: 'hone', name: 'ホネ太', role: '改心した骨', gear: 1, model: 'Skeleton_Minion', color: '#4f9f7c', join: 30, hp: 120, atk: 11, spd: 1, range: 1.5, skill: '骨の仲間', cd: 16, txt: '骨の兵を2体、味方に呼ぶ', look: { add: [['Knight', 'Cape']], tint: { Knight: 'knight_gold' } } },
  { id: 'koto', name: 'コト', role: '氷の魔女', gear: 3, model: 'Mage', color: '#6fb4dc', join: 40, hp: 78, atk: 12, spd: 0.75, range: 5.5, skill: '氷結', cd: 13, txt: '見える敵をすべて3秒凍らせる', look: { tint: { Mage: 'mage_ice' } } },
  { id: 'tetsu', name: 'テツ', role: '黒鉄の剣豪', gear: 1, model: 'Knight', color: '#5a4a78', join: 55, hp: 125, atk: 15, spd: 0.75, range: 1.6, skill: '一閃', cd: 11, txt: '前にいる敵を、まとめて貫く', look: { off: ['Helmet', 'Head'], add: [['Barbarian', 'Head'], ['Skeleton_Warrior', 'Helmet']], tint: { Knight: 'knight_black', Barbarian: 'barbarian_ink' } } },
  { id: 'kinta', name: 'キンタ', role: '旅の商人', gear: 4, model: 'Rogue', color: '#3f78b8', join: 70, hp: 95, atk: 11, spd: 1.2, range: 1.4, skill: '金の雨', cd: 12, txt: '敵を打ち、倒した敵の金貨を5倍にする', look: { off: ['Head'], add: [['Barbarian', 'Head']], tint: { Rogue: 'rogue_blue', Barbarian: 'barbarian_orange' } } },
  { id: 'sera', name: 'セラ', role: '光の聖騎士', gear: 1, model: 'Knight', color: '#d9a93c', join: 90, hp: 170, atk: 11, spd: 0.85, range: 1.5, skill: '護りの光', cd: 14, txt: '全員に、体力の40%ぶんの盾を張る', look: { off: ['Helmet', 'Head'], add: [['Rogue', 'Head']], tint: { Knight: 'knight_gold', Rogue: 'rogue_silver' } } },
];
export const FOES = [
  { id: 'minion', name: '骨の兵', model: 'Skeleton_Minion', hp: 1, atk: 1, spd: 0.8, range: 1.4, move: 1.9 },
  { id: 'rogue', name: '骨の盗賊', model: 'Skeleton_Rogue', hond: 'Skeleton_Blade', hp: 0.8, atk: 1.2, spd: 1.2, range: 1.4, move: 3 },
  { id: 'mage', name: '骨の魔術師', model: 'Skeleton_Mage', hond: 'Skeleton_Staff', hp: 0.7, atk: 1.5, spd: 0.6, range: 5.5, move: 1.7 },
  { id: 'warrior', name: '骨の戦士', model: 'Skeleton_Warrior', hond: 'Skeleton_Axe', hp: 2.2, atk: 1.3, spd: 0.7, range: 1.5, move: 1.7 },
  { id: 'archer', name: '骨の射手', model: 'Skeleton_Rogue', hond: 'crossbow_1handed', hp: 0.7, atk: 1.3, spd: 0.8, range: 6, move: 2, from: 8, look: { off: ['Hood', 'Cape'], add: [['Knight', 'Cape']], tint: { Skeleton_Rogue: 'skeleton_green', Knight: 'knight_black' } } },
  { id: 'pumpkin', name: 'かぼちゃ頭', model: 'Skeleton_Minion', hond: 'Skeleton_Blade', hp: 1.3, atk: 1.4, spd: 1, range: 1.4, move: 2.8, from: 12, look: { off: ['Head', 'Jaw', 'Eyes'], prop: [['pumpkin_orange_jackolantern', 'head', -0.08, 0.74, 0.35]] } },
  { id: 'guard', name: '骨の盾兵', model: 'Skeleton_Warrior', hond: 'Skeleton_Blade', shield: 'Skeleton_Shield_Large_A', hp: 3, atk: 0.9, spd: 0.6, range: 1.5, move: 1.5, from: 16, look: { off: ['Cloak'], tint: { Skeleton_Warrior: 'skeleton_green' } } },
  { id: 'armor', name: 'さまよう鎧', model: 'Knight', hond: 'sword_2handed', hp: 2.6, atk: 1.7, spd: 0.6, range: 1.7, move: 1.8, from: 24, look: { off: ['Head'], tint: { Knight: 'knight_black' }, glow: 1 } },
  { id: 'golden', name: '黄金の骸骨', model: 'Skeleton_Minion', hond: 'Skeleton_Blade', hp: 2, atk: 0.6, spd: 0.8, range: 1.4, move: 2.4, from: 1e9, gild: 1 }, // ここから下は、特別なときだけ出る
  { id: 'mimic', name: '人食い宝箱', model: 'Skeleton_Minion', hond: 'Skeleton_Axe', hp: 5, atk: 1.7, spd: 0.9, range: 1.5, move: 2.8, from: 1e9, look: { off: ['Head', 'Jaw', 'Eyes'], prop: [['chest', 'head', -0.05, 0.62, 0.2]] } },
];
// 宝: [モデル, 名前, 置いたときの半径, 高さ, 倍率, 価値, 出やすさ, 出はじめる階]
// 5階ごとの大将。順番に入れかわる
export const BOSSES = [['warrior', '骨の大将'], ['pumpkin', 'かぼちゃ大王'], ['armor', '黒鉄のよろい'], ['mage', '骨の大魔術師']];
export const LOOT = [
  ['coin', '金貨', .2, .1, 1, 1, 30, 1], ['coin_stack_small', '小銭の山', .42, .38, .8, 3, 24, 1], ['bone_A', '骨', .3, .2, 1, 1, 7, 1], ['bottle_A_brown', '薬びん', .2, .7, .8, 2, 10, 1], ['bottle_C_green', '秘薬', .3, .65, .8, 3, 7, 3],
  ['trunk_small_A', '小箱', .34, .45, .9, 4, 10, 1], ['key', '古い鍵', .35, .14, .9, 3, 6, 2], ['plate_stack', '銀の皿', .4, .5, .8, 4, 7, 2], ['skull', 'どくろ', .4, .7, .8, 3, 7, 3], ['coin_stack_medium', '金貨の山', .5, .55, 1, 8, 14, 4],
  ['shield_round', '古い盾', .45, .28, 1, 6, 7, 4], ['sword_1handed', '騎士の剣', .5, .18, 1, 7, 7, 5], ['spellbook_closed', '魔導書', .3, .3, 1.1, 8, 6, 6], ['trunk_medium_B', '旅の箱', .5, .7, .78, 10, 7, 6], ['barrel_small', '酒だる', .5, .85, .62, 9, 5, 7],
  ['candle_triple', '銀の燭台', .28, .75, 1, 9, 5, 8], ['coin_stack_large', '金貨の大山', .75, 1, .85, 22, 8, 9], ['trunk_large_C', '商人の箱', .7, .95, .72, 20, 5, 11], ['axe_2handed', '巨人の斧', .7, .22, 1, 24, 4, 13], ['chest', '宝箱', .85, .9, .66, 36, 4, 5],
  ['sword_shield_gold', '黄金の紋章', .85, .3, .85, 60, 2, 16], ['chest_gold', '黄金の宝箱', .9, 1, .8, 120, 1.5, 10], ['pumpkin_orange_jackolantern', '笑うかぼちゃ', .7, 1.1, .6, 40, 1.5, 14], ['sword_2handed_color', '王の大剣', .9, .22, 1, 90, 1.2, 20],
].map(([m, name, r, h, s, v, w, f]) => ({ m, name, r, h, s, v, w, f }));
// 加護。同じ物を取ると足し算で重なる。sum: 合計の言い方 [何が, 1つ分, 単位, 上限の個数(それより多くは効かない)]
export const BLESS = [
  ['fury', '怒りの紋', '攻撃 +25%', { atk: .25 }, ['攻撃', 25, '%']], ['wind', '風の羽', '攻撃の速さ +20%', { spd: .2 }, ['攻撃の速さ', 20, '%']], ['wall', '石の心', '体力 +35%', { hp: .35 }, ['体力', 35, '%']],
  ['fang', 'こうもりの牙', '与えた傷の4%を吸収', { leech: .04 }, ['傷の吸収', 4, '%', 5]], ['eye', '鷹の目', '会心の確率 +12%', { crit: .12 }, ['会心の確率', 12, '%', 8]], ['hour', '砂時計', '必殺技が30%早くたまる', { cd: .3 }, ['必殺技のたまる速さ', 30, '%']],
  ['bomb', '破裂の骨', '倒れた敵が爆発し、まわりに体力の15%の傷', { boom: .6 }, ['爆発の傷', 15, '%']], ['thorn', 'いばらの鎧', '受けた傷の40%を返す', { thorn: .4 }, ['返す傷', 40, '%']], ['luck', '宝の地図', '敵1体につき宝 +0.3個', { loot: .3 }, ['敵1体の宝', .3, '個']],
  ['chain', '雷の輪', '攻撃の30%が近くの敵へ飛び火', { chain: .3 }, ['飛び火の傷', 30, '%']], ['heart', '命の泉', '敵の群れを倒すたび20%回復', { regen: .2 }, ['群れごとの回復', 20, '%', 3]], ['gold', '黄金の手', '金貨 +40%', { gold: .4 }, ['金貨', 40, '%']],
].map(([id, name, txt, fx, [what, per, unit, max = Infinity]]) => ({ id, name, txt, fx, what, max, sum: n => `+${Math.round(per * Math.min(n, max) * 10) / 10}${unit}` }));
// 恒常強化。奉納しても消えない。b:最初の値段 g:1段ごとの値上がり max:上限(なければ無制限)
export const PERM = [
  { id: 'walk', name: '歩みの速さ', b: 30, g: 1.7, max: 50, f: l => 1 + 0.1 * l }, { id: 'spd', name: '戦いの速さ', b: 60, g: 2.1, max: 40, f: l => 1 + 0.05 * l },
  { id: 'atk', name: '剛力', b: 80, g: 2.5, f: l => 1.25 ** l, unit: '攻撃' }, { id: 'hp', name: '頑健', b: 80, g: 2.5, f: l => 1.25 ** l, unit: '体力' },
  { id: 'gold', name: '金脈', b: 100, g: 3, f: l => 1.25 ** l, unit: '金貨' }, { id: 'loot', name: '宝を呼ぶ鈴', b: 120, g: 2.4, f: l => 1 + 0.25 * l, unit: '宝の数' },
  { id: 'cd', name: '必殺のひらめき', b: 100, g: 1.9, max: 30, f: l => 1 + 0.05 * l, unit: 'たまる速さ' }, { id: 'away', name: '留守番上手', b: 150, g: 2, max: 20, f: l => 1 + 0.1 * l, unit: '留守の稼ぎ' },
];
// 場所: 5階ごとに変わる。lit 灯りの色 / sky 奥の色 / air 全体の光 / floor 床 / wall 壁 / deco 壁ぎわの置き物 [モデル, 大きさ]
export const PLACES = [
  { name: '骨の地下道', lit: '#ffb060', sky: '#241d2b', air: '#e8dcff', floor: ['floor_tile_large', 'floor_tile_large_rocks'], wall: ['wall', 'wall_cracked', 'wall_gated', 'wall_arched'], deco: [['rubble_large', .5], ['barrel_large', .7], ['bone_A', 1.5], ['ribcage', 1]], flag: 'yellow' },
  { name: 'かぼちゃの森', lit: '#ff9a3c', sky: '#3a1f3f', air: '#ffd9b0', floor: ['floor_dirt_large', 'floor_dirt_large_rocky'], wall: ['fence', 'fence_broken'], deco: [['tree_pine_orange_large', 1], ['pumpkin_orange_jackolantern', 1], ['tree_pine_yellow_medium', 1], ['pumpkin_yellow_jackolantern', 1], ['tree_pine_orange_medium', 1.1]] },
  { name: '氷の墓所', lit: '#6fc0ff', sky: '#16283f', air: '#bfe0ff', floor: ['floor_dirt_large', 'floor_dirt_large_rocky'], wall: ['wall_broken', 'wall_cracked', 'wall_arched'], deco: [['gravestone', 1], ['coffin_decorated', .8], ['grave_A', .9], ['gravemarker_A', 1.1], ['crypt', .55]], flag: 'blue' },
  { name: '赤い祭壇', lit: '#ff5a4a', sky: '#33101a', air: '#ffc0b0', floor: ['floor_tile_large_rocks', 'floor_tile_large'], wall: ['wall_gated', 'wall_cracked', 'wall_arched'], deco: [['shrine_candles', 1], ['skull_candle', 1.4], ['post_skull', 1], ['candle_triple', 1.7], ['coffin', .8]], flag: 'red' },
  { name: '大図書庫', lit: '#ffd9a0', sky: '#2b2016', air: '#ffe6c4', floor: ['floor_wood_large', 'floor_wood_large'], wall: ['wall_shelves', 'wall', 'wall_shelves', 'wall_window_closed'], deco: [['shelf_large', 1], ['table_medium_decorated_A', .7], ['table_small_decorated_A', .9], ['chair', .9], ['trunk_large_C', .8]], flag: 'brown' },
  { name: '苔むした水路', lit: '#6fe08a', sky: '#122a22', air: '#c4ffd4', floor: ['floor_tile_large', 'floor_tile_large_rocks'], wall: ['wall_gated', 'wall_broken', 'wall_arched'], deco: [['barrel_small_stack', .9], ['rubble_half', .5], ['crates_stacked', .7], ['keg', .8]], flag: 'green' },
  { name: '枯れ木の丘', lit: '#c58aff', sky: '#2a2352', air: '#d6c6ff', floor: ['floor_dirt_large_rocky', 'floor_dirt_large'], wall: ['fence_broken', 'fence', 'fence_broken'], deco: [['tree_dead_large', 1], ['gravestone', 1], ['tree_dead_medium', 1.1], ['post_lantern', 1], ['tree_dead_large_decorated', 1], ['grave_B', .9]] },
  { name: '忘れられた王宮', lit: '#f3b8ff', sky: '#30183c', air: '#ffdcff', floor: ['floor_wood_large_dark', 'floor_wood_large_dark'], wall: ['wall_window_open', 'wall_arched', 'wall'], deco: [['column', 1], ['table_long_tablecloth_decorated_A', .7], ['candle_triple', 1.7], ['bed_decorated', .7], ['shelf_small_candles', 1]], flag: 'white' },
  { name: '黄金の宝庫', lit: '#ffd25a', sky: '#3a2a08', air: '#fff0b8', floor: ['floor_tile_large', 'floor_tile_large'], wall: ['wall', 'wall_gated', 'wall_window_closed'], deco: [['coin_stack_large', 1.2], ['chest_gold', 1], ['sword_shield_gold', 1.2], ['trunk_large_C', 1], ['coin_stack_large', 1.6]], flag: 'yellow' },
  { name: '星の回廊', lit: '#7fa0ff', sky: '#0b0a26', air: '#c0ccff', floor: ['floor_tile_large', 'floor_tile_large_rocks'], wall: ['', 'wall_broken', '', 'wall_half'], deco: [['column', 1.2], ['pillar', 1], ['shrine', 1], ['lantern_standing', 1.3]], stars: 1 },
];
// 遺物: 大将や道中の出来事で見つかり、持っているだけで効く。同じ物が重なると強くなる(10段まで)。[モデル, 名前, 効き目の文, 力, 光の色]
export const RELIC_MAX = 10;
export const RELIC = [
  ['skull_candle', '笑うどくろ灯', '攻撃', { atk: .2 }, '#ff8a4a'], ['bottle_C_brown', '不老の酒', '体力', { hp: .2 }, '#c98a55'], ['keyring', '盗賊王の鍵束', '宝の数', { loot: .12 }, '#ffd25a'], ['lantern_standing', '迷わずの灯', '出来事に会う見込み', { event: .15 }, '#ffe9a0'],
  ['spellbook_open', '禁じられた書', '必殺技の傷', { skill: .15 }, '#b45fd6'], ['quiver', '風切りの矢筒', '攻撃の速さ', { spd: .05 }, '#9ff0a8'], ['pumpkin_yellow_jackolantern', '夜笑うかぼちゃ', '黄金の骸骨に会う見込み', { golden: .25 }, '#ffb03a'], ['ribcage', '竜のあばら', '大将への傷', { boss: .2 }, '#ff6a5a'],
  ['mug_full', '底なしのジョッキ', '群れごとの回復', { regen: .02 }, '#ffcf7a'], ['smokebomb', '影ぬけ玉', '会心の確率', { crit: .03 }, '#a0a0ff'], ['candle_melted', '消えないろうそく', '必殺技のたまる速さ', { cd: .06 }, '#ffe28a'], ['bone_C', '最初の骨', '倒した敵が爆発する力', { boom: .15 }, '#fff0d8'],
  ['shrine', '小さなほこら', '群れごとに張る盾', { ward: .04 }, '#8dffb0'], ['key', '開かずの間の鍵', '希少な装備の見込み', { luck: .004 }, '#7fe8ff'], ['plaque_candles', '誓いの碑', '奥義のたまる速さ', { ult: .1 }, '#ff7ae0'], ['arrow_bundle', '双子の矢', 'もう一度攻撃する見込み', { twin: .03 }, '#9fdcff'],
  ['coin_stack_large', '増える金貨', '金貨', { gold: .25 }, '#ffd25a'], ['coffin_decorated', '吸血鬼の寝床', '吸血', { leech: .005 }, '#ff4f6a'], ['post_skull', '雷落としの杭', '攻撃の飛び火', { chain: .06 }, '#8fd0ff'], ['bottle_A_labeled_green', '氷河のしずく', '敵を凍らせる見込み', { frost: .015 }, '#9fe0ff'],
  ['plate_food_A', '戦士の晩餐', '攻撃と体力', { atk: .12, hp: .12 }, '#ffa060'], ['gravestone', '名もなき英雄の墓', '必殺技と奥義の傷', { skill: .1, ultp: .15 }, '#c5b5cc'], ['trunk_small_C', '夢の小箱', '宝と金貨', { loot: .06, gold: .15 }, '#ff9adf'], ['shield_badge', '割れない盾', '受けた傷を返す力', { thorn: .15 }, '#d0d8e0'],
].map(([m, name, what, fx, c], i) => ({ m, name, what, fx, c, f: 10 + Math.floor(i * i * 0.32 + i * 2) })); // f: 見つかりはじめる階(いちばん奥は225階)
// 奥義: 出撃している顔ぶれで変わる。el は見た目と音の種類。上から順に当てはめる
export const ULT = [
  { id: 'all', name: '総攻撃', need: [], el: 'blade', d: 7, txt: '全員で一気に斬りかかる' },
  { id: 'nova', name: '氷炎爆', need: ['mira', 'koto'], el: 'nova', d: 12, freeze: 2, txt: '炎と氷がぶつかり、すべてを吹き飛ばす' },
  { id: 'moon', name: '月影千閃', need: ['tetsu', 'shino'], el: 'moon', d: 13, txt: '闇の中、千の刃が走る' },
  { id: 'holy', name: '聖盾結界', need: ['gareth', 'sera'], el: 'light', d: 7, ward: 1, heal: 1, txt: '光の結界で守り、敵を焼く' },
  { id: 'steal', name: '大盗み', need: ['shino', 'kinta'], el: 'gold', d: 7, rich: 8, loot: 6, txt: '敵ごと宝を奪い取る' },
  { id: 'march', name: '百鬼夜行', need: ['hone', 'hana'], el: 'bone', d: 9, bones: 4, heal: .5, txt: 'あの世の軍勢を呼び出す' },
  { id: 'bear', name: '大熊咆哮', need: ['bard', 'kuma'], el: 'quake', d: 10, freeze: 1.5, txt: '大地を割るひと吠え' },
  { id: 'hunt', name: '流星の狩り', need: ['leaf', 'mira'], el: 'fire', d: 10, txt: '燃える矢が空をうめる' },
  { id: 'tree', name: '命の大樹', need: ['hana', 'gareth'], el: 'life', d: 6, heal: 1, ward: .5, txt: '倒れた仲間もよみがえる' },
  { id: 'snow', name: '白銀の嵐', need: ['koto', 'leaf'], el: 'ice', d: 9, freeze: 3, txt: 'すべてが凍る吹雪' },
  { id: 'iron', name: '黒鉄大車輪', need: ['bard', 'tetsu'], el: 'blade', d: 11, txt: '刃の竜巻が通りぬける' },
  { id: 'midas', name: '黄金の呪い', need: ['kinta', 'hone'], el: 'gold', d: 8, rich: 12, txt: '敵を金貨に変えてしまう' },
  { id: 'dawn', name: '夜明けの槍', need: ['sera', 'leaf'], el: 'light', d: 11, txt: '光の槍が降りそそぐ' },
];
// 強敵: ときどき混じる、力を帯びた敵
export const TRAIT = [
  { id: 'fire', name: '燃える', c: '#ff6a3a', hp: 2, atk: 1.7 }, { id: 'ice', name: '凍てつく', c: '#6fd0ff', hp: 2.4, atk: 1.1, chill: .3 }, { id: 'wind', name: '疾風の', c: '#8dffb0', hp: 1.6, atk: 1, spd: 1.8 }, { id: 'steel', name: '鋼の', c: '#c9d2dc', hp: 4.5, atk: 1 }, { id: 'dark', name: '闇の', c: '#b45fd6', hp: 2.6, atk: 1.4, leech: .4 },
];
// 必殺技の進化。このLvで名前の頭が変わり、数・大きさ・威力が増す
export const EVOLVE = [[1, ''], [40, '真・'], [120, '極・'], [300, '神・']];
// 進むと開くもの。着くまでは「？？？」とだけ見せる
export const UNLOCK = [
  [4, '道中の出来事', '分かれ道や、あやしい宝箱に出会うようになる'], [8, '奥義', '全員の力を合わせた大技。顔ぶれで技が変わる'], [10, '遺物', '大将が、持つだけで効く宝を落とすようになる'], [14, '強敵', '力を帯びた敵が混じる。倒すと良い装備を落とす'],
  [20, '神話の装備', '伝説の上の希少さ'], [40, '古代の装備', '神話の上の希少さ'], [70, '星霜の装備', '古代の上の希少さ'], [110, '天上の装備', '星霜の上の希少さ'], [160, '幻の装備', 'いちばん上の希少さ'],
].map(([f, name, txt]) => ({ f, name, txt }));
