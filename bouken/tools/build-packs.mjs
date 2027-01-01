// KayKit(CC0)の素材を、まとまりごとに圧縮する。使い方: node tools/build-packs.mjs 素材の親フォルダ 前からの素材フォルダ 色違いテクスチャのフォルダ [まとまりの名前…]
// できる物: assets/pack/*.glb(小物) assets/chara/*.glb(人物) assets/tint/*.webp(色違い)。小物の名前は「頭文字_もとの名前」。一覧は src/packs.js に書き出す
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, dedup, unpartition, meshopt, textureCompress, weld, join, flatten } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { readdirSync, existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { PACKS } from './pack-list.mjs';
const [ext, old, tex, ...only] = process.argv.slice(2); await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]), base = f => f.replace(/.*\//, '').replace(/(\.gltf)?\.gl(b|tf)$/, '');
const roots = { old, P: `${ext}/GeorgeQLe_assets-kaykit-3d-props/assets/kaykit`, C: `${ext}/GeorgeQLe_assets-kaykit-3d-characters/assets/kaykit`, E: `${ext}/GeorgeQLe_assets-kaykit-3d-environments/assets/kaykit` };
for (const d of ['pack', 'chara', 'tint']) mkdirSync('assets/' + d, { recursive: true });
const small = () => textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 92 }), pressed = () => meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 });
const strip = d => { const r = d.getRoot(); r.listAnimations().forEach(a => { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(c => c.dispose()); a.dispose(); }); r.listMeshes().forEach(m => m.listPrimitives().forEach(p => p.listSemantics().forEach(k => /^(TANGENT|COLOR|TEXCOORD_[1-9])/.test(k) && p.setAttribute(k, null)))); };
const kb = f => Math.round(statSync(f).size / 1024);
for (const k of PACKS.props) {
  if (only.length && !only.includes(k.id)) continue; const all = new Document(); all.createBuffer(); const scene = all.createScene(k.id), seen = new Set(); let n = 0;
  for (const [pre, root, dir, re, not] of k.from) for (const f of walk(roots[root] + '/' + dir).filter(f => /\.gl(b|tf)$/.test(f)).sort()) {
    const nm = base(f), name = (pre + nm).replace(/_Color\d$/, '').replace(/[^A-Za-z0-9_\-]/g, '_'); if (seen.has(name) || !re.test(f) || not?.test(nm)) continue; seen.add(name); const d = await io.read(f); if (d.getRoot().listSkins().length || !d.getRoot().listMeshes().length) continue; strip(d);
    if (root === 'old') for (const t of d.getRoot().listTextures()) { const q = `${tex}/${(t.getURI() || t.getName() || '').replace(/.*\/|\.png$/g, '').replace(/_texture$/, '')}.png`; if (existsSync(q)) t.setImage(readFileSync(q)).setMimeType('image/png'); }
    mergeDocuments(all, d); const s = all.getRoot().listScenes().find(x => x !== scene), g = all.createNode(name); s.listChildren().forEach(c => g.addChild(c)); s.dispose(); scene.addChild(g); n++;
  }
  all.getRoot().setDefaultScene(scene); await all.transform(dedup(), prune({ keepLeaves: true }), weld(), small(), dedup(), unpartition(), pressed()); const o = `assets/pack/${k.id}.glb`; await io.write(o, all); console.log(k.id, n, '点', kb(o) + 'KB', '絵', all.getRoot().listTextures().length);
}
if (!only.length || only.includes('chara')) { const F = walk(roots.C); await Promise.all(PACKS.chara.map(async ([id, file]) => {
  const d = await io.read(F.find(f => f.endsWith('/' + file + '.glb') && !/assets\/gltf/.test(f))); strip(d); await d.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true }), weld(), small(), pressed()); await io.write(`assets/chara/${id}.glb`, d); })); console.log('人物', PACKS.chara.length, PACKS.chara.reduce((a, c) => a + kb(`assets/chara/${c[0]}.glb`), 0) + 'KB'); }
if (!only.length || only.includes('tint')) { const F = [...walk(roots.C), ...walk(roots.E)]; let t = 0; for (const [id, file] of PACKS.tint) { const f = F.find(f => f.endsWith('/' + file + '.png')); if (!f) { console.log('ない色', file); continue; } await sharp(f).resize(512, 512).webp({ quality: 92 }).toFile(`assets/tint/${id}.webp`); t += kb(`assets/tint/${id}.webp`); } console.log('色違い', PACKS.tint.length, t + 'KB'); }
const list = {}; for (const k of PACKS.props) { const d = await io.read(`assets/pack/${k.id}.glb`).catch(() => null); if (d) list[k.id] = d.getRoot().listScenes()[0].listChildren().map(c => c.getName()); }
writeFileSync('src/packs.js', '// tools/build-packs.mjs が書き出した、3D素材の一覧。まとまり: その中の品の名前\nexport const PACK = {\n' + Object.entries(list).map(([k, v]) => `  ${k}: '${v.join(' ')}',`).join('\n') + '\n};\nexport const CHARA = \'' + PACKS.chara.map(c => c[0]).join(' ') + '\'.split(\' \');\n'); console.log('合計', Object.values(list).flat().length, '点');
