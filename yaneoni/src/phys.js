// 体の動き。1/60秒ずつ進める。入力 i: { mx, mz: 左右・前後(-1〜1), yaw: 向き, jump, slide: 押しているか }
import { hit, topAt, env, inWater, onIce, RAD, TALL, LOW, HALF } from './world.js?v=3';
export const DT = 1 / 60, JUMP = 8.4, REACH = 2.1, STEP = 0.5, SPEED = 8.4;

export const body = (x = 0, y = 0, z = 0) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, ground: false, coyote: 0, buf: 0, held: false, slideHeld: false, slide: 0, h: TALL, wall: null, wallT: 1.15, lastWall: null, climb: null, lock: 0, ev: [], dash: null, hook: null, hide: 0, guard: 0, slow: 0, lunge: 0 });
const LIM = HALF - RAD - 0.02;

export function step(p, i, speed = SPEED, dt = DT) {
  p.ev.length = 0; p.yaw = i.yaw; for (const k of ['hide', 'guard', 'slow', 'lunge']) if (p[k] > 0) p[k] -= dt;
  if (p.slow > 0) speed *= 0.55; if (inWater(p)) speed *= 0.62;
  if (i.jump && !p.held) p.buf = 0.14; p.held = i.jump; p.buf -= dt; p.coyote -= dt; p.lock -= dt;
  if (p.climb) return climbing(p, dt);
  if (p.hook && hooked(p, dt)) return; if (p.dash && dashing(p, dt)) return;
  const s = Math.sin(i.yaw), c = Math.cos(i.yaw), len = Math.hypot(i.mx, i.mz), q = len > 1 ? 1 / len : 1; // yaw=0 は -z 向き
  const wx = (i.mx * c - i.mz * s) * q, wz = (-i.mx * s - i.mz * c) * q;

  // すべる・しゃがむ
  const sp = Math.hypot(p.vx, p.vz);
  if (i.slide && !p.slideHeld && p.ground && sp > 4 && p.slide <= 0) { p.slide = 0.85; const k = Math.min(speed * 1.4, sp * 1.35) / sp; p.vx *= k; p.vz *= k; p.ev.push('slide'); }
  p.slideHeld = i.slide; p.slide = p.ground || p.slide <= 0 ? p.slide - dt : 0;
  const wantLow = p.slide > 0 || i.slide && p.ground;
  if (wantLow) p.h = LOW; else if (p.h !== TALL && !hit(p.x, p.y + 0.01, p.z, TALL)) p.h = TALL;

  if (p.ground) {
    if (p.slide > 0) { const f = Math.exp(-0.9 * dt); p.vx = p.vx * f + wx * 5 * dt; p.vz = p.vz * f + wz * 5 * dt; }
    else { const v = p.h === LOW ? speed * 0.55 : speed, a = Math.min(1, dt * (onIce(p) ? (len > 0.05 ? 2.4 : 0.9) : len > 0.05 ? 11 : 14)); p.vx += (wx * v - p.vx) * a; p.vz += (wz * v - p.vz) * a; }
  } else if (!p.wall && len > 0.05) {
    const a = 17 * dt; p.vx += wx * a; p.vz += wz * a; const n = Math.hypot(p.vx, p.vz), m = Math.max(speed, Math.min(sp, speed * 1.4)); if (n > m) { p.vx *= m / n; p.vz *= m / n; }
  }

  wallRun(p, wx, wz, len, dt);
  if (p.buf > 0) {
    if (p.wall) {
      p.vx += p.wall.x * 6.5; p.vz += p.wall.z * 6.5; p.vy = 7.9; p.lastWall = p.wall; p.wall = null; p.lock = 0.18; p.buf = 0; p.ev.push('walljump');
    } else if (p.coyote > 0 && (p.h === TALL || !hit(p.x, p.y + 0.01, p.z, TALL))) { p.vy = JUMP; p.ground = false; p.coyote = 0; p.slide = 0; p.buf = 0; p.ev.push('jump'); }
  }
  if (!p.ground && !p.wall) p.vy = Math.max(-32, p.vy - env.grav * dt);
  if (len > 0.3 && ledge(p, wx, wz)) return;
  move(p, dt);
}

// 突進: 短い間、まっすぐ進む
function dashing(p, dt) { const d = p.dash; d.t -= dt; p.vx = d.x; p.vz = d.z; p.vy = Math.max(0, p.vy); if (d.t <= 0) { p.dash = null; p.vx *= 0.6; p.vz *= 0.6; } if (ledge(p, d.x, d.z)) { p.dash = null; return true; } move(p, dt); return true; }
// かぎなわ: かけた所へ引っぱられる
function hooked(p, dt) {
  const h = p.hook, dx = h.x - p.x, dy = h.y - p.y - 0.9, dz = h.z - p.z, d = Math.hypot(dx, dy, dz), ox = p.x, oy = p.y, oz = p.z; h.t -= dt;
  if (d < 1.2 || h.t <= 0) { p.hook = null; p.vy = 6.5; const n = Math.hypot(p.vx, p.vz) || 1, k = Math.min(1, 8 / n); p.vx *= k; p.vz *= k; return false; }
  const v = 21; p.ground = false; p.vx = dx / d * v; p.vy = dy / d * v; p.vz = dz / d * v; if (ledge({ ...p, vy: 0, ev: [], buf: 0 }, dx, dz) && (p.vy = 0, ledge(p, dx, dz))) { p.hook = null; return true; }
  move(p, dt); if (Math.hypot(p.x - ox, p.y - oy, p.z - oz) < 0.08) h.t = 0; return true;
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function wallRun(p, wx, wz, len, dt) {
  if (p.ground) { p.wall = null; p.wallT = 1.15; p.lastWall = null; return; }
  let w = null; const sp = Math.hypot(p.vx, p.vz);
  if (p.wallT > 0 && p.lock <= 0 && len > 0.4 && sp > 4 && p.vy < 6) for (const [x, z] of DIRS) {
    const along = Math.abs(z ? p.vx : p.vz), into = -(p.vx * x + p.vz * z);
    if (along < 4 || wx * p.vx + wz * p.vz < 0 || !p.wall && into < -0.5 || p.lastWall && p.lastWall.x === x && p.lastWall.z === z) continue;
    if (hit(p.x - x * 0.2, p.y + 0.5, p.z - z * 0.2, 0.9) && !hit(p.x, p.y - 0.7, p.z, 0.6)) { w = { x, z }; break; }
  }
  if (w) {
    if (!p.wall) { p.vy = Math.max(p.vy, 2.6); p.ev.push('wall'); }
    p.wall = w; p.wallT -= dt; p.vy = Math.max(-2.5, p.vy - 5.5 * dt); if (w.x) { p.vx = -w.x * 0.5; p.vz = Math.sign(p.vz) * Math.max(Math.abs(p.vz), 7); } else { p.vz = -w.z * 0.5; p.vx = Math.sign(p.vx) * Math.max(Math.abs(p.vx), 7); }
  } else if (p.wall) { p.lastWall = p.wall; p.wall = null; }
}

// ふちに手をかけて登る／低い物を飛び越える（前に進んでいれば自動）
function ledge(p, wx, wz) {
  const n = Math.hypot(wx, wz), ax = Math.abs(wx) > Math.abs(wz) ? Math.sign(wx) : 0, az = ax ? 0 : Math.sign(wz); if (!n || p.h !== TALL) return false;
  const b = hit(p.x + ax * 0.2, p.y + 0.05, p.z + az * 0.2, 1.2); if (!b) return false;
  if (p.ground && (p.vx * ax + p.vz * az) < 1.5 && p.buf <= 0) return false;
  if (!p.ground && p.vy > 5) return false; // 上がりきってから、つかむ
  const px = p.x + ax * (RAD + 0.4), pz = p.z + az * (RAD + 0.4), t = topAt(px, pz, p.y + STEP, p.y + (p.ground ? 1.2 : REACH)); if (!t) return false;
  const y = t.y1 + 0.01, h = hit(px, y, pz, TALL) ? LOW : TALL; if (hit(px, y, pz, h) || hit(p.x, p.y + 0.05, p.z, y - p.y + h * 0.8)) return false;
  p.climb = { t: 0, d: 0.12 + (y - p.y) * 0.13, x0: p.x, y0: p.y, z0: p.z, x1: px, y1: y, z1: pz, h, ax, az, v: Math.max(3, Math.min(8, Math.hypot(p.vx, p.vz))) };
  p.wall = null; p.ev.push('climb'); return true;
}
function climbing(p, dt) {
  const c = p.climb; c.t = Math.min(1, c.t + dt / c.d); const u = Math.min(1, c.t / 0.7), f = Math.max(0, (c.t - 0.45) / 0.55);
  p.y = c.y0 + (c.y1 - c.y0) * (1 - (1 - u) ** 2); p.x = c.x0 + (c.x1 - c.x0) * f; p.z = c.z0 + (c.z1 - c.z0) * f;
  if (c.t >= 1) { p.h = c.h; p.vx = c.ax * c.v; p.vz = c.az * c.v; p.vy = 0; p.ground = true; p.coyote = 0.12; p.climb = null; p.lastWall = null; p.wallT = 1.15; }
}

function slideAxis(p, k, v, d) {
  if (!d) return; const o = p[k]; p[k] = Math.max(-LIM, Math.min(LIM, o + d)); const b = hit(p.x, p.y + 0.02, p.z, p.h); if (!b) return;
  if (p.ground) { const t = b.y1 - p.y; if (t > 0 && t <= STEP && !hit(p.x, b.y1 + 0.02, p.z, p.h)) { p.y = b.y1; return; } }
  p[k] = o; p[v] = 0;
}
function move(p, dt) {
  const was = p.ground, vy = p.vy; slideAxis(p, 'x', 'vx', p.vx * dt); slideAxis(p, 'z', 'vz', p.vz * dt);
  p.ground = false; let y = p.y + p.vy * dt;
  if (p.vy <= 0) {
    const down = was ? Math.min(y, p.y - STEP) : y; let b = null, best = -1; // 下り階段では地面に吸い付く
    for (let s = 0, t = p.y; s < 9 && !b; s++) { t = Math.max(down, t - 0.25); b = hit(p.x, t, p.z, 0.2); if (t === down) s = 9; }
    if (b) { best = b.y1; for (let q; (q = hit(p.x, best + 0.001, p.z, 0.05)) && q.y1 <= p.y + 0.02;) best = q.y1; }
    if (down <= 0 && best < 0) { best = 0; b = null; }
    if (best >= 0 && best <= p.y + 0.02) {
      y = best;
      if (b?.bounce) { p.vy = b.bounce; p.lastWall = null; p.wallT = 1.15; p.slide = 0; p.ev.push('bounce'); }
      else { p.ground = true; p.coyote = 0.12; p.vy = 0; if (!was) { p.land = -vy; p.ev.push('land'); } }
    }
  } else if (hit(p.x, y, p.z, p.h)) { y = p.y; p.vy = 0; }
  p.y = Math.max(0, y);
}
export const pose = p => p.climb ? 4 : p.slide > 0 || p.h === LOW ? 3 : p.wall ? 5 : !p.ground ? 2 : Math.hypot(p.vx, p.vz) > 0.8 ? 1 : 0;
