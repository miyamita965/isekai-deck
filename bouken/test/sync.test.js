import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import mqtt from 'mqtt';
import { broker } from '../tools/hub.mjs';
import { createSync, newLink, cleanLink, host, join, secret, isSecret, cmp } from '../src/sync.js';
const zz = ms => new Promise(r => setTimeout(r, ms)), hubsOf = (...b) => b.map(h => [h.url]), open = []; after(() => { for (const y of open) y.close(); });
async function dev(hubs, link, o = {}) { // 端末のまね。記録は {n: 進み}
  const d = { n: o.n || 0, rest: '', asked: 0, link }; d.y = await createSync({ connect: mqtt.connect, hubs, link, name: o.name || '端末', wait: 250, limit: 900, get: () => ({ n: d.n }), blank: x => x.n === 0, on: { adopt: x => { d.n = x.n; d.got = (d.got || 0) + 1; }, rest: n => { d.rest = n; }, choose: async r => { d.asked++; d.saw = r.data.n; return o.pick || 'mine'; }, keep: l => { d.saved = JSON.stringify(l); }, newer() {} } }); open.push(d.y); d.play = (n, sec = 5) => { d.n = n; d.y.play(sec); }; d.again = (x = {}) => dev(hubs, cleanLink(JSON.parse(d.saved)), { ...o, n: d.n, ...x }); return d;
}
for (const keep of [true, false]) test(`開いた端末に続きが移り、元の端末は休む(内容を${keep ? '残す' : '残さない'}サーバー)`, async () => {
  const h = await broker(0, keep), H = hubsOf(h), a = await dev(H, newLink(), { name: 'パソコン' }); await a.y.take(); a.play(10);
  const b = await dev(H, newLink(a.link.k), { name: 'スマホ' }); await b.y.take(); await zz(150); assert.equal(b.n, 10); assert.equal(a.y.mode, 'rest'); assert.equal(a.rest, 'スマホ'); assert.equal(b.y.mode, 'on');
  b.play(25); b.y.push(); await zz(200); assert.equal(a.n, 25); b.play(31); await a.y.take(); await zz(150); assert.equal(a.n, 31); assert.equal(b.y.mode, 'rest'); assert.equal(a.asked + b.asked, 0);
});
test('相手が閉じていても、残った記録から続く', async () => {
  const h = await broker(), H = hubsOf(h), a = await dev(H, newLink()); await a.y.take(); a.play(40, 20); await a.y.push(); await zz(150); a.y.close(); const b = await dev(H, newLink(a.link.k)); await b.y.take(); assert.equal(b.n, 40); b.play(50); await b.y.push(); await zz(150); b.y.close(); const c = await a.again(); await c.y.take(); assert.equal(c.n, 50); assert.equal(c.asked, 0);
});
for (const pick of ['mine', 'theirs']) test('別々に進んだら必ずたずね、選んだほう(' + pick + ')に両方がそろう', async () => {
  const h = await broker(), H = hubsOf(h), dead = [['ws://127.0.0.1:9']], a = await dev(H, newLink()); await a.y.take(); a.play(5); await a.y.push(); await zz(120); const b = await dev(H, newLink(a.link.k)); await b.y.take(); b.y.close();
  const b2 = await dev(dead, cleanLink(JSON.parse(b.saved)), { n: b.n }); await b2.y.take(); b2.play(70, 600); b2.y.push(); await zz(80); b2.y.close(); await a.y.take(); a.play(33, 300); await a.y.push(); await zz(150);
  const b3 = await dev(H, cleanLink({ ...b2.link }), { n: 70, pick }); await b3.y.take(); await zz(200); assert.equal(b3.asked, 1); assert.equal(b3.saw, 33); const want = pick === 'mine' ? 70 : 33; assert.equal(b3.n, want); assert.equal(a.n, want); assert.equal(a.asked, 0);
});
test('始めたばかりの端末は、たずねずに相手へ合わせる。遊んでいた端末ならたずねる', async () => {
  const h = await broker(), H = hubsOf(h), a = await dev(H, newLink()); await a.y.take(); a.play(60); const b = await dev(H, { ...newLink(a.link.k), loose: 1e9 }, { n: 0 }); await b.y.take(); assert.deepEqual([b.n, b.asked], [60, 0]); const c = await dev(H, { ...newLink(a.link.k), loose: 1e9 }, { n: 8, pick: 'theirs' }); await c.y.take(); assert.deepEqual([c.n, c.asked], [60, 1]);
  const h2 = await broker(), p = await dev(hubsOf(h2), newLink(), { n: 0 }); await p.y.take(); const q = await dev(hubsOf(h2), { ...newLink(p.link.k), loose: 1e9 }, { n: 44 }); await q.y.take(); await zz(200); assert.deepEqual([q.n, q.asked, p.n], [44, 0, 44]); // 見せた側が空なら、読みとった側を残す
});
test('2台を同時に開いても、片方だけが動く', async () => { const h = await broker(), H = hubsOf(h), a = await dev(H, newLink()); await a.y.take(); a.play(9); await a.y.push(); await zz(120); a.y.close(); const b = await a.again(), c = await dev(H, newLink(a.link.k)); await Promise.all([b.y.take(), c.y.take()]); await zz(500); assert.deepEqual([b.y.mode, c.y.mode].sort(), ['on', 'rest']); assert.equal(b.asked + c.asked, 0); assert.deepEqual([b.n, c.n], [9, 9]); });
test('閉じる直前の少しが届いていなくても、たずねずに続く。長く遊んだ分ならたずねる', async () => {
  for (const [sec, asks] of [[20, 0], [900, 1]]) { const h = await broker(), H = hubsOf(h), a = await dev(H, newLink()); await a.y.take(); a.play(30); await a.y.push(); await zz(120); a.y.close(); const b = await dev(H, newLink(a.link.k)); await b.y.take(); b.play(45); await b.y.push(); await zz(120); b.y.close();
    const l = JSON.parse(a.saved), a2 = await dev(H, cleanLink({ ...l, vv: { ...l.vv, [l.dev]: l.vv[l.dev] + 1 }, loose: sec }), { n: 31, pick: 'theirs' }); await a2.y.take(); assert.deepEqual([a2.n, a2.asked], [45, asks]); }
});
test('返事が遅れて届いても、直前まで遊んだ分が残る', async () => {
  const h = await broker(), H = hubsOf(h), a = await dev(H, newLink()); await a.y.take(); a.play(32); await a.y.push(); await zz(120);
  const slow = (...x) => { const c = mqtt.connect(...x), pub = c.publish.bind(c); c.publish = (t, m, o, f) => { setTimeout(() => pub(t, m, o, f), t.endsWith('/doc') ? 600 : 0); return c; }; return c; };
  const b = { n: 0 }, l = newLink(a.link.k); b.y = await createSync({ connect: slow, hubs: H, link: l, name: 'b', wait: 250, limit: 900, get: () => ({ n: b.n }), on: { adopt: x => { b.n = x.n; }, rest() {}, choose: async () => 'mine', keep() {}, newer() {} } }); open.push(b.y); await b.y.take(); assert.equal(b.n, 32); await zz(700); b.n = 40; b.y.play(5);
  await a.y.take(); await zz(1500); assert.equal(a.n, 40); assert.equal(a.y.mode, 'on'); assert.equal(b.y.mode, 'rest'); assert.equal(a.asked, 0);
});
test('問いかけが届かず両方が動いても、進んだ記録は黙って消えない', async () => {
  const h = await broker(), H = hubsOf(h), k = secret(), a = await dev(H, { ...newLink(k), loose: 1e9 }, { n: 500, pick: 'mine' }), b = await dev(H, { ...newLink(k), loose: 1e9 }, { n: 7, pick: 'theirs' }); await Promise.all([a.y.take(), b.y.take()]); await zz(500); assert.ok(a.asked + b.asked > 0); assert.equal(a.n, 500); assert.equal(b.n, 500);
});
test('つながらなくても遊べて、あとからつながると渡る', async () => { const a = await dev([['ws://127.0.0.1:9']], newLink()); const t = Date.now(); await a.y.take(); assert.ok(Date.now() - t < 2000); assert.equal(a.y.mode, 'on'); a.play(12, 30); a.y.push(); await zz(50); assert.ok(a.link.loose >= 30); });
test('一度きりの合言葉で鍵が渡り、中継サーバーには中身が見えず、にせ物は無視される', async () => {
  const h = await broker(), H = hubsOf(h), key = secret(), once = secret(); let who = '', n = 0; const seen = []; h.a.on('publish', p => { if (p.topic.startsWith('bouken')) seen.push(p.topic + p.payload.toString('latin1')); });
  const g = await host({ connect: mqtt.connect, hubs: H, once, key, name: 'パソコン', on: { joined: x => { who = x; n++; } } }), r = await join({ connect: mqtt.connect, hubs: H, once, name: 'スマホ' }); assert.equal(r.k, key); assert.equal(r.name, 'パソコン'); assert.equal(who, 'スマホ');
  assert.equal(await join({ connect: mqtt.connect, hubs: H, once, name: '他人', limit: 700 }), null); assert.equal(n, 1); g.close(); assert.equal(await join({ connect: mqtt.connect, hubs: H, once: secret(), name: 'x', limit: 400 }), null);
  const a = await dev(H, newLink(key)); await a.y.take(); a.play(77); await a.y.push(); await zz(100); const all = seen.join(); assert.ok(seen.length > 2 && !all.includes(key) && !all.includes(once) && !all.includes('"n"')); const topic = seen.at(-1).match(/^bouken\/sync\/[0-9a-f]{32}\/doc/)[0]; h.a.publish({ topic, payload: Buffer.from('x'.repeat(80)), retain: true, qos: 0 }, () => {}); await zz(120); assert.equal(a.n, 77); const b = await dev(H, newLink(key)); await b.y.take(); assert.equal(b.n, 77);
  assert.ok(isSecret(once) && !isSecret('x') && !cleanLink({ k: 1 })); assert.deepEqual([cmp({ a: 2 }, { a: 1 }), cmp({ a: 1 }, { a: 1 }), cmp({ a: 1 }, { a: 1, b: 1 }), cmp({ a: 2 }, { b: 1 })], [1, 0, -1, 2]);
});
