// 装備のデータ: 希少さ、武器の種類と形、一族(銘柄)、特徴、銘。足すときは、いつも列の最後へ(前の記録は番号で覚えているため)。
// 希少さ: [名前, 色, 出はじめる階, 強さの倍率]。先の段は、着くまで画面に名前を出さない
export const RARE = [['並', '#9aa3a8', 1, 1], ['良品', '#58b368', 1, 1.32], ['希少', '#3f9be0', 1, 1.64], ['英雄', '#b45fd6', 1, 1.96], ['伝説', '#ff9a2e', 1, 2.28],
  ['神話', '#ff4f55', 20, 3.1], ['古代', '#2fd6a8', 40, 4.3], ['星霜', '#8291ff', 70, 6], ['天上', '#ffeeb0', 110, 8.5], ['幻', '#ff7ae0', 160, 12],
  ['深淵', '#5f7dff', 220, 17], ['竜王', '#ff7a3a', 290, 24], ['月蝕', '#c0a8ff', 370, 34], ['太陽', '#ffd83a', 460, 48], ['輪廻', '#5affc8', 560, 68],
  ['虚空', '#a45aff', 670, 96], ['神威', '#ff5a8a', 790, 135], ['創世', '#9affff', 920, 190], ['終焉', '#ff3030', 1060, 270], ['無限', '#ffffff', 1200, 400]];
// 武器の種類。looks: [3Dモデル, 呼び名](一族と段で形が変わる) / len: 手に持つ長さの上限 / shot: 離れて撃つときの弾 / names・base: 前の版からある「伝承の品」
const L = s => s.trim().split(/\s+/).map(x => x.split(':'));
export const GEAR = [
  { id: 'axe', name: '斧', len: 1.75, looks: L('c_axe:薪割り a_axe_1handed:手斧 w_axe_A:戦斧 c_Caveman_Axe:石斧 w_axe_B:両刃斧 w_axe_C:断頭斧 c_Orc_Axe:鬼斧 w_axe_D:牙斧 a_axe_2handed:大斧 w_halberd:斧槍 c_CombatMech_Axe:機斧 c_FrostGolem_Axe:氷塊斧'), names: ['骨の斧', '木こりの斧', '鋼の斧', '騎兵の大斧', '雷鳴の大斧', '火竜のあぎと', '巨神の斧', '流星くだき', '天割り', '終わりを告げる斧'], base: ['Skeleton_Axe', 'axe_1handed', 'axe_1handed', 'axe_2handed', 'axe_2handed', 'Skeleton_Axe', 'axe_2handed', 'axe_1handed', 'axe_2handed', 'axe_2handed'] },
  { id: 'sword', name: '剣', len: 1.9, looks: L('w_sword_A:木剣 a_sword_1handed:剣 w_sword_B:長剣 c_Hoarder_Sword:古剣 c_Tiefling_Sword:曲剣 w_sword_D:細剣 c_AvianSwordsman_Sword:羽剣 Skeleton_Blade:骨刀 c_Vampire_Sword:翼剣 c_SpaceRanger_Blade:光刃'), names: ['欠けた骨刀', '見習いの剣', '青鋼の剣', '月影の大剣', '獅子王の剣', '紅蓮の魔剣', '忘れられた王の剣', '彗星の剣', '天使の剣', '夢幻の剣'], base: ['Skeleton_Blade', 'sword_1handed', 'sword_1handed', 'sword_2handed', 'sword_2handed_color', 'Skeleton_Blade', 'sword_2handed', 'sword_1handed', 'sword_2handed_color', 'sword_2handed'] },
  { id: 'bow', name: '弩', len: 1.5, shot: 'arrow', looks: L('a_crossbow_1handed:弩 Skeleton_Crossbow:骨弩 a_crossbow_2handed:大弩 crossbow_2handed:重弩'), names: ['骨の弩', '狩人の弩', '青羽の弩', '城攻めの弩', '黄金の鷹', '竜殺しの弩', '森神の弩', '星を射る弩', '天の雷弓', '虹の果て'], base: ['Skeleton_Crossbow', 'crossbow_1handed', 'crossbow_1handed', 'crossbow_2handed', 'crossbow_2handed', 'Skeleton_Crossbow', 'crossbow_2handed', 'crossbow_1handed', 'crossbow_2handed', 'crossbow_2handed'] },
  { id: 'staff', name: '杖', len: 2.4, shot: 'orb', looks: L('w_staff_A:棒杖 a_wand:小杖 w_wand_A:短杖 a_staff:翠杖 w_staff_B:宝杖 c_Lorekeeper_Staff:かぎ杖 w_staff_C:霊杖 a_druid_staff:枝角杖 w_wand_B:月杖 c_MagicalGirl_Wand:星杖 w_staff_D:日輪杖'), names: ['小枝の杖', '見習いの杖', '骨占いの杖', '紫水晶の杖', '太陽の杖', '炎帝の杖', '世界樹の枝', '銀河の杖', '創世の杖', '夢見る杖'], base: ['wand', 'staff', 'Skeleton_Staff', 'staff', 'staff', 'Skeleton_Staff', 'staff', 'wand', 'staff', 'staff'] },
  { id: 'dagger', name: '短剣', len: 1, looks: L('a_dagger:短剣 t_knife:小刀 w_dagger_A:刺刀 w_dagger_B:釵 w_dagger_C:牙刀 c_Ninja_Shuriken:手裏剣'), names: ['さびた小刀', '旅人の短剣', '骨抜き', '毒蛇の牙', '王家の短剣', '血染めの爪', '翡翠の牙', '流れ星', '月の雫', '影も残さぬ刃'], base: ['dagger', 'dagger', 'Skeleton_Blade', 'dagger', 'sword_1handed', 'Skeleton_Blade', 'dagger', 'dagger', 'sword_1handed', 'dagger'] },
  { id: 'shield', name: '盾', len: 1.5, looks: L('w_shield_A:板盾 a_shield_round:丸盾 a_shield_square:四角盾 w_shield_C:樽盾 a_shield_badge_color:紋章盾 c_Cleric_Shield:聖盾 c_PlantWarrior_Shield:葉盾 w_shield_B:騎士盾 a_shield_spikes:棘盾 c_Monstrosity_BarndoorShield:扉盾 c_BlackKnight_Shield:黒盾 Skeleton_Shield_Large_B:骨大盾 c_ballistic_shield_A:鉄壁盾 c_paladin_shield:太陽盾 w_shield_D:竜盾'), names: ['骨の小盾', '木の丸盾', '紋章の盾', '城壁の盾', '獅子の盾', '業火の盾', '古竜のうろこ', '星図の盾', '天の扉', '幻の鏡'], base: ['Skeleton_Shield_Small_A', 'shield_round', 'shield_badge_color', 'shield_square_color', 'shield_spikes_color', 'Skeleton_Shield_Large_B', 'shield_round_barbarian', 'shield_badge', 'shield_square', 'shield_spikes'] },
  { id: 'spear', name: '槍', len: 2.5, looks: L('c_Caveman_Spear:石槍 w_spear_A:槍 c_pitchfork:三叉槍 c_PlantWarrior_Spear:花槍 c_Monstrosity_Pitchfork:熊手槍 w_halberd:矛 w_spear_B:神槍') },
  { id: 'hammer', name: '槌', len: 1.8, looks: L('c_Caveman_Club:こん棒 c_Hammer:木槌 w_hammer_A:槌 c_Orc_Club:鬼棒 c_Cleric_Mace:聖棍 w_hammer_B:星球 w_hammer_C:金砕棒 c_clown_hammer:笑い槌 w_hammer_D:大槌 c_paladin_hammer:雷槌') },
  { id: 'great', name: '大剣', len: 2.5, looks: L('a_sword_2handed:両手剣 w_sword_E:大剣 c_BlackKnight_Sword:黒大剣 w_sword_G:氷刃 a_sword_2handed_color:王剣 w_sword_F:炎刃') },
  { id: 'fist', name: '拳', len: .75, looks: L('w_fistweapon_A:拳鍔 w_fistweapon_B:鉤爪 w_fistweapon_C_right:籠手') },
  { id: 'scythe', name: '鎌', len: 2.3, looks: L('w_scythe:大鎌 c_Tiefling_Sword:鎌剣 w_axe_D:鎌斧') },
  { id: 'longbow', name: '弓', len: 2.1, shot: 'arrow', looks: L('a_bow_withString:狩弓 w_bow_A_withString:長弓 c_PlantWarrior_Bow_withString:葉弓 w_bow_B_withString:飾弓 w_bow_C_withString:角弓') },
  { id: 'tome', name: '書', len: .85, shot: 'orb', looks: L('a_spellbook_closed:魔書 a_spellbook_open:詩集 c_Cleric_Tome:経典 c_paladin_book:聖典') },
  { id: 'gun', name: '銃', len: 1.5, shot: 'bullet', looks: L('c_shotgun:短筒 a_shotgun:散弾銃 c_ToySoldier_Rifle:火縄銃 c_Gun:拳銃 c_Marksman_Rifle:狙撃銃 c_SpaceRanger_Rifle:光線銃 c_CombatMech_Minigun:連射砲') },
  { id: 'music', name: '楽器', len: 1.25, shot: 'note', looks: L('c_Orc_DrinkingHorn:角笛 x_bell:鐘 c_Orc_Wardrum:太鼓 c_ToySoldier_Trumpet:ラッパ c_Guitar:琴') },
  { id: 'katana', name: '刀', len: 2.3, looks: L('c_Ninja_Katana:忍刀 w_sword_C:太刀 c_4GTN_Katana:大太刀') },
  { id: 'tool', name: '仕事道具', len: 1.8, looks: L('c_Broom:ほうき t_shovel:円匙 t_pickaxe:つるはし a_engineer_Wrench:大工具 t_saw:のこぎり t_scissors:大ばさみ c_juggling_pin_red:曲芸棒 t_fishing_rod:釣り竿 t_torch:たいまつ') },
];
// 一族。同じ一族の武器と盾をそろえると、stat がさらに伸びる。
// [名前, 暗い色, 明るい色, 宝石の色, 飾りの形, 伸びる力, 出はじめる階]
export const FAMILY = [null, ...[
  ['旅人', '#3a2c20', '#c9a878', '#8fd0ff', 'stud', 'hp', 1], ['錆鉄', '#3a1e14', '#b8734a', '#ffb070', 'spike', 'atk', 1], ['白樺', '#4a4438', '#f2ead2', '#8de07a', 'leaf', 'spd', 1], ['青鋼', '#122a44', '#9fd0f0', '#3fb0ff', 'stud', 'atk', 1], ['骨喰', '#3a3428', '#efe6cc', '#ff6a5a', 'bone', 'crit', 1],
  ['野花', '#2e4a1e', '#c8e88a', '#ff9ad0', 'flower', 'hp', 3], ['狐火', '#4a1a08', '#ffb060', '#ffe070', 'flame', 'skill', 5], ['鉄壁', '#1e242c', '#a8b4c0', '#ffd25a', 'plate', 'hp', 7], ['宵闇', '#14102a', '#8a7ac0', '#c58aff', 'moon', 'crit', 9], ['海鳴', '#08303c', '#7ad8d8', '#aef4ff', 'fin', 'spd', 12],
  ['蜜蜂', '#3a2604', '#ffd040', '#fff0a0', 'stud', 'spd', 15], ['苔石', '#1e2e1a', '#9ab07a', '#c0ff8a', 'leaf', 'hp', 18], ['紅蓮', '#3c0406', '#ff6a3a', '#ffd25a', 'flame', 'atk', 21], ['氷華', '#0c2c50', '#c8f0ff', '#ffffff', 'crystal', 'frost', 24], ['鍛冶神', '#2a1408', '#e08a4a', '#ff5a2a', 'cog', 'atk', 28],
  ['鳴神', '#1a1650', '#ffe85a', '#9fdcff', 'bolt', 'twin', 32], ['猛毒', '#16280a', '#a0e040', '#e07aff', 'spike', 'atk', 36], ['菓子', '#6a2a3c', '#ffd0e0', '#8af0ff', 'stud', 'gold', 40], ['羽衣', '#4a5a7a', '#ffffff', '#ffe28a', 'wing', 'spd', 45], ['血桜', '#3a0418', '#ff9ab8', '#ff3a5a', 'flower', 'leech', 50],
  ['砂王', '#4a3008', '#f4d48a', '#3fe0d0', 'sun', 'gold', 56], ['機巧', '#1c2226', '#b8a07a', '#5affd0', 'cog', 'skill', 62], ['鬼神', '#200808', '#d05a4a', '#ffe070', 'horn', 'atk', 68], ['珊瑚', '#5a1a2a', '#ffb0a0', '#8af4ff', 'fin', 'hp', 75], ['翡翠', '#04281c', '#7af0b0', '#d0ffe0', 'scale', 'crit', 82],
  ['影縫', '#08080c', '#6a6a80', '#ff5a9a', 'bolt', 'crit', 90], ['聖銀', '#3c4658', '#f4f8ff', '#9fd0ff', 'wing', 'hp', 98], ['黄金', '#4a2c00', '#ffdf60', '#ffffff', 'sun', 'gold', 108], ['吸血', '#1a0410', '#c04060', '#ff2a4a', 'wing', 'leech', 118], ['星見', '#0a0a30', '#a0b0ff', '#fff0a0', 'star', 'skill', 130],
  ['千年樹', '#2a1c0a', '#a8c870', '#ffe08a', 'leaf', 'hp', 142], ['溶岩', '#180604', '#ff8a2a', '#ffe060', 'crystal', 'atk', 155], ['月兎', '#2c2c50', '#f0e8ff', '#ffb0e0', 'moon', 'twin', 170], ['玩具', '#1a3a8a', '#ffb03a', '#ff4a4a', 'stud', 'spd', 185], ['深海', '#020a24', '#3a8ae0', '#5affff', 'fin', 'frost', 200],
  ['獅子王', '#3c1a04', '#ffc060', '#ff3a3a', 'horn', 'atk', 220], ['夢喰', '#2a0c40', '#f0a0ff', '#a0fff0', 'moon', 'skill', 245], ['氷河', '#0a2440', '#a0e0ff', '#5a8aff', 'crystal', 'hp', 270], ['不死鳥', '#4a0c00', '#ffc83a', '#ff5a1a', 'wing', 'atk', 300], ['亡霊', '#0c1e1c', '#9affe0', '#e0fff4', 'flame', 'leech', 335],
  ['竜鱗', '#10240c', '#8ad04a', '#ffcf3a', 'scale', 'hp', 370], ['虹橋', '#3a1a5a', '#ffffff', '#ffffff', 'prism', 'gold', 410], ['時計塔', '#241a10', '#d8c08a', '#8affff', 'cog', 'skill', 455], ['奈落', '#050208', '#6a2a9a', '#ff2aff', 'horn', 'crit', 500], ['天帝', '#4a3a10', '#fffbe0', '#ffc83a', 'sun', 'atk', 560],
  ['銀河', '#06041c', '#8a7aff', '#ffd0ff', 'star', 'twin', 620], ['世界蛇', '#062018', '#4ac0a0', '#ffe000', 'scale', 'leech', 700], ['滅び', '#100000', '#a01a1a', '#ff6a00', 'spike', 'atk', 790], ['始原', '#203040', '#e8ffff', '#8affc0', 'prism', 'hp', 890], ['無名', '#000000', '#ffffff', '#ff0000', 'moon', 'skill', 1000],
].map(([name, a, b, c, orn, stat, f]) => ({ name, a, b, c, orn, stat, f }))];
// そろえたときに伸びる力の言い方と、並の品での大きさ(%)
export const SET = { hp: ['体力', 30], atk: ['攻撃', 25], spd: ['攻撃の速さ', 12], crit: ['会心の確率', 8], skill: ['必殺技の傷', 30], gold: ['金貨', 40], leech: ['傷の吸収', 2], frost: ['凍らせる見込み', 4], twin: ['もう一度攻撃する見込み', 5] };
// 特徴。stat が mk: で始まる物は、銘と同じしくみで効く。v は段ごとの値(%)
const grow = (a, k) => RARE.map((_, r) => { const x = a * (1 + r * k + r * r * k * .12); return x < 10 ? Math.round(x * 10) / 10 : Math.round(x); });
const more = (v, k) => RARE.map((_, r) => v[r] ?? Math.round(v[9] * (1 + (r - 9) * k)));
export const AFFIX = [
  { name: 'するどい', txt: '会心', stat: 'crit', v: more([4, 7, 10, 14, 20, 25, 30, 36, 43, 50], .1) }, { name: 'はやい', txt: '速さ', stat: 'spd', v: more([4, 7, 10, 14, 20, 25, 30, 36, 43, 50], .12) },
  { name: '吸血の', txt: '吸血', stat: 'leech', v: more([1, 2, 3, 5, 8, 9, 10, 12, 14, 16], .03) }, { name: '頑丈な', txt: '体力', stat: 'hp', v: more([8, 14, 20, 28, 40, 55, 70, 90, 115, 150], .3) },
  { name: '豪腕の', txt: '攻撃', stat: 'atk', v: more([6, 10, 15, 21, 30, 42, 55, 70, 90, 120], .3) }, { name: '金運の', txt: '金貨', stat: 'gold', v: more([8, 14, 22, 32, 50, 70, 95, 130, 180, 250], .35) },
  ...[['必殺の', '必殺技の傷', 'star', 8, .5], ['竜殺しの', '大将への傷', 'dragon', 10, .5], ['ひえびえ', '凍らせる見込み', 'frost', 1, .16], ['ふたえの', 'もう一度攻撃', 'twin', 2, .2], ['いばらの', '傷を返す', 'spike', 10, .4], ['いやしの', '倒すと回復', 'blood', 1, .2], ['宝さがしの', '宝', 'bell', 4, .3], ['ひらめきの', '必殺技の速さ', 'quick', 4, .2], ['まもりの', '群れごとの盾', 'aegis', 2, .25], ['執念の', '弱った敵への傷', 'hunt', 12, .4]].map(([name, txt, m, a, k]) => ({ name, txt, stat: 'mk:' + m, v: grow(a, k) })),
];
// 銘: 伝説以上の装備だけに付く特別な力。v は伝説での値で、1段上がるごとに強くなる
const mark = ([id, name, v, txt]) => ({ id, name, v, txt });
export const MARK = [ // 武器
  ['ember', '炎', 1.5, n => `5回に1回、炎がはじけて周りに攻撃の${n}倍`], ['bolt', '雷', 1.8, n => `5回に1回、3体に雷。攻撃の${n}倍`], ['frost', '氷', .12, n => `攻撃が当たると${n}%で敵を凍らせる`], ['twin', '双刃', .2, n => `${n}%でもう一度斬る`],
  ['exec', '処刑', 3, n => `体力が2割を切った敵への傷が${n}倍`], ['dragon', '竜殺し', .6, n => `大将への傷 +${n}%`], ['greed', '貪欲', .25, n => `${n}%で、倒した敵の金貨が3倍`], ['blood', '血', .08, n => `敵を倒すたび体力を${n}%回復`],
  ['star', '星', .5, n => `必殺技の傷 +${n}%`], ['shadow', '影', 1, n => `会心の傷が、さらに +${n}倍`], ['hour', '時', .5, n => `敵を倒すと必殺技が${n}秒早まる`], ['king', '王', .15, n => `仲間全員の攻撃 +${n}%`],
  ['venom', '毒', 1.2, n => `攻撃が当たると毒。4秒で攻撃の${n}倍`], ['first', '先手', .8, n => `無傷の敵への傷 +${n}%`], ['rage', '逆境', .8, n => `自分の体力が減るほど攻撃が上がる。最大 +${n}%`], ['soul', '魂喰い', .02, n => `倒すたびに攻撃 +${n}%。50回まで重なる`],
  ['swift', '韋駄天', .3, n => `敵を倒すと3秒、攻撃の速さ +${n}%`], ['nova', '超新星', 1.2, n => `会心が出ると、まわりに攻撃の${n}倍`], ['hunt', '狩人', .5, n => `体力が半分を切った敵への傷 +${n}%`], ['quick', '閃き', .2, n => `必殺技が${n}%早くたまる`],
  ['wave', '剣気', .8, n => `7回に1回、前の敵すべてに攻撃の${n}倍`], ['moon', '三日月', .6, n => `3回に1回、近くのもう1体にも攻撃の${n}倍`], ['bell', '宝探し', .2, n => `宝が${n}%多く落ちる`], ['omen', '凶星', .6, n => `奥義の傷 +${n}%`],
].map(mark);
export const WARD = [ // 盾
  ['stand', '不屈', .3, n => `倒れるとき、30秒に1度だけ体力${n}%で踏みとどまる`], ['spike', '逆刃', .5, n => `受けた傷の${n}%を返す`], ['aegis', '守護', .2, n => `群れが来るたび、体力の${n}%ぶんの盾を張る`], ['spring', '泉', .015, n => `毎秒、体力を${n}%回復`],
  ['snow', '吹雪', .1, n => `なぐった敵を${n}%で凍らせる`], ['giant', '巨人', .4, n => `体力 +${n}%`], ['bell', '招福', .25, n => `宝が${n}%多く落ちる`], ['flag', '旗印', .15, n => `仲間全員の体力 +${n}%`],
  ['dodge', '霞', .08, n => `${n}%で攻撃をかわす`], ['hard', '金剛', .1, n => `受ける傷を${n}%減らす`], ['nurse', '慈愛', .006, n => `毎秒、仲間全員の体力を${n}%回復`], ['quick', '閃き', .2, n => `必殺技が${n}%早くたまる`],
  ['king', '王', .1, n => `仲間全員の攻撃 +${n}%`], ['ember', '炎の壁', 1, n => `5回に1回、炎がはじけて周りに攻撃の${n}倍`], ['luck', '福耳', .004, n => `希少な装備の見込み +${n}%`], ['gauge', '共鳴', .2, n => `奥義が${n}%早くたまる`],
].map(mark);
