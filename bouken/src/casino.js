// カジノ。玉の出し入れと4つの遊びの決まりごと。画面にも通信にも触らない。お金は関わらず、玉はこのゲームの中だけの物。
// 玉の数 = 倒した数 ÷ 100 + カジノでの増減(net) - 使った玉(spent)。賭けた玉は賭けた時点で引き、当たりはその場で足すので、途中で閉じても増えも減りもしない
// 遊びごとに 1〜10 の「格」がある。いまの格の卓で勝ち越すと昇格、負け越すと降格。上の格ほど規則が厳しく、大玉が大きい。賭ける玉に上限はない
export const PER = 100, MAX = 1e15, TOP = 10, UP = 8, DOWN = 5, KINDS = ['slot', 'bj', 'race', 'fx'];
export const HIGH = [0, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000], LOW = [0, 1, 1, 2, 5, 10, 20, 50, 100, 200, 500]; // HIGH: 格の基準の玉。昇格・降格はこの額までの賭けとして数えるので、大金を賭けても一気には上がらない LOW: 賭けの最小
export const freshCasino = () => ({ net: 0, spent: 0, n: 0, big: 0, lv: [1, 1, 1, 1], best: [1, 1, 1, 1], g: [0, 0, 0, 0], star: [0, 0, 0, 0], pot: Array.from({ length: TOP }, (_, i) => HIGH[i + 1] * 20), sl: null, bj: null, shoe: null, cards: Array(TOP).fill(null), rec: {}, fx: { p: 100, h: [100], pos: null, tr: 0 } }); // spent: 景品所で使った玉 sl: 止め直しを待つスロット n: 遊んだ回数 big: 1回でいちばん増えた数 g: 昇格までの勝ち越し star: 極めた回数 rec: 走者と道ごとの[出走, 1着, 得手不得手がわかったか]
export const earned = s => Math.floor(s.kills / PER), balls = s => earned(s) + s.casino.net - s.casino.spent, toNext = s => PER - s.kills % PER;
export const grade = s => s.casino.best.reduce((a, b) => a + b, -4) + s.casino.star.reduce((a, b) => a + b, 0), TITLE = [[0, '見物人'], [1, '見習い'], [4, '常連'], [8, '勝負師'], [12, '目利き'], [16, '凄腕'], [20, '達人'], [25, '名人'], [30, '賭場の主'], [36, '伝説'], [46, '玉の神']], titleOf = g => TITLE.reduce((t, x) => g >= x[0] ? x[1] : t, '');
const okBet = (s, b, i, lv) => Number.isInteger(b) && Number.isInteger(lv) && lv >= 1 && lv <= s.casino.lv[i] && b >= LOW[lv] && b <= MAX && b <= balls(s), cap = v => Math.min(MAX, v);
const pay = (s, b) => { s.casino.net -= b; s.casino.n++; };
function win(s, i, lv, back, bet) { // 当たりを足し、格を動かす。昇格した数(大当たりなら1回で3つまで) / 降格 -1
  const c = s.casino, d = back - bet; c.net = Math.min(MAX, c.net + back); c.big = Math.max(c.big, d); if (lv !== c.lv[i]) return 0; c.g[i] += Math.round(d * Math.min(1, HIGH[lv] / bet));
  let up = 0; while (up < 3 && c.g[i] >= UP * HIGH[c.lv[i]]) { up++; c.g[i] -= UP * HIGH[c.lv[i]]; if (c.lv[i] === TOP) { c.star[i]++; c.g[i] = 0; break; } c.best[i] = Math.max(c.best[i], ++c.lv[i]); } if (up) { c.g[i] = Math.min(c.g[i], UP * HIGH[c.lv[i]] - 1); return up; } if (c.g[i] <= -DOWN * HIGH[lv]) { if (lv === 1) c.g[i] = -DOWN * HIGH[1]; else { c.g[i] = 0; c.lv[i]--; return -1; } } return 0;
}
const int = (v, lo, hi, d = lo) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : d;

// --- スロット。3つ止まったあと、残す絵を選んで1回だけ止め直せる。どれを残すかで戻りが大きく変わる
// 上の格ほど小さな当たりが減り、大当たりに偏る。賭けの5%が「大玉」にたまり、虹の石3つで賭けの割合ぶんもらえるので、たまるほど虹の石をねらう値打ちが出る
export const SLOT = [['r_Gem_Large', '虹の石', 1], ['g_chess_white_king', '白の王', 1], ['g_D6_A', 'さいころ', 2], ['x_bell', '鈴', 3], ['k_icecream_cone_stacked', '氷菓子', 5], ['r_Food_Apple_Red', 'りんご', 8]], REEL = SLOT.flatMap((x, i) => Array(x[2]).fill(i)); // 数字はリールに入っている枚数
export const payTable = lv => lv < 5 ? [200, 50, 20, 8, 4, 2] : lv < 8 ? [250, 60, 25, 9, 3, 2] : [300, 80, 25, 7, 2, 2];
export const slotPay = (r, lv) => r[0] === r[1] && r[1] === r[2] ? payTable(lv)[r[0]] : 0;
const reel = rand => REEL[Math.floor(rand() * REEL.length)];
export function spin(s, bet, rand, lv) { const c = s.casino; if (c.sl || !okBet(s, bet, 0, lv)) return null; pay(s, bet); c.pot[lv - 1] = Math.min(MAX, Math.round((c.pot[lv - 1] + bet * 0.05) * 100) / 100); return c.sl = { lv, bet, r: [reel(rand), reel(rand), reel(rand)] }; }
export function respin(s, keep, rand) { const c = s.casino, q = c.sl; if (!q) return null; c.sl = null; const r = q.r.map((v, i) => keep[i] ? v : reel(rand)); let back = cap(q.bet * slotPay(r, q.lv)), pot = 0; if (r.every(x => x === 0)) { const i = q.lv - 1; pot = Math.floor(c.pot[i] * Math.min(1, q.bet / HIGH[q.lv])); c.pot[i] = Math.max(HIGH[q.lv] * 20, c.pot[i] - pot); back = cap(back + pot); } return { r, bet: q.bet, pot, back, move: win(s, 0, q.lv, back, q.bet) }; }

// --- かけっこ。1位を当てる。走者には決まった地力と、得意な道・苦手な道がある。倍率は道の得手不得手を半分しか見ていない。1着と最下位の者は手帳に書き込まれるので、集めるほど有利になる
export const COURSE = ['石畳', '草原', '砂地', '雪道', 'ぬかるみ', '夜道'], FORM = [0.65, 1, 1.5], FIELD = [0, 6, 6, 7, 7, 8, 8, 9, 10, 11, 12], CUT = [0, .82, .82, .82, .81, .81, .8, .8, .79, .78, .77], SECOND = .5; // FIELD: 人数 CUT: 戻りの割合 SECOND: 2着なら戻る割合
const mix = (a, b) => { let x = Math.imul(a + 11, 2654435761) ^ Math.imul(b + 7, 1597334677); x = Math.imul(x ^ x >>> 15, 2246822519); return ((x ^ x >>> 13) >>> 0) / 4294967296; };
export const likes = id => { const a = Math.floor(mix(id, 1) * 6); return [a, (a + 1 + Math.floor(mix(id, 2) * 5)) % 6]; }, base = id => 0.5 + mix(id, 3) * 1.5; // [得意な道, 苦手な道], 地力
export const suits = (id, c) => { const [a, b] = likes(id); return c === a ? 2 : c === b ? 0.5 : 1; };
export function oddsOf(card, lv) { const T = card.who.map((id, i) => base(id) * suits(id, card.c) * FORM[card.f[i]]), M = card.who.map((id, i) => base(id) * suits(id, card.c) ** 0.5 * FORM[card.f[i]] ** 0.8), t = T.reduce((a, b) => a + b), m = M.reduce((a, b) => a + b); return card.who.map((id, i) => ({ id, form: card.f[i], p: T[i] / t, odds: Math.max(1.1, Math.floor(CUT[lv] / (M[i] / m) * 10) / 10) })); }
export function raceCard(s, lv, rand, pool) { // 格ごとに次の出走表が1枚。走り終わるまで変わらない
  const L = s.casino.cards; if (!L[lv - 1]) { const P = [...pool]; L[lv - 1] = { c: Math.floor(rand() * 6), who: Array.from({ length: Math.min(FIELD[lv], P.length) }, () => P.splice(Math.floor(rand() * P.length), 1)[0]), f: [] }; L[lv - 1].f = L[lv - 1].who.map(() => Math.floor(rand() * 3)); } return L[lv - 1];
}
export function race(s, pick, bet, rand, lv) { // 先に着順を決めて、走りはそれに合わせる。bet が 0 なら賭けずに見るだけ
  const card = s.casino.cards[lv - 1]; if (!card || bet !== 0 && (!okBet(s, bet, 2, lv) || card.who[pick] === undefined)) return null; if (bet) pay(s, bet); const O = oddsOf(card, lv), left = O.map((c, i) => [i, c.p]), order = [];
  while (left.length) { let x = rand() * left.reduce((n, l) => n + l[1], 0), k = left.findIndex(l => (x -= l[1]) < 0); if (k < 0) k = left.length - 1; order.push(left.splice(k, 1)[0][0]); }
  let t = 6.2; const time = []; for (const i of order) { time[i] = t; t += 0.1 + rand() * 0.4; } card.who.forEach((id, i) => { const r = s.casino.rec[id + '_' + card.c] ||= [0, 0, 0]; r[0]++; if (order[0] === i) r[1]++; if (order[0] === i || order.at(-1) === i) r[2] = 1; }); s.casino.cards[lv - 1] = null;
  const back = bet && order[0] === pick ? cap(Math.floor(bet * O[pick].odds + 1e-9)) : bet && order[1] === pick ? Math.ceil(bet * SECOND) : 0; return { card, O, order, time, wob: O.map(() => [rand() * 6.3, 0.03 + rand() * 0.05, rand() * 6.3]), pick: bet ? pick : -1, bet, back, move: bet ? win(s, 2, lv, back, bet) : 0 };
}
export const runAt = (R, i, t) => { const x = Math.min(1, t / R.time[i]); return x >= 1 ? 1 : Math.max(0, x + Math.sin(x * Math.PI) * (Math.sin(x * 7 + R.wob[i][0]) * R.wob[i][1] + Math.sin(x * 13 + R.wob[i][2]) * 0.025)); }; // 0〜1。抜きつ抜かれつしながら、最後は決まった時間に着く

// --- ブラックジャック。札は 0〜51。山は切り直すまで続くので、出た札を覚えるほど有利になる
export const RULE = lv => ({ packs: [1, 1, 1, 2, 2, 3, 4, 4, 6, 6, 6][lv], soft: lv >= 3, tens: lv >= 5, even: lv < 5 ? 18 : 0 }), FIVE = 5; // soft: 親はAを11と数えた17でも引く tens: 倍賭けは10か11だけ even: この数までの引き分けは、こちらの勝ち FIVE: 21を超えずにこの枚数を引けたら勝ち
export const rank = c => c % 13 + 1, suit = c => Math.floor(c / 13);
export const total = L => { let n = 0, a = 0; for (const c of L) { const r = rank(c); n += Math.min(10, r); if (r === 1) a++; } const soft = a > 0 && n + 10 <= 21; return { n: soft ? n + 10 : n, soft }; };
const natural = L => L.length === 2 && total(L).n === 21, draw = s => s.casino.shoe.d.pop();
export function deal(s, bet, rand, lv) { const c = s.casino; if (!okBet(s, bet, 1, lv) || c.bj && !c.bj.end) return false; const N = RULE(lv).packs * 52; let cut = 0;
  if (!c.shoe || c.shoe.lv !== lv || c.shoe.d.length < Math.max(20, N * 0.2)) { const d = Array.from({ length: N }, (_, i) => i % 52); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } c.shoe = { lv, d }; cut = 1; }
  pay(s, bet); const b = c.bj = { lv, bet, me: [draw(s), draw(s)], foe: [draw(s), draw(s)], end: '', back: 0, cut, move: 0 }; if (natural(b.me) || natural(b.foe)) finish(s); return true; }
function finish(s) { const b = s.casino.bj, m = total(b.me).n, N = natural(b.me), F = natural(b.foe), R = RULE(b.lv || 1); const five = m <= 21 && b.me.length >= FIVE; if (m <= 21 && !N && !five) for (let t = total(b.foe); t.n < 17 || R.soft && t.n === 17 && t.soft; t = total(b.foe)) b.foe.push(draw(s)); const f = total(b.foe).n;
  b.end = m > 21 ? 'bust' : N && !F ? 'natural' : F && !N ? 'lose' : five ? 'five' : f > 21 || m > f ? 'win' : m === f ? m <= R.even ? 'even' : 'push' : 'lose'; b.back = cap({ natural: b.bet + Math.max(1, Math.floor(b.bet * 1.5)), win: b.bet * 2, five: b.bet * 2, even: b.bet * 2, push: b.bet }[b.end] || 0); b.move = win(s, 1, b.lv, b.back, b.bet); }
const open = s => s.casino.bj && !s.casino.bj.end;
export function hit(s) { if (!open(s)) return false; const b = s.casino.bj; b.me.push(draw(s)); if (total(b.me).n >= 21 || b.me.length >= FIVE) finish(s); return true; }
export function stand(s) { if (!open(s)) return false; finish(s); return true; }
export const canDouble = s => { if (!open(s)) return false; const b = s.casino.bj, t = total(b.me); return b.me.length === 2 && balls(s) >= b.bet && b.bet * 2 <= MAX && (!RULE(b.lv || 1).tens || !t.soft && (t.n === 10 || t.n === 11)); };
export function double(s) { if (!canDouble(s)) return false; const b = s.casino.bj; s.casino.net -= b.bet; b.bet *= 2; b.me.push(draw(s)); finish(s); return true; }

// --- FX。「骨/金」の値段が0.5秒ごとに上下する。ときどき流れ(続けて上がる・下がる)が生まれ、だましも混じる。上の格ほど手数料が高い
export const LEVER = [5, 20, 50], TICK = 0.5, KEEP = 120, LOSS = 0.9, FEE = [0, .0005, .0006, .0008, .001, .0012, .0014, .0016, .0018, .002, .0022], FLOW = 0.0004; // FEE: 買値と売値の差 LOSS: ここまで減ったら強制決済で、玉は戻らない
export const fxBack = (s, p = s.casino.fx.p) => { const q = s.casino.fx.pos; return q ? Math.max(0, Math.min(MAX, Math.round(q.bet * (1 + q.dir * q.lev * (p / q.at - 1))))) : 0; }; // いま決済したら戻る玉
export const fxGain = s => { const q = s.casino.fx.pos; return q ? Math.max(-1, q.dir * q.lev * (s.casino.fx.p / q.at - 1)) : 0; }; // 賭けた玉に対する増減の割合
export function fxOpen(s, dir, lev, bet, lv) { const F = s.casino.fx; if (F.pos || !okBet(s, bet, 3, lv) || !LEVER.includes(lev) || dir !== 1 && dir !== -1) return false; pay(s, bet); F.pos = { lv, dir, lev, bet, at: F.p * (1 + dir * FEE[lv]), t: 0 }; return true; }
export function fxClose(s) { const F = s.casino.fx, q = F.pos; if (!q) return null; const back = fxBack(s); F.pos = null; return { back, bet: q.bet, move: win(s, 3, q.lv, back, q.bet) }; }
let heat = 1; // 荒れぐあい。静かな時と荒れる時がある
export function fxTick(s, rand) { // 1回ぶん動かす。9割減ったら強制決済し、{ cut } を返す
  const F = s.casino.fx; heat = Math.max(0.5, Math.min(3, heat * (1 + (rand() - 0.5) * 0.25) + (1 - heat) * 0.02)); if (rand() < 1 / 50) F.tr = rand() < 0.45 ? 0 : rand() < 0.5 ? 1 : -1; let d = (rand() + rand() + rand() - 1.5) * 0.0042 * heat + F.tr * FLOW; if (rand() < 0.012) d += (rand() < 0.5 ? -1 : 1) * (0.006 + rand() * 0.012);
  F.p *= 1 + d; if (!F.pos && (F.p < 25 || F.p > 400)) { F.p = 100; F.h = [100]; } F.h.push(F.p); if (F.h.length > KEEP) F.h.shift(); if (F.pos) { F.pos.t++; if (fxGain(s) <= -LOSS) { const q = F.pos; F.pos = null; return { cut: q.bet, move: win(s, 3, q.lv, 0, q.bet) }; } } return null;
}

// --- 保存データの検査
export function cleanCasino(o, kills) {
  const f = freshCasino(); if (!o || typeof o !== 'object') return f; const num = (v, lo, hi, d) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d, e = Math.floor(kills / PER), four = (a, g) => [0, 1, 2, 3].map(i => g(a?.[i], i));
  f.net = int(o.net, -e, MAX, 0); f.spent = int(o.spent, 0, Math.max(0, e + f.net)); f.n = int(o.n, 0, 1e9); f.big = int(o.big, 0, MAX); f.lv = four(o.lv, v => int(v, 1, TOP)); f.best = four(o.best, (v, i) => Math.max(f.lv[i], int(v, 1, TOP))); f.g = four(o.g, (v, i) => int(v, -DOWN * HIGH[f.lv[i]], UP * HIGH[f.lv[i]] - 1, 0)); f.star = four(o.star, v => int(v, 0, 1e6)); f.pot = f.pot.map((v, i) => num(o.pot?.[i], v, MAX, v));
  const q0 = o.sl; if (q0 && Array.isArray(q0.r) && q0.r.length === 3 && q0.r.every(v => Number.isInteger(v) && v >= 0 && v < 6)) f.sl = { lv: int(q0.lv, 1, TOP), bet: int(q0.bet, 1, MAX, 1), r: q0.r };
  const cards = L => Array.isArray(L) && L.every(c => Number.isInteger(c) && c >= 0 && c < 52), b = o.bj, sh = o.shoe || b?.deck && { lv: 0, d: b.deck }; if (sh && cards(sh.d) && sh.d.length <= 312) f.shoe = { lv: int(sh.lv, 0, TOP), d: sh.d };
  if (b && cards(b.me) && cards(b.foe) && b.me.length > 1 && b.foe.length > 1 && (b.end || f.shoe?.d.length > 11)) f.bj = { lv: int(b.lv, 0, TOP), bet: int(b.bet, 1, MAX, 1), me: b.me, foe: b.foe, end: ['bust', 'natural', 'lose', 'win', 'push', 'tie', 'five', 'even'].includes(b.end) ? b.end : '', back: int(b.back, 0, MAX), cut: b.cut ? 1 : 0, move: int(b.move, -1, 3, 0) };
  const id = v => Number.isInteger(v) && v >= 0 && v < 1000; f.cards = f.cards.map((_, i) => { const c = o.cards?.[i]; return c && Number.isInteger(c.c) && c.c >= 0 && c.c < 6 && Array.isArray(c.who) && c.who.length > 1 && c.who.length <= 12 && c.who.every(id) && new Set(c.who).size === c.who.length && Array.isArray(c.f) && c.f.length === c.who.length && c.f.every(v => v === 0 || v === 1 || v === 2) ? { c: c.c, who: c.who, f: c.f } : null; });
  for (const k in (o.rec && typeof o.rec === 'object' ? o.rec : {})) if (/^\d{1,3}_[0-5]$/.test(k) && Array.isArray(o.rec[k])) { const r = int(o.rec[k][0], 0, 1e9); f.rec[k] = [r, int(o.rec[k][1], 0, r), o.rec[k][2] ? 1 : 0]; }
  const x = o.fx || {}; f.fx.tr = int(x.tr, -1, 1, 0); f.fx.p = num(x.p, 1e-6, 1e9, 100); f.fx.h = (Array.isArray(x.h) ? x.h : []).filter(v => Number.isFinite(v) && v > 0).slice(-KEEP); if (!f.fx.h.length) f.fx.h = [f.fx.p]; const q = x.pos; if (q && LEVER.includes(q.lev) && (q.dir === 1 || q.dir === -1) && q.at > 0 && Number.isFinite(q.at)) f.fx.pos = { lv: int(q.lv, 0, TOP), dir: q.dir, lev: q.lev, bet: int(q.bet, 1, MAX, 1), at: q.at, t: int(q.t, 0, 1e9) };
  return f;
}
