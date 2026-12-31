import { test } from 'node:test';
import assert from 'node:assert/strict';
import mqtt from 'mqtt';
import { broker } from '../tools/hub.mjs';
import { createNet, identity, newKey, seal } from '../src/net.js';
import * as S from '../src/social.js';
import { fresh } from '../src/game.js';

const until = async (f, ms = 4000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 20)); } return true; };
const body = n => ({ v: 1, name: [n, 0, 0], o: ['board'], d: [1, 1, 1], n: 0, w: 5 });
async function player(hubs, key, shops, extra = {}) {
  const me = await identity(key || await newKey()), P = { me, shops: {}, gone: [], mail: [] };
  P.net = createNet({ connect: mqtt.connect, hubs: hubs.map(b => [b.url]), me, shops, patch: 150, on: { shop: (id, b) => { P.shops[id] = b; }, gone: id => { P.gone.push(id); delete P.shops[id]; }, mail: (f, b) => P.mail.push([f, b]), state() {} }, ...extra });
  await P.net.ready; if (hubs.length) assert.ok(await until(() => P.net.up === hubs.length)); return P;
}
test('持ち主が不在でも店が見え、差し入れは後から届く', async () => {
  const b = await broker(), key = await newKey(), a = await player([b], key); await a.net.post(body(1)); await until(() => false, 150); a.net.close();
  const c = await player([b]); assert.ok(await until(() => c.shops[a.me.id])); assert.deepEqual(c.shops[a.me.id].name, [1, 0, 0]);
  await c.net.mail(a.me.id, { v: 1, name: [2, 0, 0], l: 1, g: 1, k: 'stew' }); await until(() => false, 150); c.net.close();
  const a2 = await player([b], key); assert.equal(a2.me.id, a.me.id); assert.ok(await until(() => a2.mail.length)); assert.equal(a2.mail[0][0], c.me.id); a2.net.close(); await b.stop();
});
test('中継サーバーの中身が消えても、見た人の端末から戻る', async () => {
  const b1 = await broker(), a = await player([b1]); await a.net.post(body(3)); const c = await player([b1]); assert.ok(await until(() => c.shops[a.me.id])); a.net.close(); const cache = JSON.parse(JSON.stringify(c.net.cache())); c.net.close(); await b1.stop();
  const b2 = await broker(), c2 = await player([b2], null, cache); await until(() => false, 500); c2.net.close(); // a は一度もつながない
  const d = await player([b2]); assert.ok(await until(() => d.shops[a.me.id]), 'a の店が戻っていない'); d.net.close(); await b2.stop();
});
test('なりすまし、書き換え、古い内容への巻き戻しは無視する', async () => {
  const b = await broker(), a = await player([b]), evil = await identity(await newKey()), c = await player([b]); await a.net.post(body(4)); assert.ok(await until(() => c.shops[a.me.id]));
  const T = 'shokudo/1/shop/' + a.me.id, good = a.net.known.get(a.me.id).raw, raw = await mqtt.connectAsync(b.url), put = (t, m) => raw.publishAsync(t, m, { retain: true, qos: 1 });
  await put(T, await seal(evil, T, { ...body(9), t: Date.now() + 5 })); await put(T, good.replace('board', 'mirax')); await put(T, 'こわれた'); await put(T, '{"k":1}'); await put(T, 'x'.repeat(9000));
  await put('shokudo/1/shop/' + evil.id, good); await put(T, await seal(a.me, T, { ...body(8), t: 1000 })); await put(T, await seal(a.me, T, { ...body(8), t: Date.now() + 9e8 }));
  await until(() => false, 300); assert.deepEqual(c.shops[a.me.id].name, [4, 0, 0]); assert.equal(Object.keys(c.shops).length, 1);
  const m = 'shokudo/1/mail/' + c.me.id + '/' + a.me.id; await put(m, await seal(evil, m, { v: 1, to: c.me.id, l: 9, g: 9, t: Date.now() })); await until(() => false, 200); assert.equal(c.mail.length, 0);
  await raw.endAsync(); a.net.close(); c.net.close(); await b.stop();
});
test('やめた店は消え、ほかの端末が復活させない', async () => {
  const b = await broker(), a = await player([b]); await a.net.post(body(5)); const c = await player([b]); assert.ok(await until(() => c.shops[a.me.id])); await a.net.leave(); assert.ok(await until(() => c.gone.includes(a.me.id))); await until(() => false, 300);
  const d = await player([b]); await until(() => false, 300); assert.equal(d.shops[a.me.id], undefined); c.net.close(); d.net.close(); await b.stop();
});
test('内容を残さない中継サーバーでも、両方が開いていれば互いに見える', async () => {
  const b = await broker(0, false), a = await player([b]); await a.net.post(body(6)); await until(() => false, 200); // PC が先
  const c = await player([b]); await c.net.post(body(7)); // スマホが後
  assert.ok(await until(() => a.shops[c.me.id]), '先の人から後の人が見えない'); assert.ok(await until(() => c.shops[a.me.id]), '後の人から先の人が見えない');
  a.net.close(); const d = await player([b]); assert.ok(await until(() => d.shops[a.me.id], 6000), '見た人が代わりに教えてくれない'); c.net.close(); d.net.close(); await b.stop();
});
test('内容を残さない中継サーバーでも、不在中の差し入れは次に会ったとき届く', async () => {
  const b = await broker(0, false), key = await newKey(), a = await player([b], key); await a.net.post(body(1)); const c = await player([b]); assert.ok(await until(() => c.shops[a.me.id])); a.net.close(); await until(() => false, 100);
  await c.net.mail(a.me.id, { v: 1, name: [2, 0, 0], l: 0, g: 1, k: 'stew' }); await until(() => false, 150); const a2 = await player([b], key); assert.ok(await until(() => a2.mail.length)); a2.net.close(); c.net.close(); await b.stop();
});
test('一部の中継サーバーが止まっていても遊べる', async () => {
  const b = await broker(), dead = { url: 'ws://127.0.0.1:9' }, me = await identity(await newKey()); let up = 0; const n = createNet({ connect: mqtt.connect, hubs: [[dead.url], [b.url]], me, on: { shop() {}, gone() {}, mail() {}, state() { up = n.up; } } });
  assert.ok(await until(() => up === 1)); n.close(); await b.stop();
});
test('いいね・差し入れ: 1日の制限、二重に数えない、変な値を受け付けない', () => {
  const A = S.freshSocial(), B = S.freshSocial(), s = fresh(0), a = 'a'.repeat(20), b = 'b'.repeat(20), now = 1e12, D = 864e5;
  const m = S.send(A, b, 'gift', 'stew', now); assert.ok(m); assert.equal(S.send(A, b, 'gift', 'stew', now), null); const e = S.receive(B, a, m, s, now); assert.equal(e.g, 1); assert.ok(e.c > 0); assert.equal(S.receive(B, a, m, s, now), null);
  S.send(A, b, 'gift', 'burger', now + D); const m3 = S.send(A, b, 'gift', 'burger', now + 2 * D); assert.equal(S.receive(B, a, m3, s, now + 2 * D).g, 2);
  assert.equal(S.receive(B, a, { ...m, g: 1e9 }, s, now).g, 3); assert.equal(S.receive(B, a, { ...m, g: 'x' }, s, now), null); assert.equal(S.receive(B, a, { ...m, name: ['<b>', 0, 0], g: 2e9 }, s, now), null);
  for (let i = 0; i < 12; i++) S.send(A, String(i).padStart(20, '0'), 'gift', 'burger', now + 9 * D); assert.equal(A.sent, 10);
  const shop = S.readShop({ v: 1, name: [0, 0, 0], o: ['board', '<img>'], d: [1e9, 'x'], n: -4, w: 1, t: 5 }, now); assert.deepEqual([shop.s.owned, shop.s.dish.burger, shop.s.shops], [['board'], 500, 0]); assert.equal(S.readShop({ v: 1, name: 'x' }, now), null);
  assert.equal(S.cleanSocial({ v: 1, on: true, log: [{ id: '<', name: 1 }], out: { x: 1 } }).on, false);
});
