// 通信の試験は shokudo の開発用部品を使う（先に shokudo で npm ci）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { broker } from '../../shokudo/tools/hub.mjs';
import * as W from '../src/world.js?v=3';
import * as P from '../src/phys.js?v=3';
import * as B from '../src/bot.js?v=3';
import * as E from '../src/rate.js?v=3';
import * as L from '../src/rank.js?v=3';
import * as K from '../src/skills.js?v=3';
import * as R from '../src/rules.js?v=3';
import { openNet, pickHubs } from '../src/net.js?v=3';
import { createSession, clean } from '../src/session.js?v=3';
const mqtt = createRequire(new URL('../../shokudo/package.json', import.meta.url))('mqtt');
const go = (p, n, i) => { const ev = []; for (let k = 0; k < n; k++) { P.step(p, { mx: 0, mz: 0, yaw: 0, jump: false, slide: false, ...(typeof i === 'function' ? i(k) : i) }); ev.push(...p.ev); } return ev; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 8000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) return false; await sleep(20); } return true; };
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;

const stages = f => { for (let st = 0; st < W.COUNT * 2; st++) { W.setStage(st); B.buildNav(); f(st); } W.setStage(0); B.buildNav(); };
test('どのステージも、出発点が埋まっていない', () => stages(() => { assert.equal(B.spawns.length, 12); for (const s of [...B.spawns, W.oniSpawn]) { assert.equal(W.hit(s[0], s[1] + 0.02, s[2]), null, String(s)); const p = P.body(...s); go(p, 30, {}); assert.ok(Math.abs(p.y - s[1]) < 0.05, String(s)); } }));
test('走る、3mの家に登る、通りを飛びこえる', () => {
  const p = P.body(-22.5, 0, -30); go(p, 90, k => ({ mz: 1, yaw: Math.PI, jump: k > 5 && k < 40 })); assert.ok(p.y > 2.9, 'y=' + p.y);
  const j = P.body(5.6, 6, -22); let ev = []; j.y = 6; ev = go(j, 120, k => ({ mz: 1, yaw: Math.PI / 2, jump: j.x < 3.2 })); assert.ok(j.x < -3.5 && j.y > 5.9, `${j.x},${j.y}`); assert.ok(ev.includes('jump'));
});
test('壁を走り、壁をけり、台ではね、門をすべって抜ける', () => {
  const p = P.body(-17, 0, 0.1); const ev = go(p, 150, k => ({ mz: 1, mx: 0.12, yaw: -Math.PI / 2, jump: k > 2 && k < 10 || p.wall && p.wallT < 0.8 })); assert.ok(ev.includes('wall') && ev.includes('walljump'), ev.join());
  const b = P.body(1, 1, 12.5); assert.ok(go(b, 40, {}).includes('bounce')); let top = 0; for (let k = 0; k < 60; k++) { go(b, 1, {}); top = Math.max(top, b.y); } assert.ok(top > 4.5, 'top=' + top);
  const s = P.body(0, 0, -11.5); go(s, 80, k => ({ mz: 1, slide: k > 14 })); assert.ok(s.z < -17, 'z=' + s.z); const n = P.body(0, 0, -11.5); go(n, 60, { mz: 1 }); assert.ok(n.z > -16, 'z=' + n.z);
});
test('でたらめに操作しても、壁にうまらず町から出ない', () => {
  const r = rnd(5); for (let g = 0; g < 16; g++) { W.setStage(g % 8); B.buildNav(); const p = P.body(...B.spawns[g % 12]); let i = {}; for (let k = 0; k < 3600; k++) { if (k % 90 === 0) K.cast(Math.floor(r() * 8), p, r() * 6.3, r() - 0.3, [B.spawns[0]]); if (k % 130 === 0) K.lunge(p, r() * 6.3); if (k % 20 === 0) i = { mx: r() * 2 - 1, mz: r() * 1.6 - 0.4, yaw: r() * 6.3, jump: r() < 0.5, slide: r() < 0.25 }; go(p, 1, i); assert.ok(Number.isFinite(p.x + p.y + p.z)); assert.ok(Math.abs(p.x) < 32 && Math.abs(p.z) < 32); if (!p.climb) assert.equal(W.hit(p.x, p.y + 0.03, p.z, 0.8, 0.33), null, [g, p.x, p.y, p.z].join()); } }
  W.setStage(0); B.buildNav();
});
test('CPUはどのステージでも、ほぼどこへでもたどり着く', () => stages(st => {
  const F = B.field([B.nearest(...W.oniSpawn)]); assert.ok(B.nodes.filter(n => F[n.i] > 1e8 && !n.pad).length < 25, st + ': 鬼が行けない場所が多い'); const r = rnd(9 + st), pick = () => { let n; do n = B.nodes[Math.floor(r() * B.nodes.length)]; while (n.pad || F[n.i] > 1e8); return n; }; let ok = 0;
  for (let k = 0; k < 30; k++) { const a = pick(), b = pick(), p = P.body(a.x, a.y, a.z), bot = B.makeBot(); for (let s = 0; s < 2400; s++) { P.step(p, B.drive(bot, p, { target: b }, P.DT, r)); if (Math.hypot(p.x - b.x, p.z - b.z) < 1.5 && Math.abs(p.y - b.y) < 1.5) { ok++; break; } } } assert.ok(ok >= 27, st + ': ' + ok + '/30');
}));
test('ルール: 交代、ふえる、こおる、復活、勝ち負け', () => {
  const ids = ['A', 'B', 'C', 'D'], start = m => { const S = R.create('A', 1, { m }); R.tick(S, 0, ids, rnd(3)); assert.equal(S.ph, 'ready'); R.tick(S, 6001, ids); assert.equal(S.ph, 'play'); const o = ids.find(i => S.P[i].r === 'o'); return [S, o, ids.filter(i => i !== o)]; };
  let [S, o, L] = start('tag'); assert.equal(R.touch(S, L[0], L[1], 7000), ''); assert.equal(R.touch(S, o, L[0], 7000), 'tag'); assert.equal(S.P[o].r, 'r'); assert.equal(R.touch(S, L[0], o, 7100), '', 'すぐにはタッチし返せない'); assert.equal(R.touch(S, L[0], o, 9600), 'tag');
  R.tick(S, 9700, ids.filter(i => i !== o)); assert.equal(Object.values(S.P).filter(p => p.r === 'o').length, 1, '鬼がぬけたら代わりが鬼'); R.tick(S, 200000, L); assert.equal(S.ph, 'end');
  [S, o, L] = start('grow'); L.forEach(i => R.touch(S, o, i, 7000)); R.tick(S, 7001, ids); assert.equal(S.win, 'o'); [S, o, L] = start('ice'); R.touch(S, o, L[0], 7000); assert.equal(S.P[L[0]].r, 'i'); assert.equal(R.touch(S, L[1], L[0], 9000), 'thaw'); R.tick(S, 200000, ids); assert.equal(S.win, 'r');
});
test('変なデータを受け付けない', () => {
  assert.equal(R.unwire({ h: 'x', ph: 'play', md: 'constructor', P: [] }, 0), null); assert.equal(R.unwire(null, 0), null); const s = R.unwire({ h: 'AAAAAAAAAA', ph: 'play', md: 'tag', l: 'x', P: [['__proto__', 'o'], ['AAAAAAAAAA', 'z'], ['BBBBBBBBBB', 'o', 1e99, NaN]], c: { m: 'no', b: 99, s: 9 } }, 5);
  assert.deepEqual(Object.keys(s.P), ['BBBBBBBBBB']); assert.deepEqual(s.cfg, { m: 'auto', b: 7, s: 'auto' }); assert.equal(clean('<img src=x>あ\u202e'), 'img src=xあ');
  assert.deepEqual(pickHubs([{ i: 0, rtt: 90 }, { i: 1, rtt: 50 }, { i: 2, rtt: 70 }], [0b001, 0b010]), [1, 2, 0]);
});
test('特技ととびつき', () => {
  W.setStage(0); const at = (...a) => { const p = P.body(...a); go(p, 20, {}); return p; }; let p = at(0, 0, -11); K.cast(0, p, 0, 0); go(p, 25, {}); assert.ok(p.z < -15, 'ダッシュ ' + p.z);
  p = at(0, 0, 0); K.cast(1, p, 0, 0); let top = 0; go(p, 60, () => { top = Math.max(top, p.y); return {}; }); assert.ok(top > 4, '大ジャンプ ' + top); p = at(1.2, 0, -3); K.cast(2, p, 0, 0); assert.ok(p.z < -10 && !W.hit(p.x, p.y + 0.05, p.z), 'ワープ ' + p.z);
  p = at(-7.5, 0, 0); assert.ok(K.cast(6, p, 0, 1.15), 'かぎなわ'); go(p, 80, { mz: 1 }); assert.ok(p.y > 5, 'かぎなわ ' + p.y); p = at(0, 0, 0); assert.equal(K.cast(7, p, 0, 0, []), false); K.cast(7, p, 0, 0, [[4, 0, -13]]); assert.equal(p.x, 4);
  p = at(0, 0, 0); K.lunge(p, 0); assert.ok(K.flags(p) & 8); go(p, 16, {}); assert.ok(p.z < -3); p.slow = 1; const z = p.z; go(p, 50, { mz: 1 }); assert.ok(z - p.z < 5.5, 'おそくなる');
});
test('鬼の作戦: 別々の相手を狙い、相手が1人ならはさみうち', () => {
  W.setStage(0); B.buildNav(); const o = (id, x, z) => ({ id, x, y: 0, z, bot: true }), L = [o('A', 0, 0), o('B', 1, 0)]; let P1 = B.plan(L, [{ id: 'r', x: 0, y: 0, z: 14 }, { id: 'q', x: 0, y: 0, z: -14 }]); assert.notEqual(P1.get('A').prey, P1.get('B').prey);
  P1 = B.plan(L, [{ id: 'r', x: 0, y: 0, z: 20 }]); const hows = ['A', 'B'].map(i => P1.get(i).how).sort(); assert.deepEqual(hows, ['chase', 'flank']); const f = P1.get('A').how === 'flank' ? P1.get('A') : P1.get('B'); assert.ok(Math.hypot(f.goal.x, f.goal.z - 20) < 16); assert.equal(B.plan(L, []).size, 0);
});
test('鬼パワーは時間でたまり、タッチすると0にもどる', () => { const S = R.create('A', 1, { m: 'grow' }), ids = ['A', 'B', 'C']; R.tick(S, 0, ids); R.tick(S, 6001, ids); const o = ids.find(i => S.P[i].r === 'o'), v = ids.find(i => i !== o); assert.equal(R.heat(S, o, 6001), 0); assert.equal(R.heat(S, o, 40000), 1); const T = R.unwire(R.wire({ ...S, host: 'AAAAAAAAAA' }, 40000), 90000); assert.equal(T.st, S.st); R.touch(S, o, v, 40000); assert.equal(R.heat(S, o, 40000), 0); assert.ok(R.spurt(S, 100000)); let last = -1; for (let k = 0; k < 30; k++) { S.ph = 'end'; S.end = 0; R.tick(S, 1, ids); assert.notEqual(S.st % 4, last); last = S.st % 4; } });
test('レート: 勝てば必ず上がり、負ければ下がる。鬼の役も公平に数える', () => {
  const st = (md, win, P) => ({ md, win, P: Object.fromEntries(P.map(([r, s, first], i) => ['ABCD'[i], { r, s, first }])) }), up = (S, id, r = 1000) => { const j = E.judge(S, id); return E.change(r, [1000, 1000, 1000], j); };
  let s = st('tag', '', [['r', 0], ['r', 10], ['r', 30], ['o', 80]]); assert.ok(up(s, 'A') > up(s, 'B') && up(s, 'B') > 0 && up(s, 'C') < 0 && up(s, 'D') < up(s, 'C')); assert.ok(up(s, 'A', 2500) >= 5 && up(s, 'D', 100) <= -2);
  s = st('grow', 'o', [['o', 0, 1], ['o', 10], ['o', 40], ['o', 60]]); assert.ok(up(s, 'A') > 0 && up(s, 'D') > 0 && up(s, 'B') < 0); s = st('grow', 'r', [['o', 0, 1], ['r', 120], ['o', 40], ['o', 60]]); assert.ok(up(s, 'A') < 0 && up(s, 'B') > 0);
  s = st('ice', 'r', [['o', 0, 1], ['r', 0], ['i', 2], ['r', 1]]); assert.ok(up(s, 'A') < 0 && up(s, 'B') > up(s, 'C') && up(s, 'C') > 0); assert.equal(E.judge(s, 'Z'), null);
  assert.deepEqual(E.load('こわれた'), { r: 1000, g: 0, w: 0 }); assert.equal(E.load('{"r":1e99,"g":3,"w":2}').r, 5000); assert.equal(E.rankOf(0).name, 'ブロンズ'); assert.equal(E.rankOf(9999).name, '鬼神'); assert.ok(E.change(1000, [1600], { score: 1, win: true }) > E.change(1000, [800], { score: 1, win: true }));
});
test('別々に始まった試合が1つにまとまったら、ステージもそろう', () => {
  let t = 1e6; const seen = [], net = { id: 'BBBBBBBBBB', mask: 1, send: async () => {}, tell() {}, forget() {}, close() {} }, X = createSession({ net, me: { id: net.id, name: 'い', look: 0, rate: 1000 }, pub: true, now: () => t, on: { stage: s => seen.push(s) } }), run = s => { for (let k = 0; k < s * 60; k++) { t += 1000 / 60; X.step({ mx: 0, mz: 0, yaw: 0, jump: false, slide: false }); } };
  run(3); assert.ok(X.host); const mine = X.S, st = (mine.st + 1) % 4; X.receive({ f: 'AAAAAAAAAA', t: 'hi', n: 'あ', c: 1 }); const O = R.unwire(R.wire({ ...mine, host: 'AAAAAAAAAA', st, k: mine.k + 1 }, t), t); X.receive({ f: 'AAAAAAAAAA', ...R.wire(O, t) }); run(0.1); assert.equal(X.S.host, 'AAAAAAAAAA'); assert.equal(X.S.rd, mine.rd); assert.equal(seen.at(-1), st); assert.equal(W.stage, st);
  const n = seen.length; X.receive({ f: 'AAAAAAAAAA', t: 'bye' }); run(0.1); assert.ok(X.host); assert.equal(seen.length, n, '親が代わっただけなら、やり直さない'); W.setStage(0); B.buildNav();
});
test('みんなで遊ぶは、いつも10人。最初からいた試合だけレートの対象', () => {
  const full = R.TIME.play; R.TIME.play = 12000; let t = 1e6, ended = 0; const X = createSession({ net: null, me: { id: 'AAAAAAAAAA', name: 'わ', look: 0, rate: 1000 }, pub: true, cfg: { m: 'tag', s: '0' }, now: () => t, on: { phase: p => { if (p === 'end') { ended++; assert.ok(X.rated()); assert.ok(E.judge(X.S, X.me.id)); } } } }); const run = s => { for (let k = 0; k < s * 60; k++) { t += 1000 / 60; X.step({ mx: 0, mz: 0, yaw: 0, jump: false, slide: false }); } };
  run(1); assert.equal(Object.keys(X.S.P).length, 10); assert.equal(X.rates().length, 9); X.receive({ f: 'CCCCCCCCCC', t: 'hi', n: 'う', c: 1 }); run(0.1); assert.equal(Object.keys(X.S.P).length, 10); assert.ok(X.S.P.CCCCCCCCCC); X.receive({ f: 'CCCCCCCCCC', t: 'bye' }); run(0.1); assert.equal(Object.keys(X.S.P).length, 10); assert.ok(!X.S.P.CCCCCCCCCC); run(18); assert.equal(ended, 1); run(16); assert.equal(X.S.ph, 'play'); assert.ok(X.rated()); X.S.P[X.me.id].s = 5; run(0.1); assert.ok(X.rated()); delete X.S.P[X.me.id]; run(0.1); assert.equal(X.rated(), false, '入り直しは対象外'); R.TIME.play = full;
});
test('ランキング通信: 本人がいなくても見え、消えても戻り、にせものは入らない', async () => {
  const b1 = await broker(), person = async (n, r, w = 30) => { const me = await L.identity(await L.newKey()), t = Date.now(); return { me, raw: await L.seal(me, { n, r, g: 40, w, c: 1, t }) }; }, see = (b, o = {}) => L.createBoard({ connect: mqtt.connect, hubs: b.map(x => [x.url]), on() {}, patch: 150, ...o });
  const A = await person('あ', 1300), Z = await person('い', 1500), n = await openNet({ connect: mqtt.connect, hubs: [[b1.url]], code: 'AAAAAA', onMsg() {} }); n.keep(L.PRE + A.me.id, A.raw); await sleep(150); n.close(); // 試合のあとに残す
  const v = see([b1], { mine: [Z.me.id, Z.raw] }); assert.ok(await until(() => v.list().length === 2)); assert.deepEqual(v.list().map(m => m.n), ['い', 'あ']); await sleep(400);
  const x = mqtt.connect(b1.url), bad = (id, raw) => x.publish(L.PRE + id, raw, { retain: true, qos: 1 }), E1 = await person('う', 5000, 3); bad(A.me.id, Z.raw); bad(A.me.id, A.raw.replace('1300', '2000')); bad(E1.me.id, E1.raw); bad('x', '{'); await sleep(250); assert.deepEqual(v.list().map(m => m.r), [1500, 1300]);
  const cache = v.cache(); v.close(); x.end(true); await b1.stop(); const b2 = await broker(), w = see([b2], { cache }); await w.ready; assert.ok(await until(() => w.up === 1)); await sleep(400); const u = see([b2]); assert.ok(await until(() => u.list().length === 2), '書き戻されていない');
  await w.post(A.me.id, await L.seal(A.me, { gone: 1, t: Date.now() + 5 })); assert.ok(await until(() => u.list().length === 1), 'やめた人が消えない'); w.close(); u.close(); await b2.stop();
});
async function player(hubs, code, name) { let s; const early = [], net = await openNet({ connect: mqtt.connect, hubs: hubs.map(b => [b.url]), code, onMsg: m => s ? s.receive(m) : early.push(m) }); s = createSession({ net, me: { id: net.id, name, look: 1 }, cfg: { m: 'tag', b: name === 'え' ? 0 : 1, s: '0' }, on: { skill: (id, k) => s.got.push(k) } }); s.got = []; early.forEach(m => s.receive(m)); s.i = { mx: 0, mz: 0, yaw: 0, jump: false, slide: false }; s.t = setInterval(() => { s.step(s.i); s.frame(); }, 16); s.kill = () => { clearInterval(s.t); s.net.close(); }; return s; }
test('通信: 位置が届き、タッチが全員に伝わり、親が落ちても続く', async () => {
  const hub = [await broker(), await broker()], a = await player(hub, 'TESTAA', 'あ'), b = await player(hub, 'TESTAA', 'い'), c = await player(hub, 'TESTAA', 'う'), x = await player(hub, 'OTHERR', 'え'), all = [a, b, c];
  try {
    assert.ok(await until(() => all.every(s => s.S && s.peers.size === 2 && s.S.host === a.S.host && Object.keys(s.S.P).length === 4)), '同じ部屋にならない'); assert.equal(x.peers.size, 0, '合言葉がちがうのに見えた');
    b.i.mz = 1; await sleep(700); b.i.mz = 0; await sleep(900); const seen = a.where(b.me.id); assert.ok(Math.hypot(seen.x - b.p.x, seen.y - b.p.y, seen.z - b.p.z) < 0.3, '位置がずれている');
    assert.ok(await until(() => all.every(s => s.S.ph === 'play'), 9000)); const host = all.find(s => s.host), cl = all.filter(s => s !== host); // 子を鬼にして、もう1人の子にタッチさせる
    for (const id in host.S.P) host.S.P[id].r = id === cl[0].me.id ? 'o' : 'r'; host.S.rev++; assert.ok(await until(() => cl[0].role(cl[0].me.id) === 'o')); const T = Date.now(); Object.assign(cl[0].p, { x: 0, y: 0, z: 10 }); Object.assign(cl[1].p, { x: 0.6, y: 0, z: 10 }); for (const s of all) for (const b of s.bots.values()) if (b.body) Object.assign(b.body, { x: 25, y: 9, z: 25 }); assert.ok(await until(() => all.every(s => s.role(cl[1].me.id) === 'o')), 'タッチが伝わらない'); assert.ok(Date.now() - T < 2500);
    assert.ok(cl[1].skill(0, 0)); assert.ok(await until(() => all.every(s => s.got.includes(1))), '特技が伝わらない'); assert.ok(all.every(s => s.S.st === host.S.st));
    const rd = host.S.rd; host.kill(); assert.ok(await until(() => cl.every(s => s.S.host !== host.me.id && s.S.host === cl[0].S.host), 11000), '親が代わらない'); assert.equal(cl[0].S.rd, rd); assert.ok(await until(() => cl.every(s => s.others().some(o => o.id.startsWith('CPU')))), 'CPUが消えた');
  } finally { [...all, x].forEach(s => s.kill()); for (const h of hub) await h.stop(); }
});
