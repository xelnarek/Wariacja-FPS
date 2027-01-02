// Build-time only: install pinned tools into a temporary directory, copy this
// script there, then run `node derive_arachnid_runtime.mjs source.glb high.glb low.glb`.
// npm install @gltf-transform/core@4.2.1 @gltf-transform/extensions@4.2.1 @gltf-transform/functions@4.2.1 draco3dgltf@1.5.7 meshoptimizer@0.22.0 sharp@0.34.5
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplify,weld,draco} from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';
import {MeshoptSimplifier} from 'meshoptimizer';
const [source,high,low]=process.argv.slice(2);
await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder':await draco3d.createDecoderModule(),
  'draco3d.encoder':await draco3d.createEncoderModule(),
});
const count=doc=>doc.getRoot().listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+(p.getIndices()?.getCount()??p.getAttribute('POSITION')?.getCount()??0)/3,0),0);
let signature;
for(const [path,ratio,budget] of [[high,.46,30000],[low,.15,13000]]){
  const doc=await io.read(source),before=count(doc);
  // Lossy PBR compression with no chroma subsampling on normal maps.
  for(const tex of doc.getRoot().listTextures()){const img=tex.getImage();if(img){tex.setImage(await sharp(img).jpeg({quality:tex.getName().endsWith('_N')?91:86,chromaSubsampling:'4:4:4'}).toBuffer());tex.setMimeType('image/jpeg');}}
  await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio,error:.1,lockBorder:false}),draco({method:'edgebreaker',encodeSpeed:5,decodeSpeed:5,quantizePosition:15,quantizeNormal:12,quantizeTexcoord:12}));
  const tris=count(doc),parts=doc.getRoot().listMeshes().map(m=>[m.getName(),m.listPrimitives().map(p=>p.getMaterial()?.getName())]);
  if(tris>budget||tris<3500)throw Error('LOD budget not achieved: '+tris+' for '+path);
  const sig=JSON.stringify(parts);if(signature&&signature!==sig)throw Error('LOD topology/material slots diverged');signature=sig;
  console.log({path,before,tris,draws:parts.reduce((s,p)=>s+p[1].length,0),textures:doc.getRoot().listTextures().length});
  await io.write(path,doc);
}
