// CPU。町の上面を1mごとの点にして、歩く・登る・飛ぶでつなぎ、その道をたどる。体の動きは人と同じ phys.js。
import { hit, topAt, boxes, HALF, stage, oniSpawn, inWater, clear, env } from './world.js?v=2';
export let nodes = [], byCell = new Map(), spawns = []; let fwd = [], rev = [], built = -1; const cache = new Map(), key = (x, z) => x * 100 + z;
const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export function buildNav() {
  if (built === stage) return; built = stage; const old = cache.get(stage); if (old) { [nodes, byCell, fwd, rev, spawns] = old; return; }
  nodes = []; byCell = new Map(); fwd = []; rev = []; const UP = 35.3 / env.grav + 1.55; const wet = n => inWater(n) ? 1.6 : 1;
  for (let x = -HALF + 1; x < HALF; x++) for (let z = -HALF + 1; z < HALF; z++) {
    const ys = new Set([0]); for (const b of boxes) if (!b.solid && x > b.x0 + 0.1 && x < b.x1 - 0.1 && z > b.z0 + 0.1 && z < b.z1 - 0.1) ys.add(b.y1);
    const L = []; for (const y of ys) if (!hit(x, y + 0.02, z, 1.7, 0.36)) { const i = nodes.length; nodes.push({ i, x, y, z, pad: !!topAt(x, z, y - 0.01, y + 0.01)?.bounce }); L.push(i); fwd.push([]); rev.push([]); }
    byCell.set(key(x, z), L);
  }
  const link = (a, b, c, how) => { c *= wet(b); fwd[a.i].push([b.i, c, how]); rev[b.i].push([a.i, c, how]); };
  const free = (a, x1, z1, y, h, r = 0.3) => { const n = Math.ceil(Math.hypot(x1 - a.x, z1 - a.z) * 3); for (let k = 0; k <= n; k++) if (hit(a.x + (x1 - a.x) * k / n, y, a.z + (z1 - a.z) * k / n, h, r)) return false; return true; };
  for (const a of nodes) for (const [dx, dz] of dirs) {
    const diag = dx && dz, d = diag ? 1.41 : 1; let flat = false;
    for (const j of byCell.get(key(a.x + dx, a.z + dz)) || []) {
      const b = nodes[j], up = b.y - a.y; if (Math.abs(up) <= 0.5) flat = true;
      if (a.pad) continue;
      if (Math.abs(up) <= 0.5) { if (free(a, b.x, b.z, Math.max(a.y, b.y) + 0.05, 1.6)) link(a, b, d, 'walk'); }
      else if (up < 0) { if (free(a, b.x, b.z, a.y + 0.05, 1.6)) link(a, b, d + 0.5, 'walk'); }
      else if (!diag && up <= UP && !hit(a.x, a.y + 0.05, a.z, up + 1.4, 0.3)) link(a, b, d + 1.5 + up * 1.4, 'jump');
    }
    if (a.pad) { // 大きくはねて、近くの高い所へ
      for (let n = 1; n <= 4; n++) for (const j of byCell.get(key(a.x + dx * n, a.z + dz * n)) || []) { const b = nodes[j], up = b.y - a.y; if (up <= 6 && !b.pad && !hit(a.x, a.y + 0.05, a.z, Math.max(1.7, up + 1.4), 0.3) && (up > 0.5 || free(a, b.x, b.z, a.y + 0.5, 1.2))) link(a, b, 4 + n * d, 'walk'); }
      continue;
    }
    if (!flat) for (let n = 2; n <= (diag ? 4 : 6); n++) for (const j of byCell.get(key(a.x + dx * n, a.z + dz * n)) || []) { // すき間を飛ぶ
      const b = nodes[j], up = b.y - a.y, len = n * d; if (up > (len > 5.2 ? 0.4 : len < 3.4 ? UP - 0.2 : UP - 0.7) || up < -7 || b.pad) continue;
      if (free(a, a.x + dx * (n - 1), a.z + dz * (n - 1), Math.max(a.y, b.y) + 0.3 + Math.min(1, len / 5), 1.6)) link(a, b, len + 1.5 + Math.max(0, up), 'jump');
    }
  }
  // 逃げる側の出発点: 鬼から遠く、たがいに離れた、足場の広い所
  const o = nearest(...oniSpawn), F = field([o]), wide = n => dirs.every(([x, z]) => (byCell.get(key(n.x + x, n.z + z)) || []).some(j => Math.abs(nodes[j].y - n.y) < 0.1)); let L = nodes.filter(n => F[n.i] < 1e8 && !n.pad && n.y < 7 && !inWater(n) && Math.hypot(n.x - oniSpawn[0], n.z - oniSpawn[2]) > 14 && wide(n)); spawns = [];
  while (spawns.length < 12 && L.length) { let b = L[0], s = -1; for (const n of L) { const d = Math.min(...spawns.map(q => Math.hypot(n.x - q[0], n.z - q[2])), 60 - Math.abs(n.y - 4)); if (d > s) { s = d; b = n; } } spawns.push([b.x, b.y, b.z]); L = L.filter(n => n !== b); }
  cache.set(stage, [nodes, byCell, fwd, rev, spawns]);
}
// 出発点(複数可)からの距離。back=true なら「そこへ行くまで」の距離
export function field(starts, back = false, max = 1e9) {
  const D = new Float32Array(nodes.length).fill(1e9), adj = back ? rev : fwd, Q = []; for (const s of starts) if (s >= 0) { D[s] = 0; (Q[0] ||= []).push(s); }
  for (let q = 0; q < Q.length && q / 2 < max; q++) for (const i of Q[q] || []) { if (D[i] < q / 2 - 0.5) continue; for (const [j, c] of adj[i]) { const v = D[i] + c; if (v < D[j] - 1e-4) { D[j] = v; (Q[Math.max(q, Math.floor(v * 2))] ||= []).push(j); } } }
  return D;
}
export function nearest(x, y, z) {
  let best = -1, bd = 1e9; const cx = Math.round(x), cz = Math.round(z);
  for (let r = 0; r <= 3 && best < 0; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const n of byCell.get(key(cx + i, cz + j)) || []) { const o = nodes[n], dy = y - o.y, d = Math.hypot(o.x - x, o.z - z) + (dy < -0.6 ? 8 - dy * 3 : dy * 0.7); if (d < bd) { bd = d; best = n; } }
  return best;
}
export const makeBot = () => ({ think: Math.random() * 0.4, path: null, goal: -1, stuck: 0, lx: 0, lz: 0, hold: 0 });

// target: 追う相手(体) / threats: 逃げたい相手たち
export function drive(B, p, { target, threats = [], mates = [] }, dt, rnd = Math.random) {
  buildNav(); const out = { mx: 0, mz: 0, yaw: p.yaw, jump: false, slide: false };
  B.think -= dt; B.hold -= dt; B.lost = (B.lost || 0) + dt;
  B.stuck = Math.hypot(p.x - B.lx, p.z - B.lz) < 0.5 ? B.stuck + dt : 0; if (!B.stuck) { B.lx = p.x; B.lz = p.z; }
  if (B.stuck > 1.3 || B.lost > 2.5) { B.goal = -1; B.path = null; B.think = 0; B.stuck = 0; B.lost = 0; B.jam = 0.5; B.side = rnd() * 6.3; }
  if (B.jam > 0) { B.jam -= dt; out.yaw = B.side; out.mz = 1; out.jump = B.jam < 0.3; return out; }
  if (target && p.ground && Math.hypot(p.x - target.x, p.z - target.z) < 4 && Math.abs(p.y - target.y) < 0.6 && clear(p.x, p.y + 0.8, p.z, target.x, target.y + 0.8, target.z)) { B.path = null; B.lost = 0; out.yaw = Math.atan2(p.x - target.x, p.z - target.z); out.mz = 1; return out; } // 目の前ならまっすぐ
  if (B.think <= 0 && (p.ground || !B.path)) {
    B.think = target ? 0.35 : 0.6; const me = nearest(p.x, p.y, p.z); let D = null;
    if (target) { const g = nearest(target.x, target.y, target.z); if (g >= 0) D = field([g], true); }
    else {
      const T = threats.length ? field(threats.map(t => nearest(t.x, t.y, t.z)), false, 60) : null, near = T ? T[me] : 1e9;
      if (B.goal < 0 || me === B.goal || near < 14 && rnd() < 0.6 || !T && rnd() < 0.1) {
        const M = field([me], false, 34); let bs = -1e9; B.goal = me;
        for (let k = 0; k < 90; k++) { const i = Math.floor(rnd() * nodes.length); if (M[i] > 32 || nodes[i].pad) continue; const s = T ? Math.min(60, T[i]) - M[i] * 0.55 + nodes[i].y * 0.7 - mates.reduce((v, m) => v + Math.max(0, 9 - Math.hypot(m.x - nodes[i].x, m.z - nodes[i].z)), 0) * 0.6 : rnd() * 9 + nodes[i].y; if (s > bs && (!T || T[i] > M[i] * 0.9)) { bs = s; B.goal = i; } }
      }
      if (T && near > 22 && me !== B.goal && rnd() < 0.15) { B.path = null; return out; }
      if (me !== B.goal) D = field([B.goal], true);
    }
    B.path = null;
    if (D && D[me] < 1e8) { const L = []; let i = me; for (let k = 0; k < 14 && D[i] > 0; k++) { let b = null, bd = 1e9; for (const e of fwd[i]) if (D[e[0]] + e[1] < bd) { bd = D[e[0]] + e[1]; b = e; } if (!b) break; L.push({ ...nodes[b[0]], from: nodes[i], how: b[2] }); i = b[0]; } B.path = L; B.lost = 0; }
  }
  const L = B.path;
  if (L) while (L.length && Math.hypot(L[0].x - p.x, L[0].z - p.z) < 0.55 && Math.abs(L[0].y - p.y) < 1.1 && (p.ground || L[0].pad)) { L.shift(); B.lost = 0; }
  const n = L && L[0];
  if (!n) { if (target) { out.yaw = Math.atan2(p.x - target.x, p.z - target.z); out.mz = Math.hypot(p.x - target.x, p.z - target.z) > 0.4 ? 1 : 0; } return out; }
  const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz); out.yaw = Math.atan2(-dx, -dz); out.mz = 1;
  if (n.how === 'jump') {
    const a = n.from, run = Math.hypot(n.x - a.x, n.z - a.z), off = ((p.x - a.x) * (n.x - a.x) + (p.z - a.z) * (n.z - a.z)) / run;
    if (p.ground && (run < 1.5 || off > 0.05)) B.hold = 0.25; // ふちまで来たら飛ぶ
  }
  if (!p.ground && !p.climb && d < 1.2 && n.y <= p.y + 0.3) out.mz = Math.max(0, Math.min(1, (d - 0.1) * 0.9)) - (Math.hypot(p.vx, p.vz) > d * 6 ? 0.8 : 0); // 行きすぎない
  out.jump = B.hold > 0; return out;
}

// ---- 鬼どうしの作戦。onis: [{id,x,y,z,bot,prey}] / runs: [{id,x,y,z,vx,vz}] → 鬼のCPUごとの { prey, goal, how }
// 1人に1体ずつ割り当て、逃げる人の方が少なければ、残りは逃げ道へ先回りする（はさみうち）
export function plan(onis, runs) {
  buildNav(); const out = new Map(); if (!runs.length) return out; const at = o => nearest(o.x, o.y, o.z), F = new Map(onis.map(o => [o.id, field([at(o)])])), rn = runs.map(at), taken = new Map(), pairs = [];
  for (const o of onis) runs.forEach((r, i) => pairs.push([Math.min(500, F.get(o.id)[rn[i]] ?? 500) - (o.prey === r.id ? 7 : 0) - (o.bot ? 0 : 3), o, r, i])); pairs.sort((a, b) => a[0] - b[0]); const busy = new Set();
  for (const [, o, r] of pairs) if (!busy.has(o.id) && !taken.has(r.id)) { busy.add(o.id); taken.set(r.id, o); out.set(o.id, { prey: r.id, goal: lead(o, r), how: 'chase' }); }
  const spots = [];
  for (const o of onis) if (!busy.has(o.id)) {
    let best = null; for (const p of pairs) if (p[1] === o && (!best || p[0] + spots.filter(s => s.prey === p[2].id).length * 12 < best[0])) best = [p[0] + spots.filter(s => s.prey === p[2].id).length * 12, p[2], p[3]];
    const [, r, i] = best, boss = taken.get(r.id), M = F.get(o.id), C = F.get(boss.id), R = field([rn[i]], false, 18); let bs = -1e9, g = null;
    for (const n of nodes) { const d = R[n.i]; if (d < 4 || d > 15 || n.pad || M[n.i] > 1e8) continue; const s = Math.min(40, C[n.i]) - Math.abs(d - 7) * 1.2 - Math.max(0, M[n.i] - d) * 0.9 - spots.reduce((v, q) => v + Math.max(0, 8 - Math.hypot(q.x - n.x, q.z - n.z)) * 1.5, 0); if (s > bs) { bs = s; g = n; } }
    const near = Math.hypot(o.x - r.x, o.y - r.y, o.z - r.z) < 6; if (g) spots.push({ x: g.x, z: g.z, prey: r.id }); out.set(o.id, { prey: r.id, goal: near || !g ? lead(o, r) : { x: g.x, y: g.y, z: g.z }, how: near || !g ? 'chase' : 'flank' });
  }
  return out;
}
function lead(o, r) { // 走っていく先を読む
  const d = Math.hypot(o.x - r.x, o.z - r.z), k = Math.min(1.1, d / 11), i = nearest(r.x + (r.vx || 0) * k, r.y, r.z + (r.vz || 0) * k), n = nodes[i]; return d > 5 && n && Math.abs(n.y - r.y) < 1.5 ? { x: n.x, y: n.y, z: n.z } : null;
}
