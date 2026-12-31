// KayKit(CC0)の素材から、使うものだけを抜き出して軽くする。使い方: node tools/build-assets.mjs 素材フォルダ
import { NodeIO, Document } from '@gltf-transform/core';
import { mergeDocuments, prune, dedup, resample, unpartition } from '@gltf-transform/functions';
import { readFileSync, writeFileSync } from 'node:fs';
import { PROPS } from '../src/layout.js';
const src = process.argv[2], io = new NodeIO();
const CLIPS = ['Idle', 'Unarmed_Idle', 'Walking_A', 'Running_A', 'Interact', 'Use_Item', 'Cheer', 'Sit_Chair_Idle', 'Spellcasting', 'PickUp', '1H_Melee_Attack_Chop'];
const drop = a => { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(c => c.dispose()); a.dispose(); };
const keepExtra = /^2H_Staff$/;
for (const n of ['Knight', 'Mage', 'Rogue', 'Rogue_Hooded', 'Barbarian']) {
  const d = await io.read(`${src}/${n}.glb`), own = new RegExp('^' + n.split('_')[0] + '_');
  if (n === 'Knight') { // 骨格は全員共通なので、動きは1つのファイルを使い回す
    const a = await io.read(`${src}/${n}.glb`);
    a.getRoot().listAnimations().forEach(x => CLIPS.includes(x.getName()) || drop(x));
    a.getRoot().listNodes().forEach(x => { if (x.getMesh()) { x.setMesh(null); x.setSkin(null); } });
    a.getRoot().listMeshes().forEach(x => x.dispose()); a.getRoot().listSkins().forEach(x => x.dispose());
    await a.transform(resample(), prune({ keepLeaves: true }), dedup()); await io.write('assets/moves.glb', a);
  }
  d.getRoot().listAnimations().forEach(drop);
  d.getRoot().listNodes().forEach(x => { if (x.getMesh() && !(own.test(x.getName()) && !/Shield/.test(x.getName())) && !keepExtra.test(x.getName())) x.dispose(); });
  d.getRoot().listTextures().forEach(t => t.setImage(readFileSync(`assets/${n.split('_')[0].toLowerCase()}.png`)));
  await d.transform(prune({ keepLeaves: true }), dedup()); await io.write(`assets/${n}.glb`, d);
}
const all = new Document(); all.createBuffer(); const scene = all.createScene('props');
for (const n of PROPS) {
  const d = await io.read(`${src}/${n}.gltf`); mergeDocuments(all, d);
  const s = all.getRoot().listScenes().find(x => x !== scene); const g = all.createNode(n);
  s.listChildren().forEach(c => g.addChild(c)); s.dispose(); scene.addChild(g);
}
all.getRoot().setDefaultScene(scene);
await all.transform(dedup(), prune({ keepLeaves: true }), unpartition());
await io.write('assets/props.glb', all);
