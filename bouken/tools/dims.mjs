// 素材の大きさ(x,y,z)と、原点からの範囲を見る。使い方: node tools/dims.mjs パック名 名前の正規表現
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { getBounds } from '@gltf-transform/functions'; import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), f = v => v.map(x => x.toFixed(1)).join(',');
const d = await io.read(`assets/pack/${process.argv[2]}.glb`), re = new RegExp(process.argv[3] || '.'); for (const n of d.getRoot().listScenes()[0].listChildren()) if (re.test(n.getName())) { const { min, max } = getBounds(n); console.log(n.getName(), f(max.map((v, i) => v - min[i])), '[' + f(min) + ' ~ ' + f(max) + ']'); }
