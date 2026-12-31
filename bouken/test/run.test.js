import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import { createRun } from '../src/run.js';
import { HEROES, RELIC, ULT, BLESS } from '../src/data.js';
import { EVENTS } from '../src/events.js';
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function play(min, seed, busy, s = C.fresh(0)) {
  const r = seeded(seed), log = [], ev = { wipe: 0, item: 0, loot: 0, offer: 0, rare: 0 }; const run = createRun(s, { rand: r, on: (k, e) => { if (k in ev) ev[k]++; if (k === 'drop' && e.d.k === 'i') { ev.item++; if (e.d.i.r > 2) ev.rare++; } } });
  for (let i = 0; i < min * 60 * 20; i++) {
    run.step(1 / 20); if (i % 20) continue; if (busy ? i % 60 === 0 : i % 1200 === 0) for (const d of [...s.drops]) C.collect(s, d); const t = i / 1200; if (Number.isInteger(t / (min / 6))) log.push(`${t}分:${s.best}階 宝${C.hoardCount(s)}`);
    if (busy) { for (const u of run.battle.units) if (!u.side && !u.cd && u.hero !== 'gareth') run.cast(u.id); if (run.offer) run.choose(0); if (run.event) run.answer(Math.floor(r() * run.event.opts.length)); run.ult(); }
    if (i % (busy ? 100 : 1200) === 0) { s.party = s.top >= 6 ? ['gareth', 'leaf', 'mira'] : s.top >= 3 ? ['gareth', 'bard', 'leaf'] : s.party; if (busy) for (let q = 0; q < 4; q++) while (C.fuse(s, q, r)); C.wearBest(s); if (busy !== 'no') for (let g = 1; g;) { g = 0; s.perm.forEach((_, k) => { if (C.permCost(s, k) < s.gold * 0.5 && C.permUp(s, k)) g = 1; }); } for (;;) { const h = [...s.party].sort((a, b) => s.lv[a] - s.lv[b])[0]; if (!C.levelUp(s, h)) break; } run.refresh(); }
  }
  return { s, ev, log };
}
test('10分で十分に進み、宝が山になる', () => {
  for (const busy of [false, true]) { const { s, ev, log } = play(10, 5, busy); console.log((busy ? 'よく触る ' : '放置ぎみ ') + log.join(' / ') + ` → ${s.best}階 Lv${s.party.map(h => s.lv[h])} 宝${C.hoardCount(s)} 装備${ev.item}(英雄以上${ev.rare}) 全滅${ev.wipe} 加護${ev.offer}`);
    assert.ok(s.best >= 6 && s.best < 120); assert.ok(C.hoardCount(s) > 150); assert.ok(ev.item >= 12); }
});
test('1時間続けても止まらず、奉納でまた伸びる', () => {
  const a = play(60, 9, true); console.log('1時間 ' + a.log.join(' / ') + ` → ${a.s.best}階 宝${C.hoardCount(a.s)} 全滅${a.ev.wipe} 星${C.riteStars(a.s)}`); const top = a.s.best; assert.ok(C.rite(a.s) > 0); assert.equal(C.hoardCount(a.s), 0);
  const b = play(20, 3, true, a.s); console.log('奉納後20分 ' + b.log.join(' / ')); assert.ok(b.s.best > 5 && top > 15);
});
test('まっすぐ歩き続け、道ばたの宝箱も開く', () => {
  const s = C.fresh(0), r = seeded(4); let move = 0, find = 0, far = 0, stuck = 0, worst = 0; const run = createRun(s, { rand: r, on: k => { if (k === 'find') find++; } });
  for (let i = 0; i < 6000; i++) { run.step(0.05); if (run.battle.v) { move++; stuck = 0; } else worst = Math.max(worst, ++stuck); for (const u of run.battle.units) if (!u.side && u.hp > 0) far = Math.max(far, Math.abs(u.x)); if (i % 100 === 0) { for (const d of [...s.drops]) C.collect(s, d); C.wearBest(s); while (C.levelUp(s, [...s.party].sort((a, b) => s.lv[a] - s.lv[b])[0])); run.refresh(); } }
  console.log(`歩き: 時間の${Math.round(move / 60)}% ${Math.round(s.walk)}歩 宝箱など${find} 最長の足止め${worst / 20}秒`); assert.ok(move > 1800); assert.ok(find > 5); assert.ok(far < 7.5); assert.ok(worst < 700);
});
test('数字が大きくなり続け、奉納のたびに伸び、いちばん深くてもあふれない', () => {
  let s = C.fresh(0); const L = []; for (let k = 0; k < 5; k++) { play(12, 20 + k, true, s); const g = C.goldRate(s); L.push(`${s.best}階 戦力${C.fmt(C.might(C.team(s, C.sumBless([]))))} 毎分${C.fmt(g)} 宝${C.fmt(C.hoardCount(s))} 恒常${s.perm} 星${s.stars}`); C.rite(s); }
  console.log('12分ごとに奉納 ' + L.join(' | ')); assert.ok(s.top > 60);
  s.floor = s.best = s.top = C.DEEP; for (const h in s.lv) s.lv[h] = 5000; s.perm = s.perm.map((v, i) => [50, 40, 700, 700, 700, 50, 30, 20][i]); s.gold = 1; const run = createRun(s, { rand: seeded(8) }); for (let i = 0; i < 3000; i++) run.step(0.05); assert.ok(Number.isFinite(s.gold) && run.battle.units.every(u => Number.isFinite(u.hp) && Number.isFinite(u.x))); assert.ok(C.clean(JSON.parse(JSON.stringify(s)), 1)); assert.ok(!/NaN|Inf/.test(C.fmt(s.gold)));
});
test('拾うまで手に入らず、放っておいてもなくならない', () => {
  const s = C.fresh(0), r = seeded(6); let items = 0; const run = createRun(s, { rand: r, on: (k, e) => { if (k === 'drop') { if (e.d.k === 'i') items++; } } });
  for (let i = 0; i < 12000; i++) run.step(0.05); assert.equal(s.gold, 0); assert.equal(C.hoardCount(s), 0); assert.equal(s.bag.length, 0); assert.ok(items > 5 && s.drops.length > 10 && s.drops.length < 110, String(s.drops.length));
  const v = s.drops.filter(d => d.k === 'g').reduce((a, d) => a + d.v, 0), t = s.drops.filter(d => d.k === 't').reduce((a, d) => a + d.n, 0), c = C.clean(JSON.parse(JSON.stringify(s)), 1); assert.equal(c.drops.length, s.drops.length); assert.ok(C.clean({ ...s, drops: [1, null, { k: 't', i: 99 }, { k: 'g', v: 'x' }, { k: 'i', i: {} }] }, 1));
  for (const d of [...s.drops]) { C.collect(s, d); C.collect(s, d); } assert.ok(Math.abs(s.gold - v) < 1); assert.equal(C.hoardCount(s), t); assert.equal(s.drops.length, 0); assert.ok(v > 100 && t > 100);
});
test('全員の必殺技が使え、強さが偏りすぎない', () => {
  const out = []; for (const h of HEROES) { const s = C.fresh(0), r = seeded(11); s.top = 90; s.best = s.floor = 18; s.party = [h.id, ...['bard', 'leaf', 'mira'].filter(x => x !== h.id).slice(0, 2)]; for (const k in s.lv) s.lv[k] = 40; let cast = 0; const run = createRun(s, { rand: r, on: (k, e) => { if (k === 'skill' && e.u.id === h.id) cast++; } });
    for (let i = 0; i < 4800; i++) { run.step(0.05); if (i % 10 === 0) for (const p of s.party) run.cast(p); } const k = s.kills; assert.ok(cast > 3, h.id + cast); assert.ok(run.battle.units.length < 25 && run.battle.units.every(u => Number.isFinite(u.x + u.z + u.hp))); out.push([h.name, s.best, k, cast]); }
  console.log('4分の成績(階/撃破/必殺) ' + out.map(o => o.join(' ')).join(' | ')); const f = out.map(o => o[1]); assert.ok(Math.max(...f) - Math.min(...f) < 14);
});
test('希少さ10段階と銘: 深いほど上の段が出て、前の版の伝説にも銘が付く', () => {
  const r = seeded(3), s = C.fresh(0), hit = f => { const n = Array(10).fill(0); for (let i = 0; i < 6000; i++) { const it = C.rollItem(s, f, r); n[it.r]++; assert.equal(!!it.m, it.r > 3); assert.deepEqual(C.cleanItem(it), it); assert.ok(C.itemName(it) && !/undefined|NaN/.test(C.itemName(it) + (C.markOf(it) ? C.markTxt(it) : ''))); } return n; };
  const a = hit(5), b = hit(60), c = hit(300); console.log('出た数 5階', a.join(), '/ 60階', b.join(), '/ 300階', c.join()); assert.equal(a.slice(5).reduce((x, y) => x + y), 0); assert.ok(b[5] && !b[8] && c[7]);
  const old = C.cleanItem({ i: 1, t: 1, r: 4, l: 30, a: 2, q: 7 }); assert.ok(old.m && C.markOf(old)); assert.equal(C.cleanItem({ i: 1, t: 1, r: 4, l: 30, a: 2, q: 7 }).m, old.m);
});
test('前の版の保存を引き継ぐ', () => { const o = JSON.parse(JSON.stringify(C.fresh(0))); delete o.relic; delete o.book; o.top = o.best = 50; o.gold = 99; o.bag = [{ i: 3, t: 0, r: 4, l: 20, a: 1, q: 3 }]; const c = C.clean(o, 1); assert.equal(c.gold, 99); assert.equal(c.bag[0].r, 4); assert.equal(C.bookCount(c), 1); assert.equal(c.relic.length, RELIC.length); });
test('出来事はすべての選択肢が動き、何も壊さない', () => {
  const told = []; for (const e of EVENTS) for (let i = 0; i < e.opts.length; i++) for (let k = 0; k < 12; k++) { const s = C.fresh(0), r = seeded(k * 77 + 5); s.top = s.best = 60; s.floor = 30; s.gold = 1e6; s.on.bard = { w: { i: 9, t: 0, r: 3, l: 9, a: 0, q: 1 } }; const run = createRun(s, { rand: r, on: (n, x) => { if (n === 'told') told.push(x.text); } }); run.event = e; run.phase = 'event'; run.answer(i); for (let q = 0; q < 200; q++) run.step(0.05); assert.ok(s.gold >= 0 && Number.isFinite(s.gold)); assert.ok(C.clean(JSON.parse(JSON.stringify(s)), 1)); assert.ok(run.battle.units.every(u => Number.isFinite(u.hp + u.x))); }
  assert.ok(told.every(t => typeof t === 'string' && t.length > 4)); assert.ok(new Set(told).size > 25);
});
test('奥義は顔ぶれで変わり、全部使える', () => {
  const seen = []; for (const u of ULT) { const p = [...u.need, 'mira', 'gareth', 'bard', 'kinta'].filter((x, i, a) => a.indexOf(x) === i).slice(0, u.need.length || 1); const s = C.fresh(0), r = seeded(9); s.top = s.best = 95; s.floor = 20; s.party = p; for (const h in s.lv) s.lv[h] = 60; const run = createRun(s, { rand: r, on: (k, e) => { if (k === 'ultcall') seen.push(e.c.id); } }); run.gauge = 100; for (let i = 0; i < 400 && !run.ult(); i++) run.step(0.05); for (let i = 0; i < 100; i++) run.step(0.05); }
  assert.deepEqual(seen, ULT.map(u => u.id));
});
test('12分遊ぶと、遺物・強敵・出来事・図鑑が少しずつ開く', () => {
  const { s } = play(12, 31, true); const n = C.bookCount(s); console.log(`12分: 図鑑${n} 遺物${s.relic.filter(Boolean).length}種${s.relic.reduce((a, b) => a + b)}段 出来事${Object.keys(s.book.e).length} 黄金${s.book.f[8]} いちばん上の希少さ${s.book.w.reduce((m, v, k) => v ? Math.max(m, k % 10) : m, 0)}`); assert.ok(s.relic.some(Boolean) && Object.keys(s.book.e).length > 1); assert.ok(n > 15 && n < 60);
});
test('加護: 重ねた合計の表示が実際の効き目と同じ。上限に届いた物は出ない。開き直しても減らない', () => {
  for (const b of BLESS) for (const n of [1, 2, 3, 9]) { const k = Object.keys(b.fx)[0], per = b.fx[k], s = C.fresh(0); s.cards = Array(n).fill(b.id); const real = k === 'leech' ? C.team(s, C.sumBless(s.cards))[0].leech : k === 'crit' ? Math.min(0.96, C.sumBless(s.cards).crit) : C.sumBless(s.cards)[k], shown = parseFloat(b.sum(n)); assert.ok(Math.abs(shown / (k === 'loot' ? 1 : 100) - real * (k === 'boom' ? 0.25 : 1)) < 0.006, `${b.name} ×${n}: ${shown} / ${real}`); assert.equal(C.blessN(s, b.id), n); assert.ok(per > 0); }
  const s = C.fresh(0); s.cards = ['heart', 'heart', 'heart', ...Array(120).fill('fury')]; assert.ok(!C.blessable(s).some(b => b.id === 'heart') && C.blessable(s).length === BLESS.length - 1); assert.equal(C.clean(JSON.parse(JSON.stringify(s)), 1).cards.length, 123);
});
