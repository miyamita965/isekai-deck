// 人物の動きを1つのファイルにまとめる(KayKit、CC0)。使い方: node tools/build-moves.mjs 素材フォルダ。小物と人物は build-packs.mjs
import { NodeIO } from '@gltf-transform/core';
import { prune, dedup, resample } from '@gltf-transform/functions';
const [src] = process.argv.slice(2), io = new NodeIO();
const CLIPS = ['Idle', 'Walking_A', 'Running_A', 'Cheer', 'Hit_A', 'Death_A', 'Death_C_Skeletons', 'Spawn_Ground_Skeletons', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab', '1H_Melee_Attack_Slice_Horizontal', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', '2H_Melee_Attack_Stab', 'Unarmed_Melee_Attack_Punch_A', 'Unarmed_Melee_Attack_Punch_B', '2H_Melee_Attack_Spin', 'Dualwield_Melee_Attack_Chop', '2H_Ranged_Shoot', '2H_Ranged_Shooting', 'Spellcast_Shoot', 'Taunt', 'Sit_Floor_Idle'];
const drop = a => { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(c => c.dispose()); a.dispose(); };
const mv = await io.read(`${src}/Skeleton_Warrior.glb`), names = mv.getRoot().listAnimations().map(a => a.getName()); console.log('ない動き:', CLIPS.filter(c => !names.includes(c)));
mv.getRoot().listAnimations().forEach(x => CLIPS.includes(x.getName()) || drop(x)); mv.getRoot().listAnimations().forEach(a => a.listChannels().forEach(c => { if (/IK|^control|-roll/i.test(c.getTargetNode()?.getName() || '')) c.dispose(); })); // 補助の骨は、新しい人物にはない
mv.getRoot().listNodes().forEach(x => { x.setMesh(null); x.setSkin(null); }); mv.getRoot().listMeshes().forEach(x => x.dispose()); mv.getRoot().listSkins().forEach(x => x.dispose());
await mv.transform(resample(), prune({ keepLeaves: true }), dedup()); await io.write('assets/moves.glb', mv);
