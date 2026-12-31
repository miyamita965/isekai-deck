import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim.js';
import { SEATS, SPOT, PASS, shown } from '../src/layout.js';
import { UPGRADES, fresh, rules, perMinute } from '../src/game.js';

export const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const at = n => { const s = fresh(0); s.owned = UPGRADES.slice(0, n).map(u => u.id); return s; };
const run = (s, sec, seed, fps = 30) => { const got = { coins: 0, n: 0 }; const sim = createSim(new Set(s.owned), rules(s), { pay: p => { got.coins += p.coins; got.n++; } }, seeded(seed)); for (let i = 0; i < sec * fps; i++) sim.step(1 / fps); return { sim, got }; };

for (const n of [0, 4, 7, 11, 15, 20, 26]) {
  test(`品物${n}個: どこへも歩いて行け、10分間客が回る`, () => {
    const s = at(n), own = new Set(s.owned), { sim } = run(s, 1, 1);
    const goals = { ...SPOT, ...Object.fromEntries(SEATS.filter(q => shown(q, own)).map((q, i) => ['seat' + i, q.at])), ...Object.fromEntries(PASS.filter(q => shown(q, own)).map((q, i) => ['pass' + i, [q.x, 0]])) };
    for (const [k, g] of Object.entries(goals)) { assert.ok(sim.nav.free(...g), `${k} が家具と重なっている`); assert.ok(sim.nav.find(SPOT.doorOut, g), `${k} へ行けない`); }
    let last = 0; for (let m = 0; m < 10; m++) { for (let i = 0; i < 1800; i++) sim.step(1 / 30); assert.ok(sim.served > last, `${m}分目に止まった`); last = sim.served; }
  });
  test(`品物${n}個: 毎分の見込みが実際の稼ぎと近い`, () => {
    const s = at(n), { got } = run(s, 1200, 9 + n), real = got.coins / 20, guess = perMinute(s);
    console.log(`品物${n}: 実際 ${real.toFixed(0)}/分 見込み ${guess.toFixed(0)}/分 (${(guess / real * 100).toFixed(0)}%) 客 ${(got.n / 20).toFixed(1)}/分`);
    assert.ok(guess / real > 0.75 && guess / real < 1.2);
  });
}
test('品物がそろうと席がよく埋まり、めり込み続けない', () => {
  const { sim } = run(at(26), 60, 5); let seated = 0, clash = 0; const n = 9000;
  for (let i = 0; i < n; i++) {
    sim.step(1 / 30); seated += sim.seats.filter(s => s.guest?.sitting).length;
    const w = sim.agents; if (w.some((a, j) => w.some((b, k) => k > j && Math.hypot(a.x - b.x, a.z - b.z) < 0.55))) clash++;
  }
  console.log(`平均着席 ${(seated / n).toFixed(1)}/8 重なり時間 ${(clash / n * 100).toFixed(1)}%`);
  assert.ok(seated / n > 4.5); assert.ok(clash / n < 0.15);
});
