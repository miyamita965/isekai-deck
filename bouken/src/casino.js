// カジノ。玉の出し入れと4つの遊びの決まりごと。画面にも通信にも触らない。お金は関わらず、玉はこのゲームの中だけの物。
// 玉の数 = 倒した数 ÷ 100 + カジノでの増減(net)。賭けた玉は賭けた時点で引き、当たりはその場で足すので、途中で閉じても増えも減りもしない
export const PER = 100, MAX = 1e12;
export const freshCasino = () => ({ net: 0, n: 0, big: 0, bj: null, fx: { p: 100, h: [100], pos: null } }); // n: 遊んだ回数, big: 1回でいちばん増えた数
export const earned = s => Math.floor(s.kills / PER), balls = s => earned(s) + s.casino.net, toNext = s => PER - s.kills % PER;
const okBet = (s, b) => Number.isInteger(b) && b > 0 && b <= balls(s);
const pay = (s, b) => { s.casino.net -= b; s.casino.n++; }, win = (s, back, bet) => { s.casino.net = Math.min(MAX, s.casino.net + back); s.casino.big = Math.max(s.casino.big, back - bet); return back; };
const int = (v, lo, hi, d = lo) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : d;

// --- スロット。3つの絵は、それぞれ同じ割合で出る。[絵, 名前, 出やすさ, 3つそろい, 2つそろい(左から)]
export const SLOT = [['r_Gem_Large', '虹の石', 1, 777, 0], ['g_chess_white_king', '白の王', 2, 150, 0], ['g_D6_A', 'さいころ', 3, 50, 0], ['x_bell', '鈴', 4, 20, 0], ['k_icecream_cone_stacked', '氷菓子', 5, 12, 0], ['r_Food_Apple_Red', 'りんご', 5, 6, 2]], REEL = SLOT.flatMap((x, i) => Array(x[2]).fill(i));
export const slotPay = r => r[0] === r[1] && r[1] === r[2] ? SLOT[r[0]][3] : r[0] === r[1] ? SLOT[r[0]][4] : 0;
export function spin(s, bet, rand) { if (!okBet(s, bet)) return null; pay(s, bet); const r = [0, 1, 2].map(() => REEL[Math.floor(rand() * REEL.length)]); return { r, bet, back: win(s, bet * slotPay(r), bet) }; }

// --- かけっこ。6人のだれが1位になるかを当てる。倍率は勝つ見込みから決まる(戻りは95%)
export const RACERS = 6, CUT = 0.95;
export function raceCard(rand, pool) { // pool: 走れる者の一覧
  const P = [...pool], who = Array.from({ length: RACERS }, () => P.splice(Math.floor(rand() * P.length), 1)[0]), w = who.map(() => 0.25 + rand() ** 2 * 2.2), sum = w.reduce((a, b) => a + b); return who.map((id, i) => ({ id, p: w[i] / sum, odds: Math.max(1.1, Math.floor(CUT / (w[i] / sum) * 10) / 10) }));
}
export function race(s, card, pick, bet, rand) { // 先に着順を決めて、走りはそれに合わせる
  if (!okBet(s, bet) || !card[pick]) return null; pay(s, bet); const left = card.map((c, i) => [i, c.p]), order = [];
  while (left.length) { let x = rand() * left.reduce((n, l) => n + l[1], 0), k = left.findIndex(l => (x -= l[1]) < 0); if (k < 0) k = left.length - 1; order.push(left.splice(k, 1)[0][0]); }
  let t = 6.2; const time = []; for (const i of order) { time[i] = t; t += 0.12 + rand() * 0.45; } return { order, time, wob: card.map(() => [rand() * 6.3, 0.03 + rand() * 0.05, rand() * 6.3]), pick, bet, back: win(s, order[0] === pick ? Math.floor(bet * card[pick].odds + 1e-9) : 0, bet) };
}
export const runAt = (R, i, t) => { const x = Math.min(1, t / R.time[i]); return x >= 1 ? 1 : Math.max(0, x + Math.sin(x * Math.PI) * (Math.sin(x * 7 + R.wob[i][0]) * R.wob[i][1] + Math.sin(x * 13 + R.wob[i][2]) * 0.025)); }; // 0〜1。抜きつ抜かれつしながら、最後は決まった時間に着く

// --- ブラックジャック。札は 0〜51。親は17以上で止まる
export const rank = c => c % 13 + 1, suit = c => Math.floor(c / 13);
export const total = L => { let n = 0, a = 0; for (const c of L) { const r = rank(c); n += Math.min(10, r); if (r === 1) a++; } const soft = a > 0 && n + 10 <= 21; return { n: soft ? n + 10 : n, soft }; };
const natural = L => L.length === 2 && total(L).n === 21;
export function deal(s, bet, rand) { if (!okBet(s, bet) || s.casino.bj && !s.casino.bj.end) return false; const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } pay(s, bet); const b = s.casino.bj = { bet, me: [d.pop(), d.pop()], foe: [d.pop(), d.pop()], deck: d.slice(0, 24), end: '', back: 0 }; if (natural(b.me) || natural(b.foe)) finish(s); return true; }
function finish(s) { const b = s.casino.bj, m = total(b.me).n, N = natural(b.me), F = natural(b.foe); if (m <= 21 && !N) while (total(b.foe).n < 17) b.foe.push(b.deck.pop()); const f = total(b.foe).n;
  b.end = m > 21 ? 'bust' : N && !F ? 'natural' : F && !N ? 'lose' : f > 21 || m > f ? 'win' : m === f ? 'push' : 'lose'; b.back = win(s, { natural: b.bet + Math.ceil(b.bet * 1.5), win: b.bet * 2, push: b.bet }[b.end] || 0, b.bet); }
const open = s => s.casino.bj && !s.casino.bj.end;
export function hit(s) { if (!open(s)) return false; const b = s.casino.bj; b.me.push(b.deck.pop()); if (total(b.me).n >= 21) finish(s); return true; }
export function stand(s) { if (!open(s)) return false; finish(s); return true; }
export const canDouble = s => !!open(s) && s.casino.bj.me.length === 2 && balls(s) >= s.casino.bj.bet;
export function double(s) { if (!canDouble(s)) return false; const b = s.casino.bj; s.casino.net -= b.bet; b.bet *= 2; b.me.push(b.deck.pop()); finish(s); return true; }

// --- FX。「骨/金」の値段が0.5秒ごとに上下する。上がると思えば買い、下がると思えば売り。賭けた玉より多くは減らない
export const LEVER = [5, 20, 50], TICK = 0.5, KEEP = 120, FEE = 0.001, LOSS = 0.9; // FEE: 買値と売値の差 LOSS: ここまで減ったら強制決済で、玉は戻らない
export const fxBack = (s, p = s.casino.fx.p) => { const q = s.casino.fx.pos; return q ? Math.max(0, Math.min(MAX, Math.floor(q.bet * (1 + q.dir * q.lev * (p / q.at - 1)) + 1e-9))) : 0; }; // いま決済したら戻る玉
export const fxGain = s => { const q = s.casino.fx.pos; return q ? Math.max(-1, q.dir * q.lev * (s.casino.fx.p / q.at - 1)) : 0; }; // 賭けた玉に対する増減の割合
export function fxOpen(s, dir, lev, bet) { const F = s.casino.fx; if (F.pos || !okBet(s, bet) || !LEVER.includes(lev) || dir !== 1 && dir !== -1) return false; pay(s, bet); F.pos = { dir, lev, bet, at: F.p * (1 + dir * FEE), t: 0 }; return true; }
export function fxClose(s) { const F = s.casino.fx, q = F.pos; if (!q) return null; const back = fxBack(s); F.pos = null; return { back: win(s, back, q.bet), bet: q.bet }; }
let heat = 1; // 荒れぐあい。静かな時と荒れる時がある
export function fxTick(s, rand) { // 1回ぶん動かす。上がる見込みと下がる見込みはいつも同じ。9割減ったら強制決済し、'cut' を返す
  const F = s.casino.fx; heat = Math.max(0.5, Math.min(3, heat * (1 + (rand() - 0.5) * 0.25) + (1 - heat) * 0.02)); let d = (rand() + rand() + rand() - 1.5) * 0.0042 * heat; if (rand() < 0.012) d += (rand() < 0.5 ? -1 : 1) * (0.006 + rand() * 0.012);
  F.p *= 1 + d; if (!F.pos && (F.p < 25 || F.p > 400)) { F.p = 100; F.h = [100]; } F.h.push(F.p); if (F.h.length > KEEP) F.h.shift(); if (F.pos) { F.pos.t++; if (fxGain(s) <= -LOSS) { const bet = F.pos.bet; F.pos = null; return { cut: bet }; } } return null;
}

// --- 保存データの検査
export function cleanCasino(o, kills) {
  const f = freshCasino(); if (!o || typeof o !== 'object') return f; const num = (v, lo, hi, d) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d, e = Math.floor(kills / PER);
  f.net = int(o.net, -e, MAX, 0); f.n = int(o.n, 0, 1e9); f.big = int(o.big, 0, MAX); const b = o.bj, cards = L => Array.isArray(L) && L.every(c => Number.isInteger(c) && c >= 0 && c < 52);
  if (b && cards(b.me) && cards(b.foe) && cards(b.deck) && b.me.length > 1 && b.foe.length > 1 && (b.end || b.deck.length > 11) && new Set([...b.me, ...b.foe, ...b.deck]).size === b.me.length + b.foe.length + b.deck.length) f.bj = { bet: int(b.bet, 1, MAX, 1), me: b.me, foe: b.foe, deck: b.deck, end: ['bust', 'natural', 'lose', 'win', 'push'].includes(b.end) ? b.end : '', back: int(b.back, 0, MAX) };
  const x = o.fx || {}; f.fx.p = num(x.p, 1e-6, 1e9, 100); f.fx.h = (Array.isArray(x.h) ? x.h : []).filter(v => Number.isFinite(v) && v > 0).slice(-KEEP); if (!f.fx.h.length) f.fx.h = [f.fx.p]; const q = x.pos; if (q && LEVER.includes(q.lev) && (q.dir === 1 || q.dir === -1) && q.at > 0 && Number.isFinite(q.at)) f.fx.pos = { dir: q.dir, lev: q.lev, bet: int(q.bet, 1, MAX, 1), at: q.at, t: int(q.t, 0, 1e9) };
  return f;
}
