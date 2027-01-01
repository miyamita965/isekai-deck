// 成長、持ち物、保存の決まりごと。画面にも通信にも触らない。
import { EVENTS, EVAUTO } from './events.js?v=18';
import { freshCasino, cleanCasino } from './casino.js?v=18';
import { freshPrize, cleanPrize, powers, buffed } from './prize.js?v=18';
import { HEROES, GEAR, FAMILY, SET, AFFIX, LOOT, RARE, BLESS, PERM, MARK, WARD, RELIC, RELIC_MAX, ULT, FOES, TRAIT, EVOLVE, PLACE_N, placeAt } from './data.js?v=18';
export const PARTY = 3, AWAY_MAX = 8 * 3600, AWAY_PACE = 0.25, RITE = 500, DEEP = 1500, STAR = 0.2, BIG = 1e250; // DEEP: 数があふれない、いちばん深い階
const BYID = Object.fromEntries(HEROES.map(h => [h.id, h])); export const heroOf = id => BYID[id];
export const OLD_T = 6, OLD_R = 10; // 前の版からある「伝承の品」(一族なし)は、6種類 × 10段
export const fresh = now => ({ v: 2, gold: 0, floor: 1, best: 1, top: 1, stars: 0, lv: Object.fromEntries(HEROES.map(h => [h.id, 1])), on: {}, party: ['bard', 'leaf'], bag: [], hoard: LOOT.map(() => 0), uid: 1, kills: 0, walk: 0, perm: PERM.map(() => 0), cards: [], relic: RELIC.map(() => 0), book: { w: Array(OLD_T * OLD_R).fill(0), g: GEAR.map(() => FAMILY.map(() => 0)), u: ULT.map(() => 0), e: {}, f: FOES.map(() => 0), x: FOES.map(() => 0), b: Array(PLACE_N).fill(0), l: LOOT.map(() => 0) }, drops: [], junk: 0, last: now, auto: { on: false, like: [], ev: '' }, casino: freshCasino(), prize: freshPrize() });

// --- 装備。{i:番号, t:種類, n:一族(なければ伝承の品), r:希少さ, l:階, a:特徴, q:出来ばえ, k:鍵}
export const power = i => i ? 1.09 ** i.l * RARE[i.r][3] * (1 + i.q / 100) : 1;
export const affix = i => ({ ...AFFIX[i.a], n: AFFIX[i.a].v[i.r] });
export const lookOf = (t, n, r) => { const L = GEAR[t].looks; return L[(n + r) % L.length]; }; // [3Dモデル, 呼び名]
export const baseName = (t, n, r) => n ? FAMILY[n].name + 'の' + lookOf(t, n, r)[1] : GEAR[t].names[r];
export const itemName = i => (i.r ? AFFIX[i.a].name : '') + baseName(i.t, i.n, i.r);
export const gearKey = i => `G${i.t}_${i.n || 0}_${i.r}`; // 3Dの姿と絵の名前
const marks = t => t === 5 ? WARD : MARK, step = r => r < 10 ? 1 + 0.25 * (r - 4) : 2.25 + 0.12 * (r - 9);
export const markOf = i => i && i.r > 3 && i.m ? marks(i.t)[i.m - 1] : null;
export const markVal = i => markOf(i).v * step(i.r);
export const markTxt = i => { const m = markOf(i), v = markVal(i); return m.txt(m.v < 1 && m.id !== 'hour' ? Math.round(v * 1000) / 10 : Math.round(v * 10) / 10); };
export const maxRare = top => RARE.reduce((n, r, k) => r[2] <= top ? k : n, 0);
export const itemStat = i => Math.round(power(i) * 10);
export const sellPrice = i => Math.ceil(foeGold(i.l) * (2 + i.r * i.r * 4));
// どの一族の品が出るか。半分は、その場所の地元の一族(3つ)
export const locals = f => { const p = placeAt(f).no; return [0, 1, 2].map(j => 1 + (p * 3 + j * 17) % (FAMILY.length - 1)).map(n => FAMILY[n].f <= Math.max(1, f) ? n : 1 + n % FAMILY.reduce((c, F) => c + (F && F.f <= Math.max(1, f) ? 1 : 0), 0)); };
function rollFamily(floor, rand) { const N = FAMILY.reduce((c, F) => c + (F && F.f <= floor ? 1 : 0), 0), x = rand(); return x < 0.5 ? locals(floor)[Math.floor(rand() * 3)] : 1 + Math.floor(rand() * N); } // FAMILY は出はじめる階の順に並んでいる
export function rollItem(s, floor, rand, luck = 0, type) {
  const x = rand() - luck - Math.min(0.06, floor / 2500), cap = maxRare(floor), base = Math.max(0, cap - 9); let r = x < 0.004 ? 4 : x < 0.03 ? 3 : x < 0.13 ? 2 : x < 0.42 ? 1 : 0; r = Math.min(cap, r + base); while (r >= 4 + base && r < cap && rand() < 0.33) r++; // とても深い所では、全体が底上げされる
  const near = s.party.map(h => heroOf(h).gear), all = [...new Set(HEROES.filter(h => h.join <= s.top).map(h => h.gear))], y = rand(), pick = a => a[Math.floor(rand() * a.length)], t = type ?? (y < 0.27 ? 5 : y < 0.68 ? pick(near) : pick(all)); // 出撃中の仲間が使える物が出やすい
  const old = rand() < 0.12 && t < OLD_T && r < OLD_R; return withMark({ i: s.uid++, t, ...(old ? {} : { n: rollFamily(floor, rand) }), r, l: floor, a: Math.floor(rand() * AFFIX.length), q: Math.floor(rand() * 21) }, rand);
}
export function raise(i, rand) { i.r++; if (!i.n && i.r >= OLD_R) i.n = 1 + (i.a + i.q) % 10; delete i.m; return withMark(i, rand); } // 1段上げる。伝承の品は幻より上にないので、一族の品になる
export function withMark(i, rand) { if (i.r > 3 && !i.m) i.m = 1 + Math.floor((rand ? rand() : (i.a * 7 + i.q) % 23 / 23) * marks(i.t).length); return i; } // 前の版の伝説にも、決まったやり方で銘が付く
export function cleanItem(o, maxL = 9999) {
  const int = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi; if (!o || !int(o.t, GEAR.length - 1) || !int(o.r, RARE.length - 1) || !int(o.l, 9999) || !int(o.a, AFFIX.length - 1) || !int(o.q, 20)) return null;
  const n = int(o.n, FAMILY.length - 1) && o.n || (o.t >= OLD_T || o.r >= OLD_R ? 1 + (o.a + o.q) % 10 : 0);
  return withMark({ i: int(o.i, 1e12) ? o.i : 0, t: o.t, ...(n ? { n } : {}), r: o.r, l: Math.max(1, Math.min(o.l, maxL)), a: o.a, q: o.q, ...(o.r > 3 && int(o.m, marks(o.t).length) && o.m ? { m: o.m } : {}), ...(o.k ? { k: 1 } : {}) });
}
const slot = i => i.t === 5 ? 'c' : 'w';
export const canWear = (hid, i) => i.t === 5 || heroOf(hid).gear === i.t;
export const bagMax = s => perm(s, 'bag');
export function addItem(s, item) { // 入りきらないときは、いちばん弱い物を自動で売る。売った物を返す
  found(s, item); s.bag.push(item); if (s.bag.length <= bagMax(s)) return null;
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
  const one = set[Math.floor(rand() * 3)], n = { ...rollItem(s, Math.max(...set.map(i => i.l)), rand, 0, one.t), r }; if (one.n) n.n = one.n; else delete n.n; raise(n, rand); found(s, n); s.bag.push(n); return n;
}

// --- 荷車。敵が落とした物は、拾うまで手に入らない。{k:'g',v,c} 金貨 / {k:'t',i,n} 宝 / {k:'i',i} 装備
export const TRAY = { g: 14, t: 40, i: 20 }; // これより増えたら、同じ種類にまとめる。なくなりはしない
export function addDrop(s, d) { // 置いた物(まとめたときは、まとめ先)を返す
  const same = s.drops.filter(x => x.k === d.k);
  if (d.k === 'g' && same.length >= TRAY.g) { const x = same.reduce((a, b) => a.c < b.c ? a : b); x.v = Math.min(BIG, x.v + d.v); x.c++; return x; }
  if (d.k === 't' && same.length >= TRAY.t) { const x = same.find(x => x.i === d.i); if (x) { x.n += d.n; return x; } const y = same[d.i % same.length]; (y.x ||= {})[d.i] = (y.x[d.i] || 0) + d.n; return y; } // 種類がちがっても、1つの山にまとめる。x: いっしょに入っている宝
  s.drops.push(d); if (d.k === 'i' && same.length >= TRAY.i) { const w = [...same, d].reduce((a, b) => power(a.i) < power(b.i) ? a : b); s.drops.splice(s.drops.indexOf(w), 1); found(s, w.i); addDrop(s, { k: 'g', v: sellPrice(w.i), c: 1 }); if (w === d) return null; }
  return d;
}
export function collect(s, d) { // 拾う。かばんがいっぱいで売った装備があれば返す
  const k = s.drops.indexOf(d); if (k < 0) return null; s.drops.splice(k, 1); if (d.k === 'g') s.gold = Math.min(BIG, s.gold + d.v); else if (d.k === 't') { s.hoard[d.i] += d.n; s.book.l[d.i] = 1; for (const i in d.x || {}) { s.hoard[i] += d.x[i]; s.book.l[i] = 1; } } else if (d.k === 'r') s.relic[d.i] = Math.min(RELIC_MAX, s.relic[d.i] + 1); else return addItem(s, d.i); return null;
}

// --- 遺物と図鑑
export function rollRelic(s, rand) { // まだ持っていない物が出やすい。すべて最大なら null
  const w = RELIC.map((_, i) => { const l = s.relic[i] + s.drops.filter(d => d.k === 'r' && d.i === i).length; return l >= RELIC_MAX || RELIC[i].f > s.top ? 0 : l ? 1 : 2.5; }); let x = rand() * w.reduce((a, b) => a + b); for (let i = 0; i < w.length; i++) if (w[i] && (x -= w[i]) <= 0) return i; return w.findLastIndex(Boolean) < 0 ? null : w.findLastIndex(Boolean);
}
export const owned = (s, i) => i.n ? !!(s.book.g[i.t][i.n] >> i.r & 1) : !!s.book.w[i.t * OLD_R + i.r]; // 図鑑にあるか。g は 種類×一族ごとに、見つけた段を1ビットずつ
export const found = (s, i) => { const n = !owned(s, i); if (i.n) s.book.g[i.t][i.n] |= 1 << i.r; else s.book.w[i.t * OLD_R + i.r]++; return n; };
export const bits = v => { let n = 0; for (; v; v &= v - 1) n++; return n; }, some = a => a.reduce((n, v) => n + (v ? 1 : 0), 0), gearSeen = (s, t) => s.book.g[t].reduce((n, v) => n + bits(v), 0) + (t < OLD_T ? some(s.book.w.slice(t * OLD_R, (t + 1) * OLD_R)) : 0), gearAll = t => (FAMILY.length - 1) * RARE.length + (t < OLD_T ? OLD_R : 0);
export const TRAITS = TRAIT.length, BOOK_ALL = GEAR.reduce((n, _, t) => n + gearAll(t), 0) + RELIC.length + ULT.length + (FOES.length - 2) * TRAITS + FOES.length + PLACE_N + LOOT.length + EVENTS.length;
export const bookPow = n => 0.01 * Math.min(n, 150) + 0.001 * Math.max(0, n - 150); // 図鑑の力。150種までは1つで1%、そのあとは0.1% // 図鑑が1つ埋まるごとの、攻撃と金貨の伸び
export const bookCount = s => GEAR.reduce((n, _, t) => n + gearSeen(s, t), 0) + some(s.relic) + some(s.book.u) + some(s.book.f) + some(s.book.b) + some(s.book.l) + s.book.x.reduce((n, v) => n + bits(v), 0) + Object.keys(s.book.e).length;
const LID = { regen: 0.6, frost: 0.5, twin: 1, luck: 0.25, chain: 3, golden: 6, event: 3 }; // 重ねても無敵にはならない
export function boon(s) { // 加護 + 遺物 + 恒常強化の「探究」 + 図鑑
  const o = sumBless(s.cards), add = (fx, n) => { for (const k in fx) o[k] = (o[k] || 0) + fx[k] * n; }; RELIC.forEach((r, i) => { if (s.relic[i]) add(r.fx, s.relic[i]); }); PERM.forEach((p, k) => { if (p.fx && s.perm[k]) add(p.fx, s.perm[k]); }); const n = bookPow(bookCount(s)); o.atk += n; o.gold += n; for (const k in LID) o[k] = Math.min(LID[k], o[k]); const z = powers(s); for (const k of ['skill', 'critp', 'boss', 'ultp']) o[k] += z[k]; o.pz = { atk: z.atk * buffed(s, 'atk'), hp: z.hp }; return o; // pz: 景品と玉の強化の倍率
}
export const ultOf = party => ULT.reduce((a, u) => a.id === 'all' && u.need.length && u.need.every(h => party.includes(h)) ? u : a, ULT[0]);
export const stage = lv => EVOLVE.reduce((n, e, k) => lv >= e[0] ? k : n, 0);

// --- 恒常強化
const PAT = Object.fromEntries(PERM.map((p, k) => [p.id, k])); export const permAt = (perm, id) => { const k = PAT[id]; return PERM[k].f(perm?.[k] || 0); };
export const perm = (s, id) => permAt(s.perm, id);
export const permCost = (s, k) => (PERM[k].max && s.perm[k] >= PERM[k].max) || PERM[k].from > s.top ? Infinity : Math.round(PERM[k].b * PERM[k].g ** s.perm[k]);
export function permUp(s, k) { const c = permCost(s, k); if (s.gold < c) return false; s.gold -= c; s.perm[k]++; return true; }
export const goldMul = s => hoardGold(s) * starPow(s) * perm(s, 'gold') * powers(s).gold;

// --- 仲間の強さ
export const lvCost = (l, s) => Math.round(9 * 1.16 ** (l - 1) * (s ? perm(s, 'lv') : 1));
export function levelUp(s, hid) { const c = lvCost(s.lv[hid], s); if (s.gold < c) return false; s.gold -= c; s.lv[hid]++; return true; }
export const starPow = s => 1 + STAR * s.stars;
export const DOUBLE = 25; // この Lv ごとに、攻撃と体力が2倍
export const blessN = (s, id) => s.cards.reduce((n, c) => n + (c === id), 0), blessable = s => BLESS.filter(b => b.f <= s.top && blessN(s, b.id) < b.max); // 持っている数 / まだ重ねて効く加護
export const autoPick = (s, L, rand) => { const a = L.filter(b => s.auto.like.includes(b.id)), from = a.length ? a : L; return from[Math.floor(rand() * from.length)]; }; // 加護の自動選択。優先に入れた加護があれば、その中から
const FX = 'atk spd hp leech crit cd boom thorn loot chain regen gold skill golden boss ward luck ult twin frost ultp event venom critp'.split(' '), BL = Object.fromEntries(BLESS.map(b => [b.id, b]));
export const sumBless = cards => { const o = Object.fromEntries(FX.map(k => [k, 0])); const n = {}; for (const c of cards) if (BL[c] && (n[c] = (n[c] || 0) + 1) <= BL[c].max) for (const k in BL[c].fx) o[k] += BL[c].fx[k]; o.regen = Math.min(0.6, o.regen); return o; };
// そろえた一族の力。武器と盾が同じ一族なら、低いほうの段で決まる
export const setOf = (g, pm) => { const n = g?.w?.n; if (!n || g.c?.n !== n) return null; const F = FAMILY[n], [txt, v] = SET[F.stat]; return { n, name: F.name, stat: F.stat, txt, v: v * (1 + 0.3 * Math.min(g.w.r, g.c.r)) * permAt(pm, 'set') / 100 }; };
export function stats(hid, lv, gear = {}, B = sumBless([]), star = 1, pm = null) {
  const h = heroOf(hid), x = { atk: 0, spd: 0, hp: 0, leech: 0, crit: 0, gold: 0 }, mk = {}, put = (k, v) => { const o = k in x ? x : mk, q = k === 'skill' ? 'star' : k; o[q] = (o[q] || 0) + v; };
  for (const i of [gear.w, gear.c]) if (i) { const a = affix(i); put(a.stat.replace('mk:', ''), a.n / 100); const m = markOf(i); if (m) mk[m.id] = (mk[m.id] || 0) + markVal(i); } const set = setOf(gear, pm); if (set) put(set.stat, set.v);
  const g = 1.06 ** (lv - 1) * 2 ** Math.floor(lv / DOUBLE) * star, cap = v => Math.min(BIG, v), G = GEAR[h.gear], w = gear.w || { t: h.gear, r: 0, ...(h.gear < OLD_T ? {} : { n: 1 }) }; if (mk.exec > 20) mk.exec = 20;
  return { id: hid, hero: hid, kind: h.kind, gear: h.gear, name: h.name, model: h.model, tex: h.tex, skin: h.skin, color: h.color, range: h.range, shot: h.range > 3 ? G.shot || 'throw' : '', twin: h.gear === 4 || h.gear === 9, move: 3.4 * Math.sqrt(permAt(pm, 'walk')), cdMax: h.cd / (1 + B.cd + (mk.quick || 0)) / permAt(pm, 'cd'), sk: stage(lv), kp: permAt(pm, 'k_' + h.kind), mk, set: set?.n || 0, weapon: gearKey(w), shine: gear.w?.r || 0, look: h.look, shield: h.shield ? (gear.c ? gearKey(gear.c) : 'G5_0_1') : null,
    hp: cap(h.hp * g * power(gear.c) * (1 + x.hp + B.hp + (mk.giant || 0)) * permAt(pm, 'hp') * permAt(pm, 'm_shield') * (B.pz?.hp || 1)), atk: cap(h.atk * g * power(gear.w) * (1 + x.atk + B.atk) * permAt(pm, 'atk') * permAt(pm, 'm_' + G.id) * (B.pz?.atk || 1)), spd: Math.min(8, h.spd * (1 + x.spd + B.spd) * permAt(pm, 'spd')), crit: 0.05 + x.crit + B.crit, leech: Math.min(0.2, x.leech + B.leech), gold: x.gold };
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
export function rollLoot(floor, rand) { const p = LOOT.map(l => l.f <= floor ? l.w * (1 + Math.min(3, (floor - l.f) * 0.03) * (l.v > 8)) * (floor - l.f < 40 && floor > 20 ? 2.5 : 1) : 0); // 見つかるようになったばかりの宝が出やすい
  let x = rand() * p.reduce((a, b) => a + b); for (let i = 0; i < p.length; i++) if ((x -= p[i]) < 0) return i; return 0; }
export const stride = (f, atk) => { const x = atk / foeHp(f) / 2; return x < 1 ? 1 : Math.min(5 - (f % 5), 2 + Math.floor(Math.log(x) / 1.4)); }; // 一撃で倒せるほど余裕なら、大将の階まで何階か飛ばして進む
export const checkpoint = f => Math.floor((f - 1) / 5) * 5 + 1;
export const goldRate = s => 24 * foeGold(s.floor) * goldMul(s); // 1分あたりの見込み
export function away(s, now, rand) {
  const sec = Math.min(AWAY_MAX, Math.max(0, (now - s.last) / 1000)), m = sec / 60 * AWAY_PACE * perm(s, 'away') * powers(s).away, more = perm(s, 'loot') * powers(s).loot, loot = LOOT.map(() => 0), items = [];
  for (let i = 0; i < Math.floor(m * 16); i++) loot[rollLoot(s.floor, rand)] += more; loot.forEach((v, i) => { loot[i] = Math.round(v); });
  for (let i = 0; i < Math.min(12, Math.floor(m / 3)); i++) items.push(rollItem(s, s.floor, rand)); return { sec, gold: Math.floor(goldRate(s) * m), loot, items };
}

// --- 保存データの検査
export function clean(o, now) {
  if (!o || typeof o !== 'object' || o.v !== 2) return null; const n = (v, lo, hi, d = lo) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, z = (...a) => Math.floor(n(...a)), s = fresh(now);
  s.gold = n(o.gold, 0, BIG); s.perm = PERM.map((p, i) => z(o.perm?.[i], 0, p.max || 700)); s.top = z(o.top, 1, DEEP); s.best = z(o.best, 1, s.top); s.floor = z(o.floor, 1, s.best); s.stars = z(o.stars, 0, 1e5); s.kills = z(o.kills, 0, 1e12); s.walk = n(o.walk, 0, 1e12); s.uid = z(o.uid, 1, 1e12); s.last = n(o.last, 0, now, now); s.junk = z(o.junk, 0, RARE.length - 1);
  s.relic = RELIC.map((_, i) => z(o.relic?.[i], 0, RELIC_MAX)); const bk = o.book || {}; s.book.g = s.book.g.map((a, t) => a.map((_, n) => n ? z(bk.g?.[t]?.[n], 0, 2 ** RARE.length - 1) : 0)); s.book.x = s.book.x.map((_, i) => z(bk.x?.[i], 0, 2 ** TRAITS - 1)); s.book.l = LOOT.map((_, i) => o.hoard?.[i] > 0 || bk.l?.[i] ? 1 : 0); for (const k of ['w', 'u', 'f', 'b']) s.book[k] = s.book[k].map((_, i) => z(bk[k]?.[i], 0, 1e12)); for (const k in (bk.e && typeof bk.e === 'object' ? bk.e : {})) if (/^[a-z]{2,12}$/.test(k) && Object.keys(s.book.e).length < 300) s.book.e[k] = 1;
  s.auto = { on: !!o.auto?.on, ev: EVAUTO.some(x => x[0] === o.auto?.ev) ? o.auto.ev : '', like: [...new Set(Array.isArray(o.auto?.like) ? o.auto.like : [])].filter(c => Object.hasOwn(BL, c)) }; s.casino = cleanCasino(o.casino, s.kills); s.prize = cleanPrize(o.prize);
  for (const h in s.lv) s.lv[h] = z(o.lv?.[h], 1, 5000); s.hoard = LOOT.map((_, i) => z(o.hoard?.[i], 0, 1e15)); s.cards = (Array.isArray(o.cards) ? o.cards : []).filter(c => Object.hasOwn(BL, c)).slice(0, 3000);
  const seen = new Set(), item = i => { i = cleanItem(i); if (!i) return null; if (!i.i || seen.has(i.i)) i.i = s.uid++; seen.add(i.i); s.uid = Math.max(s.uid, i.i + 1); return i; };
  for (const h of HEROES) for (const k of ['w', 'c']) { const i = item(o.on?.[h.id]?.[k]); if (i && canWear(h.id, i) && slot(i) === k) (s.on[h.id] ||= {})[k] = i; }
  s.bag = (Array.isArray(o.bag) ? o.bag : []).slice(0, bagMax(s) + 20).map(item).filter(Boolean);
  s.drops = (Array.isArray(o.drops) ? o.drops : []).slice(0, 140).map(d => { if (d?.k === 'g') return { k: 'g', v: n(d.v, 0, BIG), c: z(d.c, 1, 1e9) }; if (d?.k === 't' && LOOT[d.i]) { const x = {}; for (const i in (d.x && typeof d.x === 'object' ? d.x : {})) if (LOOT[i]) x[i] = z(d.x[i], 1, 1e15); return { k: 't', i: d.i, n: z(d.n, 1, 1e15), ...(Object.keys(x).length ? { x } : {}) }; } if (d?.k === 'r' && RELIC[d.i]) return { k: 'r', i: d.i }; const i = d?.k === 'i' && item(d.i); return i ? { k: 'i', i } : null; }).filter(Boolean);
  for (const i of [...s.bag, ...Object.values(s.on).flatMap(g => [g.w, g.c])]) if (i && !owned(s, i)) found(s, i);
  const p = [...new Set(Array.isArray(o.party) ? o.party : [])].filter(h => heroOf(h)?.join <= s.top).slice(0, PARTY); if (p.length) s.party = p; return s;
}
export function fmt(n) {
  n = Math.floor(n); const U = ['', '万', '億', '兆', '京', '垓', '𥝱', '穣', '溝', '澗', '正', '載', '極', '恒河沙', '阿僧祇', '那由他', '不可思議', '無量大数']; let k = 0; while (n >= 1e4 && k < U.length - 1) { n /= 1e4; k++; }
  return n >= 1e4 ? n.toExponential(1) + U[k] : (k ? (n >= 100 ? Math.floor(n) : Math.floor(n * 10) / 10) : n).toLocaleString('ja-JP') + U[k];
}

export const ULTS = ULT;
