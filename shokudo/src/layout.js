// 店の間取り。床は x,z とも -6〜6、床の上面が y=0。カメラは +x,+z 側の上から見る。
// need は、その物が現れるのに必要な買い物の id。until を買うと消える。box は歩けない範囲 [幅, 奥行]（向きを回した後の値）。

const D = Math.PI / 180;
const p = (n, x, z, o = {}) => ({ n, x, z, y: 0, ry: 0, s: 1, ...o, ry: (o.ry || 0) * D });

export const ROOM = [
  ...[-4, 0, 4].flatMap(x => [-4, 0, 4].map(z => p('floor_kitchen', x, z, { y: -0.5 }))),
  p('floor_kitchen_small', -7, 4, { y: -0.5 }),
  p('pillar_A', -6.2, -6.2, { y: -0.05 }),
  p('wall', -4, -6.2), p('wall', 4, -6.2),
  p('wall', 0, -6.2, { until: 'window' }), p('wall_window_open', 0, -6.2, { need: 'window' }),
  p('wall', -6.2, -4, { ry: 90 }), p('wall_doorway', -6.2, 4, { ry: 90 }),
  p('wall', -6.2, 0, { ry: 90 }),
];

export const TABLES = [
  { x: -0.4, z: 2.4 }, { x: 3.2, z: 2.4, need: 'table2' },
  { x: -0.4, z: 5.1, need: 'table3' }, { x: 3.2, z: 5.1, need: 'table4' },
];

const crate = (n, x, z, o) => p('crate_' + n, x, z, { s: 0.8, ...o });

export const ITEMS = [
  // 厨房
  p('kitchencounter_straight_A', -5, -5, { box: [2, 2] }),
  p('cuttingboard', -5, -4.7, { y: 1, s: 0.9, need: 'board' }), p('food_ingredient_tomato', -5.2, -4.7, { y: 1.15, need: 'board' }),
  p('jar_A_medium', -5.5, -5.5, { y: 1, need: 'jars' }), p('jar_B_medium', -4.8, -5.5, { y: 1, need: 'jars' }),
  p('stove_multi', -3, -5, { box: [2, 2] }), p('pan_A', -3.4, -4.8, { y: 1.2, s: 0.8, ry: 20 }),
  p('pot_B', -2.5, -5.4, { y: 1.2, s: 0.7, need: 'pot' }),
  p('extractorhood', -3, -5.1, { need: 'hood' }),
  p('kitchencounter_sink', -1, -5, { box: [2, 2] }),
  p('stove_single', 1, -5, { need: 'mira', box: [2, 2] }), p('pot_A_stew', 1, -4.9, { y: 1.21, need: 'mira' }),
  p('kitchencounter_straight_B', 3, -5, { need: 'rack', box: [2, 2] }),
  p('dishrack_plates', 3.3, -5.1, { y: 1, need: 'rack' }), p('papertowel', 2.4, -5.3, { y: 1, need: 'rack' }),
  p('kitchencabinet', 3, -5.5, { need: 'cabinet' }), p('kitchencabinet', 5, -5.5, { need: 'cabinet', y: 0.6, s: 0.999 }),
  p('fridge_A_decorated', 5, -5, { need: 'fridge', box: [2, 2] }),
  crate('potatoes', 5, -5, { until: 'fridge', box: [1.6, 1.6] }),
  p('shelf_B_large_decorated', -5, -5.75, { y: 2.2, need: 'shelf' }),
  // 料理を渡す台
  p('kitchentable_A_large', -3, -1.6, { box: [3, 2] }),
  p('kitchentable_A_large', 0, -1.6, { need: 'mira', box: [3, 2] }),
  // 食材置き場
  crate('tomatoes', 5.1, -2.6, { box: [1.6, 1.6] }),
  crate('lettuce', 5.1, -0.9, { need: 'lettuce', box: [1.6, 1.6] }),
  crate('buns', 5.1, -2.6, { need: 'buns', y: 0.66 }),
  crate('cheese', 5.1, -0.9, { need: 'cheese', y: 0.7 }),
  crate('carrots', 5.1, -2.6, { need: 'carrots', y: 1.3 }),
  // 客席
  ...TABLES.flatMap((t, i) => [
    p('table_round_A_small', t.x, t.z, { need: t.need, box: [1.3, 1.3] }),
    p('chair_A', t.x - 1.15, t.z, { need: t.need, ry: 270, box: [0.7, 0.7] }),
    p('chair_A', t.x, t.z - 1.15, { need: t.need, ry: 180, box: [0.7, 0.7] }),
    p(i % 2 ? 'mustard' : 'ketchup', t.x + 0.42, t.z + 0.35, { y: 1, s: 0.6, need: 'sauce', also: t.need }),
  ]),
  // くつろぐ場所と飾り
  p('rug_oval_A', -3.9, 1.1, { need: 'rug', ry: 90 }),
  p('couch_pillows', -5.1, 1.1, { need: 'couch', ry: 90, box: [1.6, 3] }),
  p('lamp_standing', -5.4, -1.2, { need: 'lamp', box: [0.7, 0.7] }),
  p('cactus_medium_A', -5.4, 5.6, { need: 'cactus', box: [0.7, 0.7] }),
  p('cactus_medium_B', 5.5, 0.8, { need: 'cactus2', box: [0.7, 0.7] }),
  p('pictureframe_large_A', -5.93, 0.4, { need: 'frames', y: 2.5, ry: 90 }),
  p('pictureframe_medium', -5.93, 1.8, { need: 'frames', y: 2.6, ry: 90 }),
  p('pictureframe_small_B', -5.93, -1.2, { need: 'frames', y: 2.9, ry: 90 }),
];

// 椅子: 座る位置、向き、近づく位置、皿の位置
export const SEATS = TABLES.flatMap(t => [
  { need: t.need, x: t.x - 1.15, z: t.z, ry: 90 * D, at: [t.x - 1.15, t.z - 0.95], dish: [t.x - 0.32, t.z] },
  { need: t.need, x: t.x, z: t.z - 1.15, ry: 0, at: [t.x + 0.95, t.z - 1.15], dish: [t.x, t.z - 0.32] },
]);

export const PASS = [
  { x: -3.5, z: -1.2 }, { x: -2.1, z: -1.2 },
  { x: -0.7, z: -1.2, need: 'mira' }, { x: 0.8, z: -1.2, need: 'mira' },
];

export const SPOT = {
  doorOut: [-7.4, 4.5], yard: [-7.5, 3.3], doorIn: [-5, 4],
  stove: [-3, -3.4], stew: [1, -3.4], sink: [-1, -3.4],
  waiter: [1.6, 0.1], drop: [1.2, 0.05], storage: [3.9, -1.7], couch: [-3.8, 1.9],
};

export const FOODS = { burger: 'food_burger', stew: 'food_stew', dinner: 'food_dinner' };

export const PROPS = [...new Set([...ROOM, ...ITEMS].map(i => i.n)
  .concat(Object.values(FOODS), 'plate_dirty', 'crate_onions', 'crate_ham', 'pan_B', 'knife', 'mug_full', 'food_ingredient_carrot'))];

const got = (own, id) => !id || own.has(id);
export const shown = (i, own) => got(own, i.need) && got(own, i.also) && !(i.until && own.has(i.until));
