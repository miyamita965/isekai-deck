// 迷宮の進み方。階 → 群れ → 戦利品 → 加護を選ぶ、をくり返す。
import { FOES, BLESS, BOSSES } from './data.js?v=7';
import * as C from './core.js?v=7';
import { createBattle } from './battle.js?v=7';
export const WAVES = 4, CHOOSE = 15, RAID_SEC = 40;
export function createRun(s, { on = () => {}, rand = Math.random, helper = () => null } = {}) {
  const run = { s, phase: 'fight', wave: 0, wait: 0.6, offer: null, mode: 'dive', left: 0 }; let b, B, raidT = 0, age = 0, falls = 0;
  const pick = a => a[Math.floor(rand() * a.length)];
  const roster = () => C.team(s, B, helper());
  const relay = (k, e) => { if (k === 'die' && e.t.side && run.mode === 'dive') drop(e); on(k, e); };
  function begin() { B = C.sumBless(s.cards); const old = b; run.battle = b = createBattle({ heroes: roster(), bless: B, on: relay, rand }); b.go = true; b.walk = C.perm(s, 'walk'); if (old?.go) b.finds = old.finds; run.phase = 'fight'; run.wave = 0; run.wait = 0.5; }
  run.refresh = () => { if (run.mode !== 'dive') return; b.walk = C.perm(s, 'walk'); B = C.sumBless(s.cards); const t = roster(), now = b.units.filter(u => !u.side && u.summon === undefined).map(u => u.id).join(); if (t.map(u => u.id).join() === now) b.restat(t); else run.swap = true; }; // 顔ぶれの変更は、次の群れの前に反映
  const isBoss = () => s.floor % 5 === 0 && run.wave === WAVES;
  function spawn() {
    if (run.swap) { run.swap = false; const w = run.wave; begin(); run.wave = w; }
    run.wave++; age = 0; const f = s.floor, hp = C.foeHp(f), atk = C.foeAtk(f), mk = (F, h, a, size = 1) => ({ ...F, hp: F.hp * hp * h, atk: F.atk * atk * a, size, crit: 0.03, gold: h });
    const [bossId, bossName] = BOSSES[(f / 5 - 1) % (f < 15 ? 1 : BOSSES.length)] || BOSSES[0], general = FOES.find(F => F.id === bossId);
    const list = isBoss() ? [{ ...mk(general, 5.5, 1.6, 1.9), hp: 2.2 * hp * 5.5, atk: 1.3 * atk * 1.6, spd: 0.7, range: general.range > 3 ? 5.5 : 1.7, move: 1.8 }, ...Array.from({ length: Math.min(3, 1 + Math.floor(f / 10)) }, () => mk(FOES[0], 0.7, 0.8))]
      : Array.from({ length: Math.min(6, 2 + Math.floor(rand() * 2) + (f > 4) + (f > 9)) }, () => { const L = FOES.filter(F => (F.from || 0) <= f), F = L[f < 2 ? 0 : f < 4 ? Math.floor(rand() * 2) : Math.floor(rand() * L.length)]; return mk(F, 1, 1); });
    list.forEach((F, i) => b.meet(F, i, list.length)); if (rand() < 0.4) b.finds.push({ x: 9 + rand() * 4, chest: rand() < 0.45 }); on('wave', { boss: isBoss() && bossName });
  }
  function loot(t, floor, i) { const k = C.rollLoot(floor, rand), m = C.perm(s, 'loot'), n = Math.floor(m) + (rand() < m % 1 ? 1 : 0); if (n) put({ k: 't', i: k, n }, t, i); } // 鈴の強化で、1つが何倍にもなる
  const put = (d, t, i = 0) => { const at = C.addDrop(s, d); on('drop', { d, at, t, i }); }; // 荷車へ転がる
  function drop({ t, skill, by }) {
    s.kills++; const g = Math.ceil(C.foeGold(s.floor) * t.gold * (t.rich || 1) * (1 + B.gold + (b.units.reduce((n, u) => n + (u.side ? 0 : u.gold || 0), 0))) * C.goldMul(s)); put({ k: 'g', v: g, c: 1 }, t);
    const big = t.size > 1.3, n = (big ? 12 : 1 + (rand() < 0.35)) + (rand() < B.loot ? 1 : 0) + (by?.hero === 'shino' && skill ? 2 : 0); for (let i = 0; i < n; i++) loot(t, s.floor, i);
    if (big || rand() < 0.13 + B.loot * 0.1) gain(C.rollItem(s, s.floor, rand, big ? 0.1 : 0), t);
  }
  function walk(dt) { // 歩いた分をかぞえ、通りすぎた宝箱やたるを開ける
    s.walk += b.v * dt; for (const f of b.finds) if (!f.open && f.x < -0.8 && b.mates) { f.open = true; on('find', f); for (let i = 0; i < (f.chest ? 6 : 2); i++) loot({ x: f.x, z: -4.5 }, s.floor + (f.chest ? 4 : 0), i); if (f.chest && rand() < 0.35) gain(C.rollItem(s, s.floor, rand, 0.05), { x: f.x, z: -4.5 }); }
    b.finds = b.finds.filter(f => f.x > -15);
  }
  function gain(i, t) { if (i.r < s.junk) return put({ k: 'g', v: C.sellPrice(i), c: 1 }, t); put({ k: 'i', i }, t); }
  function cleared() {
    if (falls) falls = Math.max(0, falls - 0.25);
    const from = s.floor, old = s.top, jump = C.stride(from, Math.max(...b.units.filter(u => !u.side).map(u => u.atk))); s.floor = Math.min(C.DEEP, from + jump); const up = s.floor > s.top; s.best = Math.max(s.best, s.floor); s.top = Math.max(s.top, s.floor); on('floor', { up, jump, old }); b.heal(1); run.wave = 0;
    if (Math.floor(s.floor / 2) > Math.floor(from / 2)) { const a = [...BLESS]; run.offer = Array.from({ length: 3 }, () => a.splice(Math.floor(rand() * a.length), 1)[0]); run.phase = 'choose'; run.wait = CHOOSE; on('offer', {}); } else run.wait = 0.9 / b.walk;
  }
  run.choose = i => { if (run.phase !== 'choose') return; const c = run.offer[i]; s.cards.push(c.id); run.offer = null; run.phase = 'fight'; run.wait = 0.4; run.refresh(); on('blessed', { c }); };
  run.retreat = f => { if (run.mode !== 'dive') return; s.floor = Math.max(1, Math.min(s.best, f)); s.cards = []; run.offer = null; begin(); on('floor', {}); };
  run.cast = id => b.cast(id);
  // 腕試し(相手の一団と勝負)と、みんなで挑む大型の敵
  run.duel = rivals => { run.mode = 'duel'; run.offer = null; B = C.sumBless([]); run.battle = b = createBattle({ heroes: C.team(s, B, null), bless: B, on: relay, rand }); rivals.forEach((r, i) => b.rival(r, i)); run.phase = 'fight'; run.left = 45; };
  run.raid = () => { run.mode = 'raid'; run.offer = null; B = C.sumBless([]); const t = C.team(s, B, helper()); run.battle = b = createBattle({ heroes: t, bless: B, on: relay, rand }); const dps = t.reduce((n, u) => n + u.atk * u.spd, 0); run.par = dps * RAID_SEC * 1.05;
    const hp = t.reduce((n, u) => n + u.hp, 0); b.foe({ ...FOES[3], name: '大骸骨王', hp: 1e300, atk: hp / 34, spd: 0.6, range: 2.2, size: 2.1, crit: 0, move: 1.2 }, 0, 1); run.phase = 'fight'; run.left = RAID_SEC; raidT = 5; };
  run.home = () => { run.mode = 'dive'; begin(); };
  run.step = dt => {
    if (run.phase === 'choose') { run.wait -= dt; b.step(dt); walk(dt); if (run.wait <= 0) run.choose(Math.floor(rand() * 3)); return; }
    if (run.phase === 'wipe') { b.step(dt); if ((run.wait -= dt) <= 0) { s.floor = Math.max(1, C.checkpoint(s.floor) - 5 * Math.min(4, Math.floor(falls++))); s.cards = []; begin(); on('floor', {}); } return; }
    if (run.phase === 'done') { b.step(dt); return; }
    b.step(dt); if (run.mode === 'dive') { walk(dt); if (b.foes && !b.v) { const calm = age < 25; age += dt; if (age >= 25) { if (calm) on('rage', {}); for (const u of b.units) if (u.side) u.atk = Math.min(C.BIG, u.atk * (1 + 0.12 * dt)); } } } // にらみ合いが長引くと、敵が怒って強くなる
    if (run.mode !== 'dive') {
      run.left -= dt; if (run.mode === 'raid' && (raidT -= dt) <= 0) { raidT = 8; b.weak = 2.2; on('weak', {}); }
      if (run.left <= 0 || !b.mates || !b.foes) { run.phase = 'done'; const win = run.mode === 'duel' ? (!b.foes || b.mates && sum(0) > sum(1)) : true; on('result', { mode: run.mode, win, pts: run.mode === 'raid' ? Math.max(30, Math.min(300, Math.round(150 * b.dealt / run.par))) : 0 }); } return;
    }
    if (!b.mates) { run.phase = 'wipe'; run.wait = 2.6; on('wipe', {}); return; }
    run.wait -= dt; if (run.wait > 0) return; const last = run.wave >= WAVES;
    if (b.foes <= (last || run.swap || run.wave === WAVES - 1 && s.floor % 5 === 0 ? 0 : 1)) { if (run.wave && B.regen) b.heal(B.regen); if (last) cleared(); else { spawn(); run.wait = 0.6 / b.walk; } } // 残り1体になったら、次の群れがもう見えてくる
  };
  const sum = side => b.units.reduce((n, u) => n + (u.side === side && u.summon === undefined ? u.hp / u.max : 0), 0);
  begin(); return run;
}
