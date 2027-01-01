import { test } from 'node:test';
import assert from 'node:assert/strict';
import mqtt from 'mqtt';
import { broker } from '../tools/hub.mjs';
import { createNet, identity, newKey } from '../src/net.js';
import * as S from '../src/social.js';
import * as C from '../src/core.js';
import { pack, unpack } from '../src/store.js';
const now = Date.UTC(2027, 0, 5), A = 'a'.repeat(20), B = 'b'.repeat(20), item = (s, t, r, l) => { const i = { i: s.uid++, t, r, l, a: 0, q: 5 }; s.bag.push(i); return i; };
const pair = () => [A, B].map(id => ({ id, S: S.freshSocial(), s: Object.assign(C.fresh(now), { top: 20, best: 20, floor: 20 }) }));
const post = (from, to, t = now) => S.receive(to.S, to.s, from.id, JSON.parse(JSON.stringify(S.letter(from.S, to.id))), t);
test('交換は両方に1つずつ渡り、手紙が何度届いても増えない', () => {
  const [a, b] = pair(), y = item(a.s, 0, 3, 9), x = item(b.s, 2, 2, 8); assert.ok(S.putTable(a.S, a.s, y.i)); const camp = S.readCamp({ ...S.body(a.S, a.s), t: now }, now); assert.equal(camp.table.r, 3);
  assert.ok(S.offer(b.S, b.s, a.id, camp, x.i, now)); assert.equal(b.s.bag.length, 0); post(b, a); post(b, a); assert.equal(a.S.offers.length, 1); assert.ok(S.answer(a.S, a.s, b.id, true, now).ok); assert.equal(a.s.bag[0].r, 2); assert.equal(a.S.table, null);
  post(a, b); post(a, b); post(b, a); assert.deepEqual([a.s.bag.length, b.s.bag.length, b.s.bag[0].r, Object.keys(b.S.escrow).length], [1, 1, 3, 0]);
});
test('断られた交換、相手が消えた交換は品物が戻る', () => {
  const [a, b] = pair(), y = item(a.s, 0, 3, 9), x = item(b.s, 2, 2, 8); S.putTable(a.S, a.s, y.i); const camp = S.readCamp({ ...S.body(a.S, a.s), t: now }, now); S.offer(b.S, b.s, a.id, camp, x.i, now);
  assert.equal(S.takeBack(b.S, b.s, a.id, now + 1000), false); S.putTable(a.S, a.s, 0); assert.equal(a.s.bag.length, 1); post(b, a); assert.equal(a.S.offers.length, 0); post(a, b); assert.equal(b.s.bag.length, 1); assert.equal(b.s.bag[0].r, 2);
  S.putTable(a.S, a.s, a.s.bag[0].i); S.offer(b.S, b.s, a.id, camp, b.s.bag[0].i, now); assert.ok(S.takeBack(b.S, b.s, a.id, now + S.WAIT)); assert.equal(b.s.bag.length, 1); post(b, a); assert.equal(a.S.offers.length, 0);
});
test('いいね・贈り物・助っ人・腕試しは増えた分だけ1回届く', () => {
  const [a, b] = pair(), x = item(a.s, 5, 4, 400); assert.ok(S.cheer(a.S, b.id, now)); assert.equal(S.cheer(a.S, b.id, now), false); assert.ok(S.gift(a.S, a.s, b.id, x.i, now)); S.hello(a.S, b.id, 1); S.hire(a.S, b.id, { name: b.S.name }, { h: 'mira', l: 5 }, now); S.duelled(a.S, b.id, true, now);
  const ev = post(a, b).map(e => e.k).sort(); assert.deepEqual(ev, ['beaten', 'cheer', 'gift', 'hello', 'hire']); assert.equal(post(a, b).length, 0); assert.equal(b.s.bag[0].l, 25, '強すぎる贈り物は抑える'); assert.ok(b.s.gold > 0); assert.equal(a.S.fame, 1);
});
test('大型敵の得点とほうび', () => {
  const [a] = pair(); S.raided(a.S, 150, now); const others = [{ raid: 200 }]; assert.equal(S.raidTotal(a.S, others), 350); const r = Math.random; assert.ok(S.claim(a.S, a.s, 350, r).i.r >= 1); assert.equal(S.claim(a.S, a.s, 350, r), null); S.roll(a.S, now + 864e5); assert.equal(a.S.pts, 0);
});
test('壊れた・不正な内容で止まらない', () => {
  const [a] = pair(); for (const x of [null, {}, { v: 1, n: [1, 1, 1] }, { v: 1, n: [1, 1, 1], p: [[0, 1e99, [9], 'x']], h: 'x' }, { v: 1, n: [1, 1, 1], p: [[4, 9, [0, 4, 9, 0, 0], 0]], r: 5, t0: [1] }]) { const c = S.readCamp(x, now); if (c) { S.campMight(c); assert.equal(c.party[0].w, null); } }
  for (const m of [null, { v: 1, n: [0, 0, 0], g: [[1, 'x'], 5], of: [1, [1], 2], an: 'x', d: 'z', hi: [3, 99] }]) S.receive(a.S, a.s, B, m, now); assert.equal(a.s.bag.length, 0); assert.equal(unpack({ s: 'zzz' }, now), null); a.S.key = { d: 'x' }; const d = unpack(pack(a.s, a.S), now); assert.equal(d.s.top, 20); assert.equal(d.S.key.d, 'x');
  for (let k = 0; k < 3; k++) assert.ok(S.campMight(S.npc(C.fresh(now), k, now)) > 0);
});
test('中継サーバーごしに、相手が不在でも姿と手紙が届く。1通の大きさも収まる', async () => {
  const hub = await broker(), until = async f => { const t = Date.now(); while (!f()) { if (Date.now() - t > 4000) return false; await new Promise(r => setTimeout(r, 20)); } return true; };
  const mk = async key => { const me = await identity(key), P = { me, camps: {}, mail: [] }; P.net = createNet({ connect: mqtt.connect, hubs: [[hub.url]], me, patch: 150, on: { shop: (i, b) => { P.camps[i] = S.readCamp(b, Date.now()); }, gone() {}, mail: (f, b) => P.mail.push(b), state() {} } }); await P.net.ready; assert.ok(await until(() => P.net.up)); return P; };
  const ka = await newKey(), a = await mk(ka), [p] = pair(); p.s.party = ['gareth', 'leaf', 'mira']; p.s.hoard = p.s.hoard.map(() => 99999); for (const h of p.s.party) p.s.on[h] = { w: item(p.s, C.heroOf(h).gear, 4, 999), c: item(p.s, 5, 4, 999) }; p.S.table = item(p.s, 0, 4, 999);
  await a.net.post(S.body(p.S, p.s)); await new Promise(r => setTimeout(r, 150)); assert.ok(a.net.known.get(a.me.id).raw.length < 1500); a.net.close(); const b = await mk(await newKey()); assert.ok(await until(() => b.camps[a.me.id])); assert.equal(b.camps[a.me.id].party.length, 3);
  const o = S.freshSocial(); S.cheer(o, a.me.id, now); await b.net.mail(a.me.id, S.letter(o, a.me.id)); await new Promise(r => setTimeout(r, 150)); b.net.close(); const a2 = await mk(ka); assert.ok(await until(() => a2.mail.length)); assert.equal(a2.mail[0].c, 1); a2.net.close(); await hub.stop();
});
test('古い版の記録は、名前と鍵だけ残して最初から。途中の交換も片づく', async () => {
  const { parse } = await import('../src/store.js'), S0 = S.freshSocial(), s0 = { ...C.fresh(now), v: 1, gold: 1e9, top: 80, best: 80, hoard: C.fresh(now).hoard.map(() => 99) }; S0.key = { d: 'k' }; S0.on = true; S0.table = { i: 5, t: 0, r: 4, l: 50, a: 0, q: 1 }; S0.fame = 9; S0.escrow[A] = { q: 1, give: [0, 1, 2, 0, 0], want: [1, 1, 2, 0, 0], t: now, name: S0.name }; S0.out[A] = { os: 1, of: [1, [0, 1, 2, 0, 0], [1, 1, 2, 0, 0]] };
  const o = parse(JSON.stringify({ s: s0, S: S0 }), now); assert.deepEqual([o.s.gold, o.s.top, C.hoardCount(o.s), o.S.table, o.S.fame, Object.keys(o.S.escrow).length], [0, 1, 0, null, 0, 0]); assert.equal(o.S.key.d, 'k'); assert.deepEqual(o.S.name, S0.name); assert.deepEqual(o.S.out[A].of, [2, 0, 0]);
  const again = parse(JSON.stringify({ s: { ...o.s, gold: 7 }, S: o.S }), now); assert.equal(again.s.gold, 7); assert.ok(!again.old);
});
test('自分で決めた名前: 使える文字だけを通し、保存・通信・前の版の名前もそのまま使える', () => {
  assert.equal(S.cleanName(' ﾀﾛｳ '), 'タロウ'); assert.equal(S.cleanName('<b>あ"&\'</b>'), 'bあb'); assert.equal([...S.cleanName('あ'.repeat(30))].length, S.NAME_MAX); for (const t of ['', '   ', '☆☆', null, '09012345678', 'fuck you', 'f u c k', '死ね']) assert.equal(S.cleanName(t), '', String(t));
  const [a, b] = pair(); a.S.name = 'ゆうしゃ☆'; a.S.named = true; assert.equal(S.readCamp({ ...S.body(a.S, a.s), t: now }, now).name, 'ゆうしゃ☆'); S.hello(a.S, b.id, 1); const e = post(a, b); assert.equal(S.nameOf(e[0].name), 'ゆうしゃ☆'); const c = S.cleanSocial(JSON.parse(JSON.stringify(a.S))); assert.deepEqual([c.name, c.named], ['ゆうしゃ☆', true]); assert.equal(S.cleanSocial({ ...a.S, name: '<img>' }).named, false); assert.ok(S.okName([0, 0, 0])); assert.equal(S.readCamp({ ...S.body(a.S, a.s), n: '<img src=x>', t: now }, now), null);
});
test('集めきった人の拠点も、1通に収まって読める', async () => {
  const D = await import('../src/data.js'), [a] = pair(), q = a.s; q.top = q.floor = 9999;
  D.LOOT.forEach((_, i) => { q.hoard[i] = 9.9e14; q.book.l[i] = 1; }); D.HEROES.forEach(h => { q.lv[h.id] = 9999; }); D.RELIC.forEach((_, i) => { q.relic[i] = 999; });
  a.S.name = S.cleanName('ゆうしゃのだいぼうけんだん'); a.S.named = true; q.perm = D.PERM.map(p => p.max || 700); for (const h of q.party) { q.on[h] = { w: { i: 1, t: C.heroOf(h).gear, n: 50, r: 19, l: 9999, a: 15, q: 9, m: 23 }, c: { i: 2, t: 5, n: 50, r: 19, l: 9999, a: 15, q: 9, m: 15 } }; } q.prize.own.fill(5); q.prize.up[5] = 8; q.casino.n = 9; q.casino.net = -9e11; const b = S.body(a.S, q); const n = JSON.stringify(b).length;
  assert.ok(n < 2000, '拠点の大きさ ' + n); const camp = S.readCamp({ ...b, t: now }, now); assert.ok(camp && camp.count > 0);
});
