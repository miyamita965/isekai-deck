// 3D素材の置き場。小物3,000点あまりと人物60人あまりを、使うときに初めて読みこむ。
// まだ届いていない素材は、からの入れ物を先に渡し、届いたら中身を入れる。だから呼ぶ側は待たなくてよい。
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.module.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { PACK, CHARA } from './packs.js?v=16';
import { LOOT, HEROES, FOES } from './data.js?v=16';
const PACK_OF = new Map(Object.entries(PACK).flatMap(([p, v]) => v.split(' ').map(n => [n, p]))), NEWCHAR = new Set(CHARA);
const HIP = 0.4; // ふつうの人物の腰の高さ
const OLDTINT = new Set(['rogue_plum', ...[...HEROES, ...FOES].flatMap(h => Object.values(h.look?.tint || {}))]);
export const packOf = n => { const p = PACK_OF.get(n); if (!p) throw new Error('素材がない: ' + n); return p; };
// 圧縮された頂点を、ふつうの小数へ戻す(まとめて1つの形にするときに要る)
export const plain = (src, keep = ['position', 'normal', 'uv']) => { const g = new THREE.BufferGeometry(); for (const k of keep) { const a = src.attributes[k]; if (!a) continue; const n = a.itemSize, v = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) v[i * n + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(v, n)); } if (src.index) g.setIndex(src.index.clone()); return g; };

export async function loadAssets(onProgress, { packs = [], people = [] } = {}) {
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), T = new THREE.TextureLoader(), A = { models: {}, props: {}, clips: {}, flat: {}, tint: {}, high: {}, wide: {}, big: {}, late: new Set() }, wait = {}; L.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'img' }; });
  const tidy = g => { g.scene.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.roughness = 1; m.material.metalness = 0; } }); return g; };
  const once = (key, f) => wait[key] ||= f().then(() => { for (const fn of A.late) fn(key); }, e => { setTimeout(() => { delete wait[key]; }, 4000); throw e; }); // 読めなかったら、少しあとでまた試せる
  const load = (key, url, done) => once(key, () => L.loadAsync(url).then(g => done(tidy(g))));
  A.pack = p => load('p:' + p, `assets/pack/${p}.glb`, g => { g.scene.updateMatrixWorld(true); for (const c of [...g.scene.children]) { let o = c; if (c.isMesh || c.scale.x !== 1 || c.position.lengthSq() || Math.abs(c.quaternion.w) < .9999) { o = new THREE.Group(); o.name = c.name; o.add(c); } o.removeFromParent(); A.props[c.name] = o; } if (p === 'old') A.props.chest_gold.traverse(o => { if (/lid/i.test(o.name)) o.rotation.x -= 1.5; }); });
  A.has = n => !!A.props[n]; A.want = n => A.pack(packOf(n));
  const model = m => load('m:' + m, `assets/${NEWCHAR.has(m) ? 'chara/' : ''}${m}.glb`, g => { A.models[m] = g; const b = new THREE.Box3(); g.scene.updateMatrixWorld(true); g.scene.traverse(q => { if (q.isMesh) { const o = q.isSkinnedMesh ? q : q.geometry; o.computeBoundingBox(); b.union(o.boundingBox.clone().applyMatrix4(q.matrixWorld)); } }); const arm = g.scene.getObjectByName('upperarml'), W = new THREE.Vector3(); if (arm && arm.getWorldPosition(W).y > 2) { A.big[m] = g.scene.getObjectByName('hips').position.y; } A.high[m] = b.max.y; A.wide[m] = Math.max(b.max.x, -b.min.x) * 2; });
  const tint = t => once('t:' + t, () => T.loadAsync(OLDTINT.has(t) ? `assets/${t}.png` : `assets/tint/${t}.webp`).then(x => { x.flipY = false; x.colorSpace = THREE.SRGBColorSpace; A.tint[t] = x; }));
  const needs = u => { const K = u.look || {}, m = [u.model, ...(K.add || []).map(a => a[0])], t = [...Object.values(K.tint || {}), ...(OLDTINT.has(u.tex) ? [u.tex] : []), ...(u.skin ? [u.skin] : [])], p = (K.prop || []).map(q => q[0]).concat(u.hond || []).filter(q => PACK_OF.has(q)); return { m, t, p }; };
  A.ready = u => { const { m, t, p } = needs(u); return m.every(x => A.models[x]) && t.every(x => A.tint[x]) && p.every(A.has); };
  A.person = u => { const { m, t, p } = needs(u); return Promise.all([...m.map(model), ...t.map(tint), ...p.map(A.want)]); };
  A.ask = u => { if (A.ready(u)) return true; A.person(u).catch(() => {}); return false; };
  // 大柄な人物は骨の長さがちがう。動きから位置を外し、腰の上下だけを背たけに合わせる
  const huge = {}; A.clip = (m, n) => { if (!A.big[m]) return A.clips[n]; return huge[n] ||= (c => { const T = []; for (const t of c.tracks) { if (!t.name.endsWith('.position')) T.push(t); else if (t.name === 'hips.position' || t.name === 'root.position') { const q = t.clone(), k = A.big[m] / HIP; for (let i = 0; i < q.values.length; i++) q.values[i] *= k; T.push(q); } } return new THREE.AnimationClip(c.name + '*', c.duration, T); })(A.clips[n]); };
  // 宝の山に使う形。新しい宝は z(いちばん長い所の長さ)に合わせて、底を床にそろえる
  A.heap = i => { const l = LOOT[i]; if (A.flat[l.m]) return A.flat[l.m]; if (!A.has(l.m)) { A.want(l.m).catch(() => {}); return null; } const G = [], src = A.props[l.m]; let mat; src.updateMatrixWorld(true); const P = []; src.traverse(o => o.isMesh && P.push(o)); const skin = P.some(o => o.material.map); P.forEach(o => { if (!skin || o.material.map) { const g = plain(o.geometry).applyMatrix4(o.matrixWorld); G.push(g.index ? g.toNonIndexed() : g); mat = o.material; } }); /* ガラスの部分は山では省く */ const g = G.length > 1 ? mergeGeometries(G) : G[0];
    if (l.z) { g.computeBoundingBox(); const b = g.boundingBox, s = b.getSize(new THREE.Vector3()), k = l.z / Math.max(s.x, s.y, s.z); g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(k, k, k); l.r = Math.max(s.x, s.z) * k / 2; l.h = s.y * k; } return A.flat[l.m] = { g, mat }; };
  const first = [...new Set(['old', 'arms', ...packs])], jobs = [...first.map(A.pack), load('moves', 'assets/moves.glb', g => { for (const c of g.animations) { A.clips[c.name] = c; const leg = t => /^(root|hips|.*(leg|foot|toe|knee|heel|IK).*)\./i.test(t.name); A.clips[c.name + '^'] = new THREE.AnimationClip(c.name + '^', c.duration, c.tracks.filter(t => !leg(t))); A.clips[c.name + '_'] = new THREE.AnimationClip(c.name + '_', c.duration, c.tracks.filter(leg)); } }), ...people.map(A.person)]; // ^ は上半身だけ、_ は足だけ
  let n = 0; await Promise.all(jobs.map(j => j.then(() => onProgress(++n / jobs.length)))); return A;
}
