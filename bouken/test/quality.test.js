import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTuner, resOf } from '../src/quality.js';
const run = (cost, sec = 60) => { let r = 1; const log = [], q = createTuner(v => { r = v; log.push(v); }); q.start(true); for (let t = 0; t < sec;) { const dt = Math.max(1 / 60, cost(r)); q.frame(dt); t += dt; } return { r, log, q }; };
test('解像度の自動: 速ければ変えず、絵が重い時だけ下げ、下げても速くならなければ戻す', () => {
  assert.deepEqual(run(() => 0).log, []); assert.deepEqual(run(r => .03 * r * r).log, [.75]); assert.equal(run(r => .2 * r * r).r, .5); assert.deepEqual(run(() => .05).log, [.75, 1]); assert.ok(Math.abs(run(() => .05).q.fps - 20) < 1);
  const log = [], q = createTuner(v => log.push(v)); q.start(false); for (let i = 0; i < 900; i++) q.frame(.1); assert.deepEqual(log, []); q.start(true); for (let i = 0; i < 900; i++) q.frame(i % 20 ? 1 / 60 : 5); assert.deepEqual(log, [], '隠していた間は数えない'); assert.equal(resOf('<x>')[0], 'auto'); assert.equal(resOf(null)[0], 'auto');
});
