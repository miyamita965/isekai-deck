// 町。すべて箱（軸にそった直方体）でできている。描画・当たり判定・CPUの道さがしが同じデータを使う。
export const HALF = 32, RAD = 0.35, TALL = 1.7, LOW = 0.9;
export const boxes = [];
const box = (k, x0, y0, z0, x1, y1, z1, o = {}) => { const b = { k, x0, y0, z0, x1, y1, z1, ...o }; boxes.push(b); return b; };
const at = (k, x, y, z, w, h, d, o) => box(k, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, o);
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
PLAN.forEach((row, j) => row.forEach((p, i) => { if (p) at('house', G[i], 0, G[j], p[1], p[0], p[2], { tint: TINTS[(i * 2 + j * 5) % 6], roof: ROOFS[(i * 3 + j * 2) % 5] }); }));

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
for (let i = boxes.length; i--;) if (boxes[i].x1 - boxes[i].x0 < 0.01 || boxes[i].z1 - boxes[i].z0 < 0.01) boxes.splice(i, 1);
plank(7, 6, 15, 1.3, 5.4); plank(-22, 3, 15, 1.3, 5.4); plank(24.5, 3, 0, 1.3, 5.4);
// 通り
stairs(-29.2, -24.3, 0, 1); stairs(29.2, -20, 0, -1); stairs(29, 5, 0, 1); stairs(-9, 29.2, 1, 0); stairs(-28.4, 9, 0, -1); stairs(4, -14, 1, 0);
for (const [x, z] of [[-15, -24], [15, -21], [-15, -9], [15, -8], [-29.2, -7], [29.4, -5], [-15, 24], [15, 24], [1, 12.5], [28.9, 21], [-29.4, 22], [9, 29.2]]) pad(x, 0, z);
pad(-6, 6, -20); pad(10.5, 6, 20.8); pad(20.2, 6, -4); pad(-19, 6, 26);
for (const [x, z] of [[-1, -10], [1.2, -24], [16.6, -14.8], [-16.2, -15.6], [14, 13.8], [-13.6, 15.8], [1, 20], [16, 1], [-24, 1.2], [29, 14]]) crate(x, 0, z);
for (const [x, z, ax] of [[0, -16, true], [15, 0, false], [-15, -5, true], [0, 27.6, false]]) gate(x, 0, z, 4.6, ax);
// 広場: 時計塔と、壁走り用の看板
at('tower', -7.5, 0, 8, 3.6, 14, 3.6);
[[-10.1, 2.8, 8, 1.7, 2.6], [-7.5, 5.6, 10.7, 2.6, 1.7], [-4.9, 8.4, 8, 1.7, 2.6], [-7.5, 11.2, 5.3, 2.6, 1.7]].forEach(([x, y, z, w, d]) => at('wood', x, y - 0.3, z, w, 0.3, d));
at('sign', -11.5, 2.4, 1.2, 9, 4, 0.35, { tint: '#e0573e' }); at('sign', -1.2, 2.4, 1.2, 7, 4, 0.35, { tint: '#2f8f9d' });
at('sign', -13.4, 2.4, 12, 0.35, 4, 7, { tint: '#e98a2e' });
for (const [x, z] of [[-15.7, 1.2], [-7.3, 1.2], [-4.4, 1.2], [2, 1.2], [-13.4, 8.8], [-13.4, 15.2]]) at('wood', x, 0, z, 0.35, 2.4, 0.35);
low(-2.5, 0, 14.6, 5, 0.6); low(-1.5, 0, 6.5, 0.6, 4);
// 町を囲む城壁
for (const s of [-1, 1]) { at('wall', s * (HALF + 1), 0, 0, 2, 15, HALF * 2 + 4, { solid: 1 }); at('wall', 0, 0, s * (HALF + 1), HALF * 2, 15, 2, { solid: 1 }); }

// --- 当たり判定（4mのマス目で近くの箱だけ調べる）
const CELL = 4, N = 18, grid = Array.from({ length: N * N }, () => []), gi = v => Math.max(0, Math.min(N - 1, Math.floor((v + 36) / CELL)));
for (const b of boxes) for (let i = gi(b.x0); i <= gi(b.x1); i++) for (let j = gi(b.z0); j <= gi(b.z1); j++) grid[j * N + i].push(b);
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
export const SPAWN = { oni: [-3, 0, 10.5], run: [[-24, 3, -25], [-2.8, 6, -23], [12, 6, -20], [19, 3, -25], [-18.5, 6, -11], [4, 3, -11], [26, 6, -11], [-25, 3, 4], [20, 3, 11], [-22, 6, 19.5], [-4, 3, 19], [4, 6, 20]] };
