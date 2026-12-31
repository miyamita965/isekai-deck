// 迷宮と宝物庫の3D表示。戦いの状態(battle)を読み取って描くだけ。
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { clone } from '../vendor/SkeletonUtils.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { LOOT, RARE, PLACES, GEAR, HEROES, FOES } from './data.js?v=7';
const CHARS = ['Knight', 'Mage', 'Rogue', 'Rogue_Hooded', 'Barbarian', 'Skeleton_Minion', 'Skeleton_Rogue', 'Skeleton_Mage', 'Skeleton_Warrior'];
const TINTS = ['rogue_plum', ...new Set([...HEROES, ...FOES].flatMap(h => Object.values(h.look?.tint || {})))];
const LOOP = new Set(['Idle', 'Walking_A', 'Running_A', 'Sit_Floor_Idle']), CAP = i => LOOT[i].r < .35 ? 80 : LOOT[i].m.startsWith('coin') ? 120 : LOOT[i].r < .6 ? 44 : 24;

export async function loadAssets(onProgress) {
  const L = new GLTFLoader(), A = { models: {}, props: {}, clips: {}, flat: {}, tint: {} }; L.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'img' }; });
  const F = ['props', 'moves', ...CHARS]; let n = 0; const tick = () => onProgress(++n / (F.length + TINTS.length));
  await Promise.all([...F.map(f => L.loadAsync(`assets/${f}.glb`).then(g => { A.models[f] = g; tick(); })), ...TINTS.map(n => new THREE.TextureLoader().loadAsync(`assets/${n}.png`).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; A.tint[n] = t; tick(); }))]);
  for (const g of Object.values(A.models)) g.scene.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.roughness = 1; m.material.metalness = 0; } });
  for (const c of [...A.models.props.scene.children]) A.props[c.name] = c; for (const c of A.models.moves.animations) { A.clips[c.name] = c; const leg = t => /^(root|hips|.*(leg|foot|toe|knee|heel|IK).*)\./i.test(t.name); A.clips[c.name + '^'] = new THREE.AnimationClip(c.name + '^', c.duration, c.tracks.filter(t => !leg(t))); A.clips[c.name + '_'] = new THREE.AnimationClip(c.name + '_', c.duration, c.tracks.filter(leg)); } // ^ は上半身だけ、_ は足だけ
  A.models.props.scene.updateMatrixWorld(true);
  A.props.chest_gold.traverse(o => { if (/lid/i.test(o.name)) o.rotation.x -= 1.5; }); A.models.props.scene.updateMatrixWorld(true);
  for (const { m } of LOOT) { const G = []; let mat; A.props[m].traverse(o => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); G.push(g); mat = o.material; } }); A.flat[m] = { g: G.length > 1 ? mergeGeometries(G) : G[0], mat }; }
  return A;
}

export function createView(canvas, A, fxBox) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 90); scene.background = new THREE.Color(0x241d2b); scene.fog = new THREE.Fog(0x241d2b, 26, 48);
  const hemi = new THREE.HemisphereLight(0xe8dcff, 0x5a4256, 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe3bd, 2.1); sun.position.set(-6, 15, 11); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 40 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun);
  const prop = n => { if (!A.props[n]) throw new Error('素材がない: ' + n); return A.props[n].clone(); }, put = (n, x, y, z, ry = 0, s = 1) => { const o = prop(n); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };
  // --- 部屋
  // 通路。32 の長さで一回りし、左へ流れて見えなくなった物を右の先へ回す
  const LOOPX = 32, road = [], fires = [], flags = [], lit = new THREE.Color(PLACES[0][1]); let place = -1;
  const lay = (o, x, wrap) => { road.push({ o, x, wrap }); o.position.x = x; };
  for (let x = -16; x < 16; x += 4) { for (const z of [-4, 0, 4]) lay(put(Math.abs(x * 3 + z * 5) % 28 === 4 ? 'floor_tile_large_rocks' : 'floor_tile_large', x, 0, z), x); lay(put(['wall', 'wall_cracked', 'wall_gated', 'wall', 'wall', 'wall_arched', 'wall_cracked', 'wall'][(x + 16) / 4], x, 0, -6.2), x); }
  for (const x of [-14, -2, 6, 14]) lay(put('pillar_decorated', x, 0, -5.4), x);
  for (const x of [-12, -4, 4, 12]) { lay(put('torch_mounted', x, 2.4, -5.65), x); const l = new THREE.PointLight(0xffa04a, 22, 11, 1.8); l.position.set(x, 3.1, -4.6); scene.add(l); fires.push(l); lay(l, x); }
  for (const x of [-10, -6, 2, 10]) { const g = new THREE.Group(), set = ['yellow', 'green', 'blue', 'red', 'brown'].map(c => { const o = prop('banner_shield_' + c); o.scale.setScalar(0.9); g.add(o); return o; }); g.position.set(x, 0.4, -5.65); scene.add(g); const dye = () => set.forEach((o, i) => { o.visible = i === place; }); flags.push(dye); lay(g, x, dye); }
  function setPlace(f, now) { const p = Math.floor((f - 1) / 5) % PLACES.length; if (p === place) return; const start = place < 0; place = p; lit.set(PLACES[p][1]); if (now || start) { flags.forEach(d => d()); fires.forEach(l => l.color.copy(lit)); } } // 旗は、画面の外へ出た物から新しい色になる
  function flow(d) { for (const r of road) { r.x -= d; if (r.x < -LOOPX / 2) { r.x += LOOPX; r.wrap?.(); } r.o.position.x = r.x; } for (const w of wheels) w.rotation.z -= d / 0.62; }
  // 荷車。拾っていない物はここへ落ち、拾うと空になる
  const cart = new THREE.Group(), wheels = [], wood = c => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }), box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; cart.add(m); return m; }; scene.add(cart);
  for (const x of [-4, 0, 4]) { const o = prop('floor_wood_large_dark'); o.position.set(x, 0.24, 2.85); o.scale.z = 1.3; cart.add(o); }
  for (const z of [0.2, 5.5]) box(12.3, 0.34, 0.18, 0, 0.3, z, 0x8a5638); for (const x of [-6.1, 6.1]) box(0.2, 0.34, 5.4, x, 0.3, 2.85, 0x8a5638);
  for (const x of [-3.7, 3.7]) { const w = new THREE.Group(), rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.1, 8, 20), wood(0x6d7078)); w.add(rim); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1, 0.11, 0.09), wood(0xa86a42)); s.rotation.z = i * Math.PI / 4; w.add(s); } const hub = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), wood(0x6d7078)); w.add(hub); w.traverse(m => { m.castShadow = true; }); w.position.set(x, 0.6, 5.75); cart.add(w); wheels.push(w); }

  // --- 宝の山。床を細かいマスに分け、いま低い所へ積む
  const HX = 5.6, Z0 = 0.75, Z1 = 5.2, CELL = 0.2, GW = Math.ceil(HX * 2 / CELL), GH = Math.ceil((Z1 - Z0) / CELL), high = new Float32Array(GW * GH), heap = new THREE.Group(), pool = []; heap.position.y = 0.26; scene.add(heap);
  LOOT.forEach((l, i) => { const { g, mat } = A.flat[l.m], m = new THREE.InstancedMesh(g, mat, CAP(i)); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; heap.add(m); pool.push(m); });
  let shownN = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(), flying = [];
  function land(k) { // 置く場所を決め、そこの高さを上げる
    const l = LOOT[k], r = l.r * l.s, sg = 0.9 + Math.min(2.3, shownN / 150); let best = null;
    for (let t = 0; t < 7; t++) {
      const a = Math.random() * 6.283, d = Math.sqrt(-2 * Math.log(1 - Math.random() * 0.98)), x = Math.max(-HX + r, Math.min(HX - r, Math.cos(a) * d * sg)), z = Math.max(Z0 + r, l.h * l.s * 1.05 + 0.2, Math.min(Z1 - r, 3 + Math.sin(a) * d * sg * 0.55)); let y = 0, n = 0, top = 0;
      over(x, z, r * 0.75, i => { y += high[i]; top = Math.max(top, high[i]); n++; }); y = n ? y / n * 0.6 + top * 0.4 : 0; if (!best || y + t * 0.02 < best.y) best = { x, y, z };
    }
    const cap = Math.max(0, Math.min(best.y, 2.9, best.z * 0.95 - 0.12 - l.h * l.s)); over(best.x, best.z, r, i => { high[i] = Math.max(high[i], cap + l.h * l.s * 0.62); }); shownN++; return { x: best.x, y: Math.max(0, cap - 0.02), z: best.z, ry: Math.random() * 6.283, tilt: cap > 0.15 ? 0.3 : l.h < 0.3 ? 0.06 : 0 };
  }
  function over(x, z, r, f) { const a = Math.max(0, Math.floor((x - r + HX) / CELL)), b = Math.min(GW - 1, Math.floor((x + r + HX) / CELL)), c = Math.max(0, Math.floor((z - r - Z0) / CELL)), d = Math.min(GH - 1, Math.floor((z + r - Z0) / CELL)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) f(j * GW + i); }
  const FLATS = { sword_1handed: 1, axe_2handed: 1, sword_2handed_color: 1, shield_round: 1, sword_shield_gold: 1 };
  function pose(k, n, p, x, y, z, spin = 0) { const l = LOOT[k]; if (FLATS[l.m]) E.set(-Math.PI / 2 + p.tilt * Math.sin(p.ry), 0, p.ry + spin, 'YXZ'); else E.set(p.tilt * Math.sin(p.ry * 3), p.ry + spin, p.tilt * Math.cos(p.ry * 5)); M.compose(V.set(x, y + (FLATS[l.m] ? 0.12 : 0), z), Q.setFromEuler(E), SC.setScalar(l.s)); pool[k].setMatrixAt(n, M); pool[k].instanceMatrix.needsUpdate = true; }
  function setHoard(counts) { // 訪ねた一団の宝の山を見せる。自分の荷車では使わない
    high.fill(0); shownN = 0; flying.length = 0; const L = []; LOOT.forEach((_, k) => { const c = counts[k] || 0; pool[k].count = 0; for (let i = 0; i < Math.min(c, CAP(k)); i++) L.push(k); }); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } for (const k of L) { const p = land(k), n = pool[k].count++; pose(k, n, p, p.x, p.y, p.z); } }
  function loot(k, from, i = 0) { let n = pool[k].count, fade = false; if (n >= CAP(k)) { n = Math.floor(Math.random() * n); fade = true; } else pool[k].count++; const p = fade ? null : land(k); if (fade) { spark(from.x, 1, from.z, 0xffd25a, 5); return; } flying.push({ k, n, p, x: from.x, z: from.z, y0: from.y || 0.6, t: -0.25 - i * 0.07 }); pose(k, n, p, 0, -9, 0); }

  // --- 人と骸骨
  const people = new Map(), bar = new THREE.PlaneGeometry(1, 1), mats = { back: new THREE.MeshBasicMaterial({ color: 0x1b1420, depthTest: false }), ally: new THREE.MeshBasicMaterial({ color: 0x6fd06a, depthTest: false }), foe: new THREE.MeshBasicMaterial({ color: 0xe5533f, depthTest: false }) };
  function arm(P, slot, model, r) { const h = P.root.getObjectByName(slot); if (!h) return; const o = prop(model); if (r > 1) o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = new THREE.Color(RARE[r][1]); m.material.emissiveIntensity = 0.22 + r * 0.07; } }); h.add(o); return o; }
  // 部品の組み替え。どの人物も骨の名前が同じなので、別の人物の部品をそのまま着せられる
  function dress(root, u) {
    const L = u.look || {}, pre = n => n.startsWith('Skeleton') ? n : n.split('_')[0], own = pre(u.model), paint = (m, from) => { const t = u.tex === 'rogue_plum' ? 'rogue_plum' : L.tint?.[from]; if (t) m.material.map = A.tint[t]; };
    root.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); paint(m, u.model); } }); for (const p of L.off || []) root.getObjectByName(own + '_' + p)?.removeFromParent();
    for (const [from, part] of L.add || []) { const src = A.models[from].scene.getObjectByName(pre(from) + '_' + part); let m; if (src.isSkinnedMesh) { m = new THREE.SkinnedMesh(src.geometry, src.material.clone()); root.add(m); m.bind(new THREE.Skeleton(src.skeleton.bones.map(b => root.getObjectByName(b.name)), src.skeleton.boneInverses), src.bindMatrix); } else { m = src.clone(); m.material = src.material.clone(); root.getObjectByName(src.parent.name).add(m); } m.name = src.name; m.castShadow = m.receiveShadow = true; paint(m, from); }
    for (const [n, bone, y, k, z] of L.prop || []) { const o = prop(n); o.position.set(0, y, z ? 0.05 : 0); o.rotation.x = -(z || 0); o.scale.setScalar(k); o.traverse(m => { if (m.isMesh) m.material = m.material.clone(); }); root.getObjectByName(bone).add(o); }
    if (L.glow) for (const x of [-0.13, 0.13]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6a3c })); e.name = 'Glow'; e.position.set(x, 0.36, 0.58); root.getObjectByName('head').add(e); }
  }
  const tall = u => u.model === 'Mage' && !u.look?.off?.includes('Hat');
  function makePerson(u) {
    const g = new THREE.Group(), root = clone(A.models[u.model].scene), P = { g, root, mixer: new THREE.AnimationMixer(root), acts: {}, mats: [], flash: 0 }; g.add(root); dress(root, u);
    root.traverse(m => { if (m.isMesh && m.name !== 'Glow') { m.material.emissive = new THREE.Color(0xffffff); m.material.emissiveIntensity = 0; P.mats.push(m.material); m.frustumCulled = false; if (/Eyes/.test(m.name)) { m.material.emissive.set(u.size > 1.3 ? 0xff5030 : 0x7fe8ff); m.material.emissiveIntensity = 1; P.mats.pop(); } } });
    if (u.weapon) P.w = arm(P, 'handslotr', u.weapon, u.shine || 0); if (u.hond) arm(P, 'handslotr', u.hond, 0); if (u.shield) arm(P, 'handslotl', u.shield, 0); if (u.hero === 'shino' || u.hero === 'kinta') arm(P, 'handslotl', u.weapon, u.shine || 0);
    P.look = u.weapon + '|' + u.shield + '|' + u.shine;
    P.hp = new THREE.Group(); const b = new THREE.Mesh(bar, mats.back), f = new THREE.Mesh(bar, u.side ? mats.foe : mats.ally); b.scale.set(1.1, 0.15, 1); f.scale.set(1.04, 0.09, 1); b.renderOrder = 8; f.renderOrder = 9; P.fill = f; P.hp.add(b, f); P.hp.position.y = tall(u) ? 3 : 2.5; g.add(P.hp); g.scale.setScalar(u.size || 1); scene.add(g); return P;
  }
  function pose1(P, u, dt, v = 0) {
    const back = u.side && v > 0, step = v > 0 && u.hp > 0 && !(u.birth > 0) && (!u.side || u.x < 2.4), anim = step && u.anim === 'Idle' ? 'Walking_A' : u.anim, half = u.hp > 0 && !(u.birth > 0) && !LOOP.has(anim) && !anim.includes('Spin'); // 歩きながら攻撃: 上半身は攻撃、足は歩き
    P.g.position.set(u.x, 0, u.z); P.g.rotation.y = u.ry; const key = LOOP.has(anim) ? anim : anim + (half ? '^|' : '|') + (u.n || 0) + '|' + Math.round((u.cdMax || 0) - (u.cd || 0) < 0.9 ? 1 : 0) + '|' + (u.dead ? 1 : 0);
    if (P.key !== key) { const nm = half ? anim + '^' : anim, c = A.clips[nm], a = P.acts[nm] ||= P.mixer.clipAction(c), o = P.now; if (!LOOP.has(anim)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } a.reset().setEffectiveWeight(1).setEffectiveTimeScale(u.anim.includes('Attack') || u.anim.includes('Shoot') ? Math.max(1, (u.rate || 1) * c.duration * 0.95) : u.anim.startsWith('Spawn') ? c.duration / 1.1 : 1); if (o && o !== a) { a.fadeIn(0.1); o.fadeOut(0.1); } a.play(); P.now = a; P.key = key; }
    if (P.key.startsWith('Walking_A')) P.now.setEffectiveTimeScale(u.side ? (step ? -0.8 : 1) : v > 1.5 ? 1.45 * v / 2.4 : 0.85); else if (P.key === 'Running_A') P.now.setEffectiveTimeScale(Math.max(1, v / 5));
    const legs = half ? (step ? 'Walking_A_' : 'Idle_') : ''; if (P.legs !== legs) { if (P.leg) P.leg.fadeOut(0.12); P.legs = legs; P.leg = legs ? P.acts[legs] ||= P.mixer.clipAction(A.clips[legs]) : null; if (P.leg) P.leg.reset().setEffectiveWeight(1).fadeIn(0.1).play(); } if (P.leg && step) P.leg.setEffectiveTimeScale(back ? -0.8 : 0.85);
    P.mixer.update(u.frozen > 0 && u.hp > 0 ? 0 : dt); P.flash = Math.max(0, P.flash - dt * 6); for (const m of P.mats) { m.emissiveIntensity = P.flash * (u.size > 1.3 ? 0.1 : 0.2) + (u.guard > 0 || u.ward > 0 ? 0.14 : 0) + (u.frozen > 0 ? 0.55 : 0); m.emissive.set(u.frozen > 0 ? 0x4fb8ff : u.ward > 0 ? 0xffd25a : 0xffffff); }
    P.hp.visible = u.hp > 0 && !(u.birth > 0) && u.bar !== false && u.max < 1e290; P.fill.scale.x = Math.max(0.001, 1.04 * u.hp / u.max); P.fill.position.x = -0.52 * (1 - u.hp / u.max); P.hp.quaternion.copy(P.g.quaternion).invert().multiply(cam.quaternion);
    if (u.hp <= 0 && u.side) { P.gone = (P.gone || 0) + dt; if (P.gone > 1.1) P.g.position.y = -(P.gone - 1.1) * 1.6; P.g.visible = P.gone < 2.2; }
  }

  // --- 光と粒
  const sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial(), 160), SP = Array.from({ length: 160 }, () => ({ t: 0 })); let sp = 0; sparks.frustumCulled = false; scene.add(sparks); const col = new THREE.Color();
  function spark(x, y, z, c, n = 6, v = 3) { for (let i = 0; i < n; i++) { const s = SP[sp], a = Math.random() * 6.283; Object.assign(s, { x, y, z, vx: Math.cos(a) * v * Math.random(), vy: 1.5 + Math.random() * v, vz: Math.sin(a) * v * Math.random(), t: 0.5 + Math.random() * 0.3 }); sparks.setColorAt(sp, col.set(c)); sp = (sp + 1) % SP.length; } if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true; }
  const fx = [], ringG = new THREE.RingGeometry(0.82, 1, 48), ballG = new THREE.SphereGeometry(1, 16, 12), beamG = new THREE.CylinderGeometry(0.28, 0.42, 6, 16, 1, true), boltG = new THREE.BoxGeometry(0.07, 0.07, 0.8);
  const glow = (c, o = 0.9) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
  function add(g, c, t, f, o) { const m = new THREE.Mesh(g, glow(c, o)); scene.add(m); fx.push({ m, t: 0, T: t, f }); f(m, 0); return m; }
  const ring = (x, z, r, c, t = 0.45) => add(ringG, c, t, (m, k) => { m.rotation.x = -Math.PI / 2; m.position.set(x, 0.15, z); m.scale.setScalar(0.3 + r * k); m.material.opacity = 1 - k; });
  let shake = 0; const TONE = { bard: 0x9fd0ff, gareth: 0xffe28a, leaf: 0x9ff0a8, mira: 0xff8a3a, shino: 0xff6f9f, hana: 0x8dffb0, kuma: 0xffc04a, hone: 0x9ff0d0, koto: 0x9fe0ff, tetsu: 0xc9a4ff, kinta: 0xffd25a, sera: 0xfff0a8 };
  const show = {
    hit({ a, t, d, crit, skill }) { const P = people.get(t); if (P) P.flash = 1; spark(t.x, 1.1 * (t.size || 1), t.z, t.side ? 0xffe2a0 : 0xff7a6a, crit ? 9 : 3); if (crit && skill) shake = Math.max(shake, 0.12); num(t, d, crit, t.side); },
    die({ t }) { spark(t.x, 1, t.z, t.side ? 0xf3ead6 : 0xffffff, 12, 4); if (t.size > 1.3) { shake = 0.4; ring(t.x, t.z, 5, 0xffd25a, 0.8); } },
    skill({ u, x, z, r, slash, coins }) { if (slash) add(boltG, 0xe6d4ff, 0.35, (m, k) => { m.position.set(x, 1, u.z); m.rotation.y = Math.PI / 2; m.scale.set(1.5, 12 * (1 - k), 9); m.material.opacity = 1 - k; }); for (const [a, c] of coins || []) spark(a, 3, c, 0xffd25a, 16, 2); ring(x, z, r, TONE[u.hero]); ring(x, z, r * 0.7, 0xffffff, 0.3); spark(u.x, 1.6, u.z, TONE[u.hero], 14, 4); shake = Math.max(shake, 0.08); },
    shot(s) { if (s.kind === 'axe') { const o = prop('axe_1handed'); scene.add(o); o.scale.setScalar(0.8); fx.push({ m: o, t: 0, T: s.full, keep: 1, f: (m, k) => { m.position.set(s.x + (s.t.x - s.x) * k, 1 + Math.sin(k * 3.14) * 0.9, s.z + (s.t.z - s.z) * k); m.rotation.set(0, Math.PI / 2, -k * 13); } }); return; } const meteor = s.kind === 'meteor', T = s.full, m = add(meteor ? ballG : s.kind === 'arrow' ? boltG : ballG, meteor ? 0xff8a3a : s.kind === 'arrow' ? 0xffe9b0 : 0x9fdcff, T, (o, k) => { if (meteor) { o.position.set(s.x - 3 * (1 - k), 9 * (1 - k) + 0.4, s.z - 1 * (1 - k)); o.scale.setScalar(0.5); return; } const dx = s.t.x - s.x, dz = s.t.z - s.z; o.position.set(s.x + dx * k, 1.1 + Math.sin(k * 3.14) * 0.35, s.z + dz * k); if (s.kind === 'arrow') o.rotation.y = Math.atan2(dx, dz); else o.scale.setScalar(0.17); }); void m; },
    blast(s) { ring(s.x, s.z, s.r, 0xff8a3a, 0.6); add(ballG, 0xffc06a, 0.35, (m, k) => { m.position.set(s.x, 0.4, s.z); m.scale.setScalar(0.4 + s.r * 0.8 * k); m.material.opacity = 0.8 * (1 - k); }); spark(s.x, 0.6, s.z, 0xff9a4a, 26, 6); shake = 0.3; },
    arc({ t, n }) { spark(n.x, 1.2, n.z, 0x9fdcff, 6); void t; }, break() { shake = 0.5; }, floor() { ring(-3, -2.7, 4, 0xffe28a, 0.8); },
    loot({ t, k, i }) { loot(k, t, i); },
  };
  const nums = []; let last = 0;
  function num(t, d, crit, foe) { if (nums.length > 16 && !crit) return; const e = document.createElement('i'); e.className = (foe ? 'dmg' : 'dmg ow') + (crit ? ' crit' : ''); e.textContent = view.fmt(Math.max(1, d)); const [x, y] = screen(t.x + (Math.random() - 0.5) * 0.7, 2.2 * (t.size || 1), t.z); e.style.left = x + 'px'; e.style.top = y + 'px'; fxBox.append(e); nums.push(e); setTimeout(() => { e.remove(); nums.splice(nums.indexOf(e), 1); }, 700); }
  let W = 1, H = 1, off = 0, dist = 24, zoom = 1; function resize(bottom) { const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(W, H, false); const free = H - bottom; off = bottom; cam.aspect = W / H; const a = W / free; dist = Math.max(20.5, (a < 1 ? 10.6 : 13.2) / (2 * Math.tan(14 * Math.PI / 180) * Math.min(a, 1.5)) * 1.0); cam.fov = 2 * Math.atan(Math.tan(14 * Math.PI / 180) * H / free) * 180 / Math.PI; cam.setViewOffset(W, H, 0, bottom / 2, W, H); cam.updateProjectionMatrix(); }
  function screen(x, y, z) { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; }
  function render(battle, dt, opt = {}) {
    last += dt; const sc = battle.scroll || 0; if (battle === seenB && sc > seenS) { const d = sc - seenS; flow(d); for (const f of fx) if (!f.keep) f.dx = (f.dx || 0) - d; for (const p of SP) p.x -= d; } seenB = battle; seenS = sc; drawFinds(battle.finds || []); drawTray(opt.drops || [], dt, !opt.hide); fires.forEach(l => l.color.lerp(lit, Math.min(1, dt * 1.5))); const seen = new Set();
    for (const u of battle.units) { seen.add(u); let P = people.get(u); if (P && u.side === 0 && P.look !== u.weapon + '|' + u.shield + '|' + u.shine) { scene.remove(P.g); P = null; } if (!P) people.set(u, P = makePerson(u)); pose1(P, u, dt, battle.v || 0); }
    for (const [u, P] of people) if (!seen.has(u)) { if (u.side && u.hp <= 0 && (P.gone || 0) < 2.2 && !opt.cut) { pose1(P, u, dt); continue; } P.mixer.stopAllAction(); scene.remove(P.g); for (const m of P.mats) m.dispose(); people.delete(u); }
    for (const f of [...flying]) { f.t += dt * 1.25; if (f.t < 0) continue; const k = Math.min(1, f.t); pose(f.k, f.n, f.p, f.x + (f.p.x - f.x) * k, f.p.y * k + Math.sin(k * Math.PI) * 3 + f.y0 * (1 - k), f.z + (f.p.z - f.z) * k, (1 - k) * 9); if (k >= 1) { flying.splice(flying.indexOf(f), 1); if (LOOT[f.k].v > 15) { spark(f.p.x, f.p.y + 0.6, f.p.z, 0xffd25a, 10); } } }
    for (const f of [...fx]) { f.t += dt; const k = Math.min(1, f.t / f.T); f.f(f.m, k); f.m.position.x += f.dx || 0; if (k >= 1) { scene.remove(f.m); if (!f.keep) f.m.material.dispose(); fx.splice(fx.indexOf(f), 1); } }
    SP.forEach((s, i) => { if (s.t > 0) { s.t -= dt; s.vy -= 11 * dt; s.x += s.vx * dt; s.y = Math.max(0.05, s.y + s.vy * dt); s.z += s.vz * dt; M.makeScale(s.t * 2, s.t * 2, s.t * 2).setPosition(s.x, s.y, s.z); } else M.makeScale(0, 0, 0); sparks.setMatrixAt(i, M); }); sparks.instanceMatrix.needsUpdate = true;
    fires.forEach((l, i) => { l.intensity = 22 + Math.sin(last * 11 + i * 2) * 3 + Math.sin(last * 23) * 2; }); shake = Math.max(0, shake - dt); const q = opt.calm ? 0 : shake * 0.35; zoom += ((opt.zoom || 1) - zoom) * Math.min(1, dt * 4);
    const D = dist * zoom; cam.position.set((Math.random() - 0.5) * q, 0.7 * D + (Math.random() - 0.5) * q, 0.714 * D); cam.lookAt(0, 0.7 + (zoom - 1) * 5, -0.5); R.render(scene, cam);
  }
  function photos() { // 装備・宝・仲間の小さな絵
    const S = 128, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60), out = {}; r.setSize(S, S); s.add(new THREE.HemisphereLight(0xfff6e6, 0x9a8090, 2.6)); const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(3, 6, 6); s.add(l);
    for (const n of new Set([...GEAR.flatMap(g => g.models), ...LOOT.map(l => l.m)])) { const o = prop(n), b = new THREE.Sphere(); if (/sword|axe|Axe|Blade|dagger|staff|Staff|wand/.test(n) && n !== 'sword_shield_gold') o.rotation.z = -0.7; s.add(o); new THREE.Box3().setFromObject(o).getBoundingSphere(b); c.zoom = 1.06 / b.radius; c.updateProjectionMatrix(); c.position.copy(b.center).add(V.set(4, 6, 14)); c.lookAt(b.center); r.render(s, c); s.remove(o); out[n] = r.domElement.toDataURL(); }
    for (const h of [...HEROES, { id: 'king', model: 'Skeleton_Warrior', size: 1.9 }]) { const P = makePerson({ ...h, size: 1, side: 0 }); scene.remove(P.g); P.hp.visible = false; s.add(P.g); P.mixer.clipAction(A.clips.Idle).play(); P.mixer.setTime(0.4); P.g.rotation.y = 0.25; const m = tall(h), y = m ? 1.85 : 1.6; c.zoom = m ? 0.8 : 1.05; c.updateProjectionMatrix(); c.position.set(1.5, y + 1, 8); c.lookAt(0, y, 0); r.render(s, c); s.remove(P.g); out[h.id] = r.domElement.toDataURL(); }
    r.dispose(); r.forceContextLoss(); return out;
  }
  // 道ばたの宝箱とたる
  const things = new Map(); function drawFinds(L) { for (const f of L) { let g = things.get(f); if (!g) { g = new THREE.Group(); g.add(prop(f.chest ? 'chest' : 'barrel_small'), prop('chest_gold')); g.position.z = -4.6; g.scale.setScalar(f.chest ? 0.75 : 0.9); scene.add(g); things.set(f, g); } g.position.x = f.x; g.children[0].visible = !f.open; g.children[1].visible = !!f.open && f.chest; } for (const [f, g] of things) if (!L.includes(f)) { scene.remove(g); things.delete(f); } }
  show.find = f => { spark(f.x, 0.8, -4.4, f.chest ? 0xffd25a : 0xc98a55, f.chest ? 20 : 10, 4); if (f.chest) ring(f.x, -4.4, 1.6, 0xffd25a); };
  // --- 荷車に落ちた品。拾うと、3Dのまま行き先(かばん・金貨・宝の数)へ飛ぶ
  const tray = new Map(), disc = new THREE.CircleGeometry(0.6, 24), modelOf = d => d.k === 'i' ? GEAR[d.i.t].models[d.i.r] : d.k === 't' ? LOOT[d.i].m : d.c > 12 ? 'coin_stack_medium' : d.c > 2 ? 'coin_stack_small' : 'coin';
  function lay1(d, from, wait = 0) {
    let best = null; for (let t = 0; t < 9; t++) { const z = 0.8 + Math.random() * 3.1, x = (Math.random() - 0.5) * (9.2 - z * 0.35); let near = 9; for (const o of tray.values()) near = Math.min(near, Math.hypot(o.x - x, o.z - z)); if (!best || near > best.near) best = { x, z, near }; }
    const m = modelOf(d), g = new THREE.Group(), o = prop(m); g.add(o); if (d.k === 'i') { o.scale.setScalar(1.05); if (/shield/i.test(m)) o.rotation.x = -0.5; else o.rotation.z = -0.9; if (d.i.r) { o.traverse(q => { if (q.isMesh) { q.material = q.material.clone(); q.material.emissive = new THREE.Color(RARE[d.i.r][1]); q.material.emissiveIntensity = 0.25; } }); } const c = new THREE.Mesh(disc, glow(RARE[d.i.r][1], 0.75)); c.rotation.x = -Math.PI / 2; c.position.y = 0.02; g.add(c); } else { const l = d.k === 't' ? LOOT[d.i] : null; o.scale.setScalar(l ? l.s : m === 'coin' ? 1.7 : 1); }
    const T = { g, o, m, ...best, ry: Math.random() * 6.28, from, t: from ? -wait * 0.06 : 1 }; g.visible = !from; scene.add(g); tray.set(d, T); return T;
  }
  function drawTray(L, dt, show) {
    for (const d of L) { let T = tray.get(d); if (T && T.m !== modelOf(d)) { scene.remove(T.g); tray.delete(d); const N = lay1(d); N.x = T.x; N.z = T.z; T = N; } T ||= lay1(d);
      if (T.t < 1) T.t = Math.min(1, T.t + dt * 1.9); const k = Math.max(0, T.t), y = 0.32, lift = d.k === 'i' ? 0.42 : 0; T.g.visible = show && T.t >= 0; if (k < 1) { T.g.position.set(T.from.x + (T.x - T.from.x) * k, y + (1 - k) * 0.8 + Math.sin(k * Math.PI) * 1.9, T.from.z + (T.z - T.from.z) * k); T.g.rotation.y = T.ry + (1 - k) * 9; } else { T.g.position.set(T.x, y, T.z); T.o.position.y = lift + (d.k === 'i' ? Math.sin(last * 3 + T.ry) * 0.06 : 0); T.g.rotation.y = d.k === 'i' ? Math.sin(last + T.ry) * 0.6 : T.ry; } }
    for (const [d, T] of tray) if (!L.includes(d)) { scene.remove(T.g); tray.delete(d); }
  }
  show.drop = ({ d, at, t, i }) => { if (at === d) lay1(d, { x: t.x, z: t.z }, i); if (d.k === 'i' && at === d && d.i.r > 1) { add(beamG, RARE[d.i.r][1], 1.6, (m, k) => { m.position.set(t.x, 3, t.z); m.material.opacity = 0.6 * (1 - k); }); shake = Math.max(shake, d.i.r > 2 ? 0.3 : 0); } };
  const touch = (px, py, r) => [...tray].filter(([, T]) => { if (T.t < 1) return false; const [x, y] = screen(T.x, 0.65, T.z); return Math.hypot(x - px, y - py) < r; }).map(e => e[0]);
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  function take(d, px, py, done) { // 台から取り上げて飛ばす。px,py は行き先の画面位置
    const T = tray.get(d); if (!T) return done?.(); tray.delete(d); const { x, z } = T; spark(x, 0.5, z, d.k === 'i' ? RARE[d.i.r][1] : 0xffd25a, 5, 2);
    const y = T.g.position.y, r0 = T.g.rotation.y, big = d.k === 'i' ? 1 : 0.8; let end = 0; T.g.children[1]?.removeFromParent();
    fx.push({ m: T.g, t: 0, T: d.k === 'i' ? 0.75 : 0.5, keep: 1, f: (m, k) => { const e = k * k * (3 - 2 * k); P1.set(px / W * 2 - 1, 1 - py / H * 2, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(dist * zoom * 0.5).add(cam.position); P0.set(x, y + Math.sin(Math.min(1, k * 2) * Math.PI / 2) * 0.9, z).lerp(P1, e); m.position.copy(P0); m.rotation.set(0, r0 + e * 11, e * 0.6); m.scale.setScalar(big * (1 + Math.sin(k * Math.PI) * 0.35) * (1 - e * 0.68)); if (k >= 1 && !end) { end = 1; done?.(); } } });
  }
  let seenB = null, seenS = 0;
  const lineup = list => list.map((u, i) => { const P = makePerson({ ...u, side: 0, size: 1 }); P.g.position.set((i % 6 - 2.5) * 1.75, 0, -3.6 + Math.floor(i / 6) * 3.1); P.hp.visible = false; P.mixer.clipAction(A.clips.Idle).play(); P.mixer.setTime(0.3); return P; }); // 見た目の確認用
  const view = { lineup, render, resize, setHoard, setPlace, show, photos, touch, take, screen, fmt: n => Math.round(n) }; return view;
}
