// 1つの部屋。だれがいるか、だれが「親」か、ほかの人がどこに見えるかを受け持つ。net が null ならひとり用。
import * as R from './rules.js?v=1';
import { body, step, pose, DT } from './phys.js?v=1';
import { makeBot, drive, buildNav } from './bot.js?v=1';
import { SPAWN, clear, topAt } from './world.js?v=1';

export const VERSION = 1, MAX = 10, LOOKS = 8; const GONE = 7000, RATE = 120, REACH = 1.75;
export const clean = (s, n = 10) => String(s == null ? '' : s).replace(/[<>&"'`\\\p{C}]/gu, '').trim().slice(0, n);
const BOTS = ['ポン', 'タマ', 'コテツ', 'モモ', 'ソラ', 'クロ', 'ハナ'].map((n, i) => ({ id: 'CPU000000' + (i + 2), name: n, look: (i * 3 + 1) % LOOKS }));
const f2 = v => Math.round(v * 100) / 100, fin = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;
const isBot = id => id.startsWith('CPU000000');

export function createSession({ net, me, cfg, pub = false, on = {}, now = Date.now }) {
  buildNav(); const peers = new Map(), bots = new Map(), born = now(), p = body(...SPAWN.run[Math.floor(Math.random() * SPAWN.run.length)]);
  let S = net ? null : R.create(me.id, 1, cfg), lastPos = 0, lastHello = 0, lastState = 0, sentRev = 0, round = -1, wait = new Map(), prev = { ph: '', roles: {} }, closed = false, hidden = false;
  const X = { me, net, peers, bots, p, pub, get S() { return S; }, get host() { return !!S && S.host === me.id; } };
  const role = X.role = id => S?.P[id]?.r || 'r'; X.nameOf = id => id === me.id ? me.name : peers.get(id)?.name || BOTS.find(b => b.id === id)?.name || '？';

  // ---- 位置の受け取り: 相手の時計で並べ、少し遅らせてなめらかに再生する
  function track(o, t, x, y, z, a, s) {
    const n = now(), late = n - t; o.off = o.off === undefined || Math.abs(late - o.off) > 4000 ? (o.buf.length = 0, late) : Math.min(late, o.off + 0.4); o.jit += (late - o.off - o.jit) * 0.1;
    let i = o.buf.length; while (i && o.buf[i - 1].t > t) i--; o.buf.splice(i, 0, { t, x: fin(x, -33, 33), y: fin(y, 0, 60), z: fin(z, -33, 33), a: fin(a, -100, 100), s: fin(s, 0, 5) | 0 }); if (o.buf.length > 24) o.buf.shift();
  }
  function sample(o) {
    const B = o.buf, t = now() - o.off - Math.min(450, 135 + o.jit * 1.6); if (!B.length) return; let i = B.length - 1; while (i > 0 && B[i].t > t) i--; const a = B[i], b = B[i + 1];
    if (b && t >= a.t) { const far = Math.hypot(b.x - a.x, b.z - a.z) > 9, k = far ? 1 : (t - a.t) / (b.t - a.t || 1); let da = (b.a - a.a) % 6.2832; if (da > Math.PI) da -= 6.2832; if (da < -Math.PI) da += 6.2832; Object.assign(o, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, a: a.a + da * k, pose: k < 0.5 ? a.s : b.s }); }
    else if (i > 0 && t > a.t && t - a.t < 220 && a.s) { const c = B[i - 1], k = (t - a.t) / (a.t - c.t || 1), far = Math.hypot(a.x - c.x, a.z - c.z) > 4; if (!far) Object.assign(o, { x: a.x + (a.x - c.x) * k, y: Math.max(0, a.y + (a.y - c.y) * k), z: a.z + (a.z - c.z) * k, a: a.a, pose: a.s }); } // 途切れた分は少しだけ先を読む
    else if (!b && t - a.t >= 220 || i === 0) { o.x ??= a.x; const k = 0.2; o.x += (a.x - o.x) * k; o.y = (o.y ?? a.y) + (a.y - (o.y ?? a.y)) * k; o.z = (o.z ?? a.z) + (a.z - (o.z ?? a.z)) * k; o.a = a.a; o.pose = a.s; }
  }
  const fresh = (id, extra) => ({ id, buf: [], jit: 30, off: undefined, x: undefined, y: 0, z: 0, a: 0, pose: 0, heard: now(), ...extra });

  X.receive = m => {
    if (closed) return; let o = peers.get(m.f);
    if (m.t === 'bye') { if (o) lose(m.f); return; }
    if (isBot(m.f)) return;
    if (m.t === 'hi' || m.t === 'p') {
      if (!o) { if (peers.size >= 20) return; peers.set(m.f, o = fresh(m.f, { name: '', look: 0 })); lastHello = 0; }
      o.heard = now(); if (m.t === 'hi') { const was = o.name; o.name = clean(m.n) || 'ともだち'; o.look = fin(m.c, 0, LOOKS - 1) | 0; if (!was) on.join?.(o.name); if (m.v > VERSION) on.old?.(); } else if (Array.isArray(m.d)) track(o, fin(m.at, 0, 1e14), ...m.d);
      return;
    }
    if (!o) return; o.heard = now();
    if (m.t === 'b' && S && S.host === m.f && Array.isArray(m.L)) for (const b of m.L.slice(0, 7)) { if (!Array.isArray(b) || !BOTS.some(x => x.id === b[0])) continue; let q = bots.get(b[0]); if (!q) bots.set(b[0], q = fresh(b[0], { ...BOTS.find(x => x.id === b[0]) })); track(q, fin(m.at, 0, 1e14), ...b.slice(1, 6)); }
    if (m.t === 's' && m.h === m.f) { const n = R.unwire(m, now()); if (n && R.newer(n, S)) take(n); return; }
    if (m.t === 'touch' && X.host && typeof m.b === 'string') { const b = X.where(m.b), a = X.where(m.f); if (a && b && Math.hypot(a.x - b.x, a.z - b.z) < 9 && Math.abs(a.y - b.y) < 6) R.touch(S, m.f, m.b, now()); return; }
    if (m.t === 'cfg' && X.host && !pub) setCfg(m.c);
  };
  function take(n) { S = n; for (const id of bots.keys()) if (!Object.hasOwn(S.P, id) && S.ph !== 'wait') bots.delete(id); }
  function lose(id) { const o = peers.get(id); peers.delete(id); net?.forget(id); if (o?.name) on.leave?.(o.name); }
  const setCfg = c => { S.cfg = R.cleanCfg(c); S.rev++; };
  X.setCfg = c => { if (pub || !S) return; if (X.host) setCfg({ ...S.cfg, ...c }); else net.tell(S.host, { t: 'cfg', c: { ...S.cfg, ...c } }); };
  X.where = id => id === me.id ? p : bots.get(id)?.body || (o => o && o.x !== undefined ? o : null)(bots.get(id) || peers.get(id));
  X.others = () => [...peers.values(), ...bots.values()].filter(o => o.x !== undefined && o.name && (!isBot(o.id) || S && Object.hasOwn(S.P, o.id)));

  // ---- 親: 今の親がいなくなったら、IDが一番小さい人が引き継ぐ
  function elect() {
    if (S && (S.host === me.id || peers.has(S.host))) return; const t = now() - born; if (!S && t < 2200) return;
    const low = [...peers.keys()].every(id => id > me.id); if (!low && !(S ? false : t > 6000)) return;
    if (S) { S.host = me.id; S.term++; S.rev++; } else S = R.create(me.id, 1, pub ? { m: 'auto', b: 4 } : cfg); lastState = 0;
  }
  function runHost(n) {
    const real = [me.id, ...[...peers.values()].filter(o => o.name).map(o => o.id)], want = pub ? Math.max(0, 5 - real.length) : Math.min(S.cfg.b, Math.max(0, 12 - real.length));
    if (S.ph === 'wait' || S.ph === 'end') for (let i = 0; i < BOTS.length; i++) { const b = BOTS[i]; if (i < want && !bots.has(b.id)) bots.set(b.id, fresh(b.id, { ...b })); if (i >= want && bots.has(b.id) && S.ph === 'wait') bots.delete(b.id); }
    if (S.ph === 'end' && n >= S.end) for (let i = want; i < BOTS.length; i++) bots.delete(BOTS[i].id);
    for (const [k, b] of bots) if (!b.body) { const at = b.x !== undefined ? [b.x, b.y, b.z] : SPAWN.run[(BOTS.findIndex(x => x.id === k) + 4) % SPAWN.run.length]; b.body = body(...at); b.ai = makeBot(); }
    if (R.tick(S, n, [...real, ...bots.keys()].sort())) lastState = 0;
  }
  const spot = id => { if (role(id) === 'o') return SPAWN.oni; const L = Object.keys(S.P).filter(k => S.P[k].r !== 'o').sort(); return SPAWN.run[(Math.max(0, L.indexOf(id)) * 5 + S.rd) % SPAWN.run.length]; };
  const put = (b, at) => Object.assign(b, body(...at), { yaw: Math.atan2(at[0], at[2]) });
  X.stuck = id => { const r = role(id); return r === 'i' || S?.ph === 'ready' && r === 'o'; };

  function reach(a, b) { return Math.hypot(a.x - b.x, a.z - b.z) < REACH && Math.abs(a.y - b.y) < 1.7 && clear(a.x, a.y + 1, a.z, b.x, b.y + 1, b.z); }
  function touches(id, b, n) {
    for (const o of [...X.others(), { id: me.id, ...p }]) {
      if (o.id === id || !R.canTouch(S, id, o.id, n) || !reach(b, o)) continue;
      if (X.host) { R.touch(S, id, o.id, n); lastState = 0; } else if (n - (wait.get(o.id) || 0) > 900) { wait.set(o.id, n); net.tell(S.host, { t: 'touch', b: o.id }); on.touch?.(); }
      return;
    }
  }
  function news() { // 変わったことを画面に知らせる
    if (!S) return; if (S.rd !== round && (S.ph === 'ready' || S.ph === 'play')) { round = S.rd; prev.roles = {}; put(p, spot(me.id)); if (X.host) for (const [id, b] of bots) if (b.body) { put(b.body, spot(id)); b.ai = makeBot(); } on.spawn?.(); }
    for (const id in S.P) { const r = S.P[id].r, w = prev.roles[id]; if (w && w !== r && S.ph === prev.ph) on.role?.(id, w, r); prev.roles[id] = r; }
    if (S.ph !== prev.ph) { prev.ph = S.ph; on.phase?.(S.ph); }
  }

  // input: 自分の操作。1回で DT 秒ぶん進む
  X.step = input => {
    const n = now(); elect(); if (S && X.host) runHost(n); news(); const oniFast = role(me.id) === 'o' && S?.ph === 'play';
    step(p, X.stuck(me.id) ? { ...input, mx: 0, mz: 0, jump: false, slide: false } : input, oniFast ? 9 : 8.4);
    if (S && X.host) for (const [id, b] of bots) if (b.body) {
      const q = b.body, r = role(id), all = [{ id: me.id, x: p.x, y: p.y, z: p.z }, ...X.others()].filter(o => o.id !== id), run = S.ph === 'play' && r === 'o'; let target = null, threats = [];
      const best = L => L.map(o => [Math.hypot(o.x - q.x, o.z - q.z) + Math.abs(o.y - q.y) * 1.5 + (o.id === b.prey ? -4 : 0), o]).sort((a, c) => a[0] - c[0])[0]?.[1] || null;
      if (run) { target = best(all.filter(o => role(o.id) === 'r' && n >= (S.P[o.id]?.cd || 0))); b.prey = target?.id; if (n < (S.P[id]?.cd || 0)) target = null; }
      else if (S.ph === 'play' || S.ph === 'ready') { threats = all.filter(o => role(o.id) === 'o'); if (S.md === 'ice' && r === 'r') { const f = best(all.filter(o => role(o.id) === 'i')); if (f && threats.every(t => Math.hypot(t.x - f.x, t.z - f.z) > 7)) target = f; } }
      const idle = { mx: 0, mz: 0, yaw: q.yaw, jump: false, slide: false }; step(q, X.stuck(id) || run && !target ? idle : drive(b.ai, q, { target, threats }, DT), run ? 7.7 : 7.4);
      Object.assign(b, { x: q.x, y: q.y, z: q.z, a: q.yaw, pose: pose(q) }); if (S.ph === 'play') touches(id, q, n);
    }
    if (S?.ph === 'play') touches(me.id, p, n);
    if (net) talk(n);
  };
  X.frame = () => { for (const o of peers.values()) sample(o); if (!X.host) for (const b of bots.values()) { if (b.body) { b.body = null; b.buf.length = 0; b.off = undefined; } sample(b); } };
  const pack = (b, a) => [f2(b.x), f2(b.y), f2(b.z), f2(a), pose(b)];
  function talk(n) {
    for (const [id, o] of peers) if (n - o.heard > GONE) lose(id);
    if (n - lastHello > 2500) { lastHello = n; net.send({ t: 'hi', v: VERSION, n: me.name, c: me.look, hb: net.mask }); }
    if (n - lastPos >= RATE && peers.size) {
      lastPos = n; const d = pack(p, p.yaw), k = d.join(); X.same = k === X.lastKey ? (X.same || 0) + 1 : 0; X.lastKey = k; if (X.same < 3 || X.same % 8 === 0) net.send({ t: 'p', at: n, d }, true);
      if (X.host && bots.size) net.send({ t: 'b', at: n, L: [...bots].filter(([, b]) => b.body).map(([id, b]) => [id, ...pack(b.body, b.body.yaw)]) }, true);
    }
    if (S && X.host && (S.rev !== sentRev || n - lastState > 1000) && peers.size) { sentRev = S.rev; lastState = n; net.send(R.wire(S, n)); }
  }
  // 画面を閉じている間は動けないので、いったん抜けて親もゆずる
  X.hide = v => { if (!net || v === hidden) return; hidden = v; if (v) net.send({ t: 'bye' }); else { const n = now(); for (const o of peers.values()) { o.heard = n; o.off = undefined; } lastHello = 0; } };
  X.close = async () => { if (closed) return; closed = true; if (net) { await net.send({ t: 'bye' }).catch(() => {}); await new Promise(r => setTimeout(r, 250)); net.close(); } };
  X.floor = o => topAt(o.x, o.z, 0, o.y + 0.3)?.y1 || 0;
  return X;
}
