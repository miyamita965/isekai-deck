// 見た目。町・空・ほかの人・自分の手を描く。ゲームの進み方は決めない。
import * as THREE from '../../shokudo/vendor/three.module.js';
import { GLTFLoader } from '../../shokudo/vendor/GLTFLoader.js';
import { clone } from '../../shokudo/vendor/SkeletonUtils.js';
import { boxes, HALF, env, COUNT } from './world.js?v=2';

const DIR = '../shokudo/assets/';
// 選べるキャラ。色は一人称の手にも使う
export const CHARS = [
  { m: 'Rogue', t: 'rogue_blue', c: '#3f6fb5', n: 'アオ' }, { m: 'Rogue_Hooded', t: 'rogue_mustard', c: '#e0a02c', n: 'キイロ' }, { m: 'Mage', t: 'mage_teal', c: '#2f8f9d', n: 'ミドリ' }, { m: 'Barbarian', t: 'barbarian_red', c: '#cf4a3c', n: 'アカ' },
  { m: 'Rogue', t: 'rogue_plum', c: '#8d4a86', n: 'ムラサキ' }, { m: 'Knight', t: '', c: '#8d99ab', n: 'ギン' }, { m: 'Barbarian', t: 'barbarian_green', c: '#5c9048', n: 'モリ' }, { m: 'Mage', t: '', c: '#6b52a8', n: 'ヨル' },
];

// ステージごとの空と光。sky: [地平, 中, 上]
const THEMES = [
  { sky: ['#fdedc7', '#78c7ed', '#2175cc'], fog: '#bfe3f2', hemi: ['#d8efff', '#c99a78', 2.0], sun: ['#fff0cf', 2.6, -34, 58, 30], pave: '#ffffff', land: '#9dbf6a', hills: ['#7fae62', '#94bd6b', '#6d9f68'], roofs: ['#e0573e', '#2f8f9d', '#e98a2e', '#b9466a'], cloud: '#ffffff', stone: '#ffffff' },
  { sky: ['#ffd27a', '#f58a63', '#7a4f93'], fog: '#f2a57c', hemi: ['#ffd9c0', '#8a5a78', 1.7], sun: ['#ffb066', 3.1, -52, 30, 26], pave: '#ffe2c4', land: '#4f8fa8', hills: ['#8a5f86', '#a06b80', '#75527f'], roofs: ['#c94a4a', '#3f6f96', '#e98a2e', '#8a4a78'], cloud: '#ffd0a8', stone: '#ffeeda' },
  { sky: ['#f3f8ff', '#a9cdec', '#5f94cc'], fog: '#dcebf8', hemi: ['#eef6ff', '#a9b6d6', 2.2], sun: ['#fff6e4', 2.1, 30, 48, 34], pave: '#f7fbff', land: '#eef5fc', hills: ['#dfeaf6', '#cbdcee', '#eef5fc'], roofs: ['#f4f9ff', '#e4eefa', '#f4f9ff', '#d8e6f5'], cloud: '#ffffff', stone: '#eaf1fa', snow: 1 },
  { sky: ['#6a7fc0', '#2f3f86', '#10153f'], fog: '#4a5b9e', hemi: ['#a9baff', '#4f4a86', 2.3], sun: ['#cfdcff', 2.2, 26, 56, -32], pave: '#a9b4dc', land: '#3d5a78', hills: ['#33457f', '#3d5290', '#2b3a70'], roofs: ['#5a4a92', '#3a6a92', '#6a5298', '#44589a'], cloud: '#8796d0', stone: '#c6cdf0', night: 1 },
];

function tex(w, h, draw, metersX, metersY) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { x: metersX, y: metersY }; return t;
}
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function speckle(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '80,50,40'},${a})`; g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 14, 2 + Math.random() * 5); } }
function textures() {
  return {
    // 1階ぶん(3m)の壁。色は頂点の色と掛け合わせる
    house: tex(512, 512, (g, w, h) => {
      rect(g, '#fff', 0, 0, w, h); speckle(g, w, h, 90, 0.07);
      const beam = '#8a5a3c', dark = '#6d432c'; rect(g, beam, 0, 0, w, 34); rect(g, dark, 0, 34, w, 6); rect(g, beam, 0, 0, 30, h); rect(g, dark, 30, 40, 5, h);
      g.strokeStyle = beam; g.lineWidth = 24; g.beginPath(); g.moveTo(34, h); g.lineTo(140, 40); g.stroke();
      rect(g, dark, 226, 120, 188, 236); rect(g, beam, 218, 112, 188, 236); rect(g, '#4b86a8', 238, 132, 148, 196);
      g.fillStyle = '#8fc6d8'; g.beginPath(); g.moveTo(238, 132); g.lineTo(350, 132); g.lineTo(238, 280); g.fill(); rect(g, beam, 304, 132, 14, 196); rect(g, beam, 238, 222, 148, 12);
      rect(g, dark, 206, 352, 214, 10); rect(g, '#b9774a', 206, 330, 214, 24); for (let i = 0; i < 7; i++) { g.fillStyle = ['#e0573e', '#ffd35c', '#f58ba0'][i % 3]; g.beginPath(); g.arc(224 + i * 29, 326 - i % 2 * 8, 15, 0, 7); g.fill(); }
    }, 3.4, 3),
    roof: tex(256, 256, (g, w, h) => { rect(g, '#fff', 0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { const X = x * 64 + y % 2 * 32, Y = y * 64; g.fillStyle = `rgba(60,20,40,${0.05 + ((x * 7 + y * 5) & 3) * 0.035})`; g.fillRect(X, Y, 64, 64); rect(g, 'rgba(50,15,40,.28)', X, Y + 56, 64, 8); rect(g, 'rgba(50,15,40,.2)', X, Y, 4, 64); rect(g, 'rgba(255,255,255,.35)', X + 4, Y, 60, 5); } }, 2.4, 2.4),
    stone: tex(256, 256, (g, w, h) => { rect(g, '#a99f97', 0, 0, w, h); const c = ['#d6cbbd', '#c9bfb3', '#ded4c5', '#cfc3b8']; for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { rect(g, c[(x * 3 + y * 5 + 8) % 4], x * 96 + y % 2 * 48 + 4, y * 64 + 4, 88, 56); rect(g, 'rgba(255,255,255,.35)', x * 96 + y % 2 * 48 + 4, y * 64 + 4, 88, 6); } speckle(g, w, h, 60, 0.08); }, 2, 2),
    wood: tex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { rect(g, ['#c98d57', '#be814c', '#d29963', '#c4884f'][i], 0, i * 64, w, 64); rect(g, '#7d4c2c', 0, i * 64 + 60, w, 4); rect(g, 'rgba(255,240,200,.35)', 0, i * 64, w, 4); for (let k = 0; k < 4; k++) rect(g, 'rgba(90,50,25,.22)', Math.random() * 180, i * 64 + 12 + k * 11, 80, 2); } }, 1.6, 1.6),
    crate: tex(256, 256, (g, w, h) => { rect(g, '#d8a467', 0, 0, w, h); for (let i = 1; i < 5; i++) rect(g, '#a06c3d', i * 51, 0, 4, h); g.strokeStyle = '#a5683a'; g.lineWidth = 34; g.beginPath(); g.moveTo(0, h); g.lineTo(w, 0); g.stroke(); g.lineWidth = 60; g.strokeStyle = '#a5683a'; g.strokeRect(0, 0, w, h); g.lineWidth = 48; g.strokeStyle = '#bd7d47'; g.strokeRect(0, 0, w, h); }, 0, 0),
    pad: tex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) rect(g, i % 2 ? '#fff4d8' : '#ff7a1f', i * 32, 0, 32, h); g.lineWidth = 26; g.strokeStyle = '#8a4a2c'; g.strokeRect(0, 0, w, h); }, 0, 0),
    pave: tex(512, 512, (g, w, h) => { rect(g, '#b39c86', 0, 0, w, h); const c = ['#dcc7a8', '#d3bc9d', '#e3d0b2', '#cdb596']; for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) rect(g, c[(x * 5 + y * 3 + 8) % 4], x * 102 + y % 2 * 51 + 3, y * 64 + 3, 96, 58); speckle(g, w, h, 120, 0.07); }, 5, 5),
  };
}

// 箱をまとめて1つの形にする。面ごとにメートル単位で模様を貼る
function batch(list, T, colorOf) {
  const P = [], Nn = [], U = [], Cc = [], I = [], c = new THREE.Color();
  for (const b of list) {
    const { x0, y0, z0, x1, y1, z1 } = b, k = T.userData, F = [
      [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], z1 - z0, y1 - y0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], z1 - z0, y1 - y0],
      [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], x1 - x0, z1 - z0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], x1 - x0, z1 - z0],
      [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], x1 - x0, y1 - y0], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], x1 - x0, y1 - y0]];
    F.forEach((f, fi) => {
      const col = colorOf(b, fi); if (!col) return; c.set(col); const o = P.length / 3, u = k.x ? (b.k === 'house' ? Math.max(1, Math.round(f[5] / k.x)) : f[5] / k.x) : 1, v = k.y ? f[6] / k.y : 1;
      for (let i = 0; i < 4; i++) { P.push(...f[i]); Nn.push(...f[4]); Cc.push(c.r, c.g, c.b); } U.push(0, 0, u, 0, u, v, 0, v); I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: T, vertexColors: true })); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}

export async function loadAssets(onProgress) {
  const L = new GLTFLoader(), A = { m: {}, t: {}, clips: {} }, M = [...new Set(CHARS.map(c => c.m))], X = [...new Set(CHARS.map(c => c.t).filter(Boolean))]; let n = 0; const all = M.length + X.length + 1, tick = () => onProgress(++n / all);
  L.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'img' }; });
  await Promise.all([
    ...M.map(k => L.loadAsync(DIR + k + '.glb').then(g => { A.m[k] = g.scene; g.scene.traverse(o => { if (o.isMesh) { o.material.roughness = 1; o.material.metalness = 0; } }); tick(); })),
    ...X.map(k => new THREE.TextureLoader().loadAsync(DIR + k + '.png').then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; A.t[k] = t; tick(); })),
    L.loadAsync(DIR + 'moves.glb').then(g => { for (const c of g.animations) A.clips[c.name] = c; tick(); }),
  ]);
  return A;
}

export function createView(canvas, A) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(80, 1, 0.05, 400); cam.rotation.order = 'YXZ'; scene.add(cam);
  scene.fog = new THREE.Fog('#bfe3f2', 60, 230); const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); scene.add(hemi); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 5, far: 140 }); sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; scene.add(sun);
  const T = textures(); T.pave.repeat.set(13, 13); let world = null;
  function setStage(st) {
  const H = THEMES[st % COUNT], of = k => boxes.filter(b => k.includes(b.k)), town = new THREE.Group(); if (world) { scene.remove(world); world.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map && !Object.values(T).includes(o.material.map)) o.material.map.dispose(); o.material.dispose(); o.isInstancedMesh && o.dispose(); } }); } world = town; scene.add(town);
  scene.fog.color.set(H.fog); hemi.color.set(H.hemi[0]); hemi.groundColor.set(H.hemi[1]); hemi.intensity = H.hemi[2]; sun.color.set(H.sun[0]); sun.intensity = H.sun[1]; sun.position.set(...H.sun.slice(2));
  const houses = of(['house']), towers = of(['tower']);
  town.add(batch(houses, T.house, (b, f) => f === 2 || f === 3 ? '' : b.tint), batch(houses, T.roof, (b, f) => f === 2 ? b.roof : ''));
  town.add(batch(of(['stone', 'wall', 'tower']), T.stone, b => b.tint || (b.k === 'wall' && !H.night && !H.snow ? '#e9dccb' : H.stone)), batch(of(['wood']), T.wood, b => b.tint || '#fff'), batch(of(['crate']), T.crate, b => b.tint || '#fff'), batch(of(['pad']), T.pad, () => '#fff'));
  // 屋根のふち。踏み切る場所がひと目でわかる明るい線
  const trim = []; for (const b of [...houses, ...towers]) for (const [x0, z0, x1, z1] of [[b.x0, b.z0, b.x1, b.z0 + 0.22], [b.x0, b.z1 - 0.22, b.x1, b.z1], [b.x0, b.z0, b.x0 + 0.22, b.z1], [b.x1 - 0.22, b.z0, b.x1, b.z1]]) trim.push({ k: 'trim', x0: x0 - 0.05, x1: x1 + 0.05, z0: z0 - 0.05, z1: z1 + 0.05, y0: b.y1 - 0.22, y1: b.y1 + 0.03 });
  town.add(batch(trim, T.wood, () => '#fff6e4'));
  for (const b of of(['sign'])) town.add(batch([b], tex(512, 256, (g, w, h) => {
    rect(g, b.tint, 0, 0, w, h); rect(g, 'rgba(70,20,20,.18)', 0, h - 50, w, 50); g.fillStyle = '#fff8e6';
    for (let i = 0; i < 3; i++) { const x = 100 + i * 112; g.beginPath(); g.moveTo(x, 60); g.lineTo(x + 40, 60); g.lineTo(x + 100, 128); g.lineTo(x + 40, 196); g.lineTo(x, 196); g.lineTo(x + 60, 128); g.fill(); }
    g.lineWidth = 22; g.strokeStyle = '#7d4c2c'; g.strokeRect(0, 0, w, h);
  }, 0, 0), () => '#fff'));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: H.land })); ground.position.y = -0.05; town.add(ground);
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: H.snow ? null : T.pave, color: H.pave })); pave.receiveShadow = true; town.add(pave);
  for (const [L, y, o] of [[env.slow, 0.32, { color: '#2f8fae', transparent: true, opacity: 0.82 }], [env.ice, 0.03, { color: '#a5dcf5', emissive: '#20506e', transparent: true, opacity: 0.85 }]]) for (const r of L) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r[2] - r[0], r[3] - r[1]).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial(o)); m.position.set((r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2); m.receiveShadow = true; town.add(m); }
  scenery(town, T, H);
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; // 町は動かないので、影は1回だけ描く
  }
  setStage(0);

  // --- 自分の手
  const hands = new THREE.Group(); cam.add(hands); hands.scale.setScalar(0.4); // 目の近くに小さく置き、壁にめりこませない
  const sleeve = new THREE.MeshLambertMaterial(), skin = new THREE.MeshLambertMaterial({ color: '#f0b58c' }), cuff = new THREE.MeshLambertMaterial({ color: '#fff3dc' });
  const arm = s => { const g = new THREE.Group(), add = (geo, m, z, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(0, y, z); g.add(o); return o; }; add(new THREE.CapsuleGeometry(0.075, 0.42, 4, 12).rotateX(Math.PI / 2), sleeve, 0.2); add(new THREE.CylinderGeometry(0.088, 0.088, 0.07, 14).rotateX(Math.PI / 2), cuff, -0.06); const h = add(new THREE.SphereGeometry(0.085, 14, 10), skin, -0.16); h.scale.set(0.9, 0.72, 1.15); for (let i = 0; i < 3; i++) { const f = add(new THREE.CapsuleGeometry(0.026, 0.07, 3, 8).rotateX(Math.PI / 2), skin, -0.27, 0.005); f.position.x = (i - 1) * 0.05; } const th = add(new THREE.CapsuleGeometry(0.026, 0.05, 3, 8), skin, -0.17, 0.05); th.position.x = -s * 0.075; th.rotation.z = s * 0.7; g.scale.setScalar(0.78); hands.add(g); return g; };
  const AL = arm(-1), AR = arm(1), HP = { l: [0, 0, 0, 0], r: [0, 0, 0, 0] };

  // --- ほかの人
  const blobGeo = new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: '#2b1a30', transparent: true, opacity: 0.35, depthWrite: false });
  const hornGeo = new THREE.ConeGeometry(0.13, 0.5, 10), hornMat = new THREE.MeshLambertMaterial({ color: '#ffd23e', emissive: '#7a4a00' }), iceGeo = new THREE.BoxGeometry(1.15, 1.95, 1.15), iceMat = new THREE.MeshLambertMaterial({ color: '#a9e8ff', emissive: '#3a90b8', transparent: true, opacity: 0.55 });
  function person(look, name) {
    const C = CHARS[look] || CHARS[0], g = new THREE.Group(), tilt = new THREE.Group(), root = clone(A.m[C.m]); tilt.add(root); g.add(tilt); const mats = [];
    root.traverse(o => { if (!o.isMesh) return; if (!/_(Arm|Leg|Body|Head|Cape|Hat|Helmet)/.test(o.name)) { o.visible = false; return; } o.material = o.material.clone(); if (C.t) o.material.map = A.t[C.t]; mats.push(o.material); o.frustumCulled = false; });
    const size = new THREE.Box3().setFromObject(A.m[C.m].getObjectByName('Rig') || A.m[C.m]); root.scale.setScalar(1.75 / Math.max(1.8, Math.min(2.6, size.max.y - size.min.y)));
    const head = root.getObjectByName('head'), horns = new THREE.Group(); for (const s of [-1, 1]) { const h = new THREE.Mesh(hornGeo, hornMat); h.position.set(s * 0.34, 1.05, 0.1); h.rotation.z = -s * 0.35; horns.add(h); } head.add(horns);
    const ice = new THREE.Mesh(iceGeo, iceMat); ice.position.y = 0.95; g.add(ice); const blob = new THREE.Mesh(blobGeo, blobMat); scene.add(blob);
    const mixer = new THREE.AnimationMixer(root), P = { g, tilt, mats, horns, ice, blob, mixer, acts: {}, now: '', look, label: null, name: '' }; scene.add(g); return P;
  }
  function label(P, text, color) {
    const k = text + color; if (P.name === k) return; P.name = k; if (P.label) { P.label.material.map.dispose(); P.label.material.dispose(); P.g.remove(P.label); }
    const c = document.createElement('canvas'), x = c.getContext('2d'), f = '900 44px "M PLUS Rounded 1c",sans-serif'; x.font = f; c.width = Math.ceil(x.measureText(text).width) + 40; c.height = 68; x.font = f; x.fillStyle = color; x.beginPath(); x.roundRect(0, 0, c.width, 60, 30); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 20, 32);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; P.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, sizeAttenuation: false, fog: false })); P.label.scale.set(c.width / 68 * 0.055, 0.055, 1); P.label.position.y = 2.25; P.g.add(P.label);
  }
  const people = new Map(), CLIP = ['Idle', 'Running_A', 'Running_A', 'Sit_Chair_Idle', 'Cheer', 'Running_A'];
  // list: [{id,x,y,z,a,pose,name,look,role,floor,fx,heat,veil}]  fx: 特技の印  veil: すがたを消して見えない、through: 壁ごしに名前が見える相手か
  function setPeople(list, dt, through) {
    const seen = new Set();
    for (const p of list) {
      seen.add(p.id); let P = people.get(p.id); if (P && P.look !== p.look) { drop(p.id); P = null; } if (!P) people.set(p.id, P = person(p.look, p.name));
      P.g.position.set(p.x, p.y, p.z); P.g.rotation.y = p.a + Math.PI; const name = p.role === 'i' ? 'Idle' : CLIP[p.pose] || 'Idle';
      if (P.now !== name) { const n = P.acts[name] ||= P.mixer.clipAction(A.clips[name]), o = P.acts[P.now]; n.reset().fadeIn(o ? 0.14 : 0).play(); o?.fadeOut(0.14); P.now = name; }
      P.acts[P.now].setEffectiveTimeScale(p.role === 'i' ? 0 : p.pose === 2 ? 0.35 : p.pose === 1 ? 1.5 : 1.2); P.mixer.update(dt);
      const s = p.pose === 3; P.tilt.rotation.x += ((s ? -0.6 : p.pose === 2 ? 0.12 : 0) - P.tilt.rotation.x) * Math.min(1, dt * 14);
      P.horns.visible = p.role === 'o'; P.ice.visible = p.role === 'i'; for (const m of P.mats) { const h = p.role === 'o' ? p.heat : 0; m.emissive?.setRGB(p.role === 'o' ? 0.13 + h * 0.6 : p.fx & 2 ? 0.25 : 0, p.fx & 2 ? 0.3 : h * 0.08, p.fx & 2 ? 0.45 : p.fx & 4 ? 0.3 : 0); const g = !!(p.fx & 1); if (m.transparent !== g) { m.transparent = g; m.opacity = g ? 0.25 : 1; m.needsUpdate = true; } }
      P.g.visible = P.blob.visible = !p.veil; if (p.fx & 16 && !p.veil) burst(p.x, p.y + 0.7, p.z, p.role === 'o' ? '#ff6a3a' : '#ffffff', 1, 1); if (p.fx & 4) burst(p.x, p.y + 1.9, p.z, '#8fa8ff', Math.random() < 0.1 ? 1 : 0, 0.8);
      label(P, p.name, p.role === 'o' ? '#d8301c' : p.role === 'i' ? '#2b86b8' : '#1f3a5f'); P.label.material.depthTest = !through(p); P.label.renderOrder = 5;
      P.blob.position.set(p.x, p.floor + 0.04, p.z); P.blob.scale.setScalar(Math.max(0.4, 1 - (p.y - p.floor) * 0.12));
    }
    for (const id of people.keys()) if (!seen.has(id)) drop(id);
  }
  function drop(id) { const P = people.get(id); people.delete(id); scene.remove(P.g, P.blob); P.mixer.stopAllAction(); for (const m of P.mats) m.dispose(); if (P.label) { P.label.material.map.dispose(); P.label.material.dispose(); } P.g.traverse(o => o.skeleton?.dispose()); }

  // --- 粒（着地のほこり、タッチの火花）
  const MAXP = 90, pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), MAXP), dots = [], M4 = new THREE.Matrix4(), col = new THREE.Color(); pm.frustumCulled = false; pm.count = 0; scene.add(pm); for (let i = 0; i < MAXP; i++) pm.setColorAt(i, col.set('#fff'));
  function burst(x, y, z, color, n = 10, v = 3, s = 0.09) { for (let i = 0; i < n && dots.length < MAXP; i++) { const a = Math.random() * 6.3; dots.push({ x, y, z, vx: Math.cos(a) * v * Math.random(), vy: v * (0.3 + Math.random() * 0.8), vz: Math.sin(a) * v * Math.random(), t: 0, d: 0.35 + Math.random() * 0.35, s: s * (0.6 + Math.random()), c: color }); } }
  function drawDots(dt) { let n = 0; for (let i = dots.length; i--;) { const d = dots[i]; d.t += dt; if (d.t > d.d) { dots.splice(i, 1); continue; } d.vy -= 9 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const s = d.s * (1 - d.t / d.d); M4.makeScale(s, s, s).setPosition(d.x, d.y, d.z); pm.setMatrixAt(n, M4); pm.setColorAt(n++, col.set(d.c)); } pm.count = n; pm.instanceMatrix.needsUpdate = pm.instanceColor.needsUpdate = true; }

  // --- カメラ
  const V = { roll: 0, eye: 1.5, dip: 0, bob: 0, fov: 80, grab: 0 }; let W = 0, H = 0, ratio = Math.min(devicePixelRatio || 1, 2), slow = 0;
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (w === W && h === H) return; W = w; H = h; R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / Math.max(1, h); }
  const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  function first(p, look, dt, me) { // p: 体（補間済みの位置）
    const sp = Math.hypot(p.vx, p.vz), rush = p.dash || p.hook ? 14 : 0, side = p.wall ? Math.sign(p.wall.x * Math.cos(look.yaw) - p.wall.z * Math.sin(look.yaw)) || 1 : 0; // 壁は side の反対側
    V.roll = ease(V.roll, -side * 0.2 + (p.slide > 0 ? 0.05 : 0), 9, dt); V.eye = ease(V.eye, p.h < 1 ? 0.72 : 1.5, 15, dt); V.dip = ease(V.dip, 0, 9, dt); if (p.ground && sp > 1 && p.slide <= 0 || p.wall) V.bob += dt * (7 + sp * 0.7);
    const amp = p.ground && p.slide <= 0 ? Math.min(1, sp / 8) : 0, bx = Math.sin(V.bob) * 0.03 * amp, by = -Math.abs(Math.cos(V.bob)) * 0.055 * amp;
    cam.position.set(p.x + Math.cos(look.yaw) * bx, p.y + V.eye + by - V.dip, p.z - Math.sin(look.yaw) * bx); cam.rotation.set(look.pitch - V.dip * 0.25 - (p.climb ? 0.12 : 0), look.yaw, V.roll);
    const base = cam.aspect < 1 ? 92 : 78; V.fov = ease(V.fov, base + Math.min(20, Math.max(0, sp - 6) * 2.2 + rush), 6, dt); cam.fov = V.fov; cam.updateProjectionMatrix();
    sleeve.color.set(me.role === 'o' ? '#d8301c' : CHARS[me.look].c); V.grab = Math.max(0, V.grab - dt * 3); hands.visible = true;
    const s = Math.sin(V.bob) * amp, air = !p.ground && !p.wall && !p.climb; // [x, y, z, 上向き]
    const set = (o, h, t) => { for (let i = 0; i < 4; i++) h[i] = ease(h[i], t[i], 16, dt); o.position.set(h[0], h[1], h[2]); o.rotation.x = h[3]; };
    const w = Math.min(0.42, 0.24 + cam.aspect * 0.09), L = p.climb ? [-w * 0.8, 0.02 - p.climb.t * 0.5, -0.5, 1.1] : p.wall && side > 0 ? [-w * 1.5, 0.1, -0.5, 0.7] : air ? [-w * 1.15, -0.27, -0.5, 0.6] : [-w, -0.4 - s * 0.05, -0.46 + s * 0.2, 0.35 - s * 0.25];
    const Rr = V.grab > 0 ? [0.05, -0.1, -0.8, 0.15] : p.climb ? [w * 0.8, 0.02 - p.climb.t * 0.5, -0.5, 1.1] : p.wall && side < 0 ? [w * 1.5, 0.1, -0.5, 0.7] : air ? [w * 1.15, -0.27, -0.5, 0.6] : [w, -0.4 + s * 0.05, -0.46 - s * 0.2, 0.35 + s * 0.25];
    set(AL, HP.l, L); set(AR, HP.r, Rr); AL.rotation.y = -0.22; AR.rotation.y = 0.22;
  }
  function orbit(t) { hands.visible = false; const a = t * 0.045 + 0.75, tall = cam.aspect < 1; cam.position.set(Math.sin(a) * 41, 23, Math.cos(a) * 41); cam.up.set(0, 1, 0); cam.lookAt(0, tall ? 9 : 5, 0); cam.fov = tall ? 72 : 52; cam.updateProjectionMatrix(); }
  function render(dt) {
    resize(); drawDots(dt); R.render(scene, cam);
    slow = dt > 0.026 && dt < 0.2 ? slow + 1 : Math.max(0, slow - 1); if (slow > 70 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); slow = 0; W = 0; } // 重いときは解像度を下げる
  }
  return { first, orbit, render, setPeople, burst, setStage, land(v) { V.dip = Math.min(0.5, v * 0.022); }, grab() { V.grab = 1; }, cam };
}

// 城壁の外: 空、雲、丘、とんがり屋根の家、お城
function scenery(scene, T, H) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color(H.sky[0]).convertLinearToSRGB() }, b: { value: new THREE.Color(H.sky[1]).convertLinearToSRGB() }, c: { value: new THREE.Color(H.sky[2]).convertLinearToSRGB() }, s: { value: new THREE.Vector3(...H.sun.slice(2)).normalize() }, n: { value: H.night ? 1 : 0 } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b,c,s;uniform float n;void main(){vec3 d=normalize(p);float h=clamp(d.y,0.,1.);vec3 k=mix(a,b,smoothstep(0.,.24,h));k=mix(k,c,smoothstep(.15,.85,h));float q=max(0.,dot(d,s));k+=mix(vec3(1.,.85,.55),vec3(.8,.85,1.),n)*(smoothstep(.9965,.9975,q)*.9+pow(q,14.)*.2);vec3 g=floor(d*70.);float r=fract(sin(dot(g,vec3(12.99,78.23,37.72)))*43758.5);k+=n*step(.988,r)*smoothstep(.42,.1,length(fract(d*70.)-.5))*vec3(.95,.95,.8);gl_FragColor=vec4(k,1.);}' })); sky.renderOrder = -1; scene.add(sky);
  const inst = (geo, mat, L) => { const m = new THREE.InstancedMesh(geo, mat, L.length), o = new THREE.Object3D(), c = new THREE.Color(); L.forEach((l, i) => { o.position.set(l[0], l[1], l[2]); o.scale.set(l[3], l[4], l[5]); o.rotation.y = l[6] || 0; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(l[7])); }); m.frustumCulled = false; scene.add(m); };
  let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647, lam = o => new THREE.MeshLambertMaterial(o), clouds = [], hills = [], wall = [], roof = [], stone = [], spire = [];
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.3 + rnd() * 0.3, d = 150 + rnd() * 60, y = 48 + rnd() * 45, s = 7 + rnd() * 7; for (let k = 0; k < 5; k++) clouds.push([Math.cos(a) * d + (k - 2) * s * 0.9 * Math.sin(a), y + (k % 2) * s * 0.35, Math.sin(a) * d - (k - 2) * s * 0.9 * Math.cos(a), s * (1.2 - Math.abs(k - 2) * 0.25), s * 0.6, s, 0, H.cloud]); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.3, d = 135 + rnd() * 50, s = 26 + rnd() * 26; hills.push([Math.cos(a) * d, -6, Math.sin(a) * d, s, 14 + rnd() * 20, s, 0, H.hills[i % 3]]); }
  for (let i = 0; i < 90; i++) { const a = i * 2.4, d = 46 + rnd() * 48, x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d * 1.05; if (Math.max(Math.abs(x), Math.abs(z)) < 41 || Math.hypot(x - 70, z + 74) < 26) continue; const w = 6 + rnd() * 5, h = 9 + rnd() * 9, r = Math.floor(rnd() * 4) * 0.4; wall.push([x, h / 2, z, w, h, w, r, ['#fff3dc', '#ffd9b8', '#f7e2a4', '#ffd2c9'][i % 4]]); roof.push([x, h + w * 0.42, z, w * 0.85, w * 0.85, w * 0.85, r + Math.PI / 4, H.roofs[i % 4]]); }
  for (const [x, z, r, h] of [[70, -74, 9, 52], [56, -80, 6, 38], [84, -66, 6, 40], [60, -64, 5, 32], [78, -88, 5, 34]]) { stone.push([x, h / 2, z, r, h, r, 0, '#f2e6d6']); stone.push([x, h, z, r * 1.18, 3, r * 1.18, 0, '#e2d2bf']); spire.push([x, h + r * 1.4 + 1.5, z, r * 1.25, r * 2.8, r * 1.25, 0, '#3f6fb5']); }
  inst(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshBasicMaterial({ fog: false }), clouds); inst(new THREE.SphereGeometry(1, 16, 10), lam(), hills);
  const f = T.house.clone(); f.repeat.set(2, 3); f.needsUpdate = true; inst(new THREE.BoxGeometry(1, 1, 1), lam({ map: f }), wall); inst(new THREE.ConeGeometry(1, 1, 4), lam(), roof); inst(new THREE.CylinderGeometry(1, 1, 1, 14), lam(), stone); inst(new THREE.ConeGeometry(1, 1, 14), lam(), spire);
  // 木（雪のとりで）と、光るかがり火（夜）
  const leaf = [], glow = []; for (const b of boxes) if (b.k === 'tree') { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; for (let i = 0; i < 3; i++) { leaf.push([x, 2.2 + i * 1.3, z, 1.7 - i * 0.42, 1.9, 1.7 - i * 0.42, i, '#3f7f6a']); leaf.push([x, 2.62 + i * 1.3, z, 1.2 - i * 0.3, 1.15, 1.2 - i * 0.3, i, '#f4f9ff']); } }
  if (H.night) for (const b of boxes) if (b.k === 'tower') glow.push([(b.x0 + b.x1) / 2, b.y1 + 0.35, (b.z0 + b.z1) / 2, 0.28, 0.4, 0.28, 0, '#ffd77a']);
  if (leaf.length) inst(new THREE.ConeGeometry(1, 1, 9), lam(), leaf); if (glow.length) inst(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial(), glow);
  const trunks = boxes.filter(b => b.k === 'tree').map(b => [(b.x0 + b.x1) / 2, 0.8, (b.z0 + b.z1) / 2, 0.35, 1.6, 0.35, 0, '#7d4c2c']); if (trunks.length) inst(new THREE.CylinderGeometry(1, 1, 1, 8), lam(), trunks);
  const bat = []; for (const s of [-1, 1]) for (let i = -10; i <= 10; i++) { bat.push([i * 3.2, 15.6, s * (HALF + 0.6), 1.7, 1.2, 0.9, 0, '#e2d2bf']); bat.push([s * (HALF + 0.6), 15.6, i * 3.2, 0.9, 1.2, 1.7, 0, '#e2d2bf']); } inst(new THREE.BoxGeometry(1, 1, 1), lam(), bat);
}
