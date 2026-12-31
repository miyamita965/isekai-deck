// キャラごとの特技と、鬼だけが使える「とびつき」。番号は view.js の CHARS の順。
import { hit, TALL } from './world.js?v=3';
export const SKILLS = [
  { n: 'ダッシュ', d: '前へ一気に突っこむ', cd: 7 }, { n: '大ジャンプ', d: '空中でも高く飛び上がる', cd: 9 }, { n: 'ワープ', d: '8m先へ飛ぶ。うすい壁もぬける', cd: 11 }, { n: 'おたけび', d: '10m以内の相手を2.5秒おそくする', cd: 14 },
  { n: 'かくれみの', d: '4秒すがたと矢印を消す', cd: 15 }, { n: '鉄のたて', d: '3秒タッチされない。鬼なら手が長くなる', cd: 15 }, { n: 'かぎなわ', d: 'ねらった所へ飛んでいく', cd: 8 }, { n: '時もどり', d: '3秒前にいた所へもどる', cd: 11 },
];
export const LUNGE_CD = 4.5, ROAR = 10, HOOK = 24;
const fwd = yaw => [-Math.sin(yaw), -Math.cos(yaw)];
export function aim(p, yaw, pitch) { // 見ている先の、かぎなわがかかる所
  const c = Math.cos(pitch), [fx, fz] = fwd(yaw), y0 = p.y + 1.5; for (let d = 1.5; d < HOOK; d += 0.2) { const x = p.x + fx * c * d, y = y0 + Math.sin(pitch) * d, z = p.z + fz * c * d; if (y < 0) return null; if (hit(x, y, z, 0.05, 0.04)) return d > 3 ? { x: x - fx * c * 0.25, y, z: z - fz * c * 0.25 } : null; } return null;
}
// 使えたら true。past: 少し前の位置 [x,y,z] の列（古い順）
export function cast(k, p, yaw, pitch, past) {
  const [fx, fz] = fwd(yaw); if (k !== 7 && p.climb) return false;
  if (k === 0) { p.dash = { t: 0.32, x: fx * 21, z: fz * 21 }; p.vy = Math.max(p.vy, 1.5); p.wall = null; }
  else if (k === 1) { p.vy = 13.5; p.ground = false; p.coyote = 0; p.wall = null; p.wallT = 1.15; p.lastWall = null; p.buf = 0; }
  else if (k === 2) { let d = 8; for (; d >= 2; d -= 0.4) if (!hit(p.x + fx * d, p.y + 0.05, p.z + fz * d, TALL) && Math.abs(p.x + fx * d) < 31.5 && Math.abs(p.z + fz * d) < 31.5) break; if (d < 2) return false; p.x += fx * d; p.z += fz * d; p.wall = null; }
  else if (k === 4) p.hide = 4; else if (k === 5) p.guard = 3;
  else if (k === 6) { const h = aim(p, yaw, pitch); if (!h) return false; p.hook = { ...h, t: 1.3 }; p.wall = null; p.slide = 0; }
  else if (k === 7) { const b = past?.[0]; if (!b) return false; Object.assign(p, { x: b[0], y: b[1] + 0.02, z: b[2], vx: 0, vy: 0, vz: 0, climb: null, wall: null, h: TALL }); }
  return true;
}
export function lunge(p, yaw) { if (p.climb || p.dash) return false; const [fx, fz] = fwd(yaw); p.dash = { t: 0.24, x: fx * 17, z: fz * 17 }; p.lunge = 0.5; p.vy = Math.max(p.vy, 1.5); p.slide = 0; p.wall = null; return true; }
export const flags = p => (p.hide > 0 ? 1 : 0) | (p.guard > 0 ? 2 : 0) | (p.slow > 0 ? 4 : 0) | (p.lunge > 0 ? 8 : 0) | (p.dash || p.hook ? 16 : 0);
