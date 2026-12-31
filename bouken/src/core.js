// 成長、持ち物、保存の決まりごと。画面にも通信にも触らない。
import { HEROES, GEAR, AFFIX, LOOT, RARE, BLESS, PERM, MARK, WARD, RELIC, RELIC_MAX, ULT, FOES, EVOLVE } from './data.js?v=10';
export const BAG = 48, PARTY = 3, AWAY_MAX = 8 * 3600, AWAY_PACE = 0.25, RITE = 500, DEEP = 1500, STAR = 0.2, BIG = 1e250; // DEEP: 数があふれない、いちばん深い階
export const heroOf = id => HEROES.find(h => h.id === id);
export const fresh = now => ({ v: 2, gold: 0, floor: 1, best: 1, top: 1, stars: 0, lv: Object.fromEntries(HEROES.map(h => [h.id, 1])), on: {}, party: ['bard', 'leaf'], bag: [], hoard: LOOT.map(() => 0), uid: 1, kills: 0, walk: 0, perm: PERM.map(() => 0), cards: [], relic: RELIC.map(() => 0), book: { w: GEAR.flatMap(() => RARE.map(() => 0)), u: ULT.map(() => 0), e: {}, f: FOES.map(() => 0) }, drops: [], junk: 0, last: now });

// --- 装備。{i:番号, t:種類, r:希少さ, l:階, a:特徴, q:出来ばえ, k:鍵}
export const power = i => i ? 1.09 ** i.l * RARE[i.r][3] * (1 + i.q / 100) : 1;
export const affix = i => ({ ...AFFIX[i.a], n: AFFIX[i.a].v[i.r] });
export const itemName = i => (i.r ? AFFIX[i.a].name : '') + GEAR[i.t].names[i.r];
export const gearKey = i => `G${i.t}_${i.r}`; // 3Dの姿と絵の名前
const marks = t => t === 5 ? WARD : MARK, step = r => 1 + 0.25 * (r - 4);
export const markOf = i => i && i.r > 3 && i.m ? marks(i.t)[i.m - 1] : null;
export const markVal = i => markOf(i).v * step(i.r);
export const markTxt = i => { const m = markOf(i), v = markVal(i); return m.txt(m.v < 1 && m.id !== 'hour' ? Math.round(v * 1000) / 10 : Math.round(v * 10) / 10); };
export const maxRare = top => RARE.reduce((n, r, k) => r[2] <= top ? k : n, 0);
export const itemStat = i => Math.round(power(i) * 10);
export const sellPrice = i => Math.ceil(foeGold(i.l) * (2 + i.r * i.r * 4));
export function rollItem(s, floor, rand, luck = 0, type) {
  const x = rand() - luck - Math.min(0.06, floor / 2500), cap = maxRare(floor); let r = x < 0.004 ? 4 : x < 0.03 ? 3 : x < 0.13 ? 2 : x < 0.42 ? 1 : 0; while (r >= 4 && r < cap && rand() < 0.33) r++;
  const pool = [...new Set(HEROES.filter(h => h.join <= s.top).map(h => h.gear)), 5, 5];
  return withMark({ i: s.uid++, t: type ?? pool[Math.floor(rand() * pool.length)], r, l: floor, a: Math.floor(rand() * AFFIX.length), q: Math.floor(rand() * 21) }, rand);
}
export function withMark(i, rand) { if (i.r > 3 && !i.m) i.m = 1 + Math.floor((rand ? rand() : (i.a * 7 + i.q) % 23 / 23) * marks(i.t).length); return i; } // 前の版の伝説にも、決まったやり方で銘が付く
export function cleanItem(o, maxL = 9999) {
  const int = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi; if (!o || !int(o.t, 5) || !int(o.r, RARE.length - 1) || !int(o.l, 9999) || !int(o.a, AFFIX.length - 1) || !int(o.q, 20)) return null;
  return withMark({ i: int(o.i, 1e12) ? o.i : 0, t: o.t, r: o.r, l: Math.max(1, Math.min(o.l, maxL)), a: o.a, q: o.q, ...(o.r > 3 && int(o.m, marks(o.t).length) && o.m ? { m: o.m } : {}), ...(o.k ? { k: 1 } : {}) });
}
const slot = i => i.t === 5 ? 'c' : 'w';
export const canWear = (hid, i) => i.t === 5 || heroOf(hid).gear === i.t;
export function addItem(s, item) { // 入りきらないときは、いちばん弱い物を自動で売る。売った物を返す
  found(s, item); s.bag.push(item); if (s.bag.length <= BAG) return null;
  const w = s.bag.filter(i => !i.k).sort((a, b) => power(a) - power(b))[0] || item; s.bag.splice(s.bag.indexOf(w), 1); s.gold += sellPrice(w); return w;
}
export function wear(s, hid, uid) {
  const i = s.bag.find(b => b.i === uid); if (!i || !canWear(hid, i)) return false; const g = s.on[hid] ||= {}, k = slot(i), old = g[k];
  s.bag.splice(s.bag.indexOf(i), 1); g[k] = i; if (old) s.bag.push(old); return true;
}
export function wearBest(s) { // 仲間ごとに、いちばん強い物を付ける
  let n = 0; for (const hid of [...s.party, ...HEROES.map(h => h.id).filter(h => !s.party.includes(h) && heroOf(h).join <= s.top)]) for (const k of ['w', 'c']) {
    const best = s.bag.filter(i => canWear(hid, i) && slot(i) === k).sort((a, b) => power(b) - power(a))[0]; if (best && power(best) > power(s.on[hid]?.[k]) * 1.001) { wear(s, hid, best.i); n++; }
  } return n;
}
export function sell(s, uids) { let g = 0; s.bag = s.bag.filter(i => { if (i.k || !uids.includes(i.i)) return true; g += sellPrice(i); return false; }); s.gold += g; return g; }
export const fuseSets = s => RARE.slice(0, maxRare(s.top)).map((_, r) => s.bag.filter(i => i.r === r && !i.k).sort((a, b) => power(a) - power(b)).slice(0, 3)).map(x => x.length === 3 ? x : null);
export function fuse(s, r, rand) { // 同じ希少さの弱い物3つ → 一段上の1つ
  const set = fuseSets(s)[r]; if (!set) return null; s.bag = s.bag.filter(i => !set.includes(i));
  const n = rollItem(s, Math.max(...set.map(i => i.l)), rand, 0, set[Math.floor(rand() * 3)].t); n.r = r + 1; delete n.m; withMark(n, rand); found(s, n); s.bag.push(n); return n;
}

// --- 荷車。敵が落とした物は、拾うまで手に入らない。{k:'g',v,c} 金貨 / {k:'t',i,n} 宝 / {k:'i',i} 装備
export const TRAY = { g: 14, t: 40, i: 20 }; // これより増えたら、同じ種類にまとめる。なくなりはしない
export function addDrop(s, d) { // 置いた物(まとめたときは、まとめ先)を返す
  const same = s.drops.filter(x => x.k === d.k);
  if (d.k === 'g' && same.length >= TRAY.g) { const x = same.reduce((a, b) => a.c < b.c ? a : b); x.v = Math.min(BIG, x.v + d.v); x.c++; return x; }
  if (d.k === 't' && same.length >= TRAY.t) { const x = same.find(x => x.i === d.i); if (x) { x.n += d.n; return x; } }
  s.drops.push(d); if (d.k === 'i' && same.length >= TRAY.i) { const w = [...same, d].reduce((a, b) => power(a.i) < power(b.i) ? a : b); s.drops.splice(s.drops.indexOf(w), 1); addDrop(s, { k: 'g', v: sellPrice(w.i), c: 1 }); if (w === d) return null; }
  return d;
}
export function collect(s, d) { // 拾う。かばんがいっぱいで売った装備があれば返す
  const k = s.drops.indexOf(d); if (k < 0) return null; s.drops.splice(k, 1); if (d.k === 'g') s.gold = Math.min(BIG, s.gold + d.v); else if (d.k === 't') s.hoard[d.i] += d.n; else if (d.k === 'r') s.relic[d.i] = Math.min(RELIC_MAX, s.relic[d.i] + 1); else return addItem(s, d.i); return null;
}

// --- 遺物と図鑑
export function rollRelic(s, rand) { // まだ持っていない物が出やすい。すべて最大なら null
  const w = RELIC.map((_, i) => { const l = s.relic[i] + s.drops.filter(d => d.k === 'r' && d.i === i).length; return l >= RELIC_MAX || RELIC[i].f > s.top ? 0 : l ? 1 : 2.5; }); let x = rand() * w.reduce((a, b) => a + b); for (let i = 0; i < w.length; i++) if (w[i] && (x -= w[i]) <= 0) return i; return w.findLastIndex(Boolean) < 0 ? null : w.findLastIndex(Boolean);
}
export const bookAt = i => i.t * RARE.length + i.r;
export const found = (s, i) => { const k = bookAt(i), n = !s.book.w[k]; s.book.w[k]++; return n; };
export const BOOK = 0.01; // 図鑑が1つ埋まるごとの、攻撃と金貨の伸び
export const bookCount = s => s.book.w.filter(Boolean).length + s.relic.filter(Boolean).length + s.book.u.filter(Boolean).length + s.book.f.filter(Boolean).length + Object.keys(s.book.e).length;
export function boon(s) { // 加護 + 遺物 + 図鑑
  const o = sumBless(s.cards); RELIC.forEach((r, i) => { if (s.relic[i]) for (const k in r.fx) o[k] = (o[k] || 0) + r.fx[k] * s.relic[i]; }); const n = BOOK * bookCount(s); o.atk += n; o.gold += n; o.regen = Math.min(0.6, o.regen); return o;
}
export const ultOf = party => ULT.reduce((a, u) => a.id === 'all' && u.need.length && u.need.every(h => party.includes(h)) ? u : a, ULT[0]);
export const stage = lv => EVOLVE.reduce((n, e, k) => lv >= e[0] ? k : n, 0);

// --- 恒常強化
export const permAt = (perm, id) => { const k = PERM.findIndex(p => p.id === id); return PERM[k].f(perm?.[k] || 0); };
export const perm = (s, id) => permAt(s.perm, id);
export const permCost = (s, k) => PERM[k].max && s.perm[k] >= PERM[k].max ? Infinity : Math.round(PERM[k].b * PERM[k].g ** s.perm[k]);
export function permUp(s, k) { const c = permCost(s, k); if (s.gold < c) return false; s.gold -= c; s.perm[k]++; return true; }
export const goldMul = s => hoardGold(s) * starPow(s) * perm(s, 'gold');

// --- 仲間の強さ
export const lvCost = l => Math.round(9 * 1.16 ** (l - 1));
export function levelUp(s, hid) { const c = lvCost(s.lv[hid]); if (s.gold < c) return false; s.gold -= c; s.lv[hid]++; return true; }
export const starPow = s => 1 + STAR * s.stars;
export const DOUBLE = 25; // この Lv ごとに、攻撃と体力が2倍
export const blessN = (s, id) => s.cards.reduce((n, c) => n + (c === id), 0), blessable = s => BLESS.filter(b => blessN(s, b.id) < b.max); // 持っている数 / まだ重ねて効く加護
export const sumBless = cards => { const o = { atk: 0, spd: 0, hp: 0, leech: 0, crit: 0, cd: 0, boom: 0, thorn: 0, loot: 0, chain: 0, regen: 0, gold: 0 }; for (const c of cards) { const b = BLESS.find(b => b.id === c); if (b) for (const k in b.fx) o[k] += b.fx[k]; } o.regen = Math.min(0.6, o.regen); return o; }; // 重ねても無敵にはならない
export function stats(hid, lv, gear = {}, B = sumBless([]), star = 1, pm = null) {
  const h = heroOf(hid), x = { atk: 0, spd: 0, hp: 0, leech: 0, crit: 0, gold: 0 }, mk = {}; for (const i of [gear.w, gear.c]) if (i) { const a = affix(i); x[a.stat] += a.n / 100; const m = markOf(i); if (m) mk[m.id] = (mk[m.id] || 0) + markVal(i); }
  const g = 1.06 ** (lv - 1) * 2 ** Math.floor(lv / DOUBLE) * star, cap = v => Math.min(BIG, v);
  return { id: hid, hero: hid, name: h.name, model: h.model, tex: h.tex, range: h.range, move: 3.4 * Math.sqrt(permAt(pm, 'walk')), cdMax: h.cd / (1 + B.cd) / permAt(pm, 'cd'), sk: stage(lv), mk, weapon: gear.w ? gearKey(gear.w) : `G${h.gear}_0`, shine: gear.w?.r || 0, look: h.look, shield: hid === 'gareth' || hid === 'sera' ? (gear.c ? gearKey(gear.c) : 'G5_1') : null,
    hp: cap(h.hp * g * power(gear.c) * (1 + x.hp + B.hp + (mk.giant || 0)) * permAt(pm, 'hp')), atk: cap(h.atk * g * power(gear.w) * (1 + x.atk + B.atk) * permAt(pm, 'atk')), spd: h.spd * (1 + x.spd + B.spd) * permAt(pm, 'spd'), crit: 0.05 + x.crit + B.crit, leech: Math.min(0.2, x.leech + B.leech), gold: x.gold };
}
export function team(s, B, helper) {
  const t = s.party.map(h => stats(h, s.lv[h], s.on[h], B, starPow(s), s.perm));
  if (helper) { const l = Math.min(helper.l, Math.max(...s.party.map(h => s.lv[h])) + 5), cap = i => i && { ...i, l: Math.min(i.l, s.best + 3) }; t.push({ ...stats(helper.h, l, { w: cap(helper.w), c: cap(helper.c) }, B, starPow(s), s.perm), id: 'helper', helper: helper.from }); }
  const king = t.reduce((n, u) => n + (u.mk.king || 0), 0), flag = t.reduce((n, u) => n + (u.mk.flag || 0), 0); for (const u of t) { u.atk = Math.min(BIG, u.atk * (1 + king)); u.hp = Math.min(BIG, u.hp * (1 + flag)); } return t;
}
export const might = t => Math.round(Math.sqrt(t.reduce((n, u) => n + u.atk * u.spd * (1 + u.crit), 0)) * Math.sqrt(t.reduce((n, u) => n + u.hp, 0)) * 2);
const steep = (f, a, b) => a ** (Math.min(f, 25) - 1) * b ** Math.max(0, f - 25); // 25階までは、ゆるやかに強くなる
export const foeHp = f => Math.min(BIG, 18 * steep(f, 1.29, 1.45)), foeAtk = f => Math.min(BIG, 5 * steep(f, 1.26, 1.42)), foeGold = f => 2.4 * 1.24 ** (f - 1);

// --- 宝物庫
export const hoardCount = s => s.hoard.reduce((a, b) => a + b, 0);
export const hoardGold = s => 1 + 0.03 * Math.sqrt(s.hoard.reduce((n, c, i) => n + c * LOOT[i].v, 0)); // 宝が多いほど金貨が増える
export const riteStars = s => Math.floor((hoardCount(s) / 100) ** 0.75);
export function rite(s) { // 宝をぜんぶ捧げて、永続の星に換える。装備と仲間は残る
  if (hoardCount(s) < RITE) return 0; const n = riteStars(s); Object.assign(s, { stars: s.stars + n, gold: 0, floor: 1, best: 1, cards: [], drops: s.drops.filter(d => d.k === 'i' || d.k === 'r'), hoard: LOOT.map(() => 0) }); for (const h in s.lv) s.lv[h] = 1;
  for (const i of [...s.bag, ...s.drops.filter(d => d.k === 'i').map(d => d.i), ...Object.values(s.on).flatMap(g => [g.w, g.c])]) if (i) i.l = Math.max(1, Math.round(i.l * 0.35)); return n;
}
export function rollLoot(floor, rand) { const p = LOOT.map(l => l.f <= floor ? l.w * (1 + Math.min(3, (floor - l.f) * 0.03) * (l.v > 8)) : 0); let x = rand() * p.reduce((a, b) => a + b); for (let i = 0; i < p.length; i++) if ((x -= p[i]) < 0) return i; return 0; }
export const stride = (f, atk) => { const x = atk / foeHp(f) / 2; return x < 1 ? 1 : Math.min(5 - (f % 5), 2 + Math.floor(Math.log(x) / 1.4)); }; // 一撃で倒せるほど余裕なら、大将の階まで何階か飛ばして進む
export const checkpoint = f => Math.floor((f - 1) / 5) * 5 + 1;
export const goldRate = s => 24 * foeGold(s.floor) * goldMul(s); // 1分あたりの見込み
export function away(s, now, rand) {
  const sec = Math.min(AWAY_MAX, Math.max(0, (now - s.last) / 1000)), m = sec / 60 * AWAY_PACE * perm(s, 'away'), loot = LOOT.map(() => 0), items = [];
  for (let i = 0; i < Math.floor(m * 16); i++) loot[rollLoot(s.floor, rand)] += perm(s, 'loot'); loot.forEach((v, i) => { loot[i] = Math.round(v); });
  for (let i = 0; i < Math.min(12, Math.floor(m / 3)); i++) items.push(rollItem(s, s.floor, rand)); return { sec, gold: Math.floor(goldRate(s) * m), loot, items };
}

// --- 保存データの検査
export function clean(o, now) {
  if (!o || typeof o !== 'object' || o.v !== 2) return null; const n = (v, lo, hi, d = lo) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, z = (...a) => Math.floor(n(...a)), s = fresh(now);
  s.gold = n(o.gold, 0, BIG); s.perm = PERM.map((p, i) => z(o.perm?.[i], 0, p.max || 700)); s.top = z(o.top, 1, DEEP); s.best = z(o.best, 1, s.top); s.floor = z(o.floor, 1, s.best); s.stars = z(o.stars, 0, 1e5); s.kills = z(o.kills, 0, 1e12); s.walk = n(o.walk, 0, 1e12); s.uid = z(o.uid, 1, 1e12); s.last = n(o.last, 0, now, now); s.junk = z(o.junk, 0, 6);
  s.relic = RELIC.map((_, i) => z(o.relic?.[i], 0, RELIC_MAX)); const bk = o.book || {}; for (const k of ['w', 'u', 'f']) s.book[k] = s.book[k].map((_, i) => z(bk[k]?.[i], 0, 1e12)); for (const k in (bk.e && typeof bk.e === 'object' ? bk.e : {})) if (/^[a-z]{2,12}$/.test(k) && Object.keys(s.book.e).length < 60) s.book.e[k] = 1;
  for (const h in s.lv) s.lv[h] = z(o.lv?.[h], 1, 5000); s.hoard = LOOT.map((_, i) => z(o.hoard?.[i], 0, 1e15)); s.cards = (Array.isArray(o.cards) ? o.cards : []).filter(c => BLESS.some(b => b.id === c)).slice(0, 3000);
  const seen = new Set(), item = i => { i = cleanItem(i); if (!i) return null; if (!i.i || seen.has(i.i)) i.i = s.uid++; seen.add(i.i); s.uid = Math.max(s.uid, i.i + 1); return i; };
  for (const h of HEROES) for (const k of ['w', 'c']) { const i = item(o.on?.[h.id]?.[k]); if (i && canWear(h.id, i) && slot(i) === k) (s.on[h.id] ||= {})[k] = i; }
  s.bag = (Array.isArray(o.bag) ? o.bag : []).slice(0, BAG).map(item).filter(Boolean);
  s.drops = (Array.isArray(o.drops) ? o.drops : []).slice(0, 140).map(d => { if (d?.k === 'g') return { k: 'g', v: n(d.v, 0, BIG), c: z(d.c, 1, 1e9) }; if (d?.k === 't' && LOOT[d.i]) return { k: 't', i: d.i, n: z(d.n, 1, 1e15) }; if (d?.k === 'r' && RELIC[d.i]) return { k: 'r', i: d.i }; const i = d?.k === 'i' && item(d.i); return i ? { k: 'i', i } : null; }).filter(Boolean);
  for (const i of [...s.bag, ...Object.values(s.on).flatMap(g => [g.w, g.c])]) if (i && !s.book.w[bookAt(i)]) found(s, i);
  const p = [...new Set(Array.isArray(o.party) ? o.party : [])].filter(h => heroOf(h)?.join <= s.top).slice(0, PARTY); if (p.length) s.party = p; return s;
}
export function fmt(n) {
  n = Math.floor(n); const U = ['', '万', '億', '兆', '京', '垓', '𥝱', '穣', '溝', '澗', '正', '載', '極', '恒河沙', '阿僧祇', '那由他', '不可思議', '無量大数']; let k = 0; while (n >= 1e4 && k < U.length - 1) { n /= 1e4; k++; }
  return n >= 1e4 ? n.toExponential(1) + U[k] : (k ? (n >= 100 ? Math.floor(n) : Math.floor(n * 10) / 10) : n).toLocaleString('ja-JP') + U[k];
}

export const ULTS = ULT;
