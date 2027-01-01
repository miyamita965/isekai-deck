// 画面の細かさ(解像度)と、演出の量。端末ごとの設定なので、記録には入れず、端末の共有でも移さない
export const RES = [['auto', '自動', 0], ['100', '最高', 1], ['75', '高', .75], ['50', '中', .5], ['35', '低', .35], ['25', '最低', .25]];
export const resOf = v => RES.find(r => r[0] === v) || RES[0];
const STEP = [1, .75, .5], SLOW = 45, SPAN = 4, SKIP = 3; // 自動: SPAN 秒の平均が SLOW コマ/秒より遅ければ1段下げる
export function createTuner(apply) { // 下げても1割も速くならなければ、遅い原因は解像度ではないので、元へ戻してやめる
  let k = 0, t = 0, n = 0, rest = SKIP, before = 0, end = false, on = false, ft = 0, fn = 0; const q = { fps: 0 };
  const clear = () => { t = n = 0; rest = SKIP; };
  q.start = v => { on = v; k = 0; before = 0; end = false; clear(); };
  q.frame = dt => { // dt: 前のコマからの秒。画面を隠していた間など、飛んだ分は数えない
    if (!(dt > 0) || dt > 1) { clear(); return; } ft += dt; fn++; if (ft >= 1) { q.fps = fn / ft; ft = fn = 0; }
    if (!on || end) return; if (rest > 0) { rest -= dt; return; } t += dt; n++; if (t < SPAN) return; const f = n / t; clear();
    if (before && f < before * 1.1) { k--; end = true; apply(STEP[k]); return; } if (f >= SLOW) { before = 0; return; } if (k === STEP.length - 1) { end = true; return; } before = f; apply(STEP[++k]); };
  return q;
}
export const SHOW = [['0', 'ふつう'], ['1', '少なめ'], ['2', 'なし']]; // 演出の量。少なめ: 自分で押した技の帯だけ。奥義の画面と新発見の札は、小さな知らせにする
