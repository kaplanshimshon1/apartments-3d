// שלב 5ב: מכווץ את ה-GLB. node tools/pack.mjs raw.glb out.glb
import fs from 'fs'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, textureCompress, meshopt, weld } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const d = await io.read(process.argv[2]), small = /potted|outdoor|vase|lamp|globe|throw/;
for (const m of d.getRoot().listMaterials()) for (const t of [m.getBaseColorTexture(), m.getNormalTexture(), m.getMetallicRoughnessTexture(), m.getOcclusionTexture()]) if (t && small.test(m.getName())) t.setName('small_' + t.getName());
await d.transform(dedup({ propertyTypes: ["Texture", "Accessor"] }), prune({ keepAttributes: true }), weld(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], pattern: /^small_/, quality: 82 }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], pattern: /^(?!small_)/, quality: 86 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 16, quantizeNormal: 10 }));
fs.writeFileSync(process.argv[3], await io.writeBinary(d)); console.log(d.getRoot().listMaterials().map(m => m.getName()).join(' '), (fs.statSync(process.argv[3]).size / 1e6).toFixed(1) + 'MB');
