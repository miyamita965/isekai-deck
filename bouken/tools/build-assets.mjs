// KayKit(CC0)の素材から、使うものだけを抜き出して軽くする。使い方: node tools/build-assets.mjs 素材フォルダ 色違いテクスチャのフォルダ
import { NodeIO, Document } from '@gltf-transform/core';
import { mergeDocuments, prune, dedup, resample, unpartition } from '@gltf-transform/functions';
import { readFileSync, existsSync } from 'node:fs';
import { GEAR, LOOT, RELIC, PLACES } from '../src/data.js';
import { EVENTS } from '../src/events.js';
const [src, tex] = process.argv.slice(2), io = new NodeIO();
const CLIPS = ['Idle', 'Walking_A', 'Running_A', 'Cheer', 'Hit_A', 'Death_A', 'Death_C_Skeletons', 'Spawn_Ground_Skeletons', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab', '2H_Melee_Attack_Spin', 'Dualwield_Melee_Attack_Chop', '2H_Ranged_Shoot', '2H_Ranged_Shooting', 'Spellcast_Shoot', 'Taunt', 'Sit_Floor_Idle'];
const drop = a => { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(c => c.dispose()); a.dispose(); };
const mv = await io.read(`${src}/Skeleton_Warrior.glb`), names = mv.getRoot().listAnimations().map(a => a.getName()); console.log('ない動き:', CLIPS.filter(c => !names.includes(c)));
mv.getRoot().listAnimations().forEach(x => CLIPS.includes(x.getName()) || drop(x)); mv.getRoot().listNodes().forEach(x => { x.setMesh(null); x.setSkin(null); }); mv.getRoot().listMeshes().forEach(x => x.dispose()); mv.getRoot().listSkins().forEach(x => x.dispose());
await mv.transform(resample(), prune({ keepLeaves: true }), dedup()); await io.write('assets/moves.glb', mv);
for (const n of ['Knight', 'Mage', 'Rogue', 'Rogue_Hooded', 'Barbarian', 'Skeleton_Minion', 'Skeleton_Rogue', 'Skeleton_Mage', 'Skeleton_Warrior']) {
  const d = await io.read(`${src}/${n}.glb`), own = new RegExp('^' + (n.startsWith('Skeleton') ? n : n.split('_')[0]) + '_'); d.getRoot().listAnimations().forEach(drop);
  d.getRoot().listNodes().forEach(x => { if (x.getMesh() && (!own.test(x.getName()) || /Shield/.test(x.getName()))) x.dispose(); });
  const t = n.startsWith('Skeleton') ? 'skeleton' : n.split('_')[0].toLowerCase(); d.getRoot().listTextures().forEach(x => x.setImage(readFileSync(`${tex}/${t}.png`)));
  await d.transform(prune({ keepLeaves: true }), dedup()); await io.write(`assets/${n}.glb`, d);
}
const PROPS = [...new Set([...GEAR.flatMap(g => g.base), 'shield_round', 'Skeleton_Shield_Large_A', 'axe_1handed', 'crossbow_1handed', 'Skeleton_Staff', ...LOOT.map(l => l.m), ...RELIC.map(r => r.m), ...EVENTS.map(e => e.pic), ...PLACES.flatMap(p => [...p.floor, ...p.wall, ...p.deco.map(d => d[0])]).filter(Boolean), 'floor_wood_large_dark', 'pillar_decorated', 'torch_mounted', ...['blue', 'green', 'red', 'yellow', 'brown', 'white'].map(c => 'banner_shield_' + c)])];
const all = new Document(); all.createBuffer(); const scene = all.createScene('props');
for (const n of PROPS) {
  const f = [`${src}/${n}.gltf`, `${src}/${n}.glb`].find(existsSync), d = await io.read(f); for (const t of d.getRoot().listTextures()) { const k = (t.getURI() || t.getName() || '').replace(/.*\/|\.png$/g, '').replace(/_texture$/, ''); const q = [`${tex}/${k}.png`].find(existsSync); if (q) t.setImage(readFileSync(q)).setMimeType('image/png'); }
  d.getRoot().listAnimations().forEach(drop); mergeDocuments(all, d); const s = all.getRoot().listScenes().find(x => x !== scene), g = all.createNode(n); s.listChildren().forEach(c => g.addChild(c)); s.dispose(); scene.addChild(g);
}
all.getRoot().setDefaultScene(scene); await all.transform(dedup(), prune({ keepLeaves: true }), unpartition()); await io.write('assets/props.glb', all); console.log('絵', all.getRoot().listTextures().map(t => t.getName() + ':' + t.getImage().length));
