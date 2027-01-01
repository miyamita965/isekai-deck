// 戦いの動き。絵とは切り離してあり、Node だけでも動く。
// 一団は右へ歩き続け、画面では床・敵・宝箱のほうが左へ流れる。敵が目の前に来たら足を止めて戦い、倒したらまた歩き出す。
// x:-5.2〜5.2, z:-4.4〜-1.0 が戦場。
const WALK = 2.4, SIGHT = 4.6, HOLD = 2.3, DASH = 9; // SIGHT: ここまで来たら、歩きながらでも打ちかかる。DASH: 出会いがしらに踏みこむ速さ
const CARE = new Set(['guard', 'heal']), SWING = { 6: ['2H_Melee_Attack_Stab', '1H_Melee_Attack_Stab'], 7: ['1H_Melee_Attack_Chop', '2H_Melee_Attack_Chop'], 8: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice'], 9: ['Unarmed_Melee_Attack_Punch_A', 'Unarmed_Melee_Attack_Punch_B'], 10: ['2H_Melee_Attack_Slice', '2H_Melee_Attack_Chop'], 15: ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal'] };
const PALS = { cocoa: ['おもちゃの兵', 'ToySoldier', 'c_ToySoldier_Rifle', ''], necra: ['墓場の友', 'Skeleton_Warrior', 'Skeleton_Axe', ''] }; // 召喚で出てくる手下
const B0 = { x: 4.7, z0: -4.4, z1: -1.0 };
export function createBattle({ heroes, bless, on = () => {}, rand = Math.random }) {
  const b = { t: 0, units: [], shots: [], over: null, dealt: 0, weak: 0, broken: 0, go: false, walk: 1, v: 0, scroll: 0, finds: [], later: [] }; let id = 1;
  const alive = side => b.units.filter(u => u.side === side && u.hp > 0), near = (u, side) => alive(side).sort((p, q) => dist(u, p) - dist(u, q))[0], dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  function add(st, side, x, z, o = {}) { const u = { ...st, key: id++, side, x, z, ry: side ? -Math.PI / 2 : Math.PI / 2, max: st.hp, cool: 0.3 + rand() * 0.5, cd: st.cdMax ? st.cdMax * 0.5 : 0, ready: 0, anim: 'Idle', animT: 0, hold: 0, guard: 0, birth: 0, size: st.size || 1, ...o }; b.units.push(u); return u; }
  heroes.forEach((h, i) => { const u = add(h, 0, h.range > 3 ? -3.9 : -2.1, -3.7 + (i % 4) * 0.85 + (h.range > 3 ? 0.2 : 0)); u.hx = u.x; u.hz = u.z; });
  b.meet = (st, i, n) => { const big = st.size > 1.3, up = !big && rand() < 0.3; return add(st, 1, big ? 8 : up ? 5.4 + rand() * 1.4 : 6.8 + rand() * 2.8, big ? -2.8 : B0.z0 + (i + 0.5) / n * (B0.z1 - B0.z0), up ? { birth: 0.4 / Math.max(1, b.walk), anim: 'Spawn_Ground_Skeletons' } : { anim: 'Walking_A' }); }; // 前から歩いてくるか、足もとからはい出す
  b.foe = (st, i, n) => add(st, 1, st.size > 1.3 ? 2.6 : 1.3 + rand() * 3, st.size > 1.3 ? -2.8 : B0.z0 + (i + 0.5) / n * (B0.z1 - B0.z0), { birth: 1.1, anim: 'Spawn_Ground_Skeletons' });
  b.rival = (st, i) => add(st, 1, st.range > 3 ? 4 : 2.4, -3.7 + i * 0.95);
  b.clear = () => { b.units = b.units.filter(u => u.side === 0); b.shots = []; };
  b.heal = f => { for (const u of b.units) if (u.side === 0 && !(u.summon && u.hp <= 0)) { if (u.hp <= 0) { u.hp = 0; u.anim = 'Idle'; u.dead = 0; u.x = Math.max(u.x, -6.5); } u.hp = Math.min(u.max, u.hp + u.max * f); } };
  b.restat = list => { for (const n of list) { const u = b.units.find(u => u.side === 0 && u.id === n.id); if (u) { const f = u.hp / u.max; Object.assign(u, n, { max: n.hp, hp: n.hp * f }); } } };

  const after = (t, f) => b.later.push({ t, f }), up = r => 1 + 0.3 * (r.sk || 0); // up: 必殺技の進化ぶん
  const freeze = (t, sec) => { t.frozen = Math.max(t.frozen || 0, t.size > 1.3 ? sec / 2 : sec); };
  const poison = (a, t, k, sec = 4) => { if (!t.venom || t.venom.d < a.atk * k / sec) t.venom = { a, d: a.atk * k / sec, t: sec, n: 0.5 }; else t.venom.t = sec; }; // 毒は重ならず、強いほうが残る
  function marks(a, t, d, crit) { // 装備の銘と遺物。ふつうの攻撃が当たったとき
    const k = a.mk || {}, L = a.side === 0 && bless || {}; a.hits = (a.hits || 0) + 1;
    if (k.ember && a.hits % 5 === 0) { on('proc', { k: 'ember', t }); for (const e of alive(1 - a.side)) if (dist(e, t) < 2.2) hurt(a, e, a.atk * k.ember, { flat: 1 }); }
    if (k.bolt && a.hits % 5 === 2) for (const e of alive(1 - a.side).filter(e => e.birth <= 0).slice(0, 3)) { on('proc', { k: 'bolt', t: e }); hurt(a, e, a.atk * k.bolt, { flat: 1 }); }
    if (rand() < (k.frost || 0) + (L.frost || 0)) { freeze(t, 1); on('proc', { k: 'frost', t }); }
    if (rand() < (k.twin || 0) + (L.twin || 0)) after(0.14, () => { if (a.hp > 0 && t.hp > 0) { on('proc', { k: 'twin', t }); hurt(a, t, a.atk, { flat: 1 }); } });
    if (a.chill && rand() < a.chill) freeze(t, 0.7); if (k.venom || L.venom) poison(a, t, (k.venom || 0) * (1 + (L.venom || 0)) + (L.venom || 0) * 0.5);
    if (k.nova && crit) { on('proc', { k: 'nova', t }); for (const e of alive(1 - a.side)) if (e !== t && dist(e, t) < 2.4) hurt(a, e, a.atk * k.nova, { flat: 1 }); }
    if (k.moon && a.hits % 3 === 0) { const e = alive(1 - a.side).filter(e => e !== t && e.birth <= 0).sort((p, q) => dist(p, t) - dist(q, t))[0]; if (e) { on('proc', { k: 'moon', t: e }); hurt(a, e, a.atk * k.moon, { flat: 1 }); } }
    if (k.wave && a.hits % 7 === 0) { on('proc', { k: 'wave', t, a }); for (const e of alive(1 - a.side)) if (e.birth <= 0) hurt(a, e, a.atk * k.wave, { flat: 1 }); }
    if (t.mk?.snow && rand() < t.mk.snow) { freeze(a, 1); on('proc', { k: 'frost', t: a }); }
    if (t.mk?.spike) hurt(t, a, d * t.mk.spike, { flat: 1 });
  }
  function hurt(a, t, dmg, o = {}) {
    if (t.hp <= 0 || t.birth > 0) return; const k = a.mk || {}, L = a.side === 0 && bless || {}, crit = !o.flat && rand() < (a.crit || 0); if (o.skill) dmg *= 1 + (k.star || 0) + (L.skill || 0); if (o.skill && !o.flat) dmg *= a.kp || 1; if (L.tribe && t.tribe) dmg *= L.tribe[t.tribe] || 1; if (t.size > 1.3) dmg *= 1 + (k.dragon || 0) + (L.boss || 0); if (k.first && t.hp >= t.max) dmg *= 1 + k.first; if (k.hunt && t.hp < t.max / 2) dmg *= 1 + k.hunt; if (k.rage) dmg *= 1 + k.rage * (1 - Math.max(0, a.hp) / a.max); if (k.soul) dmg *= 1 + k.soul * Math.min(50, a.souls || 0); if (a.cheer > 0) dmg *= a.cheerK; if (k.exec && t.hp < t.max * 0.2) dmg *= k.exec; let d = dmg * (crit ? 2 + (k.shadow || 0) + (L.critp || 0) + Math.max(0, a.crit - 1) : 1) * (0.9 + rand() * 0.2); if (t.guard > 0) d *= 0.45; if (!o.flat && t.mk?.dodge && rand() < Math.min(.6, t.mk.dodge)) return on('dodge', { t }); if (t.mk?.hard) d *= 1 - Math.min(.7, t.mk.hard); if (t.side && b.broken > 0) d *= 2; if (t.ward > 0) { const k = Math.min(t.ward, d); t.ward -= k; d -= k; }
    t.hp -= d; if (a.side === 0) b.dealt += d; if (a.leech && a.hp > 0) a.hp = Math.min(a.max, a.hp + d * a.leech); on('hit', { a, t, d, crit, skill: o.skill });
    if (t.hold <= 0 && t.size < 1.3 && rand() < 0.35) { t.anim = 'Hit_A'; t.hold = 0.25; }
    if (!o.flat && !o.skill && a.hp > 0) marks(a, t, d, crit);
    if (t.hp <= 0 && t.mk?.stand && b.t > (t.stood || -30) + 30) { t.stood = b.t; t.hp = t.max * Math.min(1, t.mk.stand); on('proc', { k: 'stand', t }); }
    if (t.side === 0 && bless?.thorn && !o.flat) hurt(t, a, d * bless.thorn, { flat: 1 });
    if (a.side === 0 && bless?.chain && !o.flat) { const n = alive(1).filter(u => u !== t && dist(u, t) < 2.4)[0]; if (n) { on('arc', { t, n }); hurt(a, n, d * bless.chain, { flat: 1 }); } }
    if (t.hp <= 0 && !t.dead) { if (k.blood && a.hp > 0) a.hp = Math.min(a.max, a.hp + a.max * k.blood); if (k.soul) a.souls = (a.souls || 0) + 1; if (k.swift) { a.swift = 3; a.swiftK = 1 + k.swift; } if (k.hour && a.cdMax) a.cd = Math.max(0, a.cd - k.hour); if (k.greed && rand() < k.greed) t.rich = Math.max(t.rich || 1, 3); t.hp = 0; t.dead = b.t || 1e-6; t.anim = t.side && !t.hero && t.tribe === 'bone' ? 'Death_C_Skeletons' : 'Death_A'; on('die', { t, by: a, skill: o.skill }); if (t.side && bless?.boom && a.side === 0) for (const n of alive(1)) if (dist(n, t) < 2) hurt(a, n, t.max * 0.25 * bless.boom, { flat: 1 }); }
  }
  function cast(u) {
    const E = alive(1 - u.side).filter(e => e.birth <= 0 && e.x < 5.4); if (!E.length && !CARE.has(u.kind)) return false; u.cd = u.cdMax; u.ready = 0; u.hold = 0.9;
    const G = u.sk || 0, W = up(u), K = u.kp || 1, s = { u, x: u.x, z: u.z, r: 2.6 + G * 0.45, G, E: E.map(e => [e.x, e.z]) }, times = (n, gap, f) => { for (let i = 0; i < n; i++) i ? after(i * gap, () => u.hp > 0 && f(i)) : f(0); }; u.hold = 0.9 + G * 0.12;
    if (u.kind === 'spin') { u.anim = '2H_Melee_Attack_Spin'; times(1 + G, 0.3, i => { for (const e of alive(1 - u.side)) if (dist(u, e) < 2.8 + G * 0.45 + e.size * 0.4) hurt(u, e, u.atk * 2.4 * W * (i ? 0.4 : 1), { skill: 1 }); }); }
    if (u.kind === 'guard') { u.anim = 'Cheer'; s.r = 5; for (const m of alive(u.side)) { m.hp = Math.min(m.max, m.hp + m.max * 0.28 * W * K); m.guard = 4 + G; } }
    if (u.kind === 'volley') { u.anim = '2H_Ranged_Shooting'; for (let i = 0; i < 8 + G * 4; i++) shoot(u, E[i % E.length], u.atk * 0.75 * (1 + G * 0.05), u.shot || 'arrow', i * 0.07, 1); }
    if (u.kind === 'meteor') { u.anim = 'Spellcast_Shoot'; const c = E.map(e => [E.filter(q => dist(q, e) < 2.3).length, e]).sort((p, q) => q[0] - p[0])[0][1]; s.x = c.x; s.z = c.z; b.shots.push({ kind: 'meteor', a: u, x: c.x, z: c.z, wait: 0, left: 0.6, d: u.atk * 3.1 * W, r: 2.4 + G * 0.3 }); for (let i = 0; i < G; i++) { const e = E[Math.floor(rand() * E.length)]; b.shots.push({ kind: 'meteor', a: u, x: e.x + rand() - 0.5, z: e.z + rand() - 0.5, wait: 0.2 + i * 0.18, left: 0.5, d: u.atk * 1.2, r: 1.8, mini: 1 }); } }
    if (u.kind === 'stab') { const e = E.sort((p, q) => q.hp - p.hp)[0]; u.x = clampX(e.x + (u.side ? -1 : 1) * 1.1 * e.size); u.z = e.z; u.ry = Math.atan2(e.x - u.x, 0.01); u.anim = 'Dualwield_Melee_Attack_Chop'; s.x = e.x; s.z = e.z; s.r = 1.2; times(1 + G, 0.16, i => { const q = i ? alive(1 - u.side).sort((p, q) => q.hp - p.hp)[0] : e; if (q) { if (i) on('slash', { t: q }); hurt(u, q, u.atk * 5.2 * W * (i ? 0.35 : 1), { skill: 1 }); } }); }
    if (u.kind === 'heal') { u.anim = 'Spellcast_Shoot'; s.r = 5; for (const m of b.units) if (m.side === u.side && !(m.summon && m.hp <= 0)) { if (m.hp <= 0) { m.dead = 0; m.anim = 'Idle'; m.x = Math.max(m.x, -4.4); m.hold = 0; } m.hp = Math.min(m.max, m.hp + m.max * Math.min(1, 0.45 * W * K)); } }
    if (u.kind === 'rain') { u.anim = '1H_Melee_Attack_Chop'; for (let i = 0; i < 12 + G * 5; i++) shoot(u, E[Math.floor(rand() * E.length)], u.atk * 0.65, 'throw', i * 0.06, 1); }
    if (u.kind === 'summon') { u.anim = 'Cheer'; s.r = 1.8; for (const z of [[-0.8, 0.8], [-0.9, 0, 0.9], [-1.2, -0.4, 0.4, 1.2], [-1.4, -0.7, 0, 0.7, 1.4]][Math.min(3, G)]) add({ id: 'bone', ...(P => P ? { name: P[0], model: P[1], hond: P[2] } : { name: '骨の仲間', model: 'Skeleton_Minion', look: u.hero === 'hone' ? u.look : undefined, hond: 'Skeleton_Blade' })(PALS[u.hero]), hp: u.max * 0.6, atk: u.atk * 0.8 * K, spd: 1.1, range: 1.4, move: 3.6, crit: 0.05 }, u.side, clampX(u.x + (u.side ? -0.9 : 0.9)), Math.max(B0.z0, Math.min(B0.z1, u.z + z)), { summon: 14, birth: 0.9, anim: 'Spawn_Ground_Skeletons', size: 0.85, hx: -1, hz: Math.max(B0.z0, Math.min(B0.z1, u.z + z)) }); }
    if (u.kind === 'freeze') { u.anim = 'Spellcast_Shoot'; s.x = E[0].x; s.z = E[0].z; s.r = 4; for (const e of E) { freeze(e, 3 + G * 0.6); hurt(u, e, u.atk * 1.7 * W, { skill: 1 }); } }
    if (u.kind === 'line') { u.anim = 'Dualwield_Melee_Attack_Chop'; const f = u.side ? -1 : 1; s.x = u.x + f * 3; times(1 + G, 0.22, i => { if (i) on('slash', { u, wide: 1 }); for (const e of alive(1 - u.side)) if ((e.x - u.x) * f > -0.8 && (e.x - u.x) * f < 7 && Math.abs(e.z - u.z) < 1.5 + G * 0.3 + e.size * 0.4) hurt(u, e, u.atk * 3.6 * W * (i ? 0.35 : 1), { skill: 1 }); }); }
    if (u.kind === 'gold') { u.anim = 'Dualwield_Melee_Attack_Chop'; s.x = E[0].x; s.z = E[0].z; s.coins = E.map(e => [e.x, e.z]); for (const e of E) { e.rich = Math.max(e.rich || 1, 5 + G * 2); hurt(u, e, u.atk * 1.7 * W, { skill: 1 }); } }
    if (u.kind === 'ward') { u.anim = 'Cheer'; s.r = 5; for (const m of alive(u.side)) m.ward = Math.max(m.ward || 0, m.max * 0.4 * W * K); }
    const far = u.range > 3, foes = alive(1 - u.side).filter(e => e.birth <= 0 && e.x < 6), mid = () => { s.x = E.reduce((n, e) => n + e.x, 0) / E.length; s.z = E.reduce((n, e) => n + e.z, 0) / E.length; };
    if (u.kind === 'drain') { u.anim = far ? 'Spellcast_Shoot' : 'Dualwield_Melee_Attack_Chop'; mid(); times(1 + G, 0.25, i => { for (const e of i ? alive(1 - u.side) : foes) hurt(u, e, u.atk * 1.8 * W * (i ? 0.3 : 1), { skill: 1 }); }); for (const m of alive(u.side)) m.hp = Math.min(m.max, m.hp + m.max * Math.min(.6, 0.05 * E.length * W * K)); }
    if (u.kind === 'venom') { u.anim = far ? 'Spellcast_Shoot' : '2H_Melee_Attack_Slice'; mid(); s.r = 3.4; for (const e of foes) { hurt(u, e, u.atk * 0.8 * W, { skill: 1 }); poison(u, e, 3.2 * W * K * (1 + (bless?.venom || 0) * !u.side), 6 + G); } }
    if (u.kind === 'bolt') { u.anim = far ? 'Spellcast_Shoot' : '1H_Melee_Attack_Chop'; let p = u; const L = [...E].sort((p, q) => dist(u, p) - dist(u, q)); s.hop = []; for (let i = 0; i < 7 + G * 3; i++) { const e = L[i % L.length], from = p; s.hop.push([e.x, e.z]); after(0.1 + i * 0.09, () => { if (e.hp > 0) { on('zap', { a: from, t: e }); hurt(u, e, u.atk * 1.15 * W, { skill: 1 }); } }); p = e; } }
    if (u.kind === 'cheer') { u.anim = 'Cheer'; s.r = 5; for (const m of alive(u.side)) { m.cheer = 7 + G; m.cheerK = 1 + 0.5 * W * K; } for (const e of foes) hurt(u, e, u.atk * 0.8 * W, { skill: 1 }); }
    if (u.kind === 'bomb') { u.anim = far ? '2H_Ranged_Shoot' : '1H_Melee_Attack_Chop'; mid(); for (let i = 0; i < 5 + G * 2; i++) { const e = E[Math.floor(rand() * E.length)]; b.shots.push({ kind: 'bomb', a: u, x0: u.x, z0: u.z, x: e.x + rand() * 1.2 - 0.6, z: e.z + rand() * 1.2 - 0.6, wait: i * 0.13, left: 0.55, d: u.atk * 1.15 * W, r: 1.7, mini: 1 }); } }
    if (u.kind === 'charge') { u.anim = 'Dualwield_Melee_Attack_Chop'; const f = u.side ? -1 : 1, e = E[0]; s.x0 = u.x; u.x = clampX(e.x - f * 0.9); u.z = Math.max(B0.z0, Math.min(B0.z1, e.z)); s.x = u.x; s.z = u.z; for (const e of foes) if (dist(u, e) < 3 + G * 0.3) { hurt(u, e, u.atk * 2.9 * W, { skill: 1 }); if (e.size <= 1.3) { e.x = Math.min(7, e.x + f * 1.3); e.stun = Math.max(e.stun || 0, 1.6 + G * 0.2); } else e.stun = Math.max(e.stun || 0, 0.7); } }
    if (u.kind === 'quake') { u.anim = far ? 'Spellcast_Shoot' : '2H_Melee_Attack_Chop'; mid(); s.r = 5; times(1 + G, 0.3, i => { for (const e of i ? alive(1 - u.side) : foes) { hurt(u, e, u.atk * 2.1 * W * (i ? 0.3 : 1), { skill: 1 }); if (!i) e.stun = Math.max(e.stun || 0, e.size > 1.3 ? 0.8 : 1.8); } }); }
    on('skill', s); return true;
  }
  // 奥義: 全員の力を合わせる。溜めてから、何段にも分けて当てる
  b.ult = (c, pow) => {
    const A = alive(0), E = alive(1).filter(e => e.birth <= 0 && e.x < 6); if (!A.length || !E.length || b.ulting > 0) return false; const sum = A.reduce((n, u) => n + u.atk, 0), lead = [...A].sort((p, q) => q.atk - p.atk)[0]; b.ulting = 2.4;
    for (const u of A) { u.anim = u.range > 3 ? 'Spellcast_Shoot' : 'Cheer'; u.hold = 1.9; u.swing = null; u.guard = Math.max(u.guard, 2.5); u.n = (u.n || 0) + 1; } for (const e of E) freeze(e, e.size > 1.3 ? 4 : 2);
    on('ult', { c, E: E.map(e => [e.x, e.z]), A });
    for (let i = 0; i < 6; i++) after(0.75 + i * 0.16, () => { for (const e of alive(1)) if (e.x < 6.5) { if (c.rich) e.rich = Math.max(e.rich || 1, c.rich); hurt(lead, e, sum * c.d * pow * (i < 5 ? 0.1 : 0.5), { skill: 1, flat: 1 }); } if (i === 5) { on('ultend', { c }); if (c.freeze) for (const e of alive(1)) freeze(e, c.freeze); } });
    after(0.9, () => { for (const m of b.units) if (m.side === 0 && !(m.summon !== undefined && m.hp <= 0)) { if (c.heal) { if (m.hp <= 0) { m.dead = 0; m.anim = 'Idle'; m.x = Math.max(m.x, -4.4); m.hold = 0; } m.hp = Math.min(m.max, m.hp + m.max * c.heal); } if (c.ward) m.ward = Math.max(m.ward || 0, m.max * c.ward); }
      if (c.bones) for (let i = 0; i < c.bones; i++) add({ id: 'bone', name: '百鬼', model: ['Skeleton_Warrior', 'Skeleton_Mage', 'Skeleton_Rogue', 'Skeleton_Minion'][i % 4], hond: 'Skeleton_Blade', hp: lead.max * 0.7, atk: lead.atk * 0.7, spd: 1.1, range: 1.4, move: 3.6, crit: 0.05 }, 0, -2.5 + rand() * 1.5, B0.z0 + (i + 0.5) / c.bones * (B0.z1 - B0.z0), { summon: 12, birth: 0.9, anim: 'Spawn_Ground_Skeletons', hx: -1, hz: -2.7 }); });
    return true;
  };
  b.cast = heroId => { const u = b.units.find(u => u.side === 0 && u.id === heroId); if (!u || u.hp <= 0 || u.cd > 0) return false; return cast(u); };
  const clampX = x => Math.max(-B0.x, Math.min(B0.x, x));
  function shoot(a, t, d, kind, wait = 0, skill) { b.shots.push({ kind, a, t, d, wait, left: Math.max(0.1, dist(a, t) / (b.go && !a.side ? 24 : 13)), skill, x: a.x, z: a.z }); }
  b.strike = () => { if (b.weak <= 0) return false; b.weak = 0; b.broken = 3.5; on('break', {}); return true; };

  b.step = dt => {
    b.ulting = Math.max(0, (b.ulting || 0) - dt); for (const l of [...b.later]) if ((l.t -= dt) <= 0) { b.later.splice(b.later.indexOf(l), 1); l.f(); }
    b.t += dt; b.broken = Math.max(0, b.broken - dt); b.weak = Math.max(0, b.weak - dt);
    const F = alive(1); b.v = b.go && alive(0).length && !F.some(e => e.x < HOLD + (e.size > 1.3 ? 1 : 0)) ? WALK * b.walk : 0; const mv = b.v * dt; b.scroll += mv;
    if (mv) { for (const u of b.units) if (u.hp <= 0 || u.side && (u.x > HOLD || u.birth > 0)) u.x -= mv; for (const f of b.finds) f.x -= mv; }
    if (b.go) b.units = b.units.filter(u => !u.side || u.hp > 0 || b.t - u.dead < 2.4);
    for (const s of [...b.shots]) { if (s.wait > 0) { s.wait -= dt; continue; } if (!s.sent) { s.sent = 1; s.full = s.left; on('shot', s); } if ((s.left -= dt) > 0) continue; b.shots.splice(b.shots.indexOf(s), 1);
      if (s.kind === 'meteor' || s.kind === 'bomb') { on('blast', s); for (const e of alive(1 - s.a.side)) if (Math.hypot(e.x - s.x, e.z - s.z) < s.r) hurt(s.a, e, s.d, { skill: 1 }); } else hurt(s.a, s.t, s.d, { skill: s.skill }); }
    if (b.units.some(u => u.summon !== undefined && u.hp <= 0 && b.t - u.dead > 1.5)) b.units = b.units.filter(u => !(u.summon !== undefined && u.hp <= 0 && b.t - u.dead > 1.5));
    for (const u of b.units) {
      u.animT += dt; if (u.hp <= 0) continue; if (u.birth > 0) { u.birth -= dt; continue; } u.guard = Math.max(0, u.guard - dt); if (u.summon && (u.summon -= dt) <= 0) { u.hp = 0; u.dead = b.t; u.anim = 'Death_C_Skeletons'; continue; } if (u.frozen > 0) { u.frozen -= dt; continue; } if (u.venom) { const V = u.venom; V.t -= dt; if ((V.n -= dt) <= 0) { V.n += 0.5; hurt(V.a, u, V.d * 0.5, { flat: 1 }); on('sick', { t: u }); } if (V.t <= 0) u.venom = null; if (u.hp <= 0) continue; } if (u.stun > 0) { u.stun -= dt; u.anim = 'Idle'; continue; }
      if (u.cheer > 0) u.cheer -= dt; if (u.swift > 0) u.swift -= dt; if (u.mk?.nurse) for (const m of alive(u.side)) m.hp = Math.min(m.max, m.hp + m.max * u.mk.nurse * dt); if (u.mk?.spring) u.hp = Math.min(u.max, u.hp + u.max * u.mk.spring * dt); u.cool -= dt;
      if (u.cdMax) { u.cd = Math.max(0, u.cd - dt); if (!u.cd) { u.ready += dt; if (u.ready > (u.side || u.helper ? 0.3 : 3.5) && alive(1 - u.side).some(e => e.birth <= 0 && e.x < 4.6) && !(CARE.has(u.kind) && b.units.every(m => m.side !== u.side || m.summon || m.hp > 0) && !alive(u.side).some(m => m.hp < m.max * 0.75))) cast(u); } } // 触らなくても少し待てば出る
      if (b.go && !u.side && u.hold > 0) { if (u.swing && u.swing.t.hp <= 0) u.swing = null; if (!u.swing && !F.some(e => e.x < SIGHT && e.hp > 0)) { u.eager = true; u.hold = Math.min(u.hold, 0.06); } } // 目の前の敵がいなくなったら、振り終わりを待たずに次へ備える
      if (u.hold > 0) { u.hold -= dt; if (u.swing && (u.swing.w -= dt) <= 0) { const w = u.swing; u.swing = null; if (u.range > 3) shoot(u, w.t, u.atk, u.shot || 'orb'); else hurt(u, w.t, u.atk); } continue; }
      let e = near(u, 1 - u.side); if (b.go && !u.side && e && e.x > SIGHT) e = null;
      if (!e) { u.eager = b.go && !u.side; if (!b.go || u.side) { u.anim = 'Idle'; continue; } const hx = u.hx - u.x, hz = u.hz - u.z, k = Math.min(1, dt * 1.6); u.x += Math.max(-WALK * b.walk * dt, Math.min(1.6 * b.walk * dt, hx)); u.z += hz * k; u.ry += Math.atan2(Math.sin(Math.PI / 2 - u.ry), Math.cos(Math.PI / 2 - u.ry)) * Math.min(1, dt * 8); u.anim = hx > 0.5 || b.v > 3.9 ? 'Running_A' : b.v ? 'Walking_A' : 'Idle'; continue; } // 隊列へ戻りながら歩く
      const dx = e.x - u.x, dz = e.z - u.z, d = Math.hypot(dx, dz) || 0.01, want = Math.atan2(dx, dz); u.ry += Math.atan2(Math.sin(want - u.ry), Math.cos(want - u.ry)) * Math.min(1, dt * 12);
      const dash = u.eager, reach = (b.go && !u.side && u.range > 3 ? 9 : u.range) + Math.max(0, e.size - 1) * 0.5 + Math.max(0, u.size - 1) * 0.7;
      if (d > reach) { u.anim = u.move > 2.5 ? 'Running_A' : 'Walking_A'; let vx = dx / d, vz = dz / d; for (const o of b.units) if (o !== u && o.hp > 0) { const r = dist(u, o); if (r < 0.95 && r > 0.01) { vx += (u.x - o.x) / r * (0.95 - r) * 2; vz += (u.z - o.z) / r * (0.95 - r) * 2; } } const go = dash ? Math.min(Math.max(u.move, DASH + b.v) * dt, d - reach * 0.85) : u.move * dt; u.x = Math.max(-B0.x, u.x + vx * go); if (!u.side) u.x = Math.min(B0.x, u.x); u.z = Math.max(B0.z0, Math.min(B0.z1, u.z + vz * go)); }
      else if ((u.cool <= 0 || dash) && e.birth <= 0) { const T = 1 / (u.spd * (u.cheer > 0 ? 1.35 : 1) * (u.swift > 0 ? u.swiftK : 1)); u.cool = T; u.hold = Math.min(0.75, T * 0.9); u.swing = { w: dash ? Math.min(0.1, u.hold * 0.45) : u.hold * 0.45, t: e }; u.eager = false; u.animT = 0; u.n = (u.n || 0) + 1; u.anim = u.range > 3 && u.shot !== 'throw' ? (u.shot === 'arrow' || u.shot === 'bullet' ? '2H_Ranged_Shoot' : 'Spellcast_Shoot') : u.gear === 4 ? '1H_Melee_Attack_Stab' : SWING[u.gear] ? SWING[u.gear][u.n % 2] : u.n % 2 ? '1H_Melee_Attack_Chop' : '1H_Melee_Attack_Slice_Diagonal'; u.rate = 0.75 / u.hold * (dash ? 2 : 1); }
      else u.anim = 'Idle';
    }
    b.foes = alive(1).length; b.mates = alive(0).length;
  };
  b.foes = 0; b.mates = heroes.length; b.alive = alive; return b;
}
