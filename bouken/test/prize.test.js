import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import * as K from '../src/casino.js';
import * as Z from '../src/prize.js';
import { createRun } from '../src/run.js';
import { LOOT } from '../src/data.js';
import { body, readCamp, freshSocial } from '../src/social.js';
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647, rich = b => { const s = C.fresh(0); s.kills = b * 100; return s; }, copy = s => C.clean(JSON.parse(JSON.stringify(s)), 1);
test('景品: 288種すべてに素材があり、名前も見た目も重ならない', () => {
  assert.equal(Z.PRIZE.length, 288); assert.deepEqual(Z.missing(), []); assert.ok(Z.SHELF.every(h => h.L.split(',').length === Z.EACH)); assert.ok(Z.PRIZE.every(p => p.r >= 0 && p.name && !/[<>&"]/.test(p.name))); for (const k of ['m', 'name']) assert.equal(new Set(Z.PRIZE.map(p => p[k])).size, 288); const had = new Set(LOOT.map(l => l.m)); assert.deepEqual(Z.PRIZE.filter(p => had.has(p.m)).map(p => p.m), []); for (const B of Z.BOX) assert.ok(Math.abs(B.odds.reduce((a, b) => a + b) - 100) < 1e-9);
});
test('景品: 玉は払った分だけ減り、足りなければ何も起きない。カジノの成績は変わらない', () => {
  const r = seeded(7), s = rich(50); s.casino.net = 30; assert.equal(Z.draw(s, 1, 1, r), null); assert.equal(Z.draw(s, 0, 3, r), null); assert.equal(Z.draw(s, 9, 1, r), null); assert.equal(Z.draw(s, 0, 1, r).length, 1); assert.equal(K.balls(s), 70); assert.equal(s.casino.net, 30); assert.equal(Z.upgrade(s, 0), true); assert.equal(K.balls(s), 60); assert.equal(Z.upgrade(s, 99), false); assert.equal(Z.use(s, 0, () => assert.fail()), true); assert.equal(K.balls(s), 40); assert.equal(Z.use(s, 3, () => false), false); assert.equal(K.balls(s), 40, '置けなければ減らない'); assert.equal(Z.use(s, 3, () => true), true); assert.equal(K.balls(s), 25);
  for (let i = 0; i < 3000; i++) { if (i % 50 === 0) s.kills += 1e5; const k = i % 5; if (k < 3) Z.draw(s, k, i % 2 ? 1 : 10, r); else if (k === 3) Z.upgrade(s, i % 6); else Z.use(s, i % 6, () => r() < .5); Z.burn(s, 60); if (K.balls(s) > 5 && s.casino.lv[0] === 1) { K.spin(s, 5, r, 1); K.respin(s, [0, 0, 0], r); } assert.ok(K.balls(s) >= 0 && Number.isInteger(K.balls(s)) && s.casino.spent >= 0); if (i % 300 === 0) { const q = copy(s); assert.deepEqual(q.prize, s.prize); assert.equal(K.balls(q), K.balls(s)); } }
});
test('景品: 出やすさは表示どおり。10回なら約束の段が必ず入り、重ねきると玉が戻る', () => {
  const r = seeded(3); for (const [k, B] of Z.BOX.entries()) { const n = Z.GRADE.map(() => 0), s = rich(1e9); for (let i = 0; i < 6e4; i++) for (const x of Z.draw(s, k, 1, r)) n[Z.PRIZE[x.i].r]++; B.odds.forEach((o, q) => assert.ok(Math.abs(n[q] / 600 - o) < .2 + o * .04, `${B.name} ${q} ${n[q] / 600} ${o}`)); for (let i = 0; i < 500; i++) assert.ok(Z.draw(s, k, 10, r).some(x => Z.PRIZE[x.i].r >= B.sure)); assert.ok(s.prize.own.every(v => v <= Z.STARS)); }
  const s = rich(1e4); s.prize.own.fill(Z.STARS); const b = K.balls(s), x = Z.draw(s, 2, 1, r); assert.equal(x[0].back, 300); assert.equal(K.balls(s), b - 700);
});
test('景品: 棚と強化の力が、攻撃・体力・金貨・宝に出る。表示の数と同じ', () => {
  const s = C.fresh(0), hero = o => C.stats('bard', 1, {}, C.boon(o), 1, o.perm), a = hero(s), g = C.goldMul(s); s.prize.own[0] = 1; assert.ok(Math.abs(hero(s).atk / a.atk - 1.01) < 1e-9); s.prize.own[0] = 3; assert.ok(Math.abs(Z.shelfPow(s, 0) - .02) < 1e-9); s.prize.up = [1, 2, 3, 0, 0, 0]; assert.ok(Math.abs(hero(s).atk / a.atk - 1.02 * 1.15) < 1e-9); assert.ok(Math.abs(hero(s).hp / a.hp - 1.15 ** 2) < 1e-9); assert.ok(Math.abs(C.goldMul(s) / g - 1.25 ** 3) < 1e-9);
  s.prize.buff.atk = 10; assert.ok(Math.abs(hero(s).atk / a.atk - 2 * 1.02 * 1.15) < 1e-9); assert.equal(Z.burn(s, 9), ''); assert.equal(Z.burn(s, 2), 'atk'); const was = Z.shelfPow(s, 1); s.prize.own.fill(1, 24, 47); const near = Z.shelfPow(s, 1); s.prize.own[47] = 1; assert.ok(Z.shelfPow(s, 1) > near * 1.5 && near > was); s.prize.own.fill(5); s.prize.up.fill(200); s.stars = 1e5; s.lv.bard = 5000; const m = hero(s); assert.ok(Number.isFinite(m.atk) && Number.isFinite(m.hp) && Number.isFinite(C.goldMul(s)));
});
test('景品: 包みは荷車に落ち、お香は切れる。飾りは持っている物だけで、よその人にも届く', () => {
  const r = seeded(11), s = C.fresh(0), on = []; s.top = s.best = s.floor = 60; s.kills = 1e6; const run = createRun(s, { rand: r, on: (k, e) => { if (k === 'burnt') on.push(e.id); } }); for (const k of [3, 4, 5]) { const n = s.drops.length; assert.ok(Z.use(s, k, run.give)); assert.equal(s.drops.length, n + 1); } const best = s.drops.filter(d => d.k === 'i').map(d => d.i); assert.ok(best[1].r >= C.maxRare(60) - 1); assert.ok(best.every(i => C.cleanItem(i))); assert.ok(s.drops.some(d => d.k === 'r')); s.relic.fill(99); assert.equal(Z.use(s, 5, run.give), false); s.prize.buff.gold = 1; for (let i = 0; i < 40; i++) run.step(.05); assert.deepEqual(on, ['gold']);
  assert.equal(Z.decorate(s, 5), false); for (const i of [5, 23, 47, 100]) s.prize.own[i] = 1; assert.deepEqual(Z.decoOf(s), [5, 23, 47, 100].sort((a, b) => Z.PRIZE[b].r - Z.PRIZE[a].r || a - b).slice(0, 3)); s.prize.deco = [23, 47, 100]; Z.decorate(s, 5); assert.equal(Z.decoOf(s).length, 3); assert.ok(Z.decoOf(s).includes(5)); Z.decorate(s, 5); assert.equal(Z.decoOf(s).length, 2);
  const S = freshSocial(), c = readCamp({ ...body(S, s), t: 1 }, 1); assert.deepEqual(c.deco, Z.decoOf(s)); assert.equal(c.prizes, 4); const bad = readCamp({ ...body(S, s), w: [1e9, -1, 'x', 999, 3, 3, null], t: 1 }, 1); assert.deepEqual(bad.deco, [3]); assert.equal(bad.prizes, 288); assert.deepEqual(readCamp({ ...body(S, s), w: undefined, t: 1 }, 1).deco, []);
});
test('景品: 前の版の記録と、こわれた記録', () => {
  const s = rich(100), o = JSON.parse(JSON.stringify(s)); delete o.prize; delete o.casino.spent; o.casino.net = 25; const v = C.clean(o, 1); assert.equal(K.balls(v), 125); assert.equal(Z.kinds(v), 0); const w = C.clean({ ...o, casino: { ...o.casino, spent: 1e99 }, prize: { own: [99, -1, 'x'], up: [1e9, 2, 3, 4, 5, 99], buff: { gold: 1e99, atk: 'a' }, deco: [0, 0, 1, 'z', 500] } }, 1); assert.ok(K.balls(w) >= 0); assert.equal(w.prize.own[0], Z.STARS); assert.deepEqual(w.prize.deco, [0]); assert.equal(w.prize.up[5], 8); assert.equal(w.prize.buff.gold, Z.HOLD); assert.equal(w.prize.buff.atk, 0);
});
