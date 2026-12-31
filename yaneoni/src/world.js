// ステージ。すべて箱（軸にそった直方体）でできている。描画・当たり判定・CPUの道さがしが同じデータを使う。
export const HALF = 32, RAD = 0.35, TALL = 1.7, LOW = 0.9;
export const boxes = [];
const box = (k, x0, y0, z0, x1, y1, z1, o = {}) => { const b = { k, x0, y0, z0, x1, y1, z1, ...o }; boxes.push(b); return b; };
const at = (k, x, y, z, w, h, d, o) => box(k, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, o);
export const env = { grav: 20, slow: [], ice: [] }; // 重さ、水(おそい)、氷(すべる)の範囲 [x0,z0,x1,z1]
const G = [-22.5, -7.5, 7.5, 22.5];

// 家: 高さは3の倍数。3mまでは飛びついて登れる
const PLAN = [
  [[3, 10, 10], [6, 10, 10], [6, 10, 10], [3, 10, 10]],
  [[6, 10, 10], [9, 10, 9], [3, 10, 10], [6, 10, 11]],
  [[3, 9, 11], null, [9, 9, 10], [3, 10, 10]],
  [[6, 11, 10], [3, 10, 10], [6, 10, 10], [9, 10, 10]],
];
export const TINTS = ['#fff3dc', '#ffd9b8', '#f7e2a4', '#d9ecdf', '#ffd2c9', '#dfe6f5'];
export const ROOFS = ['#e0573e', '#2f8f9d', '#e98a2e', '#3f6fb5', '#b9466a'];
const hut = (x, y, z, w = 4, d = 4, n = 0) => at('house', x, y, z, w, 3, d, { tint: TINTS[n % 6], roof: ROOFS[(n + 2) % 5] });
const chimney = (x, y, z) => at('stone', x, y, z, 1.1, 1.8, 1.1);
const crate = (x, y, z, s = 1.5) => at('crate', x, y, z, s, s, s);
const low = (x, y, z, w, d) => at('stone', x, y, z, w, 1, d);
const pad = (x, y, z) => at('pad', x, y, z, 2.4, 0.4, 2.4, { bounce: 14.5 });
const plank = (x, y, z, w, d) => at('wood', x, y - 0.2, z, w, 0.2, d);
const gate = (x, y, z, len, alongX) => { // 下をすべって抜ける門
  const [w, d] = alongX ? [len, 0.5] : [0.5, len]; at('wood', x, y + 1.15, z, w, 1.5, d);
  for (const s of [-1, 1]) at('wood', x + (alongX ? s * (len / 2 - 0.2) : 0), y, z + (alongX ? 0 : s * (len / 2 - 0.2)), 0.4, 1.15, 0.4);
};
const stairs = (x, z, dx, dz, n = 8, y = 0, w = 1.8) => { for (let i = 0; i < n; i++) at('stone', x + dx * i * 0.55, y, z + dz * i * 0.55, dx ? 0.56 : w, (i + 1) * 0.375, dz ? 0.56 : w); };

const tower = (x, z, h, s = 3.6) => { // まわりの足場で登れる塔。足場は角をこえて次の足場の下まで続く
  at('tower', x, 0, z, s, h, s); const D = [[-1, 0], [0, 1], [1, 0], [0, -1]], d = s / 2 + 0.85;
  for (let i = 0, y = 2.8; y < h - 1; i++, y += 2.8) { const [ox, oz] = D[i % 4], [nx, nz] = D[(i + 1) % 4], l = s + 1.7; at('wood', x + ox * d + nx * 0.85, y - 0.3, z + oz * d + nz * 0.85, ox ? 1.7 : l, 0.3, oz ? 1.7 : l); }
};
const cargo = (x, y, z, n, turn) => at('crate', x, y, z, turn ? 2.8 : 6, 3, turn ? 6 : 2.8, { tint: ['#ff9d7a', '#7fd0d8', '#ffe08a', '#b7c4ff', '#c9e59a'][n % 5] });

function castle() {
PLAN.forEach((row, j) => row.forEach((p, i) => { if (p) at('house', G[i], 0, G[j], p[1], p[0], p[2], { tint: TINTS[(i * 2 + j * 5) % 6], roof: ROOFS[(i * 3 + j * 2) % 5] }); }));

// 屋根の上
hut(-9.5, 6, -24.5, 4, 4, 1); chimney(-4.2, 6, -19.6); hut(9.6, 6, -24, 4, 4.5, 3); low(6, 6, -19.4, 5, 0.6);
hut(-24.5, 6, -9, 4, 5, 4); chimney(-19.2, 6, -4.5); hut(24.8, 6, -7, 4, 4, 0); gate(19.5, 6, -9, 4, true);
low(-7.5, 9, -7.5, 5, 0.6); chimney(-10.5, 9, -4.6); gate(7.5, 3, -7.5, 9.5, false); chimney(10.5, 3, -4.2);
low(-22.5, 3, -22.5, 0.6, 6); chimney(-25.6, 3, -19.2); crate(22.5, 3, -22.5, 1.5); chimney(25.6, 3, -25);
gate(-22.5, 3, 7.5, 8.6, true); chimney(-19.6, 3, 11.4); low(7.5, 9, 7.5, 0.6, 5); chimney(10.4, 9, 10.8);
hut(23.5, 3, 8, 4.5, 4, 5); low(19.4, 3, 5, 0.6, 4); hut(-24, 6, 23.5, 4, 4, 2); low(-19.6, 6, 21, 0.6, 5);
gate(-7.5, 3, 22.5, 9.6, false); crate(-10.6, 3, 25.6, 1.5); hut(7, 6, 24.5, 4, 4, 1); chimney(11, 6, 19); hut(24, 9, 24, 4, 4, 3); chimney(19.4, 9, 19.4);
// 屋根どうしをつなぐ板
plank(0, 6, -20.5, 5.4, 1.3); plank(15, 6.0, -9, 0, 0); plank(-22, 6, 0, 1.3, 0); plank(15, 3, 5, 6.4, 1.3); plank(-15, 3, 20.5, 0, 0); plank(0, 3, 24, 5.4, 1.3); plank(-15, 6, -5.5, 5.4, 1.3); plank(7.5, 9, 15, 1.3, 0); plank(22.5, 3, 15, 1.3, 0);
plank(7, 6, 15, 1.3, 5.4); plank(-22, 3, 15, 1.3, 5.4); plank(24.5, 3, 0, 1.3, 5.4);
at('wood', 16.4, 5.7, 21, 1.8, 0.3, 4); // 9mの家への足場
// 通り
stairs(-29.2, -24.3, 0, 1); stairs(29.2, -20, 0, -1); stairs(29, 5, 0, 1); stairs(-9, 29.2, 1, 0); stairs(-28.4, 9, 0, -1); stairs(4, -14, 1, 0);
for (const [x, z] of [[-15, -24], [15, -21], [-15, -9], [15, -8], [-29.2, -7], [29.4, -5], [-15, 24], [15, 24], [1, 12.5], [28.9, 21], [-29.4, 22], [9, 29.2]]) pad(x, 0, z);
pad(-6, 6, -20); pad(10.5, 6, 20.8); pad(20.2, 6, -4); pad(-19, 6, 26);
for (const [x, z] of [[-1, -10], [1.2, -24], [16.6, -14.8], [-16.2, -15.6], [14, 13.8], [-13.6, 15.8], [1, 20], [16, 1], [-24, 1.2], [29, 14]]) crate(x, 0, z);
for (const [x, z, ax] of [[0, -16, true], [15, 0, false], [-15, -5, true], [0, 27.6, false]]) gate(x, 0, z, 4.6, ax);
// 広場: 時計塔と、壁走り用の看板
tower(-7.5, 8, 14);
at('sign', -11.5, 2.4, 1.2, 9, 4, 0.35, { tint: '#e0573e' }); at('sign', -1.2, 2.4, 1.2, 7, 4, 0.35, { tint: '#2f8f9d' });
at('sign', -13.4, 2.4, 12, 0.35, 4, 7, { tint: '#e98a2e' });
for (const [x, z] of [[-15.7, 1.2], [-7.3, 1.2], [-4.4, 1.2], [2, 1.2], [-13.4, 8.8], [-13.4, 15.2]]) at('wood', x, 0, z, 0.35, 2.4, 0.35);
low(-2.5, 0, 14.6, 5, 0.6); low(-1.5, 0, 6.5, 0.6, 4);
}
function harbor() {
  env.slow.push([-HALF, 2, HALF, HALF]);
  const w = (x, z, W, h, d, n) => at('house', x, 0, z, W, h, d, { tint: TINTS[n % 6], roof: ROOFS[(n * 2 + 1) % 5] });
  w(-23, -22, 13, 6, 11, 0); w(-6.5, -23, 11, 3, 10, 2); w(9, -22, 11, 6, 11, 4); w(24.5, -22.5, 10, 3, 10, 1); hut(-26, 6, -23, 4, 5, 3); chimney(-18.5, 6, -25); hut(11, 6, -24, 5, 4, 5); chimney(5.4, 6, -18.6); low(-6.5, 3, -21, 5, 0.6); chimney(27, 3, -25.6); gate(24, 3, -20, 8, true); pad(14, 0, -13); pad(-15, 0, -13.5);
  cargo(-25, 0, -8, 0); cargo(-21.8, 3, -8.4, 1); cargo(-15, 0, -6, 2, 1); cargo(-8, 0, -9, 3); cargo(-7, 0, -4, 4); cargo(-7.4, 3, -8.8, 0, 0); cargo(3, 0, -7, 1, 1); cargo(10, 0, -5, 2); cargo(18, 0, -8, 3); cargo(18, 0, -4.6, 0); cargo(18, 3, -6.4, 4); cargo(28, 0, -8, 1, 1);
  plank(-16.5, 6, -14, 0, 0); plank(1.5, 3, -23, 5.4, 1.3); plank(17, 3, -19, 5.4, 1.3); plank(-14.2, 6.0, -20, 5, 1.3); crate(-1.5, 0, -14.5); crate(17.3, 0, -14.8); crate(-29.8, 0, -13.5);
  // 桟橋と船
  for (const x of [-18, 0, 18]) at('wood', x, 0, 14, 3, 0.45, 25); at('wood', 0, 0, 28, 44, 0.45, 3); at('wood', 0, 0, 0.6, 60, 0.45, 3);
  for (const [x, n] of [[-9, 0], [9, 1]]) { // 船: 甲板、船室、帆柱と見張り台
    at('wood', x, 0, 15, 8, 2.4, 18, { tint: n ? '#9fd0c8' : '#ffb59a' }); at('house', x, 2.4, 20.8, 6, 3, 4.5, { tint: TINTS[n], roof: ROOFS[n ? 0 : 1] }); at('wood', x, 2.4, 14, 0.8, 9.4, 0.8); at('wood', x, 5, 14, 7, 0.3, 1.5); at('wood', x, 8, 14, 3.4, 0.3, 3.4); crate(x + 2.4, 2.4, 9, 1.4); pad(x - 1.6, 2.4, 10);
    at('sign', x, 5.6, 17, 5.4, 3.4, 0.3, { tint: n ? '#3f6fb5' : '#e0573e' });
  }
  at('wood', -26.5, 0, 14, 4, 1.2, 9, { tint: '#ffe08a' }); at('wood', 27, 0, 12, 4, 1.2, 9, { tint: '#b7c4ff' }); at('wood', 27, 0, 22, 4, 1.2, 5); crate(-26.5, 1.2, 16);
  tower(-27, 27.4, 11.2, 4); pad(20.5, 0.45, 28); pad(0, 0.45, 25);
  at('stone', 24, 0, -13.2, 2.6, 9, 2.6); at('wood', 24, 2.7, -11, 2.6, 0.3, 1.8); at('wood', 21.8, 5.7, -13.2, 1.8, 0.3, 2.6); at('wood', 6, 8.8, -13.2, 39, 0.3, 1.5); at('wood', -12.6, 0, -13.2, 0.7, 8.8, 0.7); // 荷上げの腕木は、町を横切る高い道
}
function snow() {
  env.ice.push([-15, -15, 15, 15]); const S = '#eef6ff', w = (x, z, W, h, d, n) => at('house', x, 0, z, W, h, d, { tint: TINTS[n % 6], roof: '#f4f9ff' });
  at('stone', 0, 0, 0, 16, 3, 16, { tint: S }); at('house', 0, 3, 0, 10.5, 3, 10.5, { tint: '#dfe6f5', roof: '#f4f9ff' }); at('house', 0, 6, 0, 5.5, 3, 5.5, { tint: '#ffd2c9', roof: '#f4f9ff' }); at('wood', 0, 9, 0, 0.5, 5, 0.5);
  for (const s of [-1, 1]) { chimney(s * 4, 6, s * 4); low(s * 6.6, 3, -s * 3, 0.6, 5); pad(s * 6.4, 3, s * 6.2); pad(s * 12, 0, -s * 12); gate(s * 11.4, 0, s * 4, 6, true); }
  stairs(-3.8, -9.2, 1, 0, 8, 0, 2); stairs(3.8, 9.2, -1, 0, 8, 0, 2);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { at('stone', x * 25, 0, z * 25, 7, 6, 7, { tint: S }); at('stone', x * 12.7, 0, z * 25, 13.8, 3, 3.2, { tint: S }); at('stone', x * 25, 0, z * 14.1, 3.2, 3, 11, { tint: S }); low(x * 25, 6, z * 23, 3, 0.6); crate(x * 9, 3, z * 25, 1.3); }
  w(-24, 0, 8, 3, 9, 4); w(24, 0, 8, 3, 9, 2); hut(-25, 3, 1, 4, 4, 1); hut(25, 3, -1, 4, 4, 3); w(1, -25, 6, 6, 6, 0); w(-1, 25, 6, 6, 6, 5); plank(-17.8, 3, 0, 4.4, 1.3); plank(17.8, 3, 0, 4.4, 1.3); at('stone', -13.6, 0, 0, 4, 3, 2, { tint: S }); at('stone', 13.6, 0, 0, 4, 3, 2, { tint: S });
  pad(-18.5, 0, 9); pad(18.5, 0, -9); pad(-8, 0, 20); pad(8, 0, -20); pad(29.5, 0, 6); pad(-29.5, 0, -6);
  for (const [x, z] of [[-18, 18], [18, -18], [-19, -13], [19, 13], [-12, -19.6], [12, 19.6], [-29.5, 9], [29.5, -9], [6, -29.6], [-6, 29.6], [-13, 11], [13, -10]]) at('tree', x, 0, z, 0.9, 4.6, 0.9, { solid: 1 });
  for (const [x, z] of [[-17.4, -6], [17.4, 6], [4, 18.6], [-4, -18.6], [-29.4, 18], [29.4, -18]]) at('crate', x, 0, z, 1.5, 1.5, 1.5, { tint: '#e4f1ff' });
}
function ruins() {
  env.grav = 13; const C = ['#8fb7c9', '#a99ad6', '#7fc7b4'], slab = (x, y, z, w, d, n) => at('stone', x, y - 0.6, z, w, 0.6, d, { tint: C[n % 3] });
  at('stone', 0, 0, 0, 13, 3, 13, { tint: C[0] }); at('stone', 0, 3, 0, 9, 3, 9, { tint: C[1] }); at('stone', 0, 6, 0, 5, 3, 5, { tint: C[2] }); pad(0, 9, 0); for (const s of [-1, 1]) { at('tower', s * 5.4, 3, s * 5.4, 1, 6, 1); at('tower', s * 5.4, 3, -s * 5.4, 1, 4, 1); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; slab(Math.round(Math.cos(a) * 14), [4, 7, 5.5, 9][i % 4], Math.round(Math.sin(a) * 14), 5, 5, i); }
  for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * Math.PI * 2; slab(Math.round(Math.cos(a) * 25), [3, 6, 4.5, 8, 6][i % 5], Math.round(Math.sin(a) * 25), i % 3 ? 5 : 7, i % 2 ? 5 : 7, i + 1); }
  for (const [x, z, h] of [[-28, 26, 3], [28, -26, 3], [-19, 0, 3], [19, 1, 3], [0, 20, 6], [1, -20, 6]]) at('tower', x, 0, z, 2.6, h, 2.6);
  tower(-27, -27, 8.4, 2.6); tower(27, 27, 8.4, 2.6);
  for (const [x, z, w, d] of [[-9, -10, 5, 0.6], [10, 9, 5, 0.6], [-10, 11, 0.6, 5], [10, -11, 0.6, 5], [-22, 14, 6, 0.6], [22, -14, 6, 0.6]]) low(x, 0, z, w, d);
  gate(-9.5, 0, 0, 5, false); gate(9.5, 0, 0, 5, false); gate(-16, 0, -20, 6, true); gate(16, 0, 20, 6, true);
  for (const [x, z] of [[-14, 5], [14, -5], [5, 14.5], [-5, -14.5], [-23, -8], [23, 8], [-8, 24], [8, -24], [27, -14], [-27, 14]]) pad(x, 0, z);
}
export const STAGES = [
  { name: '城下町', tip: '屋根から屋根へ', build: castle, oni: [-3, 0, 10.5] }, { name: '夕焼けの港', tip: '水の中は走るのがおそい', build: harbor, oni: [-1.5, 0, -11] },
  { name: '雪のとりで', tip: '氷の上はすべる', build: snow, oni: [0, 0, 12.5] }, { name: '月夜の遺跡', tip: '体が軽くて、高く飛べる', build: ruins, oni: [0, 0, 9] },
];

// --- 当たり判定（4mのマス目で近くの箱だけ調べる）
const CELL = 4, N = 18, grid = Array.from({ length: N * N }, () => []), gi = v => Math.max(0, Math.min(N - 1, Math.floor((v + 36) / CELL)));
export let stage = -1, oniSpawn = [0, 0, 0]; export const COUNT = STAGES.length;
// st: ステージ番号。+COUNT で左右が逆の町になる
export function setStage(st) {
  if (st === stage) return false; stage = st; boxes.length = 0; Object.assign(env, { grav: 20, slow: [], ice: [] }); const T = STAGES[st % COUNT]; T.build();
  for (let i = boxes.length; i--;) if (boxes[i].x1 - boxes[i].x0 < 0.01 || boxes[i].z1 - boxes[i].z0 < 0.01) boxes.splice(i, 1);
  for (const s of [-1, 1]) { at('wall', s * (HALF + 1), 0, 0, 2, 15, HALF * 2 + 4, { solid: 1 }); at('wall', 0, 0, s * (HALF + 1), HALF * 2, 15, 2, { solid: 1 }); } // 囲む城壁
  oniSpawn = [...T.oni]; if (st >= COUNT) { oniSpawn[0] *= -1; for (const b of boxes) [b.x0, b.x1] = [-b.x1, -b.x0]; for (const L of [env.slow, env.ice]) for (const r of L) [r[0], r[2]] = [-r[2], -r[0]]; }
  for (const g of grid) g.length = 0; for (const b of boxes) for (let i = gi(b.x0); i <= gi(b.x1); i++) for (let j = gi(b.z0); j <= gi(b.z1); j++) grid[j * N + i].push(b);
  return true;
}
const inside = (L, p) => p.y < 0.1 && L.some(r => p.x > r[0] && p.x < r[2] && p.z > r[1] && p.z < r[3]); export const inWater = p => inside(env.slow, p), onIce = p => inside(env.ice, p);
// 足元(x,y,z)に立つ、半径r・高さhの体に重なる箱
export function hit(x, y, z, h = TALL, r = RAD) {
  for (let i = gi(x - r); i <= gi(x + r); i++) for (let j = gi(z - r); j <= gi(z + r); j++) for (const b of grid[j * N + i])
    if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + h > b.y0 && y < b.y1) return b;
  return null;
}
// (x,z)にある上面のうち、lo〜hi で一番高いもの
export function topAt(x, z, lo, hi) {
  let best = lo <= 0 && hi >= 0 ? { y1: 0 } : null;
  for (const b of grid[gi(z) * N + gi(x)]) if (!b.solid && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 >= lo && b.y1 <= hi && (!best || b.y1 > best.y1)) best = b;
  return best;
}
export function clear(ax, ay, az, bx, by, bz) { // 2点の間に壁がないか
  const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / 0.3) || 1;
  for (let i = 1; i < n; i++) { const t = i / n; if (hit(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, 0.05, 0.03)) return false; }
  return true;
}
setStage(0);
