// 家具をよけて歩くための経路探索（0.25刻みのマス目 + A*）
const S = 0.25, X0 = -8, Z0 = -6, W = 56, H = 48, R = 0.34;
const cx = x => Math.min(W - 1, Math.max(0, Math.round((x - X0) / S - 0.5)));
const cz = z => Math.min(H - 1, Math.max(0, Math.round((z - Z0) / S - 0.5)));
const wx = i => X0 + (i % W + 0.5) * S, wz = i => Z0 + (Math.floor(i / W) + 0.5) * S;

export function makeNav(items) {
  const wall = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const x = wx(i), z = wz(i);
    if (x > 5.8 || z > 5.8 || (x < -5.6 && Math.abs(z - 4) > (x < -6.6 ? 0.9 : 0.55))) wall[i] = 1;
    for (const b of items) if (b.box && Math.abs(x - b.x) < b.box[0] / 2 + R && Math.abs(z - b.z) < b.box[1] / 2 + R) { wall[i] = 1; break; }
  }
  const nearest = i0 => {
    if (!wall[i0]) return i0;
    let best = i0, bd = 1e9;
    for (let i = 0; i < W * H; i++) if (!wall[i]) { const d = (wx(i) - wx(i0)) ** 2 + (wz(i) - wz(i0)) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  };
  const clear = (a, b) => { // 見通せるなら途中の点を省く
    const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(Math.hypot(dx, dz) / 0.1);
    for (let k = 0; k <= n; k++) if (wall[cz(a[1] + dz * k / n) * W + cx(a[0] + dx * k / n)]) return false;
    return true;
  };
  function find(from, to) {
    const s = nearest(cz(from[1]) * W + cx(from[0])), g = nearest(cz(to[1]) * W + cx(to[0]));
    const cost = new Float32Array(W * H).fill(1e9), prev = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H), open = [s];
    const h = i => Math.hypot(wx(i) - wx(g), wz(i) - wz(g));
    cost[s] = 0;
    while (open.length) {
      let k = 0; for (let j = 1; j < open.length; j++) if (cost[open[j]] + h(open[j]) < cost[open[k]] + h(open[k])) k = j;
      const c = open.splice(k, 1)[0]; if (c === g) break; if (done[c]) continue; done[c] = 1;
      const x = c % W, z = Math.floor(c / W);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, nz = z + dz; if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const n = nz * W + nx; if (wall[n] || done[n] || (dx && dz && (wall[z * W + nx] || wall[nz * W + x]))) continue;
        const v = cost[c] + S * Math.hypot(dx, dz); if (v < cost[n]) { cost[n] = v; prev[n] = c; open.push(n); }
      }
    }
    if (s !== g && prev[g] < 0) return null;
    const cells = []; for (let i = g; i >= 0; i = prev[i]) cells.unshift([wx(i), wz(i)]);
    if (!wall[cz(to[1]) * W + cx(to[0])]) cells.push(to);
    const out = []; let a = cells[0];
    for (let i = 1; i < cells.length;) { let j = cells.length - 1; while (j > i && !clear(a, cells[j])) j--; out.push(a = cells[j]); i = j + 1; }
    return out.length ? out : [cells[0]];
  }
  return { find, free: (x, z) => !wall[cz(z) * W + cx(x)] };
}
