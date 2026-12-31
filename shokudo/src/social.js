// 店の名前、いいね・差し入れの数え方、足あと。通信そのものは net.js。
import { clean, perMinute, DISHES } from './game.js?v=4';
import { isId } from './net.js?v=4';
// 名前は言葉の組み合わせだけにして、本名や悪口が載らないようにする
export const WORDS = [
  ['ひだまり', 'まんぷく', 'ほしぞら', 'こがね', 'きまぐれ', 'のんびり', 'まよなか', 'はらぺこ', 'みなと', 'もりの', 'ゆうやけ', 'こもれび', 'いちばん', 'かくれが', 'ぽかぽか', 'たびびと'],
  ['くま', 'ねこ', 'きつね', 'ドラゴン', 'ふくろう', 'うさぎ', 'たぬき', 'スライム', 'ペンギン', 'おおかみ', 'りす', 'ゴーレム', 'ひつじ', 'かえる', 'ユニコーン', 'はりねずみ'],
  ['亭', '食堂', 'キッチン', '酒場', 'の台所', '屋'],
];
export const okName = n => Array.isArray(n) && n.length === 3 && n.every((v, i) => Number.isInteger(v) && v >= 0 && v < WORDS[i].length);
export const nameOf = n => okName(n) ? WORDS.map((w, i) => w[n[i]]).join('') : '名のない店';
export const randomName = (r = Math.random) => WORDS.map(w => Math.floor(r() * w.length));
export const LIMIT = { gifts: 10, income: 30 };
const DAY = 864e5, day = now => Math.floor((now + 9 * 36e5) / DAY); // 日本時間の0時で切り替え

export const freshSocial = () => ({ v: 1, on: false, key: null, name: randomName(), shops: {}, out: {}, seen: {}, log: [], hide: [], day: 0, sent: 0, got: 0 });
export function cleanSocial(o) {
  const f = freshSocial(); if (!o || o.v !== 1) return f; const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, n = v => Number.isFinite(v) && v >= 0 ? v : 0;
  const pairs = v => Object.fromEntries(Object.entries(obj(v)).filter(([k, x]) => isId(k) && x).map(([k, x]) => [k, { l: n(x.l), g: n(x.g), k: Object.hasOwn(DISHES, x.k) ? x.k : 'burger', ld: n(x.ld), gd: n(x.gd), t: n(x.t) }]));
  return { ...f, key: o.key && typeof o.key.d === 'string' ? o.key : null, on: !!o.on && !!o.key, name: okName(o.name) ? o.name : f.name, shops: obj(o.shops), out: pairs(o.out), seen: pairs(o.seen),
    log: (Array.isArray(o.log) ? o.log : []).filter(e => e && isId(e.id) && okName(e.name)).slice(0, 30).map(e => ({ id: e.id, name: e.name, t: n(e.t), l: n(e.l), g: n(e.g), k: Object.hasOwn(DISHES, e.k) ? e.k : 'burger', c: n(e.c) })), hide: (Array.isArray(o.hide) ? o.hide : []).filter(isId), day: n(o.day), sent: n(o.sent), got: n(o.got) };
}
const roll = (S, now) => { if (S.day !== day(now)) { S.day = day(now); S.sent = S.got = 0; } };

export const shopBody = (S, s) => ({ v: 1, name: S.name, o: s.owned, d: Object.keys(DISHES).map(k => s.dish[k]), n: s.shops, w: Math.floor(s.served) });
export function readShop(b, now) { // よその店の姿。変な値は安全な値に直る
  if (!b || b.v !== 1 || !okName(b.name)) return null;
  const d = Array.isArray(b.d) ? b.d : []; const s = clean({ v: 1, coins: 0, owned: b.o, dish: Object.fromEntries(Object.keys(DISHES).map((k, i) => [k, d[i]])), shops: b.n, served: b.w, last: now }, now);
  return { name: b.name, s, t: Math.min(b.t, now) };
}
export function canSend(S, to, what, now) { roll(S, now); const o = S.out[to]; return what === 'like' ? o?.ld !== day(now) : o?.gd !== day(now) && S.sent < LIMIT.gifts; }
export function send(S, to, what, kind, now) { // 相手に渡す「累計」を返す
  if (!isId(to) || !canSend(S, to, what, now)) return null; const o = S.out[to] ||= { l: 0, g: 0, k: 'burger', ld: 0, gd: 0, t: 0 }; o.t = now;
  if (what === 'like') { o.l++; o.ld = day(now); } else { o.g++; o.gd = day(now); o.k = kind; S.sent++; }
  return letter(S, o);
}
export const letter = (S, o) => ({ v: 1, name: S.name, l: o.l, g: o.g, k: o.k });
export function receive(S, from, m, s, now) { // 増えた分だけ数えて、お礼のコインを返す
  if (S.hide.includes(from) || m.v !== 1 || !okName(m.name) || !Number.isInteger(m.l) || !Number.isInteger(m.g)) return null; roll(S, now);
  const o = S.seen[from] ||= { l: 0, g: 0, k: 'burger', ld: 0, gd: 0, t: 0 }; const room = LIMIT.income - S.got;
  const g = Math.min(3, room, Math.max(0, m.g - o.g)), l = Math.min(3, room - g, Math.max(0, m.l - o.l)); if (g + l <= 0) return null; // 上限の日は、数えずに翌日へ回す
  o.g = Math.max(o.g, m.g); o.l = Math.max(o.l, m.l); o.t = now; S.got += g + l;
  const e = { id: from, name: m.name, t: now, l, g, k: Object.hasOwn(DISHES, m.k) ? m.k : 'burger', c: Math.ceil(perMinute(s) * (g * 3 + l * 0.5)) };
  S.log.unshift(e); S.log.length = Math.min(30, S.log.length); return e;
}
export const ago = (t, now) => { const m = Math.max(0, (now - t) / 6e4); return m < 5 ? 'さっき' : m < 60 ? Math.floor(m) + '分前' : m < 1440 ? Math.floor(m / 60) + '時間前' : Math.floor(m / 1440) + '日前'; };
