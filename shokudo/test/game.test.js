import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim.js';
import * as G from '../src/game.js';
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// 見えている中でいちばん安い物を買い続ける人に、実際の店で遊んでもらう
function play(min, seed, tips, invite) {
  const s = G.fresh(0), rnd = seeded(seed), log = []; let sim;
  const pay = p => { s.coins += p.coins; s.served++; if (p.tip && tips) s.coins += p.coins * G.TIP; };
  sim = createSim(new Set(), G.rules(s), { pay }, rnd);
  for (let i = 0; i < min * 60 * 15; i++) {
    sim.step(1 / 15); if (i % 8) continue; if (invite && i % 45 === 0) sim.invite();
    const c = [...G.UPGRADES.filter(u => !G.has(s, u.id) && G.has(s, u.after)).map(u => [G.costOf(s, u), () => G.buy(s, u.id), u.name]), ...Object.keys(G.DISHES).filter(d => G.dishOpen(s, d)).map(d => [G.dishCost(s, d), () => G.train(s, d), ''])].sort((a, b) => a[0] - b[0])[0];
    if (c && s.coins >= c[0]) { c[1](); log.push([i / 15, c[2]]); sim.update(new Set(s.owned), G.rules(s)); }
  }
  return { s, log };
}
test('最初の10分で、飽きない間隔で物が増える', () => {
  for (const [who, tips, invite, least] of [['放置ぎみ', false, false, 7], ['よく触る', true, true, 9]]) {
    const { s, log } = play(10, 4, tips, invite), t = log.map(l => l[0]), gap = Math.max(...t.map((x, i) => x - (t[i - 1] || 0)));
    console.log(`${who}: 最初の買い物 ${t[0].toFixed(0)}秒 10分で品物${s.owned.length} 買い物${t.length} 最長の待ち ${gap.toFixed(0)}秒 料理Lv ${Object.values(s.dish)}`);
    assert.ok(t[0] < 40); assert.ok(s.owned.length >= least); assert.ok(t.length >= least + 5); assert.ok(gap < 120);
  }
});
test('続けると全部そろい、2号店を開ける', () => {
  const { s, log } = play(90, 8, true, true); const all = log.filter(l => l[1]);
  console.log('品物の時刻(分): ' + all.map(l => (l[0] / 60).toFixed(0)).join(' ') + ` 毎分 ${G.fmt(G.perMinute(s))}`);
  assert.equal(s.owned.length, G.UPGRADES.length); s.coins = G.nextShopCost(s); const before = G.fresh(0); assert.ok(G.openShop(s));
  assert.equal(s.owned.length, 0); assert.ok(G.perMinute(s) > G.perMinute(before) * 2.5);
});
test('買い物: 足りない、二重、順番違いは買えない', () => {
  const s = G.fresh(0); assert.ok(!G.buy(s, 'board')); s.coins = 1e9; assert.ok(G.buy(s, 'board')); const c = s.coins; assert.ok(!G.buy(s, 'board')); assert.equal(s.coins, c);
  assert.ok(!G.buy(s, 'shino')); assert.ok(!G.buy(s, 'なにか')); assert.ok(!G.train(s, 'dinner')); assert.ok(!G.openShop(s));
});
test('留守番: 8時間まで、時計が戻っても減らない', () => {
  const s = G.fresh(1e12); assert.equal(G.away(s, 1e12 - 5e6).coins, 0);
  const h8 = G.away(s, 1e12 + 8 * 36e5).coins; assert.ok(h8 > 0); assert.equal(G.away(s, 1e12 + 99 * 36e5).coins, h8);
  s.owned = G.UPGRADES.slice(0, 5).map(u => u.id); assert.ok(G.away(s, 1e12 + 8 * 36e5).coins < G.UPGRADES.reduce((t, u) => t + u.cost, 0) / 4, '序盤の留守番で一気に進みすぎる');
});
test('保存データ: 往復できて、壊れていても動く', () => {
  const s = G.fresh(5); s.coins = 123.5; s.owned = ['board', 'mira']; s.dish.stew = 4; assert.deepEqual(G.decode(G.encode(s), 5), s);
  assert.equal(G.decode('こわれた', 5), null); assert.equal(G.decode(btoa('null'), 5), null);
  const b = G.clean({ v: 1, coins: 'x', owned: ['board', 'board', '__proto__', 7], dish: { burger: -3 }, last: 1e99, shops: 1e9 }, 5);
  assert.deepEqual([b.coins, b.owned, b.dish.burger, b.last, b.shops], [0, ['board'], 1, 5, 20]);
});
