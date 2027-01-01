import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import { createRun } from '../src/run.js';
import { existsSync } from 'node:fs';
import { HEROES, FOES, GEAR, FAMILY, AFFIX, RARE, LOOT, PERM, PLACES, KIND, TRIBE, RELIC, ULT, BLESS } from '../src/data.js';
import { PACK, CHARA } from '../src/packs.js';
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
    assert.ok(s.best >= 6 && s.best < 170); assert.ok(C.hoardCount(s) > 150); assert.ok(ev.item >= 12); }
});
test('1時間続けても止まらず、奉納でまた伸びる', () => {
  const a = play(60, 9, true); console.log('1時間 ' + a.log.join(' / ') + ` → ${a.s.best}階 宝${C.hoardCount(a.s)} 全滅${a.ev.wipe} 星${C.riteStars(a.s)}`); const top = a.s.best, pc = C.bookCount(a.s) / C.BOOK_ALL; console.log(`1時間の図鑑 ${C.bookCount(a.s)} / ${C.BOOK_ALL} (${(pc * 100).toFixed(1)}%)`); assert.ok(pc < 0.15 && top < 560, '集めきるのが早すぎる'); assert.ok(C.rite(a.s) > 0); assert.equal(C.hoardCount(a.s), 0);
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
  for (let i = 0; i < 12000; i++) run.step(0.05); assert.equal(s.gold, 0); assert.equal(C.hoardCount(s), 0); assert.equal(s.bag.length, 0); assert.ok(items > 5 && s.drops.length > 10 && s.drops.length < 140, String(s.drops.length));
  const v = s.drops.filter(d => d.k === 'g').reduce((a, d) => a + d.v, 0), t = s.drops.filter(d => d.k === 't').reduce((a, d) => a + d.n + Object.values(d.x || {}).reduce((p, q) => p + q, 0), 0), c = C.clean(JSON.parse(JSON.stringify(s)), 1); assert.equal(c.drops.length, s.drops.length); assert.ok(C.clean({ ...s, drops: [1, null, { k: 't', i: 9999 }, { k: 'g', v: 'x' }, { k: 'i', i: {} }] }, 1));
  for (const d of [...s.drops]) { C.collect(s, d); C.collect(s, d); } assert.ok(Math.abs(s.gold - v) < 1); assert.equal(C.hoardCount(s), t); assert.equal(s.drops.length, 0); assert.ok(v > 100 && t > 100);
});
test('全員の必殺技が使え、強さが偏りすぎない', () => {
  const out = []; for (const h of HEROES) { const s = C.fresh(0), r = seeded(11); s.top = 90; s.best = s.floor = 18; s.party = [h.id, ...['bard', 'leaf', 'mira'].filter(x => x !== h.id).slice(0, 2)]; for (const k in s.lv) s.lv[k] = 40; let cast = 0; const run = createRun(s, { rand: r, on: (k, e) => { if (k === 'skill' && e.u.id === h.id) cast++; } });
    for (let i = 0; i < 4800; i++) { run.step(0.05); if (i % 10 === 0) for (const p of s.party) run.cast(p); } const k = s.kills; assert.ok(cast > 3, h.id + cast); assert.ok(run.battle.units.length < 25 && run.battle.units.every(u => Number.isFinite(u.x + u.z + u.hp))); out.push([h.name, s.best, k, cast]); }
  console.log('4分の成績(階/撃破/必殺) ' + [...out].sort((a, b) => b[1] - a[1]).map(o => o.join(' ')).join(' | ')); const f = out.map(o => o[1]); assert.ok(Math.max(...f) - Math.min(...f) < 14);
});
test('希少さ20段階と銘: 深いほど上の段が出て、前の版の伝説にも銘が付く', () => {
  const r = seeded(3), s = C.fresh(0), hit = f => { const n = Array(RARE.length).fill(0); for (let i = 0; i < 6000; i++) { const it = C.rollItem(s, f, r); n[it.r]++; assert.equal(!!it.m, it.r > 3); assert.deepEqual(C.cleanItem(it), it); assert.ok(C.itemName(it) && !/undefined|NaN/.test(C.itemName(it) + (C.markOf(it) ? C.markTxt(it) : ''))); } return n; };
  const a = hit(5), b = hit(60), c = hit(300); console.log('出た数 5階', a.join(), '/ 60階', b.join(), '/ 300階', c.join()); assert.equal(a.slice(5).reduce((x, y) => x + y), 0); assert.ok(b[5] && !b[8] && c[7]); const d = hit(1300); assert.ok(d[18] && d.slice(0, 8).every(v => !v));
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
  const { s } = play(12, 31, true); const n = C.bookCount(s); console.log(`12分: 図鑑${n} 遺物${s.relic.filter(Boolean).length}種${s.relic.reduce((a, b) => a + b)}段 出来事${Object.keys(s.book.e).length} 黄金${s.book.f[8]} いちばん上の希少さ${s.best}`); assert.ok(s.relic.some(Boolean) && Object.keys(s.book.e).length > 1); assert.ok(n > 15 && n < C.BOOK_ALL / 20);
});
test('加護: 重ねた合計の表示が実際の効き目と同じ。上限に届いた物は出ない。開き直しても減らない', () => {
  for (const b of BLESS) for (const n of [1, 2, 3, 9]) { const unit = { king: 'gold', reaper: 'critp' }[b.id], k = unit || Object.keys(b.fx)[0], per = b.fx[k], s = C.fresh(0); s.cards = Array(n).fill(b.id); const real = k === 'leech' ? C.team(s, C.sumBless(s.cards))[0].leech : k === 'crit' ? Math.min(0.96, C.sumBless(s.cards).crit) : C.sumBless(s.cards)[k], shown = parseFloat(b.sum(n)); assert.ok(Math.abs(shown / (k === 'loot' ? 1 : 100) - real * (k === 'boom' ? 0.25 : 1)) < 0.006, `${b.name} ×${n}: ${shown} / ${real}`); assert.equal(C.blessN(s, b.id), n); assert.ok(per > 0); }
  const s = C.fresh(0); s.top = 999; s.cards = ['heart', 'heart', 'heart', ...Array(120).fill('fury')]; assert.ok(!C.blessable(s).some(b => b.id === 'heart') && C.blessable(s).length === BLESS.length - 1); assert.equal(C.clean(JSON.parse(JSON.stringify(s)), 1).cards.length, 123);
});

test('データのつじつま: 素材・色違い・名前・参照がすべてある', () => {
  const all = new Set(Object.values(PACK).flatMap(v => v.split(' '))), old = ['Barbarian', 'Knight', 'Mage', 'Rogue', 'Rogue_Hooded', 'Skeleton_Minion', 'Skeleton_Rogue', 'Skeleton_Mage', 'Skeleton_Warrior'], F = new Set(FOES.map(f => f.id)), H = new Set(HEROES.map(h => h.id)), need = new Set();
  for (const g of GEAR) for (const [m] of g.looks) need.add(m); for (const l of [...LOOT, ...RELIC]) need.add(l.m); for (const e of EVENTS) need.add(e.pic); for (const p of PLACES) for (const m of [...p.floor, ...p.wall.filter(Boolean), ...p.deco.map(d => d[0]), ...(p.back || []).map(d => d[0])]) need.add(m); for (const f of FOES) if (f.hond) need.add(f.hond);
  assert.deepEqual([...need].filter(m => !all.has(m)), []); for (const p in PACK) assert.ok(existsSync(`assets/pack/${p}.glb`), p);
  for (const h of [...HEROES, ...FOES]) { assert.ok(old.includes(h.model) || CHARA.includes(h.model), h.id); assert.ok(!h.skin || existsSync(`assets/tint/${h.skin}.webp`), h.skin); } for (const h of HEROES) assert.ok(KIND[h.kind] && GEAR[h.gear] && h.name && h.color, h.id); for (const f of FOES) assert.ok(TRIBE[f.tribe], f.id);
  for (const p of PLACES) for (const f of [...p.foes, p.boss[0]]) assert.ok(F.has(f), p.name + f); for (const u of ULT) for (const h of u.need) assert.ok(H.has(h), u.name); const same = a => a.length - new Set(a).size; for (const L of [HEROES, FOES, BLESS, PERM, EVENTS, ULT]) assert.equal(same(L.map(x => x.id)), 0); for (const L of [HEROES, FOES, LOOT, RELIC, PLACES, FAMILY.slice(1), ULT]) assert.equal(same(L.map(x => x.name)), 0);
  for (let t = 0; t < GEAR.length; t++) for (let n = t < 6 ? 0 : 1; n < FAMILY.length; n++) for (let r = 0; r < (n ? RARE.length : 10); r++) assert.ok(!/undefined/.test(C.itemName({ t, n, r, a: r % AFFIX.length })));
  console.log(`図鑑の全部 ${C.BOOK_ALL}（装備${GEAR.reduce((a, _, t) => a + C.gearAll(t), 0)} 仲間${HEROES.length} 敵${FOES.length} 宝${LOOT.length} 遺物${RELIC.length} 場所${PLACES.length} 奥義${ULT.length} 出来事${EVENTS.length} 加護${BLESS.length} 強化${PERM.length}）`);
});
test('v10 の記録から引き継ぐ: 図鑑・装備・宝・強化が1つも減らない', () => {
  const o = JSON.parse(JSON.stringify(C.fresh(0))); o.top = o.best = 120; o.book = { w: Array(60).fill(0).map((_, i) => i % 2), u: Array(13).fill(2), e: { well: 1 }, f: Array(10).fill(7) }; o.hoard = Array(24).fill(5); o.relic = Array(24).fill(3); o.perm = [10, 9, 8, 7, 6, 5, 4, 3]; o.junk = 3; o.bag = [{ i: 1, t: 1, r: 9, l: 110, a: 3, q: 4, m: 'life' }, { i: 2, t: 5, r: 2, l: 9, a: 0, q: 0 }]; o.on = { bard: { w: { i: 3, t: 0, r: 7, l: 90, a: 1, q: 9, m: 'flame' } } };
  const c = C.clean(o, 1), again = C.clean(JSON.parse(JSON.stringify(c)), 1); assert.equal(C.hoardCount(c), 120); assert.deepEqual(c.perm.slice(0, 8), o.perm); assert.equal(c.relic.reduce((a, b) => a + b), 72); assert.equal(c.bag.length, 2); assert.ok(C.markOf(c.bag[0]) && c.bag[0].m === again.bag[0].m); assert.equal(c.on.bard.w.r, 7); assert.ok(!c.bag[0].n && /伝承|世界|剣/.test(C.itemName(c.bag[0]))); assert.equal(c.junk, 3); assert.ok(C.bookCount(c) >= 30 + 24 + 13 + 10 + 24 + 1); assert.deepEqual(again, c);
  const up = C.raise({ ...c.bag[0] }, seeded(2)); assert.ok(up.n && up.r === 10 && C.itemName(up));
});
test('深い所まで持ち物・加護・強化をそろえても、数が壊れない', () => {
  const s = C.fresh(0), r = seeded(21); s.top = s.best = s.floor = 900; for (const h in s.lv) s.lv[h] = 1500; s.cards = BLESS.flatMap(b => Array(6).fill(b.id)); s.relic = s.relic.map(() => 10); s.perm = PERM.map(p => Math.min(p.max || 60, 60));
  for (let k = 0; k < 6; k++) { s.party = HEROES.slice(k * 10, k * 10 + 4).map(h => h.id); s.bag = []; for (let i = 0; i < 60; i++) C.addItem(s, C.rollItem(s, 900, r)); C.wearBest(s); const run = createRun(s, { rand: r }); for (let i = 0; i < 1500; i++) { run.step(0.05); if (i % 20 === 0) for (const p of s.party) run.cast(p); } assert.ok(run.battle.units.every(u => Number.isFinite(u.hp + u.x + u.z) && u.spd <= 8 && !(u.leech > 0.2))); assert.ok(Number.isFinite(s.gold) && s.drops.length < 200); } assert.ok(C.clean(JSON.parse(JSON.stringify(s)), 1));
});
import * as K from '../src/casino.js';
import { body, readCamp, freshSocial } from '../src/social.js';
test('敵が来てから打ちかかるまで待たせない', () => {
  for (const [party, floor, lv, walk] of [[['bard', 'leaf'], 3, 12, 0], [['gareth', 'leaf', 'mira'], 30, 110, 10], [['gareth', 'bard', 'mira'], 80, 260, 40]]) {
    const s = C.fresh(0); s.top = s.best = s.floor = floor; s.party = party; for (const h in s.lv) s.lv[h] = lv; s.perm[PERM.findIndex(p => p.id === 'walk')] = walk; let t = 0, see = null, done = false; const L = [];
    const mark = () => { if (see !== null && !done) { done = true; L.push(t - see); } }, run = createRun(s, { rand: seeded(7), on: (k, e) => { if ((k === 'hit' || k === 'shot') && !e.a.side || k === 'skill' && !e.u.side) mark(); } });
    for (let i = 0; i < 7200; i++) { t += 1 / 60; if (i % 600 === 0) s.floor = floor; run.step(1 / 60); if (run.offer) run.choose(0); if (run.event) run.answer(run.event.opts.length - 1); if (!run.battle.units.some(u => u.side && u.hp > 0 && u.x < 4.6)) { see = null; done = false; } else see ??= t; }
    L.sort((a, b) => a - b); console.log(`出会いから一撃まで 中央${L[L.length >> 1].toFixed(2)}秒 9割${L[Math.floor(L.length * .9)].toFixed(2)}秒 (${L.length}回)`); assert.ok(L.length > 12 && L[Math.floor(L.length * .9)] < 0.35);
  }
});
test('加護の自動選択: 止まらずに選び続け、優先した加護を選ぶ。入れたままになる', () => {
  const s = C.fresh(0); s.auto = { on: true, like: ['fury'], ev: '' }; for (const h in s.lv) s.lv[h] = 60; let stop = 0, n = 0; const run = createRun(s, { rand: seeded(3), on: k => { if (k === 'blessed') n++; } }); for (let i = 0; i < 6000; i++) { run.step(0.05); if (run.phase === 'choose') stop++; if (run.event) run.answer(run.event.opts.length - 1); }
  assert.equal(stop, 0); assert.ok(n > 3, String(n)); assert.equal(C.autoPick(s, [BLESS[1], BLESS[0], BLESS[2]], Math.random).id, 'fury'); assert.deepEqual(C.clean(JSON.parse(JSON.stringify(s)), 1).auto, s.auto); assert.deepEqual(C.clean({ ...s, auto: { on: 1, like: ['x', 'fury', 'fury'] } }, 1).auto, { on: true, like: ['fury'], ev: '' });
});
const pool = [...Array(60).keys()], rich = lv => { const s = C.fresh(0); s.kills = 1e14; s.casino.lv = [lv, lv, lv, lv]; s.casino.best = [lv, lv, lv, lv]; return s; }, hold = r => r[0] === r[1] || r[0] === r[2] ? r.map(x => x === r[0]) : r[1] === r[2] ? [0, 1, 1] : [0, 0, 0];
test('カジノ: 100体で1玉。玉は賭けた分より減らず、持っている玉までなら、いくらでも賭けられる', () => {
  const r = seeded(99), s = C.fresh(0); s.kills = 250; assert.equal(K.balls(s), 2); assert.equal(K.toNext(s), 50); for (const [b, l] of [[0, 1], [-1, 1], [1.5, 1], [3, 1], [NaN, 1], [Infinity, 1], [1, 2], [1, 0], [1, undefined]]) { K.raceCard(s, 1, r, pool); assert.equal(K.spin(s, b, r, l), null); assert.equal(K.deal(s, b, r, l), false); assert.equal(K.fxOpen(s, 1, 5, b, l), false); assert.ok(b === 0 || l !== 1 || K.race(s, 0, b, r, 1) === null); }
  const big = rich(3); assert.equal(K.spin(big, K.balls(big) + 1, r, 3), null); assert.equal(K.spin(big, 1, r, 3), null); assert.ok(K.spin(big, K.balls(big), r, 3)); assert.equal(K.balls(big), 0); assert.equal(K.spin(big, 5, r, 3), null, '止め直す前に次は回せない');
  for (let i = 0; i < 20000; i++) { const k = i % 4, c = s.casino, lv = c.lv[k === 0 ? 0 : k === 1 ? 2 : k === 2 ? 1 : 3]; while (K.balls(s) < K.LOW[lv]) s.kills += 1e5; const bet = Math.max(K.LOW[lv], Math.min(K.MAX, Math.floor(K.balls(s) * r() ** 2))); if (k === 0) { assert.ok(K.spin(s, bet, r, lv)); K.respin(s, hold(c.sl.r), r); } if (k === 1) { K.raceCard(s, lv, r, pool); assert.ok(K.race(s, Math.floor(r() * 6), bet, r, lv)); } if (k === 2) { assert.ok(K.deal(s, bet, r, lv)); while (!c.bj.end) r() < .2 && K.canDouble(s) ? K.double(s) : r() < .5 ? K.hit(s) : K.stand(s); } if (k === 3) { K.fxOpen(s, r() < .5 ? 1 : -1, K.LEVER[i % 3], bet, lv); for (let q = 0; q < 20; q++) K.fxTick(s, r); K.fxClose(s); }
    assert.ok(Number.isInteger(c.net) && K.balls(s) >= 0 && c.lv.every((v, q) => v >= 1 && v <= 10 && c.best[q] >= v), `${k} ${c.net} ${c.lv}`); if (i % 500 === 0) assert.deepEqual(C.clean(JSON.parse(JSON.stringify(s)), 1).casino, c); }
  assert.equal(K.total([0, 12]).n, 21); { const q = rich(1), c = q.casino, set = (me, foe, lv) => { c.shoe = { lv, d: Array(30).fill(1) }; c.bj = { lv, bet: 1e6, me, foe, end: '', back: 0, cut: 0, move: 0 }; }; set([1, 2, 3, 4], [9, 22], 1); K.hit(q); assert.equal(c.bj.end, 'five'); assert.equal(c.bj.back, 2e6); assert.equal(C.clean(JSON.parse(JSON.stringify(q)), 1).casino.bj.end, 'five'); set([9, 7], [22, 20], 1); K.stand(q); assert.equal(c.bj.end, 'even'); assert.equal(c.bj.back, 2e6); set([9, 7], [22, 20], 5); K.stand(q); assert.equal(c.bj.end, 'push'); }
  { const q = rich(1), c = q.casino; c.sl = { lv: 1, bet: 1e9, r: [5, 5, 5] }; K.respin(q, [1, 1, 1], r); assert.equal(c.lv[0], 1, '大金を賭けても、1回では上がらない'); assert.equal(c.g[0], 5); c.net = K.MAX; c.sl = { lv: 1, bet: K.MAX, r: [0, 0, 0] }; const x = K.respin(q, [1, 1, 1], r); assert.equal(x.back, K.MAX); assert.ok(K.balls(q) <= K.MAX + K.earned(q)); } assert.equal(K.total([0, 13, 8]).n, 21); assert.equal(K.total([9, 22, 1]).n, 22);
});
test('カジノ: 勝ち越すと昇格、負け越すと降格。下の卓では動かない', () => {
  const s = rich(2), c = s.casino, play = (o, lv) => { c.sl = { lv, bet: K.HIGH[lv], r: o ? [5, 5, 5] : [0, 1, 2] }; c.net -= K.HIGH[lv]; return K.respin(s, [1, 1, 1], Math.random).move; }; play(1, 1); assert.equal(c.g[0], 0); let n = 0; while (!play(1, 2)) n++; assert.equal(c.lv[0], 3); assert.equal(n, K.UP - 1); n = 0; while (!play(0, 3)) n++; assert.equal(n, K.DOWN - 1); assert.equal(c.lv[0], 2); assert.equal(c.best[0], 3); assert.equal(K.grade(s), 5);
  c.lv[0] = 1; c.g[0] = 0; for (let i = 0; i < 50; i++) play(0, 1); assert.equal(c.lv[0], 1); c.sl = { lv: 1, bet: 5, r: [0, 0, 0] }; assert.equal(K.respin(s, [1, 1, 1], Math.random).move, 3); assert.equal(c.lv[0], 4); c.lv[0] = 10; c.g[0] = 0; while (!c.star[0]) play(1, 10) || (c.g[0] += 5000); assert.equal(c.lv[0], 10);
});
test('カジノ: なんとなく遊ぶと減り、読んで遊ぶと増える。どの格でも当たりすぎない', () => {
  const r = seeded(41); for (const lv of [1, 5, 10]) { const s = rich(lv), c = s.casino, b = K.HIGH[lv], fix = () => { c.lv.fill(lv); c.g.fill(0); }; let back = 0, lazy = 0, smart = 0, n = 0; for (let i = 0; i < 3e5; i++) { const q = K.spin(s, b, r, lv); back += K.respin(s, hold(q.r), r).back; fix(); } assert.ok(back / 3e5 / b > .9 && back / 3e5 / b < 1.06, `スロット 格${lv} ${back / 3e5 / b}`);
    for (let i = 0; i < 6e4; i++) { const O = K.oddsOf(K.raceCard(s, lv, r, pool), lv), best = O.reduce((a, x, q) => x.p * x.odds > O[a].p * O[a].odds ? q : a, 0), good = O[best].p * O[best].odds > 1.05, R = K.race(s, good ? best : Math.floor(r() * O.length), b, r, lv); fix(); if (good) { smart += R.back / b; n++; } else lazy += R.back / b; if (i < 300) { assert.equal(new Set(R.order).size, K.FIELD[lv]); assert.equal(R.time.indexOf(Math.min(...R.time)), R.order[0]); for (let t = 0; t < 12; t += .5) for (let k = 0; k < O.length; k++) { const x = K.runAt(R, k, t); assert.ok(x >= 0 && x <= 1); } } } assert.ok(lazy / (6e4 - n) < .9 && smart / n > 1.01 && smart / n < 1.35, `かけっこ 格${lv} ${lazy / (6e4 - n)} ${smart / n}`); }
});
test('カジノ: 途中で閉じても続きから。こわれた記録と、よその番付の値は直す', () => {
  const r = seeded(5), s = C.fresh(0); s.kills = 1000; do { s.casino.bj = null; s.casino.net = 0; K.deal(s, 4, r, 1); } while (s.casino.bj.end); K.fxOpen(s, -1, 20, 3, 1); K.raceCard(s, 1, r, pool); s.casino.rec = { '5_2': [3, 1, 1] }; assert.equal(K.balls(s), 3); const o = C.clean(JSON.parse(JSON.stringify(s)), 1); assert.deepEqual(o.casino, s.casino); K.stand(o); assert.ok(o.casino.bj.end);
  const bad = C.clean({ ...JSON.parse(JSON.stringify(s)), casino: { net: -1e9, bj: { me: [1, 1], foe: [2, 3], deck: [] }, fx: { p: 'x', pos: { lev: 999 } } } }, 1).casino; assert.equal(bad.net, -10); assert.equal(bad.bj, null); assert.equal(bad.fx.pos, null); assert.equal(bad.fx.p, 100); const w = C.clean({ ...JSON.parse(JSON.stringify(s)), casino: { net: 7, n: 3, lv: [99, 'x', -4], g: [1e99, {}], pot: [NaN, 1e99], sl: { r: [9, 9, 9] }, cards: [{ c: 9 }, { c: 1, who: [1, 1], f: [0, 0] }], rec: { '5_9': [1], __proto__: 3, '1_1': ['a', 9] }, star: 4 } }, 1).casino; assert.deepEqual(w.lv, [10, 1, 1, 1]); assert.equal(w.net, 7); assert.equal(w.sl, null); assert.ok(w.cards.every(x => x === null)); assert.deepEqual(w.rec, { '1_1': [0, 0, 0] });
  const old = JSON.parse(JSON.stringify(s)); delete old.casino; delete old.auto; const v = C.clean(old, 1); assert.equal(K.balls(v), 10); assert.equal(v.auto.on, false);
  const S = freshSocial(), now = 1e12; assert.equal(readCamp({ ...body(S, s), t: now }, now).balls, K.balls(s)); s.casino.spent = 2; assert.equal(readCamp({ ...body(S, s), t: now }, now).balls, K.balls(s), '使うと減る'); assert.equal(readCamp({ ...body(S, { ...C.fresh(0), kills: 300 }), t: now }, now).balls, 3, '遊んでいなくても載る'); assert.equal(readCamp({ ...body(S, s), o: [55, 3], t: now }, now).balls, null, '古い版の数は混ぜない'); assert.equal(readCamp({ ...body(S, C.fresh(0)), t: now }, now).balls, null); assert.equal(readCamp({ ...body(S, s), o: ['<b>'], t: now }, now).balls, null);
});
