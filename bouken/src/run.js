// 迷宮の進み方。階 → 群れ → 戦利品 → 加護を選ぶ、をくり返す。
import { FOES, TRAIT, TRIBE, placeAt } from './data.js?v=17';
import * as C from './core.js?v=17';
import { createBattle } from './battle.js?v=17';
import { PER } from './casino.js?v=17';
import { powers, buffed, burn } from './prize.js?v=17';
import { EVENTS, eventPick } from './events.js?v=17';
export const WAVES = 4, CHOOSE = 15, THINK = 25, RAID_SEC = 40;
export function createRun(s, { on = () => {}, rand = Math.random, helper = () => null } = {}) {
  const run = { s, phase: 'fight', wave: 0, wait: 0.6, offer: null, mode: 'dive', left: 0, gauge: 0, event: null }; let b, B, raidT = 0, age = 0, falls = 0, full = 0, quiet = 0;
  const pick = a => a[Math.floor(rand() * a.length)];
  const FO = Object.fromEntries(FOES.map(F => [F.id, F])), teamMk = k => b.units.reduce((n, u) => n + (u.side ? 0 : u.mk?.[k] || 0), 0), full0 = () => { const o = C.boon(s); o.tribe = Object.fromEntries(Object.keys(TRIBE).map(k => [k, C.perm(s, 't_' + k)])); return o; };
  const roster = () => C.team(s, B, helper());
  const relay = (k, e) => { if (k === 'die' && e.t.side && run.mode === 'dive') drop(e); on(k, e); };
  function begin() { B = full0(); const old = b; run.battle = b = createBattle({ heroes: roster(), bless: B, on: relay, rand }); b.go = true; b.walk = C.perm(s, 'walk'); if (old?.go) b.finds = old.finds; run.phase = 'fight'; run.wave = 0; run.wait = 0.5; run.event = null; run.trap = null; full = 0; }
  run.refresh = () => { if (run.mode !== 'dive') return; b.walk = C.perm(s, 'walk'); Object.assign(B, full0()); const t = roster(), now = b.units.filter(u => !u.side && u.summon === undefined).map(u => u.id).join(); if (t.map(u => u.id).join() === now) b.restat(t); else run.swap = true; }; // 顔ぶれの変更は、次の群れの前に反映
  const isBoss = () => s.floor % 5 === 0 && run.wave === WAVES;
  function spawn() {
    if (run.swap) { run.swap = false; const w = run.wave; begin(); run.wave = w; }
    run.wave++; age = 0; const f = s.floor, hp = C.foeHp(f), atk = C.foeAtk(f), mk = (F, h, a, size = F.big || 1) => ({ ...F, hp: F.hp * hp * h, atk: F.atk * atk * a, size, crit: 0.03, gold: h });
    const here = placeAt(f), [bossId, bossName, bossSize = 1.9] = here.boss, general = FO[bossId], pool = here.foes.map(k => FO[k]);
    const gild = F => ({ ...mk(F, 1, 1, 1.1), gold: 14, rich: 1 }), elite = F => { const T = pick(TRAIT.filter(T => (T.from || 0) <= f)); return { ...F, name: T.name + F.name, trait: T.id, aura: T.c, hp: F.hp * T.hp, atk: F.atk * T.atk, spd: F.spd * (T.spd || 1), move: F.move * (T.spd ? 1.5 : 1), chill: T.chill, leech: T.leech, size: (T.size || 1.22) * (F.big || 1), gold: F.gold * 5, rich: T.rich || 1, shell: T.ward, prize: f >= 240 ? 2 : 1 }; };
    const list = isBoss() ? [{ ...mk(general, 5.5, 1.6, bossSize), hp: 2.2 * hp * 5.5, atk: 1.3 * atk * 1.6, spd: 0.7, range: general.range > 3 ? 5.5 : 1.7, move: 1.8 }, ...Array.from({ length: Math.min(3, 1 + Math.floor(f / 10)) }, () => mk(pool[0].big ? pool[1] : pool[0], 0.7, 0.8))]
      : Array.from({ length: Math.min(6, 2 + Math.floor(rand() * 2) + (f > 4) + (f > 9)) }, () => { const F = pool[f < 2 ? 0 : f < 4 ? Math.floor(rand() * 2) : Math.floor(rand() * pool.length)]; return mk(F, 1, 1); });
    if (run.trap) { const T = run.trap; run.trap = null; list.length = 0; const X = id => FO[id];
      if (T === 'mimic') list.push({ ...mk(X('mimic'), 1, 1, 1.25), prize: 2 }, mk(FOES[0], 1, 1)); if (T === 'golden') list.push(...[0, 1, 2, 3].map(() => gild(X('golden')))); if (T === 'elite') list.push(elite(mk(pick(pool), 1.2, 1.1)), mk(pool[0], 1, 1), mk(pool[1], 1, 1)); }
    else if (!isBoss()) { if (f >= 14 && rand() < 0.16) list[0] = elite(list[0]); if (f >= 6 && rand() < 0.035 * (1 + (B.golden || 0))) list.push(gild(FO.golden)); }
    for (const F of list) if (F.trait) on('elite', { t: F }); if (B.ward) for (const u of b.units) if (!u.side && u.hp > 0) u.ward = Math.max(u.ward || 0, u.max * B.ward); for (const u of b.units) if (!u.side && u.hp > 0 && u.mk?.aegis) u.ward = Math.max(u.ward || 0, u.max * u.mk.aegis);
    list.forEach((F, i) => { const u = b.meet(F, i, list.length); if (F.shell) u.ward = u.max * F.shell; }); if (rand() < 0.4) b.finds.push({ x: 9 + rand() * 4, chest: rand() < 0.45 }); on('wave', { boss: isBoss() && bossName });
  }
  function loot(t, floor, i) { const k = C.rollLoot(floor, rand), m = C.perm(s, 'loot') * powers(s).loot * buffed(s, 'loot'), n = Math.floor(m) + (rand() < m % 1 ? 1 : 0); if (n) put({ k: 't', i: k, n }, t, i); } // 鈴の強化で、1つが何倍にもなる
  const put = (d, t, i = 0) => { const at = C.addDrop(s, d); on('drop', { d, at, t, i }); }; // 荷車へ転がる
  function drop({ t, skill, by }) {
    s.kills++; if (s.kills % PER === 0) on('ball', {}); const fi = FOES.findIndex(F => F.id === t.id); if (fi >= 0) { s.book.f[fi]++; const ti = TRAIT.findIndex(T => T.id === t.trait); if (ti >= 0) { const was = s.book.x[fi]; s.book.x[fi] |= 1 << ti; if (was !== s.book.x[fi]) on('newfoe', { t }); } } if (t.size > 1.3) s.book.b[placeAt(s.floor).no]++; if (s.top >= 8) run.gauge = Math.min(100, run.gauge + (t.size > 1.3 ? 15 : 2) * (1 + (B.ult || 0) + teamMk('gauge'))); const g = Math.ceil(C.foeGold(s.floor) * t.gold * (t.rich || 1) * (1 + B.gold + (b.units.reduce((n, u) => n + (u.side ? 0 : u.gold || 0), 0))) * C.goldMul(s) * buffed(s, 'gold')); put({ k: 'g', v: g, c: 1 }, t);
    const big = t.size > 1.3, bell = teamMk('bell'), n = (big ? 12 : t.prize ? 6 : t.id === 'golden' ? 4 : 1 + (rand() < 0.35)) + Math.floor(B.loot + bell + rand()) + (by?.kind === 'stab' && !by.side && skill ? 2 : 0); for (let i = 0; i < n; i++) loot(t, s.floor, i);
    if (big || t.prize || rand() < 0.13 + Math.min(1, B.loot) * 0.1) for (let i = 0; i < (t.prize || 1); i++) gain(C.rollItem(s, s.floor, rand, (big ? 0.1 : t.prize ? 0.06 : 0) + (B.luck || 0) + teamMk('luck')), t);
    if (big && s.top >= 10 && (rand() < 0.12 || !s.relic.some(Boolean) && !s.drops.some(d => d.k === 'r'))) relic(t);
  }
  function relic(t) { const i = C.rollRelic(s, rand); if (i === null) return false; put({ k: 'r', i }, t); return true; }
  // 道中の出来事。選ばなければ、いちばん最後(何も起きない)になる
  run.give = kind => { if (run.mode !== 'dive') return false; if (kind === 'relic') return relic(spot()); const it = C.rollItem(s, s.floor, rand, 0.2 + (B.luck || 0)), r = C.maxRare(s.top) - 1; if (kind === 'best' && it.r < r) { it.r = r; if (!it.n && r >= C.OLD_R) it.n = 1 + (it.a + it.q) % 10; delete it.m; C.withMark(it, rand); } put({ k: 'i', i: it }, spot()); return true; }; // 景品所の包み
  const spot = () => ({ x: 1.5, z: -2.5 });
  function meet() { const L = EVENTS.filter(e => e.from <= s.top), fresh = L.filter(e => !s.book.e[e.id]); run.event = pick(fresh.length && rand() < 0.35 ? fresh : L); run.phase = 'event'; run.wait = THINK; quiet = 0; if (!s.auto.ev) on('event', { e: run.event }); }
  run.answer = i => {
    if (run.phase !== 'event') return; const e = run.event, o = e.opts[i], first = !s.book.e[e.id]; s.book.e[e.id] = 1; run.event = null; run.phase = 'fight'; run.wait = 0.8;
    const auto = s.auto.ev ? o[0] : ''; const text = o[2]({ rand, gold: m => put({ k: 'g', v: Math.ceil(C.goldRate(s) * m), c: 6 }, spot()), give: v => put({ k: 'g', v, c: 6 }, spot()), loot: n => { for (let q = 0; q < n; q++) loot(spot(), s.floor + 4, q); }, item: (luck, r) => { const it = C.rollItem(s, s.floor, rand, luck + (B.luck || 0)); if (it.r < r) { it.r = r; C.withMark(it, rand); } put({ k: 'i', i: it }, spot()); }, relic: () => relic(spot()),
      bless: n => { for (let q = 0; q < n; q++) { const c = pick(C.blessable(s)); s.cards.push(c.id); on('blessed', { c }); } run.refresh(); }, hurt: f => { for (const u of b.units) if (!u.side && u.hp > 0) u.hp = Math.max(1, u.hp * (1 - f)); }, heal: () => b.heal(1), ambush: k => { run.trap = k; }, gauge: () => { run.gauge = 100; }, skip: n => { const old = s.top; s.floor = Math.min(C.DEEP, s.floor + n); const up = s.floor > s.top; s.best = Math.max(s.best, s.floor); s.top = Math.max(s.top, s.floor); on('floor', { up, jump: n, old }); }, pay: f => { const g = Math.floor(s.gold * f); s.gold -= g; return g; },
      reforge: () => { const L = s.party.flatMap(h => [s.on[h]?.w, s.on[h]?.c]).filter(Boolean); if (!L.length) return '「なんだ、手ぶらか」と亡霊は消えた。'; const it = pick(L), cap = C.maxRare(s.top); if (it.r < cap && rand() < (it.r < 4 ? 0.6 : 0.3)) { const was = C.itemName(it); C.raise(it, rand); C.found(s, it); run.refresh(); return `${was}が、${C.itemName(it)}に生まれ変わった！`; } it.l = Math.min(9999, it.l + 3); run.refresh(); return `${C.itemName(it)}がきたえられ、3階ぶん強くなった。`; } });
    if (run.due) { run.due = false; bestow(); }
    on('told', { e, text, first, auto });
  };
  run.ult = () => { if (run.mode !== 'dive' || run.gauge < 100 || s.top < 8 || run.phase !== 'fight') return false; const c = C.ultOf(s.party.filter(h => b.units.some(u => u.id === h && u.hp > 0))), k = C.ULTS.indexOf(c); if (!b.ult(c, 1 + (B.ultp || 0) + (B.skill || 0) + teamMk('omen'))) return false; run.gauge = 0; full = 0; const first = !s.book.u[k]; s.book.u[k]++; if (c.loot) for (let i = 0; i < c.loot; i++) loot(spot(), s.floor, i); on('ultcall', { c, first }); return true; };
  function walk(dt) { // 歩いた分をかぞえ、通りすぎた宝箱やたるを開ける
    s.walk += b.v * dt; for (const f of b.finds) if (!f.open && f.x < -0.8 && b.mates) { f.open = true; on('find', f); for (let i = 0; i < (f.chest ? 6 : 2); i++) loot({ x: f.x, z: -4.5 }, s.floor + (f.chest ? 4 : 0), i); if (f.chest && rand() < 0.35) gain(C.rollItem(s, s.floor, rand, 0.05), { x: f.x, z: -4.5 }); }
    b.finds = b.finds.filter(f => f.x > -15);
  }
  function gain(i, t) { if (i.r < s.junk) { C.found(s, i); return put({ k: 'g', v: C.sellPrice(i), c: 1 }, t); } put({ k: 'i', i }, t); }
  function cleared() {
    if (falls) falls = Math.max(0, falls - 0.25);
    const from = s.floor, old = s.top, jump = C.stride(from, Math.max(...b.units.filter(u => !u.side).map(u => u.atk))); s.floor = Math.min(C.DEEP, from + jump); const up = s.floor > s.top; s.best = Math.max(s.best, s.floor); s.top = Math.max(s.top, s.floor); on('floor', { up, jump, old }); b.heal(1); run.wave = 0;
    const due = Math.floor(s.floor / 2) > Math.floor(from / 2); quiet++; if (s.top >= 4 && rand() < Math.min(0.6, 0.035 * quiet) * (1 + Math.min(2, B.event || 0))) { meet(); run.due = due; return; }
    if (due) bestow(); else run.wait = 0.9 / b.walk;
  }
  function bestow() { const a = C.blessable(s); const L = Array.from({ length: 3 }, () => a.splice(Math.floor(rand() * a.length), 1)[0]); if (s.auto.on) { const c = C.autoPick(s, L, rand); s.cards.push(c.id); run.wait = Math.max(run.wait, 0.9 / b.walk); run.refresh(); on('blessed', { c, auto: 1 }); return; } run.offer = L; run.phase = 'choose'; run.wait = CHOOSE; on('offer', {});
  }
  run.choose = i => { if (run.phase !== 'choose') return; const c = run.offer[i]; s.cards.push(c.id); run.offer = null; run.phase = 'fight'; run.wait = 0.4; run.refresh(); on('blessed', { c }); };
  run.retreat = f => { if (run.mode !== 'dive') return; s.floor = Math.max(1, Math.min(s.best, f)); s.cards = []; run.offer = null; begin(); on('floor', {}); };
  run.cast = id => b.cast(id);
  // 腕試し(相手の一団と勝負)と、みんなで挑む大型の敵
  run.duel = rivals => { run.mode = 'duel'; run.offer = null; B = C.sumBless([]); run.battle = b = createBattle({ heroes: C.team(s, B, null), bless: B, on: relay, rand }); rivals.forEach((r, i) => b.rival(r, i)); run.phase = 'fight'; run.left = 45; };
  run.raid = () => { run.mode = 'raid'; run.offer = null; B = C.sumBless([]); const t = C.team(s, B, helper()); run.battle = b = createBattle({ heroes: t, bless: B, on: relay, rand }); const dps = t.reduce((n, u) => n + u.atk * u.spd, 0); run.par = dps * RAID_SEC * 1.05;
    const hp = t.reduce((n, u) => n + u.hp, 0); b.foe({ ...FO.warrior, name: '大骸骨王', hp: 1e300, atk: hp / 34, spd: 0.6, range: 2.2, size: 2.1, crit: 0, move: 1.2 }, 0, 1); run.phase = 'fight'; run.left = RAID_SEC; raidT = 5; };
  run.home = () => { run.mode = 'dive'; begin(); };
  run.step = dt => {
    const out = burn(s, dt); if (out) { if (out === 'atk') run.refresh(); on('burnt', { id: out }); }
    if (run.mode === 'dive' && s.top >= 8 && run.phase === 'fight') { if (b.foes) run.gauge = Math.min(100, run.gauge + dt * 1.5 * (1 + (B.ult || 0))); if (run.gauge >= 100 && b.foes && !b.v) { full += dt; if (full > 14) run.ult(); } }
    if (run.phase === 'event') { if (s.auto.ev) { run.answer(eventPick(run.event, s.auto.ev, rand)); return; } run.wait -= dt; b.step(dt); walk(dt); if (run.wait <= 0) run.answer(run.event.opts.length - 1); return; }
    if (run.phase === 'choose') { run.wait -= dt; b.step(dt); walk(dt); if (run.wait <= 0 || s.auto.on) run.choose(run.offer.indexOf(C.autoPick(s, run.offer, rand))); return; }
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
