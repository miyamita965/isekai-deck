// レート。「みんなで遊ぶ」の試合が終わるたびに、自分の端末で計算して保存する。
export const START = 1000, QUIT = 10, CPU = 1000;
const RANKS = [[0, 'ブロンズ', '#b0713c'], [1100, 'シルバー', '#7d8ea3'], [1250, 'ゴールド', '#c98a00'], [1450, 'プラチナ', '#2a9a8f'], [1700, 'ダイヤ', '#3b7fd4'], [2000, '鬼神', '#d8301c']];
export const rankOf = r => { const i = RANKS.findLastIndex(x => r >= x[0]), n = RANKS[i + 1]; return { i, name: RANKS[i][1], color: RANKS[i][2], next: n ? n[0] - r : 0 }; };
export const clampRate = v => Number.isFinite(v) ? Math.max(0, Math.min(5000, Math.round(v))) : START;
export const load = t => { try { const o = JSON.parse(t); return { r: clampRate(o.r), g: Math.max(0, o.g | 0), w: Math.max(0, o.w | 0) }; } catch { return { r: START, g: 0, w: 0 }; } };

// 自分の成績。score は 0〜1、win は勝ちかどうか
export function judge(S, id) {
  const me = S.P[id], O = Object.entries(S.P).filter(([k]) => k !== id).map(([, p]) => p); if (!me || !O.length) return null;
  const beat = (L, f) => L.length ? L.reduce((v, p) => v + (f(p) > 0 ? 1 : f(p) < 0 ? 0 : 0.5), 0) / L.length : 0.5; let score, win;
  if (S.md === 'tag') { score = beat(O, p => p.s - me.s); win = score >= 0.5; } // 鬼だった時間が短いほど上
  else if (S.md === 'grow') {
    const run = O.filter(p => !p.first); if (me.first) { win = S.win === 'o'; score = win ? 1 : 0.6 * run.filter(p => p.r === 'o').length / (run.length || 1); }
    else if (me.r === 'r') { win = true; score = 1; } else { score = beat(run, p => (p.r === 'r' ? -1 : me.s - p.s)); win = score >= 0.5; }
  } else { const oni = me.r === 'o', L = O.filter(p => p.r !== 'o'); win = S.win === (oni ? 'o' : 'r'); score = (win ? 0.5 : 0) + 0.5 * (oni ? L.filter(p => p.r === 'i').length / (L.length || 1) : beat(L, p => p.s - me.s)); }
  return { score, win };
}
// 勝てば必ず上がり、負ければ必ず下がる。強い相手に勝つほど大きく動く
export function change(r, others, { score, win }) {
  const avg = others.length ? others.reduce((a, b) => a + b, 0) / others.length : CPU, d = Math.round(40 * (score - 1 / (1 + 10 ** ((avg - r) / 400)))); return win ? Math.max(5, d) : Math.min(-2, d);
}
