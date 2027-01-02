// Standalone asset-build tool; install pinned tooling in a temporary directory
// and copy this script there. No new runtime or PWA dependencies.
// npm install @gltf-transform/core@4.2.1 @gltf-transform/extensions@4.2.1 @gltf-transform/functions@4.2.1 draco3dgltf@1.5.7 meshoptimizer@0.22.0
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplify, weld, draco} from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import {MeshoptSimplifier} from 'meshoptimizer';
const [source,output]=process.argv.slice(2);
await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
 'draco3d.decoder':await draco3d.createDecoderModule(),
 'draco3d.encoder':await draco3d.createEncoderModule()
});
const doc=await io.read(source);
const count=()=>doc.getRoot().listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+(p.getIndices()?.getCount()??p.getAttribute('POSITION')?.getCount()??0)/3,0),0);
const before=count();
await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.15,error:.12,lockBorder:false}),draco({method:'edgebreaker',encodeSpeed:5,decodeSpeed:5,quantizePosition:15,quantizeNormal:12,quantizeTexcoord:12}));
const after=count();
if(after>26000||after<10000)throw Error('LOD budget not achieved: '+after);
console.log({before,after,materials:doc.getRoot().listMaterials().length,textures:doc.getRoot().listTextures().length});
await io.write(output,doc);
