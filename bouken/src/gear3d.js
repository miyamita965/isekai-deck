// 装備の姿。もとの3Dモデルを段ごとの色に染め、宝石・とげ・輪・翼・結晶を足して、60種すべてを違う形にする。
import * as THREE from '../vendor/three.module.js';
import { GEAR, RARE } from './data.js?v=10';
// [暗い色, 明るい色, 染める強さ, 光る強さ]
const DYE = [[0x2e1f16, 0xa88468, .62, 0], [0, 0, 0, 0], [0x0e2a4a, 0xa8e2ff, .7, .05], [0x2a1046, 0xe3adff, .75, .08], [0x5a2400, 0xffe58a, .8, .1], [0x2a0008, 0xff6038, .9, .14], [0x04261f, 0x6ff0c4, .87, .1], [0x07062e, 0x8fa4ff, .92, .14], [0xa07a2c, 0xffffff, .85, .1], [0x2a1050, 0xffffff, .95, .12]];
const SIZE = [.95, 1, 1, 1.02, 1.05, 1.12, 1.15, 1.2, 1.24, 1.3], SMALL = { 'dagger:2': .62, 'dagger:4': .68, 'dagger:5': .7, 'dagger:8': .72, 'staff:7': 1.35, 'staff:1': .85 };
export function createGear(prop, glowTex) {
  const cache = {}, time = { value: 0 }, dyed = new Map();
  function dye(mat, r) { // 模様の明暗を残したまま、段の色へ染める
    if (!DYE[r][2]) return mat; const key = mat.uuid + r; if (dyed.has(key)) return dyed.get(key); const m = mat.clone(), [a, b, k, g] = DYE[r];
    m.emissive = new THREE.Color(b); m.emissiveIntensity = g; m.onBeforeCompile = s => { Object.assign(s.uniforms, { uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uK: { value: k }, uT: time, uR: { value: r === 9 ? 1 : 0 } });
      s.fragmentShader = 'uniform vec3 uA,uB;uniform float uK,uT,uR;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float lum = dot(diffuseColor.rgb, vec3(.3,.59,.11)); vec3 ramp = mix(uA, uB, smoothstep(.02,.72,lum));
        ramp = mix(ramp, (.12+lum*1.5) * (.55+.5*cos(6.283*(vec3(0.,.33,.67)+uT*.3+vViewPosition.y*.45+vViewPosition.x*.2))), uR); diffuseColor.rgb = mix(diffuseColor.rgb, ramp, uK);`); };
    m.customProgramCacheKey = () => 'dye'; dyed.set(key, m); return m;
  }
  const gemG = new THREE.OctahedronGeometry(1), coneG = new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0), ringG = new THREE.TorusGeometry(1, .09, 6, 26), planeG = new THREE.PlaneGeometry(1, 1), mats = {};
  const mat = (r, kind) => mats[kind + r] ||= kind === 'glow' ? new THREE.MeshBasicMaterial({ map: glowTex, color: RARE[r][1], transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }) : dye(new THREE.MeshStandardMaterial({ color: kind === 'gem' ? RARE[r][1] : 0xd8d8d8, roughness: .35, metalness: 0, flatShading: true, emissive: RARE[r][1], emissiveIntensity: kind === 'gem' ? .75 : .15 }), kind === 'gem' ? 1 : r);
  const mesh = (p, g, m, x, y, z, sx, sy = sx, sz = sx, rz = 0, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, 0, rz); o.castShadow = m.blending !== THREE.AdditiveBlending; p.add(o); return o; };
  function make(t, r) {
    const G = new THREE.Group(), id = GEAR[t].id, body = prop(GEAR[t].base[r]), box = new THREE.Box3().setFromObject(body), k = SMALL[id + ':' + r] || 1; body.traverse(m => { if (m.isMesh) { m.material = dye(m.material, r); m.castShadow = true; } }); G.add(body);
    const top = box.max.y, bow = t === 2, sh = t === 5, front = new THREE.Group(); G.add(front); // front: 前がわの飾り。弩は前(z)、ほかは上(y)へのびる
    if (bow) front.rotation.x = Math.PI / 2; const L = bow ? box.max.z : top, wide = Math.min(.6, box.max.x), hy = sh ? 0 : t === 3 ? L - .12 : t === 0 ? L * .72 : bow ? L * .55 : .12, hz = sh ? box.max.z + .02 : bow ? .1 : .1; // 飾りの中心
    const gem = mat(r, 'gem'), met = mat(r, 'met'), spin = new THREE.Group(); spin.name = 'spin'; spin.position.set(0, bow ? .05 : hy, sh ? hz - .05 : bow ? hy : 0); if (sh || bow) spin.rotation.x = Math.PI / 2;
    if (r >= 2) for (const s of sh || t === 3 ? [1] : [1, -1]) mesh(front, gemG, gem, 0, hy, t === 3 ? 0 : hz * s, r > 5 ? .13 : .095, r > 5 ? .17 : .12, .07);
    if (r === 3 || r === 4 || r === 8) for (const s of [-1, 1]) for (let i = 0; i < (r === 3 ? 1 : 2); i++) mesh(front, coneG, met, s * (sh ? wide * .8 : .1), hy + (sh ? .28 : 0) + i * .13, sh ? hz * .5 : 0, .055, .34 - i * .08, .055, -s * (.95 - i * .35)); // 角
    if (r === 4 && t !== 3) for (const s of [-1, 1]) mesh(front, gemG, gem, s * (sh ? .26 : .17), hy - (sh ? .2 : .02), sh ? hz : 0, .055, .075, .055);
    if (r === 5) for (let i = 0; i < (sh ? 8 : 5); i++) { const a = i / 8 * 6.283; if (sh) mesh(front, coneG, met, Math.cos(a) * .4, Math.sin(a) * .5, .02, .08, .34, .08, a - Math.PI / 2); else { const s = i % 2 ? 1 : -1; mesh(front, coneG, met, s * (t === 0 ? .1 : .05), hy + .12 + i * (L - hy) * .16, 0, .06, .3 - i * .025, .05, -s * .75); } } // 炎のとげ
    if (r === 6) { for (let i = 0; i < (sh ? 1 : 3); i++) mesh(front, ringG, met, 0, sh ? 0 : hy * .4 + i * (L * .24), sh ? hz : 0, sh ? .33 : .17 - i * .025, sh ? .33 : .17 - i * .025, .5, 0, sh ? 0 : Math.PI / 2); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .78; mesh(front, coneG, gem, sh ? Math.cos(a) * .36 : (i % 2 ? .09 : -.09), sh ? Math.sin(a) * .42 : hy + .1 + i * .14, sh ? hz : 0, .05, .2, .03, sh ? a - 1.57 : (i % 2 ? -.6 : .6)); } } // 輪と若葉
    if (r === 7 || r === 9) for (let i = 0, n = r === 9 ? 6 : 4; i < n; i++) { const a = i / n * 6.283, R = sh ? .62 : .34; mesh(spin, gemG, gem, Math.cos(a) * R, 0, Math.sin(a) * R, .05, .1, .05); } // まわる星
    if (r === 7) mesh(spin, ringG, gem, 0, 0, 0, sh ? .62 : .34, sh ? .62 : .34, .2, 0, Math.PI / 2);
    if (r >= 8) { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) mesh(front, coneG, met, s * (sh ? .36 : .07), hy - i * .06 + .02, sh ? 0 : -.02, .07, .62 - i * .11, .025, -s * (.45 + i * .32)); mesh(spin, ringG, gem, 0, sh ? .1 : .2, 0, .24, .24, .4, 0, Math.PI / 2); } // 翼と光輪
    if (r === 9) for (let i = 0; i < 3; i++) mesh(front, coneG, gem, (i - 1) * .1, L - .12, 0, .05, .34 - Math.abs(i - 1) * .1, .05, -(i - 1) * .5);
    if (spin.children.length) G.add(spin); if (r >= 4) { const w = .55 + r * .1, g = mesh(front, planeG, mat(r, 'glow'), 0, sh ? 0 : (hy + L) / 2, sh ? -.12 : 0, sh ? 1.7 : w, sh ? 1.8 : L * 1.5, 1); if (!sh) { const q = g.clone(); q.rotation.y = Math.PI / 2; front.add(q); } }
    const O = new THREE.Group(); G.scale.setScalar(SIZE[r] * k); O.add(G); return O;
  }
  const get = key => { const [, t, r] = key.match(/^G(\d)_(\d)$/); return (cache[key] ||= make(+t, +r)).clone(); };
  return { get, is: key => /^G\d_\d$/.test(key), time, spins: o => { const L = []; o.traverse(q => { if (q.name === 'spin') L.push(q); }); return L; } };
}
