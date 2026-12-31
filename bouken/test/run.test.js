import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core.js';
import { createRun } from '../src/run.js';
import { HEROES } from '../src/data.js';
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function play(min, seed, busy, s = C.fresh(0)) {
  const r = seeded(seed), log = [], ev = { wipe: 0, item: 0, loot: 0, offer: 0, rare: 0 }; const run = createRun(s, { rand: r, on: (k, e) => { if (k in ev) ev[k]++; if (k === 'item' && e.i.r > 2) ev.rare++; } });
  for (let i = 0; i < min * 60 * 20; i++) {
    run.step(1 / 20); if (i % 20) continue; const t = i / 1200; if (Number.isInteger(t / (min / 6))) log.push(`${t}分:${s.best}階 宝${C.hoardCount(s)}`);
    if (busy) { for (const u of run.battle.units) if (!u.side && !u.cd && u.hero !== 'gareth') run.cast(u.id); if (run.offer) run.choose(0); }
    if (i % (busy ? 100 : 1200) === 0) { s.party = s.top >= 6 ? ['gareth', 'leaf', 'mira'] : s.top >= 3 ? ['gareth', 'bard', 'leaf'] : s.party; if (busy) for (let q = 0; q < 4; q++) while (C.fuse(s, q, r)); C.wearBest(s); for (;;) { const h = [...s.party].sort((a, b) => s.lv[a] - s.lv[b])[0]; if (!C.levelUp(s, h)) break; } run.refresh(); }
  }
  return { s, ev, log };
}
test('10分で十分に進み、宝が山になる', () => {
  for (const busy of [false, true]) { const { s, ev, log } = play(10, 5, busy); console.log((busy ? 'よく触る ' : '放置ぎみ ') + log.join(' / ') + ` → ${s.best}階 Lv${s.party.map(h => s.lv[h])} 宝${C.hoardCount(s)} 装備${ev.item}(英雄以上${ev.rare}) 全滅${ev.wipe} 加護${ev.offer}`);
    assert.ok(s.best >= 6 && s.best < 40); assert.ok(C.hoardCount(s) > 150); assert.ok(ev.item >= 12); }
});
test('1時間続けても止まらず、奉納でまた伸びる', () => {
  const a = play(60, 9, true); console.log('1時間 ' + a.log.join(' / ') + ` → ${a.s.best}階 宝${C.hoardCount(a.s)} 全滅${a.ev.wipe} 星${C.riteStars(a.s)}`); const top = a.s.best; assert.ok(C.rite(a.s) > 0); assert.equal(C.hoardCount(a.s), 0);
  const b = play(20, 3, true, a.s); console.log('奉納後20分 ' + b.log.join(' / ')); assert.ok(b.s.best > 5 && top > 15);
});
test('まっすぐ歩き続け、道ばたの宝箱も開く', () => {
  const s = C.fresh(0), r = seeded(4); let move = 0, find = 0, far = 0, stuck = 0, worst = 0; const run = createRun(s, { rand: r, on: k => { if (k === 'find') find++; } });
  for (let i = 0; i < 6000; i++) { run.step(0.05); if (run.battle.v) { move++; stuck = 0; } else worst = Math.max(worst, ++stuck); for (const u of run.battle.units) if (!u.side && u.hp > 0) far = Math.max(far, Math.abs(u.x)); if (i % 100 === 0) { C.wearBest(s); while (C.levelUp(s, [...s.party].sort((a, b) => s.lv[a] - s.lv[b])[0])); run.refresh(); } }
  console.log(`歩き: 時間の${Math.round(move / 60)}% ${Math.round(s.walk)}歩 宝箱など${find} 最長の足止め${worst / 20}秒`); assert.ok(move > 4500); assert.ok(find > 5); assert.ok(far < 7.5); assert.ok(worst < 700);
});
