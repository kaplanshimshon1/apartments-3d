// שלב 0: מפענח את דגמי Poly Haven מחבילת fitout-assets. node tools/decode.mjs <package>/models <out>
import fs from 'fs';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {dequantize,textureCompress,getBounds} from '@gltf-transform/functions';import {MeshoptDecoder} from 'meshoptimizer';import sharp from 'sharp';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const src=process.argv[2],dst=process.argv[3];
for(const f of fs.readdirSync(src).filter(f=>!f.includes('-lite'))){const t=fs.readFileSync(src+'/'+f,'utf8');const m=t.match(/["'`]([A-Za-z0-9+/=]{1000,})["'`]/);if(!m){console.log('no b64',f);continue}
const d=await io.readBinary(new Uint8Array(Buffer.from(m[1],'base64')));await d.transform(dequantize(),textureCompress({encoder:sharp,targetFormat:'png'}));for(const e of d.getRoot().listExtensionsUsed())if(/meshopt|quantization|webp/i.test(e.extensionName))e.dispose();
const s=d.getRoot().listScenes()[0],b=getBounds(s);fs.writeFileSync(dst+'/'+f.replace('.js','.glb'),await io.writeBinary(d));
console.log(f,b.min.map(v=>v.toFixed(2)).join(),b.max.map(v=>v.toFixed(2)).join(),d.getRoot().listMaterials().map(m=>m.getName()+'['+m.getAlphaMode()+']').join(' '),d.getRoot().listTextures().map(t=>t.getSize()?.join('x')).join(' '))}
