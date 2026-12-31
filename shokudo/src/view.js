// 見た目。sim の状態を毎フレーム読み取って描くだけで、店の動きは決めない。
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { clone } from '../vendor/SkeletonUtils.js';
import { ROOM, ITEMS, FOODS, shown } from './layout.js?v=4';

const FILES = ['props', 'moves', 'Knight', 'Mage', 'Rogue', 'Rogue_Hooded', 'Barbarian'];
const TEX = ['mage_teal', 'rogue_mustard', 'rogue_plum', 'barbarian_red', 'rogue_blue', 'barbarian_green'];
const HOLD = /upperarm|lowerarm|wrist|hand/;

export async function loadAssets(onProgress) {
  const L = new GLTFLoader(), A = { models: {}, tex: {}, props: {}, clips: {} };
  L.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'img' }; }); // blob: への fetch が禁じられた場所でも読めるようにする
  let done = 0; const tick = v => { onProgress(++done / (FILES.length + TEX.length)); return v; };
  await Promise.all([
    ...FILES.map(n => L.loadAsync(`assets/${n}.glb`).then(g => { A.models[n] = g; tick(); })),
    ...TEX.map(n => new THREE.TextureLoader().loadAsync(`assets/${n}.png`).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; A.tex[n] = t; tick(); })),
  ]);
  const matte = o => o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.roughness = 1; m.material.metalness = 0; } });
  for (const g of Object.values(A.models)) matte(g.scene);
  for (const c of [...A.models.props.scene.children]) A.props[c.name] = c;
  for (const c of A.models.moves.animations) {
    A.clips[c.name] = c;
    // 物を運ぶとき用に、腕の動きを抜いた版も作る
    const legs = c.clone(); legs.name += '+hold'; legs.tracks = legs.tracks.filter(t => !HOLD.test(t.name)); A.clips[legs.name] = legs;
  }
  const arms = A.clips.Spellcasting.clone(), at = 0.5; // 両手を前に出した姿勢を1コマだけ取り出す
  arms.tracks = arms.tracks.filter(t => HOLD.test(t.name) && t.name.endsWith('quaternion')).map(t => new t.constructor(t.name, [0], [...t.createInterpolant().evaluate(at)]));
  arms.name = 'hold'; arms.duration = 1; A.clips.hold = arms;
  return A;
}

export function createView(canvas, A) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0xb58f86, 2.1));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.3); sun.position.set(9, 18, 11); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 45 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: 0x8a3b1c, opacity: 0.28 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5; ground.receiveShadow = true; scene.add(ground);

  const prop = n => { const o = A.props[n]; if (!o) throw new Error('素材がない: ' + n); return o.clone(); };

  // --- 部屋と家具
  const placed = [];
  for (const i of [...ROOM, ...ITEMS]) {
    const o = new THREE.Group(); o.add(prop(i.n)); o.position.set(i.x, i.y, i.z); o.rotation.y = i.ry; o.scale.setScalar(i.s);
    o.visible = false; scene.add(o); placed.push({ i, o, t: 1, room: ROOM.includes(i) });
  }
  function setOwned(own, animate) {
    let k = 0;
    for (const p of placed) {
      const on = shown(p.i, own);
      if (on && !p.o.visible) p.t = animate && !p.room ? -0.12 * k++ : 1;
      p.o.visible = on;
    }
  }
  const pop = t => t <= 0 ? 0.001 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

  // --- 料理（受け渡し台と客席）
  const foodAt = new Map();
  function food(key, kind, x, y, z, s) {
    let f = foodAt.get(key); if (!f) foodAt.set(key, f = { kind: null, g: new THREE.Group() }), scene.add(f.g);
    if (f.kind !== kind) { f.g.clear(); if (kind) f.g.add(prop(kind === 'dirty' ? 'plate_dirty' : FOODS[kind])); f.kind = kind; }
    f.g.position.set(x, y, z); f.g.scale.setScalar(s);
  }

  // --- 人
  const people = new Map();
  function makePerson(a) {
    const root = clone(A.models[a.model].scene), g = new THREE.Group(); g.add(root); g.userData.agent = a;
    root.traverse(m => {
      if (!m.isMesh) return;
      if (/2H_Staff/.test(m.name) || (a.bare && /Hat|Helmet|Cape/.test(m.name))) m.visible = false;
      if (A.tex[a.tex]) { m.material = m.material.clone(); m.material.map = A.tex[a.tex]; }
      m.frustumCulled = false;
    });
    const mixer = new THREE.AnimationMixer(root), hand = root.getObjectByName('handslotr'), P = { g, root, mixer, acts: {}, now: null, props: {}, carry: null, carryKind: null };
    P.staff = root.getObjectByName('2H_Staff');
    for (const [k, n, s, rx] of [['pan', 'pan_B', 0.75, 0], ['knife', 'knife', 0.9, 0], ['mug', 'mug_full', 0.9, 0]]) {
      const h = new THREE.Group(), o = prop(n); o.scale.setScalar(s); o.rotation.x = rx; if (k === 'pan') { o.position.z = 0.5; o.rotation.y = Math.PI; } h.add(o); h.visible = false; hand.add(h); P.props[k] = h;
    }
    P.carry = new THREE.Group(); g.add(P.carry); scene.add(g); return P;
  }
  function act(P, name) { return P.acts[name] ||= P.mixer.clipAction(A.clips[name]); }
  function updatePerson(P, a, dt) {
    P.g.position.set(a.x, 0, a.z); P.g.rotation.y = a.ry;
    const holding = !!a.carry && a.anim !== 'PickUp', name = holding ? a.anim + '+hold' : a.anim;
    if (P.now !== name) {
      const n = act(P, name), o = P.now && act(P, P.now); n.reset().setEffectiveWeight(1).fadeIn(o ? 0.2 : 0).play(); o?.fadeOut(0.2); P.now = name;
      if (!o) P.mixer.setTime(Math.abs(a.id0 * 0.37) % 1);
    }
    act(P, name).setEffectiveTimeScale(a.speed);
    const h = act(P, 'hold'); if (holding !== !!P.hold) { P.hold = holding; holding ? h.reset().fadeIn(0.15).play() : h.fadeOut(0.15); }
    P.mixer.update(dt);
    if (P.staff) P.staff.visible = a.prop === 'staff';
    for (const k in P.props) P.props[k].visible = a.prop === k;
    if (P.carryKind !== a.carry) {
      P.carryKind = a.carry; P.carry.clear();
      if (a.carry) { const c = /^crate/.test(a.carry), o = prop(c ? a.carry : a.carry === 'dirty' ? 'plate_dirty' : FOODS[a.carry]); o.scale.setScalar(c ? 0.62 : 0.8); P.carry.add(o); P.carry.position.set(0, c ? 0.5 : 0.85, c ? 1.0 : 0.8); }
    }
    if (a.eating) P.root.rotation.x = Math.max(0, Math.sin(performance.now() / 260 + a.id0)) * 0.16; else P.root.rotation.x = 0;
  }

  // --- カメラ
  const view = { x: 0, z: 0.2, zoom: 1, follow: null }, look = new THREE.Vector3(0, 0.6, 0.2); let W = 1, H = 1, zoom = 1;
  function resize(top = 0, bottom = 0) {
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; view.top = top; view.bottom = bottom;
    R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(W, H, false);
  }
  function aim(dt) {
    if (view.follow) { const a = view.follow; view.x = a.x; view.z = a.z; }
    const k = 1 - Math.exp(-dt * 6); look.x += (view.x - look.x) * k; look.z += (view.z - look.z) * k; look.y += ((view.zoom > 1.3 ? 1 : 0.9) - look.y) * k; zoom += (view.zoom - zoom) * k;
    const free = H - view.top - view.bottom, half = Math.max(9.3, 8.6 * W / free) / zoom, vh = half * H / W; // 店全体が空いた場所に収まる大きさ
    cam.left = -half; cam.right = half; const off = (view.bottom - view.top) / 2 * (2 * half / W); cam.top = vh - off; cam.bottom = -vh - off;
    cam.position.set(look.x + 26, look.y + 20, look.z + 26); cam.lookAt(look); cam.updateProjectionMatrix(); view.px = 2 * half / W;
  }
  const ray = new THREE.Raycaster();
  function pick(px, py) {
    cam.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(px / W * 2 - 1, 1 - py / H * 2), cam); let best = null, bd = 0.85; const v = new THREE.Vector3();
    for (const P of people.values()) { v.copy(P.g.position).y += 1; const d = ray.ray.distanceToPoint(v); if (d < bd) { bd = d; best = P.g.userData.agent; } }
    return best;
  }
  function screen(a, y) { const v = new THREE.Vector3(a.x, y ?? (a.model === 'Mage' && !a.bare ? 3.1 : 2.6), a.z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
  function pan(dx, dy) { const s = view.px, c = Math.SQRT1_2, up = dy * s / 0.478; view.follow = null; view.x = THREE.MathUtils.clamp(view.x - dx * s * c - up * c, -6, 6); view.z = THREE.MathUtils.clamp(view.z + dx * s * c - up * c, -6, 6); }

  function render(sim, dt, size) {
    for (const p of placed) if (p.t < 1) { p.t += dt * 2.4; p.o.scale.setScalar(p.i.s * pop(p.t)); } else if (p.o.scale.x !== p.i.s) p.o.scale.setScalar(p.i.s);
    sim.pass.forEach((q, i) => food('p' + i, q.food, q.x, 1, q.z, 0.8 * size(q.food)));
    sim.seats.forEach((q, i) => food('s' + i, q.food, q.dish[0], 1, q.dish[1], q.food === 'dirty' ? 0.65 : (0.75 - q.eaten * 0.3) * size(q.food)));
    const seen = new Set();
    for (const a of sim.agents) { seen.add(a); let P = people.get(a); if (!P) people.set(a, P = makePerson(a)); updatePerson(P, a, dt); }
    for (const [a, P] of people) if (!seen.has(a)) { P.mixer.stopAllAction(); scene.remove(P.g); people.delete(a); }
    aim(dt); R.render(scene, cam);
  }

  // --- 名簿と品物リスト用の小さな絵
  function photos(cast, goods) {
    const S = 144, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(S, S);
    const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-0.95, 0.95, 0.95, -0.95, 0.1, 50), out = {}; s.add(new THREE.HemisphereLight(0xfff6e6, 0xb58f86, 2.4)); const l = new THREE.DirectionalLight(0xffffff, 2); l.position.set(3, 5, 6); s.add(l);
    for (const k of cast) { const P = makePerson({ ...k, id0: 0 }); scene.remove(P.g); s.add(P.g); act(P, 'Idle').play(); P.mixer.setTime(0.4); P.g.rotation.y = 0.1; const y = k.model === 'Mage' ? 1.85 : 1.6; c.zoom = k.model === 'Mage' ? 0.78 : 1; c.updateProjectionMatrix(); c.position.set(1.5, y + 1, 8); c.lookAt(0, y, 0); r.render(s, c); s.remove(P.g); out[k.id] = r.domElement.toDataURL(); }
    for (const [id, n] of goods) { const o = prop(n), b = new THREE.Sphere(); s.add(o); new THREE.Box3().setFromObject(o).getBoundingSphere(b); c.zoom = 1.02 / b.radius; c.updateProjectionMatrix(); c.position.copy(b.center).add(new THREE.Vector3(9, 8, 11)); c.lookAt(b.center); r.render(s, c); s.remove(o); out[id] = r.domElement.toDataURL(); }
    r.dispose(); r.forceContextLoss(); return out;
  }
  return { setOwned, render, resize, view, pick, pan, screen, photos };
}
