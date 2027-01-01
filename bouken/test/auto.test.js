import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import { EVENTS, EVAUTO, foresee, eventPick } from '../src/events.js';
import { createRun } from '../src/run.js';
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
test('出来事の自動選択: 方針どおりに選ぶ。安全にでは、戦い・けが・支払いを選ばない', () => {
  const r = seeded(5), risk = (e, i) => { const o = foresee(e, i); return o.ambush + o.rich + o.hurt + o.skip + Math.abs(o.pay); }; for (const e of EVENTS) for (const [m] of EVAUTO.slice(1)) for (let q = 0; q < 20; q++) { const i = eventPick(e, m, r); assert.ok(e.opts[i], e.id + m); if (m === 'safe') assert.equal(risk(e, i), Math.min(...e.opts.map((_, j) => risk(e, j))), e.id); if (m === 'deep') { const k = e.opts.map((_, j) => foresee(e, j).skip); if (Math.max(...k) >= 1) assert.ok(foresee(e, i).skip > 0, e.id); } }
  const by = (id, m) => { const e = EVENTS.find(e => e.id === id); return e.opts[eventPick(e, m, r)][0]; }; assert.equal(by('train', 'deep'), '飛び乗る'); assert.equal(by('merchant', 'rare'), '黒い箱を買う'); assert.equal(by('merchant', 'safe'), '立ち去る'); assert.ok(new Set(Array.from({ length: 60 }, () => by('coffin', 'best'))).size === 3, '同じ中身の棺は、どれも選ぶ');
  for (const e of EVENTS) assert.notEqual(e.opts[eventPick(e, 'best', r)][0], '立ち去る', e.id);
});
test('出来事の自動選択: 止まらずに進み、選んだ物を知らせる。自分で選ぶなら、いままでどおり待つ', () => {
  const go = ev => { const s = C.fresh(0), L = []; s.top = s.best = s.floor = 60; for (const h in s.lv) s.lv[h] = 400; s.auto.on = true; s.auto.ev = ev; const run = createRun(s, { rand: seeded(9), on: (k, e) => { if (k === 'event' || k === 'told') L.push([k, e.auto]); } }); let wait = 0; for (let i = 0; i < 20 * 60 * 6; i++) { run.step(.05); if (run.phase === 'event') wait++; for (const d of [...s.drops]) C.collect(s, d); } return { L, wait, s }; };
  for (const m of ['best', 'safe', 'rare', 'deep']) { const a = go(m), t = a.L.filter(x => x[0] === 'told'); assert.ok(t.length > 1, m + t.length); assert.ok(t.every(x => x[1])); assert.ok(!a.L.some(x => x[0] === 'event')); assert.ok(a.wait <= t.length + 1, '待った ' + a.wait); assert.equal(C.clean(JSON.parse(JSON.stringify(a.s)), 1).auto.ev, m); } const b = go(''); assert.ok(b.L.some(x => x[0] === 'event') && b.wait > 20); assert.ok(b.L.filter(x => x[0] === 'told').every(x => !x[1]));
  const o = JSON.parse(JSON.stringify(C.fresh(0))); o.auto = { on: true, like: [], ev: '<b>' }; assert.equal(C.clean(o, 1).auto.ev, ''); delete o.auto.ev; assert.equal(C.clean(o, 1).auto.ev, '');
});
