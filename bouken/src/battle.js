// 戦いの動き。絵とは切り離してあり、Node だけでも動く。
// 一団は右へ歩き続け、画面では床・敵・宝箱のほうが左へ流れる。敵と組み合っている間は、押し返しながらゆっくり進む。止まるのは大将の前だけ。
// x:-5.2〜5.2, z:-4.4〜-1.0 が戦場。
const WALK = 2.4, PUSH = 1.1, SIGHT = 3.8, HOLD = 2.3;
const B0 = { x: 4.7, z0: -4.4, z1: -1.0 };
export function createBattle({ heroes, bless, on = () => {}, rand = Math.random }) {
  const b = { t: 0, units: [], shots: [], over: null, dealt: 0, weak: 0, broken: 0, go: false, v: 0, scroll: 0, finds: [] }; let id = 1;
  const alive = side => b.units.filter(u => u.side === side && u.hp > 0), near = (u, side) => alive(side).sort((p, q) => dist(u, p) - dist(u, q))[0], dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  function add(st, side, x, z, o = {}) { const u = { ...st, key: id++, side, x, z, ry: side ? -Math.PI / 2 : Math.PI / 2, max: st.hp, cool: 0.3 + rand() * 0.5, cd: st.cdMax ? st.cdMax * 0.5 : 0, ready: 0, anim: 'Idle', animT: 0, hold: 0, guard: 0, birth: 0, size: st.size || 1, ...o }; b.units.push(u); return u; }
  heroes.forEach((h, i) => { const u = add(h, 0, h.range > 3 ? -3.9 : -2.1, -3.7 + (i % 4) * 0.85 + (h.range > 3 ? 0.2 : 0)); u.hx = u.x; u.hz = u.z; });
  b.meet = (st, i, n) => { const big = st.size > 1.3, up = !big && rand() < 0.3; return add(st, 1, big ? 8 : up ? 3.4 + rand() * 1.6 : 6.8 + rand() * 2.8, big ? -2.8 : B0.z0 + (i + 0.5) / n * (B0.z1 - B0.z0), up ? { birth: 1.1, anim: 'Spawn_Ground_Skeletons' } : { anim: 'Walking_A' }); }; // 前から歩いてくるか、足もとからはい出す
  b.foe = (st, i, n) => add(st, 1, st.size > 1.3 ? 2.6 : 1.3 + rand() * 3, st.size > 1.3 ? -2.8 : B0.z0 + (i + 0.5) / n * (B0.z1 - B0.z0), { birth: 1.1, anim: 'Spawn_Ground_Skeletons' });
  b.rival = (st, i) => add(st, 1, st.range > 3 ? 4 : 2.4, -3.7 + i * 0.95);
  b.clear = () => { b.units = b.units.filter(u => u.side === 0); b.shots = []; };
  b.heal = f => { for (const u of b.units) if (u.side === 0) { if (u.hp <= 0) { u.hp = 0; u.anim = 'Idle'; u.dead = 0; u.x = Math.max(u.x, -6.5); } u.hp = Math.min(u.max, u.hp + u.max * f); } };
  b.restat = list => { for (const n of list) { const u = b.units.find(u => u.side === 0 && u.id === n.id); if (u) { const f = u.hp / u.max; Object.assign(u, n, { max: n.hp, hp: n.hp * f }); } } };

  function hurt(a, t, dmg, o = {}) {
    if (t.hp <= 0 || t.birth > 0) return; const crit = !o.flat && rand() < (a.crit || 0); let d = dmg * (crit ? 2 : 1) * (0.9 + rand() * 0.2); if (t.guard > 0) d *= 0.45; if (t.side && b.broken > 0) d *= 2;
    t.hp -= d; if (a.side === 0) b.dealt += d; if (a.leech && a.hp > 0) a.hp = Math.min(a.max, a.hp + d * a.leech); on('hit', { a, t, d, crit, skill: o.skill });
    if (t.hold <= 0 && t.size < 1.3 && rand() < 0.35) { t.anim = 'Hit_A'; t.hold = 0.25; }
    if (t.side === 0 && bless?.thorn && !o.flat) hurt(t, a, d * bless.thorn, { flat: 1 });
    if (a.side === 0 && bless?.chain && !o.flat) { const n = alive(1).filter(u => u !== t && dist(u, t) < 2.4)[0]; if (n) { on('arc', { t, n }); hurt(a, n, d * bless.chain, { flat: 1 }); } }
    if (t.hp <= 0) { t.hp = 0; t.dead = b.t; t.anim = t.side && !t.hero ? 'Death_C_Skeletons' : 'Death_A'; on('die', { t, by: a, skill: o.skill }); if (t.side && bless?.boom && a.side === 0) for (const n of alive(1)) if (dist(n, t) < 2) hurt(a, n, t.max * 0.25 * bless.boom, { flat: 1 }); }
  }
  function cast(u) {
    const E = alive(1 - u.side).filter(e => e.birth <= 0 && e.x < 5.4); if (!E.length && u.hero !== 'gareth') return false; u.cd = u.cdMax; u.ready = 0; u.hold = 0.9;
    const s = { u, x: u.x, z: u.z, r: 2.6 };
    if (u.hero === 'bard') { u.anim = '2H_Melee_Attack_Spin'; for (const e of E) if (dist(u, e) < 2.8 + e.size * 0.4) hurt(u, e, u.atk * 2.4, { skill: 1 }); }
    if (u.hero === 'gareth') { u.anim = 'Cheer'; s.r = 5; for (const m of alive(u.side)) { m.hp = Math.min(m.max, m.hp + m.max * 0.28); m.guard = 4; } }
    if (u.hero === 'leaf') { u.anim = '2H_Ranged_Shooting'; for (let i = 0; i < 8; i++) shoot(u, E[i % E.length], u.atk * 0.75, 'arrow', i * 0.07, 1); }
    if (u.hero === 'mira') { u.anim = 'Spellcast_Shoot'; const c = E.map(e => [E.filter(q => dist(q, e) < 2.3).length, e]).sort((p, q) => q[0] - p[0])[0][1]; s.x = c.x; s.z = c.z; b.shots.push({ kind: 'meteor', a: u, x: c.x, z: c.z, wait: 0, left: 0.55, d: u.atk * 3.1, r: 2.4 }); }
    if (u.hero === 'shino') { const e = E.sort((p, q) => q.hp - p.hp)[0]; u.x = clampX(e.x + (u.side ? -1 : 1) * 1.1 * e.size); u.z = e.z; u.ry = Math.atan2(e.x - u.x, 0.01); u.anim = 'Dualwield_Melee_Attack_Chop'; s.x = e.x; s.z = e.z; s.r = 1.2; hurt(u, e, u.atk * 5.2, { skill: 1 }); }
    on('skill', s); return true;
  }
  b.cast = heroId => { const u = b.units.find(u => u.side === 0 && u.id === heroId); if (!u || u.hp <= 0 || u.cd > 0) return false; return cast(u); };
  const clampX = x => Math.max(-B0.x, Math.min(B0.x, x));
  function shoot(a, t, d, kind, wait = 0, skill) { b.shots.push({ kind, a, t, d, wait, left: Math.max(0.12, dist(a, t) / 13), skill, x: a.x, z: a.z }); }
  b.strike = () => { if (b.weak <= 0) return false; b.weak = 0; b.broken = 3.5; on('break', {}); return true; };

  b.step = dt => {
    b.t += dt; b.broken = Math.max(0, b.broken - dt); b.weak = Math.max(0, b.weak - dt);
    const F = alive(1); b.v = b.go && alive(0).length && !F.some(e => e.size > 1.3 && e.x < HOLD + 1) ? (F.some(e => e.x < HOLD) ? PUSH : WALK) : 0; const mv = b.v * dt; b.scroll += mv;
    if (mv) { for (const u of b.units) if (u.hp <= 0 || u.side && (u.x > HOLD || u.birth > 0)) u.x -= mv; for (const f of b.finds) f.x -= mv; }
    if (b.go) b.units = b.units.filter(u => !u.side || u.hp > 0 || b.t - u.dead < 2.4);
    for (const s of [...b.shots]) { if (s.wait > 0) { s.wait -= dt; continue; } if (!s.sent) { s.sent = 1; s.full = s.left; on('shot', s); } if ((s.left -= dt) > 0) continue; b.shots.splice(b.shots.indexOf(s), 1);
      if (s.kind === 'meteor') { on('blast', s); for (const e of alive(1 - s.a.side)) if (Math.hypot(e.x - s.x, e.z - s.z) < s.r) hurt(s.a, e, s.d, { skill: 1 }); } else hurt(s.a, s.t, s.d, { skill: s.skill }); }
    for (const u of b.units) {
      u.animT += dt; if (u.hp <= 0) continue; if (u.birth > 0) { u.birth -= dt; continue; } u.guard = Math.max(0, u.guard - dt); u.cool -= dt;
      if (u.cdMax) { u.cd = Math.max(0, u.cd - dt); if (!u.cd) { u.ready += dt; if (u.ready > (u.side || u.helper ? 0.3 : 3.5) && alive(1 - u.side).some(e => e.birth <= 0 && e.x < 4.6) && !(u.hero === 'gareth' && !alive(u.side).some(m => m.hp < m.max * 0.75))) cast(u); } } // 触らなくても少し待てば出る
      if (u.hold > 0) { u.hold -= dt; if (u.swing && (u.swing.w -= dt) <= 0) { const w = u.swing; u.swing = null; if (u.range > 3) shoot(u, w.t, u.atk, u.hero === 'leaf' ? 'arrow' : 'orb'); else hurt(u, w.t, u.atk); } continue; }
      let e = near(u, 1 - u.side); if (b.go && !u.side && e && e.x > SIGHT) e = null;
      if (!e) { if (!b.go || u.side) { u.anim = 'Idle'; continue; } const hx = u.hx - u.x, hz = u.hz - u.z, k = Math.min(1, dt * 1.6); u.x += Math.max(-WALK * dt, Math.min(1.6 * dt, hx)); u.z += hz * k; u.ry += Math.atan2(Math.sin(Math.PI / 2 - u.ry), Math.cos(Math.PI / 2 - u.ry)) * Math.min(1, dt * 8); u.anim = hx > 0.5 ? 'Running_A' : b.v ? 'Walking_A' : 'Idle'; continue; } // 隊列へ戻りながら歩く
      const dx = e.x - u.x, dz = e.z - u.z, d = Math.hypot(dx, dz) || 0.01, want = Math.atan2(dx, dz); u.ry += Math.atan2(Math.sin(want - u.ry), Math.cos(want - u.ry)) * Math.min(1, dt * 12);
      const reach = u.range + (e.size - 1) * 0.5 + (u.size - 1) * 0.7;
      if (d > reach) { u.anim = u.move > 2.5 ? 'Running_A' : 'Walking_A'; let vx = dx / d, vz = dz / d; for (const o of b.units) if (o !== u && o.hp > 0) { const r = dist(u, o); if (r < 0.95 && r > 0.01) { vx += (u.x - o.x) / r * (0.95 - r) * 2; vz += (u.z - o.z) / r * (0.95 - r) * 2; } } u.x = Math.max(-B0.x, u.x + vx * u.move * dt); if (!u.side) u.x = Math.min(B0.x, u.x); u.z = Math.max(B0.z0, Math.min(B0.z1, u.z + vz * u.move * dt)); }
      else if (u.cool <= 0 && e.birth <= 0) { const T = 1 / u.spd; u.cool = T; u.hold = Math.min(0.75, T * 0.9); u.swing = { w: u.hold * 0.45, t: e }; u.animT = 0; u.n = (u.n || 0) + 1; u.anim = u.range > 3 ? (u.hero === 'leaf' ? '2H_Ranged_Shoot' : 'Spellcast_Shoot') : u.hero === 'shino' ? '1H_Melee_Attack_Stab' : u.n % 2 ? '1H_Melee_Attack_Chop' : '1H_Melee_Attack_Slice_Diagonal'; u.rate = 0.75 / u.hold; }
      else u.anim = 'Idle';
    }
    b.foes = alive(1).length; b.mates = alive(0).length;
  };
  b.foes = 0; b.mates = heroes.length; b.alive = alive; return b;
}
