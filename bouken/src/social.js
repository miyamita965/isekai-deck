// 人とのかかわり。いいね・あいさつ・贈り物・助っ人・腕試し・交換・みんなの大型敵。通信そのものは net.js。
import { kinds, decoOf, readDeco, PRIZE } from './prize.js?v=17';
import { balls, grade } from './casino.js?v=17';
import { HEROES, LOOT, PERM } from './data.js?v=17';
import * as C from './core.js?v=17';
import { isId } from './net.js?v=17';
// 名前とあいさつは決まった言葉だけにして、本名や悪口が載らないようにする
export const WORDS = [
  ['あかつき', 'ほしふる', 'こがね', 'きまぐれ', 'はぐれ', 'まよなか', 'はらぺこ', 'さすらい', 'いかずち', 'しろがね', 'こもれび', 'ねぼすけ', 'かくれ', 'さいはて', 'つきよ', 'むてき'],
  ['の竜', 'の狼', 'の猫', 'の鷹', 'の熊', 'の狐', 'の梟', 'の獅子', 'の亀', 'の兎', 'の鯨', 'の蛇', 'の羊', 'の烏', 'の蜂', 'の鹿'],
  ['旅団', '一味', '騎士団', '探検隊', 'ギルド', '同盟'],
];
export const HELLO = ['はじめまして！', 'すごい宝の山！', '助っ人ありがとう！', '一緒に巨人を倒そう！', '交換しませんか？', '腕試し、楽しかった！', 'その装備かっこいい！', 'また来るね！'];
// 自分で決めた名前。人に見えるので、使える文字と長さをしぼり、よくある悪い言葉と、電話番号のような長い数字は受け付けない
export const NAME_MAX = 10; const BAD = /死ね|しね$|殺す|ころす|きちがい|キチガイ|ちんこ|チンコ|ちんぽ|チンポ|まんこ|マンコ|セックス|せっくす|レイプ|うんこ|ウンコ|fuck|shit|bitch|nigg|porn|sex$|^sex|rape|hitler/i;
export function cleanName(t) { const n = [...String(t ?? '').normalize('NFKC').replace(/[^\p{L}\p{N}ー・_\- !?☆★♪]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim(); return /[\p{L}\p{N}]/u.test(n) && !BAD.test(n.replace(/[ ・_\-]/g, '')) && !/\d{6}/.test(n.replace(/[^\p{L}\p{N}]/gu, '')) ? n : ''; }
export const okName = n => typeof n === 'string' ? n !== '' && cleanName(n) === n : Array.isArray(n) && n.length === 3 && n.every((v, i) => Number.isInteger(v) && v >= 0 && v < WORDS[i].length);
export const nameOf = n => typeof n === 'string' ? cleanName(n) || '名のない一団' : okName(n) ? WORDS.map((w, i) => w[n[i]]).join('') : '名のない一団';
export const randomName = (r = Math.random) => WORDS.map(w => Math.floor(r() * w.length));
export const LIMIT = { gift: 5, duel: 5, raid: 5, income: 40 }, RAID_MAX = 1500, GOALS = [300, 1000, 2500, 5000, 10000, 20000], WAIT = 2 * 864e5;
const DAY = 864e5; export const day = now => Math.floor((now + 9 * 36e5) / DAY); // 日本時間の0時で切り替え
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, n = (v, hi = 1e9) => Number.isInteger(v) && v >= 0 ? Math.min(v, hi) : 0;
export const pack = i => i ? [i.t, i.r, i.l, i.a, i.q, i.m || 0, i.n || 0] : 0;
export const unpack = (a, maxL) => Array.isArray(a) ? C.cleanItem({ t: a[0], r: a[1], l: a[2], a: a[3], q: a[4], m: a[5], n: a[6] }, maxL) : null;
const same = (a, b) => JSON.stringify(pack(unpack(a))) === JSON.stringify(pack(unpack(b)));
const zero = () => ({ c: 0, hi: [0, 0], h: 0, d: [0, 0], g: [], gs: 0, of: 0, an: 0, cd: 0, dd: 0, gd: 0, os: 0 });
export const freshSocial = () => ({ v: 1, on: false, key: null, name: randomName(), named: false, shops: {}, out: {}, seen: {}, log: [], hide: [], day: 0, used: { gift: 0, duel: 0, raid: 0, income: 0 }, pts: 0, claimed: 0, fame: 0, helper: null, table: null, escrow: {}, offers: [] });
export function cleanSocial(o) {
  const f = freshSocial(); if (!o || o.v !== 1) return f; const peers = (v, fix) => Object.fromEntries(Object.entries(obj(v)).filter(([k, x]) => isId(k) && x).map(([k, x]) => [k, fix(x)]));
  const two = a => Array.isArray(a) ? [n(a[0]), n(a[1])] : [0, 0], U = obj(o.used), H = obj(o.helper);
  return { ...f, key: o.key && typeof o.key.d === 'string' ? o.key : null, on: !!o.on && !!o.key, name: okName(o.name) ? o.name : f.name, named: !!o.named && okName(o.name), shops: obj(o.shops), day: n(o.day), pts: n(o.pts, RAID_MAX), claimed: n(o.claimed, GOALS.length), fame: n(o.fame), hide: (Array.isArray(o.hide) ? o.hide : []).filter(isId),
    used: { gift: n(U.gift), duel: n(U.duel), raid: n(U.raid), income: n(U.income) }, table: unpack(o.table && pack(o.table)),
    out: peers(o.out, x => ({ c: n(x.c), hi: two(x.hi), h: n(x.h), d: two(x.d), g: (Array.isArray(x.g) ? x.g : []).filter(g => Array.isArray(g) && unpack(g[1])).slice(-3), gs: n(x.gs), of: Array.isArray(x.of) ? x.of : 0, an: Array.isArray(x.an) ? x.an : 0, cd: n(x.cd), dd: n(x.dd), gd: n(x.gd), os: n(x.os) })),
    seen: peers(o.seen, x => ({ c: n(x.c), hi: n(x.hi), h: n(x.h), d: two(x.d), g: n(x.g), of: n(x.of) })), escrow: Object.fromEntries(Object.entries(obj(o.escrow)).filter(([k, x]) => isId(k) && x && unpack(x.give) && unpack(x.want)).map(([k, x]) => [k, { q: n(x.q), give: x.give, want: x.want, t: n(x.t, 1e14), name: okName(x.name) ? x.name : f.name }])),
    offers: (Array.isArray(o.offers) ? o.offers : []).filter(x => x && isId(x.from) && okName(x.name) && unpack(x.give) && unpack(x.want)).slice(0, 12).map(x => ({ from: x.from, name: x.name, q: n(x.q), give: x.give, want: x.want })),
    helper: H.h && C.heroOf(H.h) && okName(H.name) ? { from: String(H.from).slice(0, 20), name: H.name, h: H.h, l: Math.max(1, n(H.l, 5000)), w: unpack(H.w && pack(H.w)), c: unpack(H.c && pack(H.c)), until: n(H.until, 1e14) } : null,
    log: (Array.isArray(o.log) ? o.log : []).filter(e => e && typeof e.k === 'string' && okName(e.name)).slice(0, 40).map(e => ({ id: isId(e.id) ? e.id : '', name: e.name, t: n(e.t, 1e14), k: e.k, x: typeof e.x === 'number' ? e.x : 0, i: Array.isArray(e.i) && unpack(e.i) ? e.i : 0 })) };
}
export function renew(S) { // 最初からやり直すとき。名前と鍵(つながり)だけ残し、品物・記録・途中の交換は片づける
  for (const id in S.escrow) { const o = S.out[id]; if (o) o.of = [++o.os, 0, 0]; } for (const f of S.offers) { const o = S.out[f.from] ||= zero(); o.an = [f.q, 0]; }
  return Object.assign(S, { escrow: {}, offers: [], table: null, helper: null, log: [], fame: 0 });
}
export function roll(S, now) { if (S.day !== day(now)) Object.assign(S, { day: day(now), used: { gift: 0, duel: 0, raid: 0, income: 0 }, pts: 0, claimed: 0 }); if (S.helper && S.helper.until < now) S.helper = null; }

// --- 自分の一団の姿と、よその一団の姿。中継サーバーに置ける大きさ(net.js で2500バイト)に収めるため、宝は値打ちのある40種だけ、強化は空きを省いて送る
// o: [いま持っている玉, 格の合計, 1]。v16 までは「増やした玉」を [玉, 格] で送っていたので、3つめの 1 で見分ける
export const body = (S, s) => ({ v: 2, n: S.name, f: s.top, z: s.stars, k: s.perm.map(v => v || '').join(), a: S.fame, c: Math.min(C.hoardCount(s), 1e15), h: s.hoard.map((v, i) => [i, Math.min(v, 200)]).filter(x => x[1]).sort((a, b) => LOOT[b[0]].v - LOOT[a[0]].v).slice(0, 40).flat(), p: s.party.map(h => [HEROES.findIndex(x => x.id === h), s.lv[h], pack(s.on[h]?.w), pack(s.on[h]?.c)]), r: [S.day, S.pts], t0: S.table ? pack(S.table) : 0, o: s.casino.n || balls(s) ? [balls(s), grade(s), 1] : 0, w: kinds(s) ? [kinds(s), ...decoOf(s)] : 0 }); // o: カジノで増やした玉(番付用)
export function readCamp(b, now) { // 変な値は安全な値に直す
  if (!b || b.v !== 1 && b.v !== 2 || !okName(b.n)) return null; const K = typeof b.k === 'string' ? b.k.slice(0, 1500).split(',').map(Number) : b.k, hd = LOOT.map((_, i) => b.v === 1 ? n(b.h?.[i], 1e12) : 0); if (b.v === 2 && Array.isArray(b.h)) for (let i = 0; i < Math.min(80, b.h.length); i += 2) if (LOOT[b.h[i]]) hd[b.h[i]] = n(b.h[i + 1], 200); const f = Math.max(1, n(b.f, C.DEEP)), seen = new Set();
  const p = (Array.isArray(b.p) ? b.p : []).slice(0, C.PARTY).filter(x => Array.isArray(x) && HEROES[x[0]] && !seen.has(x[0]) && seen.add(x[0])).map(x => { const h = HEROES[x[0]].id, g = [x[2], x[3]].map(i => unpack(i, f + 3)); return { h, l: Math.max(1, n(x[1], 5000)), w: g[0] && g[0].t !== 5 && C.canWear(h, g[0]) ? g[0] : null, c: g[1]?.t === 5 ? g[1] : null }; });
  return p.length ? { name: b.n, floor: f, stars: n(b.z, 1e5), perm: PERM.map((p, i) => n(K?.[i], p.max || 700)), fame: n(b.a, 1e6), hoard: hd, count: b.v === 2 ? n(b.c, 1e15) : C.hoardCount({ hoard: hd }), party: p, raid: b.r?.[0] === day(now) ? n(b.r[1], RAID_MAX) : 0, table: unpack(b.t0), balls: b.o?.[2] === 1 && Number.isInteger(b.o[0]) ? n(b.o[0], 2e12) : null, rank: Number.isInteger(b.o?.[1]) && b.o[1] >= 0 && b.o[1] < 1e7 ? b.o[1] : null, prizes: n(b.w?.[0], PRIZE.length), deco: readDeco(Array.isArray(b.w) ? b.w.slice(1) : 0), t: Math.min(b.t, now) } : null;
}
export const fighters = c => c.party.map(m => ({ ...C.stats(m.h, m.l, { w: m.w, c: m.c }, undefined, C.starPow(c), c.perm) }));
export const campMight = c => C.might(fighters(c));
export function npc(s, k, now) { // 人が少ないときの相手。コンピューターだと必ず表示する
  let x = day(now) * 31 + k * 977 + 7; const r = () => (x = (x * 16807) % 2147483647) / 2147483647; r(); r(); const lv = Math.max(1, Math.round(Math.max(...s.party.map(h => s.lv[h])) * [0.8, 0.95, 1.08][k])), f = Math.max(1, Math.round(s.best * [0.8, 0.95, 1.1][k]));
  const pool = HEROES.filter(h => h.join <= Math.max(25, s.top + 15)).map(h => h.id), t = { ...s, uid: 1, top: 99 }; const party = Array.from({ length: s.top >= 3 ? 3 : 2 }, () => pool.splice(Math.floor(r() * pool.length), 1)[0]).map(h => ({ h, l: lv, w: { ...C.rollItem(t, f, r, 0, C.heroOf(h).gear) }, c: { ...C.rollItem(t, f, r, 0, 5) } }));
  return { npc: true, name: [[7, 13, 5][k], [3, 1, 7][k], [1, 0, 3][k]], floor: f, stars: s.stars, perm: s.perm, fame: 0, balls: null, prizes: 0, deco: [], hoard: LOOT.map((l, i) => l.f <= f ? Math.floor(r() * (k + 1) * 60 / Math.sqrt(l.v)) : 0), party, raid: 0, table: null, t: now };
}

// --- 手紙。相手ごとに「累計」を1通だけ持つので、同じものが何度届いても増えない
const out = (S, to) => S.out[to] ||= zero();
export const letter = (S, to) => { const o = out(S, to); return { v: 2, n: S.name, c: o.c, hi: o.hi, h: o.h, d: o.d, g: o.g, of: o.of, an: o.an }; };
export const can = {
  cheer: (S, to, now) => S.out[to]?.cd !== day(now), gift: (S, to, now) => (roll(S, now), S.used.gift < LIMIT.gift && S.out[to]?.gd !== day(now)),
  duel: (S, to, now) => (roll(S, now), S.used.duel < LIMIT.duel && S.out[to]?.dd !== day(now)), offer: (S, to) => !S.escrow[to] && Object.keys(S.escrow).length < 3,
};
export function cheer(S, to, now) { if (!can.cheer(S, to, now)) return false; const o = out(S, to); o.c++; o.cd = day(now); return true; }
export function hello(S, to, i) { const o = out(S, to); o.hi = [o.hi[0] + 1, i]; }
export function hire(S, to, camp, m, now) { S.helper = { from: to, name: camp.name, h: m.h, l: m.l, w: m.w, c: m.c, until: now + 4 * 36e5 }; if (isId(to)) out(S, to).h++; }
export function duelled(S, to, won, now) { roll(S, now); const o = S.out[to] ||= zero(); S.used.duel++; o.dd = day(now); o.d = [o.d[0] + 1, o.d[1] + (won ? 1 : 0)]; if (won) S.fame++; }
const take = (s, uid) => { const k = s.bag.findIndex(i => i.i === uid); return k < 0 ? null : s.bag.splice(k, 1)[0]; };
const give = (s, a, cap) => { const i = unpack(a, cap ? s.top + 5 : undefined); i.i = s.uid++; C.addItem(s, i); return i; };
export function gift(S, s, to, uid, now) { if (!can.gift(S, to, now)) return false; const i = take(s, uid); if (!i) return false; const o = out(S, to); o.gs++; o.g = [...o.g, [o.gs, pack(i)]].slice(-3); o.gd = day(now); S.used.gift++; return true; }
export function putTable(S, s, uid) { const i = uid ? take(s, uid) : null; if (uid && !i) return false; if (S.table) give(s, pack(S.table)); S.table = i; return true; }
export function offer(S, s, to, camp, uid, now) { if (!camp.table || !can.offer(S, to)) return false; const i = take(s, uid); if (!i) return false; const o = out(S, to); o.os++; o.of = [o.os, pack(i), pack(camp.table)]; S.escrow[to] = { q: o.os, give: pack(i), want: pack(camp.table), t: now, name: camp.name }; return true; }
export function takeBack(S, s, to, now) { const e = S.escrow[to]; if (!e || now - e.t < WAIT) return false; give(s, e.give); delete S.escrow[to]; const o = out(S, to); o.of = [++o.os, 0, 0]; return true; }
export function answer(S, s, from, yes, now) { const k = S.offers.findIndex(o => o.from === from), f = S.offers[k]; if (!f) return null; if (yes && !(S.table && same(pack(S.table), f.want))) return null; S.offers.splice(k, 1); out(S, from).an = [f.q, yes ? 1 : 0]; if (!yes) return { ok: false }; S.table = null; const i = give(s, f.give, 1); note(S, { id: from, name: f.name, t: now, k: 'swap', i: pack(i) }); return { ok: true, i, others: S.offers.map(o => o.from) }; }
function note(S, e) { S.log.unshift({ x: 0, i: 0, ...e }); S.log.length = Math.min(40, S.log.length); }
export function receive(S, s, from, m, now) { // 増えた分だけ受け取る。起きたことの一覧を返す
  if (S.hide.includes(from) || !m || m.v !== 1 && m.v !== 2 || !okName(m.n)) return []; roll(S, now); const o = S.seen[from] ||= { c: 0, hi: 0, h: 0, d: [0, 0], g: 0, of: 0 }, ev = [], g1 = C.goldRate(s);
  const say = (k, x = 0, i = 0) => { const e = { id: from, name: m.n, t: now, k, x, i }; note(S, e); ev.push(e); }, up = (v, old) => Math.max(0, n(v) - old), pay = (min, c) => { const k = Math.min(c, 3, LIMIT.income - S.used.income); if (k <= 0) return 0; S.used.income += k; const g = Math.ceil(g1 * min * k); s.gold += g; return g; };
  let k; if (k = up(m.c, o.c)) { o.c = n(m.c); say('cheer', pay(1, k)); } if (k = up(m.h, o.h)) { o.h = n(m.h); say('hire', pay(5, k)); }
  const d = Array.isArray(m.d) ? m.d : [0, 0]; if (k = up(d[0], o.d[0])) { const lost = up(d[1], o.d[1]); o.d = [n(d[0]), n(d[1])]; lost < k ? say('guard', pay(3, 1)) : say('beaten'); }
  if (Array.isArray(m.hi) && n(m.hi[0]) > o.hi) { o.hi = n(m.hi[0]); if (HELLO[m.hi[1]]) say('hello', m.hi[1]); }
  for (const g of Array.isArray(m.g) ? m.g.slice(-3) : []) if (Array.isArray(g) && n(g[0]) > o.g && S.used.income < LIMIT.income) { o.g = n(g[0]); if (unpack(g[1])) { S.used.income++; const i = give(s, g[1], 1); say('gift', 0, pack(i)); } }
  if (Array.isArray(m.of) && n(m.of[0]) > o.of) { o.of = n(m.of[0]); S.offers = S.offers.filter(x => x.from !== from); const a = unpack(m.of[1]), b = unpack(m.of[2]); if (a && b) { if (S.table && same(pack(S.table), pack(b)) && S.offers.length < 12) { S.offers.push({ from, name: m.n, q: o.of, give: pack(a), want: pack(b) }); say('offer', 0, pack(a)); } else { out(S, from).an = [o.of, 0]; ev.push({ k: 'reply', id: from }); } } }
  const e = S.escrow[from]; if (e && Array.isArray(m.an) && m.an[0] === e.q) { delete S.escrow[from]; out(S, from).of = 0; if (m.an[1] === 1) { const i = give(s, e.want, 1); say('swap', 0, pack(i)); } else { give(s, e.give); say('refused', 0, e.give); } }
  return ev;
}
export function dropOffers(S) { // 交換台の品が変わったら、合わなくなった申し込みを断る。返事を送る相手を返す
  const bad = S.offers.filter(o => !(S.table && same(pack(S.table), o.want))); for (const o of bad) out(S, o.from).an = [o.q, 0]; S.offers = S.offers.filter(o => !bad.includes(o)); return bad.map(o => o.from);
}
// --- みんなの大型敵。全員のその日の得点を足し、目標ごとにほうび
export const raidTotal = (S, camps) => S.pts + camps.reduce((a, c) => a + c.raid, 0);
export function raided(S, pts, now) { roll(S, now); S.used.raid++; S.pts = Math.min(RAID_MAX, S.pts + pts); }
export function claim(S, s, total, rand) { // 届いた目標のうち、まだ受け取っていないほうび
  if (!S.pts || S.claimed >= GOALS.length || total < GOALS[S.claimed]) return null; const k = S.claimed++, i = C.rollItem(s, s.best, rand); i.r = Math.max(i.r, Math.min(4, k + 1)); C.withMark(i, rand); C.addItem(s, i); const g = Math.ceil(C.goldRate(s) * (6 + k * 4)), loot = []; s.gold += g; for (let q = 0; q < 12 + k * 6; q++) { const l = C.rollLoot(s.best + 5, rand); C.addDrop(s, { k: 't', i: l, n: Math.round(C.perm(s, 'loot')) }); loot.push(l); } return { k, i, g, loot };
}
export const ago = (t, now) => { const m = Math.max(0, (now - t) / 6e4); return m < 5 ? 'さっき' : m < 60 ? Math.floor(m) + '分前' : m < 1440 ? Math.floor(m / 60) + '時間前' : Math.floor(m / 1440) + '日前'; };
