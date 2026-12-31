// 鬼ごっこのルール。部屋の「親」の端末だけが進め、結果(state)をみんなに配る。描画も通信もしない。
export const MODES = { tag: { name: 'ふつう鬼', how: 'タッチされたら鬼を交代' }, grow: { name: 'ふえ鬼', how: 'タッチされた人も鬼になる' }, ice: { name: 'こおり鬼', how: 'タッチで凍る。仲間がさわると復活' } };
const ORDER = ['tag', 'grow', 'ice'];
// 鬼パワー: タッチできない時間が長いほど鬼は速くなる。最後の30秒はさらに速い
export const SPURT = 30000, HEAT = 22000;
export const heat = (S, id, now) => { const p = S?.P[id]; return S?.ph === 'play' && p?.r === 'o' ? Math.max(0, Math.min(1, (now - Math.max(p.hot || 0, p.cd)) / HEAT)) : 0; };
export const spurt = (S, now) => S?.ph === 'play' && S.end - now < SPURT;
export const TIME = { ready: 6000, play: 120000, end: 9000 };
export const create = (host, term = 1, cfg = {}) => ({ host, term, rev: 1, ph: 'wait', md: 'tag', rd: 0, k: 0, st: 0, end: 0, cfg: { m: 'auto', b: 4, s: 'auto', ...cfg }, P: {}, win: '' });
const count = (S, r) => Object.values(S.P).filter(p => p.r === r).length;
const pick = (L, rnd) => L[Math.floor(rnd() * L.length)];

const STAGE_N = 4;
function pickStage(S, rnd) { let n = +S.cfg.s; if (S.cfg.s === 'auto') { if (S.rd === 1) n = Math.floor(rnd() * STAGE_N); else n = (S.st % STAGE_N + 1 + Math.floor(rnd() * (STAGE_N - 1))) % STAGE_N; } return n + (rnd() < 0.5 ? STAGE_N : 0); } // 続けて同じ所にならない。半分は左右が逆

function begin(S, ids, now, rnd) {
  S.rd++; S.k = 1 + Math.floor(Math.random() * 1e9); /* 試合の番号。別々に始まった試合を見分ける */ S.md = S.cfg.m === 'auto' ? ORDER[(S.rd - 1) % 3] : S.cfg.m; S.st = pickStage(S, rnd); S.ph = 'ready'; S.end = now + TIME.ready; S.win = ''; const old = S.P; S.P = {};
  for (const id of ids) S.P[id] = { r: 'r', cd: 0, s: 0 };
  const n = S.md === 'grow' ? 1 : S.md === 'ice' ? ids.length >= 7 ? 2 : 1 : ids.length >= 8 ? 2 : 1;
  for (let k = 0; k < n; k++) { let L = ids.filter(id => S.P[id].r === 'r'); const f = L.filter(id => old[id]?.first !== 1); if (f.length) L = f; const id = pick(L, rnd); S.P[id].r = 'o'; S.P[id].first = 1; }
}
const finish = (S, now, win) => { S.ph = 'end'; S.end = now + TIME.end; S.win = win; };

// ids: いま部屋にいる全員（CPUも）。何か変わったら true
export function tick(S, now, ids, rnd = Math.random) {
  const rev = S.rev, set = new Set(ids), bump = () => { S.rev = rev + 1; };
  for (const id in S.P) if (!set.has(id)) { delete S.P[id]; bump(); }
  if (ids.length < 2) { if (S.ph !== 'wait') { S.ph = 'wait'; S.P = {}; bump(); } }
  else if (S.ph === 'wait' || S.ph === 'end' && now >= S.end) { begin(S, ids, now, rnd); bump(); }
  if (S.ph === 'ready' || S.ph === 'play') {
    for (const id of ids) if (!S.P[id]) { S.P[id] = { r: S.md === 'grow' && S.ph === 'play' ? 'o' : 'r', cd: now + 3000, s: 0, hot: now + 3000 }; bump(); }
    if (!count(S, 'o')) { const L = ids.filter(id => S.P[id].r === 'r'), id = pick(L.length ? L : ids, rnd); S.P[id].r = 'o'; S.P[id].cd = S.P[id].hot = now + 3000; bump(); }
  }
  if (S.ph === 'ready' && now >= S.end) { S.ph = 'play'; S.end = now + TIME.play; S.last = now; for (const p of Object.values(S.P)) p.hot = now; bump(); }
  if (S.ph === 'play') {
    const dt = Math.min(1000, now - (S.last || now)) / 1000; S.last = now;
    for (const p of Object.values(S.P)) if (S.md === 'tag' ? p.r === 'o' : S.md === 'grow' && p.r === 'r') p.s += dt;
    if (now >= S.end) { finish(S, now, S.md === 'tag' ? '' : 'r'); bump(); } else if (S.md !== 'tag' && !count(S, 'r')) { finish(S, now, 'o'); bump(); }
  }
  return S.rev !== rev;
}
export function canTouch(S, a, b, now) {
  const A = S.P[a], B = S.P[b]; if (S.ph !== 'play' || !A || !B || a === b || now < A.cd || now < B.cd) return '';
  if (A.r === 'o' && B.r === 'r') return 'tag';
  return S.md === 'ice' && A.r === 'r' && B.r === 'i' ? 'thaw' : '';
}
export function touch(S, a, b, now) {
  const k = canTouch(S, a, b, now), A = S.P[a], B = S.P[b]; if (!k) return '';
  if (k === 'thaw') { B.r = 'r'; B.cd = now + 2500; }
  else if (S.md === 'ice') { B.r = 'i'; B.cd = now + 1500; B.s++; A.cd = now + 2000; A.hot = now + 2000; }
  else { B.r = 'o'; B.cd = B.hot = now + 2500; A.hot = now; if (S.md === 'tag') { A.r = 'r'; A.cd = now + 2500; } }
  S.rev++; return k;
}
// 端末ごとに時計がずれているので、時刻は「あと何ミリ秒」で送る
export const wire = (S, now) => ({ t: 's', h: S.host, tm: S.term, rv: S.rev, ph: S.ph, md: S.md, rd: S.rd, gid: S.k, st: S.st, l: Math.max(0, Math.round(S.end - now)), c: S.cfg, w: S.win, P: Object.entries(S.P).map(([id, p]) => [id, p.r, Math.max(0, Math.round(p.cd - now)), +p.s.toFixed(1), p.first || 0, Math.max(0, Math.min(99999, Math.round(now - (p.hot || 0))))]) });
const num = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;
export function unwire(m, now) {
  if (!m || typeof m.h !== 'string' || !['wait', 'ready', 'play', 'end'].includes(m.ph) || !Object.hasOwn(MODES, m.md) || !Array.isArray(m.P)) return null;
  const S = { host: m.h, term: num(m.tm, 1, 1e9), rev: num(m.rv, 1, 1e12), ph: m.ph, md: m.md, rd: num(m.rd, 0, 1e9), k: num(m.gid, 0, 1e10), st: num(m.st, 0, STAGE_N * 2 - 1) | 0, end: now + num(m.l, 0, 200000), cfg: cleanCfg(m.c), win: m.w === 'r' || m.w === 'o' ? m.w : '', P: {}, last: now };
  for (const p of m.P.slice(0, 24)) if (Array.isArray(p) && /^[A-Z0-9]{10}$/.test(p[0]) && ['r', 'o', 'i'].includes(p[1])) S.P[p[0]] = { r: p[1], cd: now + num(p[2], 0, 10000), s: num(p[3], 0, 9999), first: p[4] === 1 ? 1 : 0, hot: now - num(p[5], 0, 99999) };
  return S;
}
export const cleanCfg = c => ({ m: c && Object.hasOwn(MODES, c.m) ? c.m : 'auto', b: Math.round(num(c?.b, 0, 7)), s: /^[0-3]$/.test(c?.s) ? String(c.s) : 'auto' });
// どちらの state を信じるか: 親が代わるたびに増える term → 親のIDが小さい方 → 新しい方
export const newer = (a, b) => !b || (a.term !== b.term ? a.term > b.term : a.host !== b.host ? a.host < b.host : a.rev >= b.rev);
export function ranking(S) { const L = Object.entries(S.P).map(([id, p]) => ({ id, ...p })); return S.md === 'grow' ? L.sort((a, b) => b.s - a.s) : S.md === 'tag' ? L.sort((a, b) => a.s - b.s) : L.sort((a, b) => (a.r === 'o') - (b.r === 'o') || a.s - b.s); }
