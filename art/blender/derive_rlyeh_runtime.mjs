// Run from a temporary Node environment with pinned build-only dependencies:
// @gltf-transform/core@4.2.1 @gltf-transform/extensions@4.2.1
// @gltf-transform/functions@4.2.1 draco3dgltf@1.5.7 meshoptimizer@0.22.0 sharp@0.34.5
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplify,weld,draco,textureCompress} from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [source,highPath,lowPath,manifest]=process.argv.slice(2);
await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'draco3d.encoder':await draco3d.createEncoderModule()});
const sourceDoc=await io.read(source);
const count=root=>root.listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+(p.getIndices()?.getCount()??p.getAttribute('POSITION')?.getCount()??0)/3,0),0);
const before=count(sourceDoc.getRoot());
let signature;
async function derive(path,ratio,budget,min) {
  const doc=await io.read(source),root=doc.getRoot();
  await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio,error:.032,lockBorder:false}),textureCompress({encoder:sharp,targetFormat:'webp',quality:90}),draco({method:'edgebreaker',encodeSpeed:5,decodeSpeed:5,quantizePosition:15,quantizeNormal:12,quantizeTexcoord:12}));
  const triangles=count(root);
  if(triangles>budget||triangles<min)throw Error('Rlyeh triangle budget not achieved: '+triangles);
  const nodes=root.listNodes().map(n=>n.getName());
  if(!nodes.includes('WEAKPOINT_CHEST')||[...Array(6)].some((_,i)=>!nodes.includes('RLYEH_TENTACLE_'+i)))throw Error('Lost articulation anchors');
  const current=JSON.stringify(root.listNodes().map(n=>({name:n.getName(),translation:n.getTranslation(),mesh:n.getMesh()?.listPrimitives().map(p=>p.getMaterial()?.getName())})));
  if(signature&&current!==signature)throw Error('LOD node/primitive ordering mismatch');
  signature=current;
  await io.write(path,doc);
  const bytes=await readFile(path);
  if(bytes.length>950000)throw Error('Asset exceeds 950 KiB budget: '+bytes.length);
  return {triangleCount:triangles,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
const high=await derive(highPath,.52,25500,17000),low=await derive(lowPath,.24,11500,8000);
const meta={...JSON.parse(await readFile(manifest,'utf8')),triangleCountSource:before,high,low,compression:'Draco + WebP (512px, quality 90)',materials:5};
await writeFile(manifest,JSON.stringify(meta,null,2)+'\n');console.log(meta);
