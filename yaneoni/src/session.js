// 1つの部屋。だれがいるか、だれが「親」か、ほかの人がどこに見えるかを受け持つ。net が null ならひとり用。
import * as R from './rules.js?v=3';
import { body, step, pose, DT } from './phys.js?v=3';
import { makeBot, drive, buildNav, plan, spawns } from './bot.js?v=3';
import { clear, topAt, setStage, oniSpawn } from './world.js?v=3';
import { clampRate, CPU } from './rate.js?v=3';
import { SKILLS, LUNGE_CD, ROAR, cast, lunge, flags } from './skills.js?v=3';

export const VERSION = 3, MAX = 10, LOOKS = 8; const GONE = 7000, RATE = 120, REACH = 1.85;
export const clean = (s, n = 10) => String(s == null ? '' : s).replace(/[<>&"'`\\\p{C}]/gu, '').trim().slice(0, n);
const BOTS = ['ポン', 'タマ', 'コテツ', 'モモ', 'ソラ', 'クロ', 'ハナ', 'ゴン', 'スズ'].map((n, i) => ({ id: 'CPU000000' + (i + 2 > 9 ? 'A' : i + 2), name: n, look: (i * 3 + 1) % LOOKS }));
const f2 = v => Math.round(v * 100) / 100, fin = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;
const BOT = { run: 8.1, oni: { tag: 8.1, grow: 7.2, ice: 7 }, up: 1.5 }; // CPUの速さ（人は 逃げ8.4 鬼9.1〜）
const isBot = id => id.startsWith('CPU000000');

export function createSession({ net, me, cfg, pub = false, on = {}, now = Date.now }) {
  setStage(0); buildNav(); const peers = new Map(), bots = new Map(), born = now(), p = body(...spawns[Math.floor(Math.random() * spawns.length)]);
  let S = net ? null : R.create(me.id, 1, cfg), lastPos = 0, lastHello = 0, lastState = 0, sentRev = 0, round = -1, wait = new Map(), prev = { ph: '', roles: {} }, closed = false, hidden = false, planAt = 0, orders = new Map(), scare = 0, rated = 0, mine = 0;
  const past = [], cd = { skill: 0, lunge: 0 }, seenLunge = new Map();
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
      o.heard = now(); if (m.t === 'hi') { const was = o.name; o.rate = clampRate(m.r); o.name = clean(m.n) || 'ともだち'; o.look = fin(m.c, 0, LOOKS - 1) | 0; if (!was) on.join?.(o.name); if (m.v > VERSION) on.old?.(); } else if (Array.isArray(m.d)) { track(o, fin(m.at, 0, 1e14), ...m.d); o.fx = fin(m.d[5], 0, 31) | 0; }
      return;
    }
    if (!o) return; o.heard = now();
    if (m.t === 'b' && S && S.host === m.f && Array.isArray(m.L)) for (const b of m.L.slice(0, BOTS.length)) { if (!Array.isArray(b) || !BOTS.some(x => x.id === b[0])) continue; let q = bots.get(b[0]); if (!q) bots.set(b[0], q = fresh(b[0], { ...BOTS.find(x => x.id === b[0]) })); track(q, fin(m.at, 0, 1e14), ...b.slice(1, 6)); q.fx = fin(b[6], 0, 31) | 0; }
    if (m.t === 's' && m.h === m.f) { const n = R.unwire(m, now()); if (n && R.newer(n, S)) take(n); return; }
    if (m.t === 'touch' && X.host && typeof m.b === 'string') { const b = X.where(m.b), a = X.where(m.f); if (a && b && Math.hypot(a.x - b.x, a.z - b.z) < 9 && Math.abs(a.y - b.y) < 6) R.touch(S, m.f, m.b, now()); return; }
    if (m.t === 'sk') { const id = m.i === undefined ? m.f : m.i, w = X.where(id), k = fin(m.n, 0, SKILLS.length - 1) | 0; if ((id === m.f || S?.host === m.f && typeof id === 'string' && isBot(id)) && w) happened(id, k, w); return; }
    if (m.t === 'cfg' && X.host && !pub) setCfg(m.c);
  };
  function take(n) { S = n; for (const id of bots.keys()) if (!Object.hasOwn(S.P, id) && S.ph !== 'wait') bots.delete(id); }
  function lose(id) { const o = peers.get(id); peers.delete(id); net?.forget(id); if (o?.name) on.leave?.(o.name); }
  const setCfg = c => { S.cfg = R.cleanCfg(c); S.rev++; };
  X.setCfg = c => { if (pub || !S) return; if (X.host) setCfg({ ...S.cfg, ...c }); else net.tell(S.host, { t: 'cfg', c: { ...S.cfg, ...c } }); };
  X.where = id => id === me.id ? p : bots.get(id)?.body || (o => o && o.x !== undefined ? o : null)(bots.get(id) || peers.get(id));
  X.others = () => [...peers.values(), ...bots.values()].filter(o => o.x !== undefined && o.name && (!isBot(o.id) || S && Object.hasOwn(S.P, o.id)));

  // ---- 特技
  const foe = (a, b) => { const x = role(a), y = role(b); return x === 'o' ? y === 'r' : x === 'r' && y === 'o'; }, playing = () => S?.ph === 'play';
  function happened(id, k, w) { // だれかが特技を使った（自分やCPUも含む）
    on.skill?.(id, k, w); if (k !== 3 || !playing()) return; const near = o => foe(id, o.id) && Math.hypot(o.x - w.x, o.y - w.y, o.z - w.z) < ROAR;
    if (near({ id: me.id, x: p.x, y: p.y, z: p.z }) && !(p.guard > 0)) { p.slow = 2.5; on.slowed?.(); } if (X.host) for (const b of bots.values()) if (b.body && near(b) && !(b.body.guard > 0)) b.body.slow = 2.5;
  }
  X.left = k => Math.max(0, cd[k] - now()); X.total = k => (k === 'lunge' ? LUNGE_CD : SKILLS[me.look].cd) * 1000;
  X.skill = (yaw, pitch) => { const n = now(); if (n < cd.skill || X.stuck(me.id) || !cast(me.look, p, yaw, pitch, past)) return false; cd.skill = n + X.total('skill'); if (me.look === 7) cd.lunge = 0; happened(me.id, me.look, p); if (net) for (const id of peers.keys()) net.tell(id, { t: 'sk', n: me.look }); return true; };
  X.lunge = yaw => { const n = now(); if (n < cd.lunge || n < (S?.P[me.id]?.cd || 0) || role(me.id) !== 'o' || !playing() || !lunge(p, yaw)) return false; cd.lunge = n + X.total('lunge'); return true; };
  X.heat = id => R.heat(S, id, now()); X.spurt = () => R.spurt(S, now()); X.fx = id => id === me.id ? flags(p) : bots.get(id)?.body ? flags(bots.get(id).body) : peers.get(id)?.fx || bots.get(id)?.fx || 0;
  const oniSpeed = (id, base, up, n) => base + R.heat(S, id, n) * up + (R.spurt(S, n) ? 0.4 : 0);

  // ---- 親: 今の親がいなくなったら、IDが一番小さい人が引き継ぐ
  function elect() {
    if (S && (S.host === me.id || peers.has(S.host))) return; const t = now() - born; if (!S && t < 2200) return;
    const low = [...peers.keys()].every(id => id > me.id); if (!low && !(S ? false : t > 6000)) return;
    if (S) { S.host = me.id; S.term++; S.rev++; } else S = R.create(me.id, 1, pub ? { m: 'auto', b: 4 } : cfg); lastState = 0;
  }
  function runHost(n) {
    const real = [me.id, ...[...peers.values()].filter(o => o.name).map(o => o.id)], want = pub ? Math.max(0, MAX - real.length) : Math.min(S.cfg.b, Math.max(0, 12 - real.length));
    if (pub) { // みんなの広場はいつも同じ人数。人が来たらCPUが抜け、人が帰ったらCPUが入る
      while (bots.size > want) { const L = [...bots.keys()], r = S.md === 'grow' && S.ph === 'play' ? 'o' : 'r'; bots.delete(L.findLast(id => role(id) === r && !S.P[id]?.first) || L.at(-1)); }
      for (const b of BOTS) if (bots.size < want && !bots.has(b.id)) bots.set(b.id, fresh(b.id, { ...b }));
    } else if (S.ph === 'wait' || S.ph === 'end') for (let i = 0; i < BOTS.length; i++) { const b = BOTS[i]; if (i < want && !bots.has(b.id)) bots.set(b.id, fresh(b.id, { ...b })); if (i >= want && bots.has(b.id) && S.ph === 'wait') bots.delete(b.id); }
    if (!pub && S.ph === 'end' && n >= S.end) for (let i = want; i < BOTS.length; i++) bots.delete(BOTS[i].id);
    for (const [k, b] of bots) if (!b.body) { const at = b.x !== undefined ? [b.x, b.y, b.z] : spawns[(BOTS.findIndex(x => x.id === k) + 4) % spawns.length]; b.body = body(...at); b.ai = makeBot(); }
    if (R.tick(S, n, [...real, ...bots.keys()].sort())) lastState = 0;
  }
  const spot = id => { if (role(id) === 'o') { const i = Object.keys(S.P).filter(k => S.P[k].r === 'o').sort().indexOf(id); return [oniSpawn[0] + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.9, oniSpawn[1], oniSpawn[2]]; } const L = Object.keys(S.P).filter(k => S.P[k].r !== 'o').sort(); return spawns[(Math.max(0, L.indexOf(id)) * 5 + S.rd) % spawns.length]; };
  const put = (b, at) => Object.assign(b, body(...at), { yaw: Math.atan2(at[0], at[2]) });
  X.stuck = id => { const r = role(id); return r === 'i' || S?.ph === 'ready' && r === 'o'; };

  function reach(a, b, far) { return Math.hypot(a.x - b.x, a.z - b.z) < REACH + far && Math.abs(a.y - b.y) < 1.7 && clear(a.x, a.y + 1, a.z, b.x, b.y + 1, b.z); }
  function touches(id, b, n) {
    const oni = role(id) === 'o', far = (b.lunge > 0 ? 0.7 : 0) + (oni && b.guard > 0 ? 0.9 : 0);
    for (const o of [...X.others(), { id: me.id, ...p }]) {
      if (o.id === id || !R.canTouch(S, id, o.id, n) || oni && X.fx(o.id) & 2 || !reach(b, o, far)) continue;
      if (X.host) { R.touch(S, id, o.id, n); lastState = 0; } else if (n - (wait.get(o.id) || 0) > 900) { wait.set(o.id, n); net.tell(S.host, { t: 'touch', b: o.id }); on.touch?.(); }
      return;
    }
  }
  // レートの対象になるのは、始まりから終わりまで抜けずにいた試合だけ
  X.rated = () => pub && !!S && rated === S.k; X.rates = () => Object.keys(S.P).filter(id => id !== me.id).map(id => isBot(id) ? CPU : peers.get(id)?.rate ?? CPU);
  function news() { // 変わったことを画面に知らせる
    if (!S) return; if (S.ph === 'ready' && S.k !== round) { rated = S.k; mine = 0; }
    const my = S.P[me.id]?.s ?? -1; if (S.k === rated && my < mine - 0.5) rated = 0; mine = Math.max(mine, my); // 抜けて入り直すと成績が消えるので、対象から外す
    if (my < 0) rated = 0; if (S.k !== round && (S.ph === 'ready' || S.ph === 'play')) { round = S.k; prev.roles = {}; if (setStage(S.st)) buildNav(); past.length = 0; cd.skill = cd.lunge = 0; orders.clear(); on.stage?.(S.st); put(p, spot(me.id)); if (X.host) for (const [id, b] of bots) if (b.body) { put(b.body, spot(id)); b.ai = makeBot(); b.hist = null; b.skillAt = b.lungeAt = 0; } on.spawn?.(); }
    for (const id in S.P) { const r = S.P[id].r, w = prev.roles[id]; if (w && w !== r && S.ph === prev.ph) on.role?.(id, w, r); prev.roles[id] = r; }
    if (S.ph !== prev.ph) { prev.ph = S.ph; on.phase?.(S.ph); }
  }

  // ---- CPUの頭: 鬼は0.4秒ごとに作戦会議、特技ととびつきは場面を見て使う
  function strategy(n) {
    planAt = n + 400; const all = [{ id: me.id, x: p.x, y: p.y, z: p.z, vx: p.vx, vz: p.vz }, ...X.others()], O = all.filter(o => role(o.id) === 'o'), L = all.filter(o => role(o.id) === 'r' && n >= (S.P[o.id]?.cd || 0) - 1500).map(o => { const v = bots.get(o.id)?.body, w = o.last && n - o.last.n < 900 ? { vx: (o.x - o.last.x) / (n - o.last.n) * 1000, vz: (o.z - o.last.z) / (n - o.last.n) * 1000 } : {}; if (o.buf) o.last = { n, x: o.x, z: o.z }; return { id: o.id, x: o.x, y: o.y, z: o.z, vx: o.vx ?? v?.vx ?? w.vx, vz: o.vz ?? v?.vz ?? w.vz }; });
    orders = O.some(o => isBot(o.id)) ? plan(O.map(o => ({ id: o.id, x: o.x, y: o.y, z: o.z, bot: isBot(o.id), prey: bots.get(o.id)?.prey })), L) : new Map();
  }
  function botMoves(b, q, t, d, n, oni) {
    const to = Math.atan2(q.x - t.x, q.z - t.z), flat = Math.abs(q.y - t.y) < 1.1, see = () => clear(q.x, q.y + 1, q.z, t.x, t.y + 1, t.z);
    if (!b.hist || n - b.histAt > 100) { (b.hist ||= []).push([q.x, q.y, q.z]); b.histAt = n; if (b.hist.length > 30) b.hist.shift(); }
    if (oni && n >= (b.lungeAt || 0) && d < 3.9 && d > 1.6 && flat && see()) { b.lungeAt = n + LUNGE_CD * 1000 + Math.random() * 1500; if (Math.random() < 0.65) lunge(q, to); return; }
    if (n < (b.skillAt || 0) || n < (b.wait || 0)) return; b.wait = n + 250; if (Math.random() < 0.35) return; // すぐには反応しない
    const k = b.look, away = to + Math.PI, use = oni ? [d > 4 && d < 9 && flat, t.y - q.y > 2 && d < 9, d > 6 && d < 11 && flat, d < 8, d < 14 && d > 6, d < 4.5, d > 7 && t.y > q.y + 1.5, false][k] : [d < 5, d < 4.5, d < 5, d < 6, d < 8, d < 3.6, d < 7, d < 4.5 && b.hist.length > 25 && Math.hypot(b.hist[0][0] - t.x, b.hist[0][2] - t.z) > 9][k]; if (!use) return;
    const yaw = k === 0 || k === 2 || k === 6 ? (oni ? to : away) : q.yaw, tries = k === 6 ? [0.35, 0.15, 0.6].flatMap(v => [0, 0.6, -0.6].map(y => [yaw + y, v])) : k === 2 || k === 0 ? [0, 0.6, -0.6].map(y => [yaw + y, 0]) : [[yaw, 0]];
    for (const [y, v] of tries) if (cast(k, q, y, v, b.hist)) { b.skillAt = n + SKILLS[k].cd * 1000 * 1.25; b.ai.path = null; b.ai.think = 0; Object.assign(b, { x: q.x, y: q.y, z: q.z }); happened(b.id, k, b); if (net) for (const id of peers.keys()) net.tell(id, { t: 'sk', n: k, i: b.id }); break; }
  }
  function near(n) { // とびつきをギリギリでかわしたか
    if (!playing() || role(me.id) !== 'r') { scare = 0; return; } for (const o of X.others()) { const l = X.fx(o.id) & 8, w = seenLunge.get(o.id); seenLunge.set(o.id, l); if (l && !w && role(o.id) === 'o' && Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < 4.6) scare = n + 900; }
    if (scare && n > scare) { scare = 0; on.dodge?.(); }
  }

  // input: 自分の操作。1回で DT 秒ぶん進む
  X.step = input => {
    const n = now(); elect(); if (S && X.host) runHost(n); news();
    if (!past.length || n - past.at > 100) { past.at = n; past.push([p.x, p.y, p.z]); if (past.length > 30) past.shift(); }
    step(p, X.stuck(me.id) ? { ...input, mx: 0, mz: 0, jump: false, slide: false } : input, role(me.id) === 'o' && playing() ? oniSpeed(me.id, 9.1, 1.3, n) : 8.4); near(n);
    if (S && X.host && playing() && n >= planAt) strategy(n);
    if (S && X.host) for (const [id, b] of bots) if (b.body) {
      const q = b.body, r = role(id), all = [{ id: me.id, x: p.x, y: p.y, z: p.z }, ...X.others()].filter(o => o.id !== id), run = playing() && r === 'o', wait = n < (S.P[id]?.cd || 0); let target = null, threats = [], mates = [];
      const dist = o => Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z), best = L => L.sort((a, c) => dist(a) - dist(c))[0] || null;
      if (run) { const O = orders.get(id), t = O && all.find(o => o.id === O.prey && role(o.id) === 'r'); b.prey = t?.id; b.how = O?.how; target = t ? O.goal && dist(t) > 4 ? O.goal : t : null; if (t && !(X.fx(t.id) & 1)) b.seen = { x: t.x, y: t.y, z: t.z }; else if (t && dist(t) > 5) target = b.seen || null; if (wait) target = null; if (t && !wait) botMoves(b, q, t, dist(t), n, true); }
      else if (S.ph === 'play' || S.ph === 'ready') {
        threats = all.filter(o => role(o.id) === 'o' && !(X.fx(o.id) & 1)); mates = all.filter(o => role(o.id) === 'r'); const t = best([...threats]);
        if (S.md === 'ice' && r === 'r') { const f = best(all.filter(o => role(o.id) === 'i' && ![...bots.values()].some(x => x !== b && x.help === o.id))); b.help = f && threats.every(t => Math.hypot(t.x - f.x, t.z - f.z) > 7) ? f.id : null; if (b.help) target = f; } if (t && r === 'r' && playing()) botMoves(b, q, t, dist(t), n, false);
      }
      const idle = { mx: 0, mz: 0, yaw: q.yaw, jump: false, slide: false }, i = X.stuck(id) || run && !target ? idle : drive(b.ai, q, { target, threats, mates }, DT); step(q, i, run ? oniSpeed(id, BOT.oni[S.md], BOT.up, n) : BOT.run);
      Object.assign(b, { x: q.x, y: q.y, z: q.z, a: q.yaw, pose: pose(q) }); if (S.ph === 'play') touches(id, q, n);
    }
    if (S?.ph === 'play') touches(me.id, p, n);
    if (net) talk(n);
  };
  X.frame = () => { for (const o of peers.values()) sample(o); if (!X.host) for (const b of bots.values()) { if (b.body) { b.body = null; b.buf.length = 0; b.off = undefined; } sample(b); } };
  const pack = (b, a) => [f2(b.x), f2(b.y), f2(b.z), f2(a), pose(b), flags(b)];
  function talk(n) {
    for (const [id, o] of peers) if (n - o.heard > GONE) lose(id);
    if (n - lastHello > 2500) { lastHello = n; net.send({ t: 'hi', v: VERSION, n: me.name, c: me.look, r: pub ? me.rate : undefined, hb: net.mask }); }
    if (n - lastPos >= RATE && peers.size) {
      lastPos = n; const d = pack(p, p.yaw), k = d.join(); X.same = k === X.lastKey ? (X.same || 0) + 1 : 0; X.lastKey = k; if (X.same < 3 || X.same % 8 === 0) net.send({ t: 'p', at: n, d }, true);
      if (X.host && bots.size) net.send({ t: 'b', at: n, L: [...bots].filter(([, b]) => b.body).map(([id, b]) => [id, ...pack(b.body, b.body.yaw)]) }, true);
    }
    if (S && X.host && (S.rev !== sentRev || n - lastState > 1000) && peers.size) { sentRev = S.rev; lastState = n; net.send(R.wire(S, n)); }
  }
  // 画面を閉じている間は動けないので、いったん抜けて親もゆずる
  X.hide = v => { if (!net || v === hidden) return; hidden = v; if (v) rated = 0; if (v) net.send({ t: 'bye' }); else { const n = now(); for (const o of peers.values()) { o.heard = n; o.off = undefined; } lastHello = 0; } };
  X.close = async () => { if (closed) return; closed = true; if (net) { await net.send({ t: 'bye' }).catch(() => {}); await new Promise(r => setTimeout(r, 250)); net.close(); } };
  X.floor = o => topAt(o.x, o.z, 0, o.y + 0.3)?.y1 || 0;
  return X;
}
