import * as THREE from 'three/webgpu';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { EnemyKind } from './types';
import type { EnemyMeshBundle } from './models';
import {retainTemplateGeometry} from './sceneResources';

// Authored, species-specific relief geometry. Each moving pivot gets compact
// material batches; no extra per-rivet actors. Near and distance geometry
// share immutable cache entries; each enemy still owns its materials.
type XYZ=[number,number,number];
type Surface='body'|'cloth'|'bone'|'flesh'|'bronze'|'iron'|'socket'|'weak';
export type EnemySculptMaterials=Record<Surface,THREE.Material>;
const vec=(p:XYZ)=>new THREE.Vector3(...p);
const cache=new Map<string,Map<Surface,THREE.BufferGeometry>>();
const trans=new THREE.Matrix4();
const euler=new THREE.Euler();
const quat=new THREE.Quaternion();
class Relief {
  readonly batches=new Map<Surface,THREE.BufferGeometry[]>();
  constructor(private quality:number){}
  private n(n:number,min=6){return Math.max(min,Math.round(n*this.quality));}
  private add(surface:Surface,geometry:THREE.BufferGeometry,p:XYZ=[0,0,0],rot:XYZ=[0,0,0],scale:XYZ=[1,1,1]){
    geometry.applyMatrix4(trans.compose(vec(p),quat.setFromEuler(euler.set(...rot)),vec(scale)));
    // Consistent attributes and indexing before merging different sculpt forms.
    if(geometry.index){const non=geometry.toNonIndexed();geometry.dispose();geometry=non;}
    for(const name of Object.keys(geometry.attributes))if(!['position','normal','uv'].includes(name))geometry.deleteAttribute(name);
    const list=this.batches.get(surface)??[];list.push(geometry);this.batches.set(surface,list);
  }
  ell(surface:Surface,p:XYZ,r:XYZ,rot:XYZ=[0,0,0],ripple=.045,segments=22,rings=14){
    const g=new THREE.SphereGeometry(1,this.n(segments,8),this.n(rings,6));
    // Deliberate off-axis ridge + asymmetric broad depressions, not uniform subdivision.
    const a=g.attributes.position;const v=new THREE.Vector3();
    for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);const theta=Math.atan2(v.z,v.x);const f=1+ripple*(Math.cos(theta*5+v.y*7)*(.3+.7*(1-v.y*v.y))+.45*Math.sin(v.x*8+v.z*4));v.multiplyScalar(f);a.setXYZ(i,v.x,v.y,v.z);}
    g.computeVertexNormals();this.add(surface,g,p,rot,r);
  }
  tube(surface:Surface,points:XYZ[],start:number,end=start,steps=14,sides=10,ridge=.04){
    const curve=new THREE.CatmullRomCurve3(points.map(vec));const n=this.n(steps,5),r=this.n(sides,6);
    const g=new THREE.TubeGeometry(curve,n,1,r,false), a=g.attributes.position;
    const c=new THREE.Vector3(),v=new THREE.Vector3();
    for(let i=0;i<=n;i++){const t=i/n;curve.getPointAt(t,c);const scale=THREE.MathUtils.lerp(start,end,t)*(1+ridge*Math.sin(t*Math.PI*7));for(let j=0;j<=r;j++){const ix=i*(r+1)+j;v.fromBufferAttribute(a,ix).sub(c).multiplyScalar(scale).add(c);a.setXYZ(ix,v.x,v.y,v.z);}}
    g.computeVertexNormals();this.add(surface,g);
  }
  band(surface:Surface,p:XYZ,major:number,minor:number,rot:XYZ=[0,0,0],arc=Math.PI*2,scale:XYZ=[1,1,1]){this.add(surface,new THREE.TorusGeometry(major,minor,this.n(10,6),this.n(38,14),arc),p,rot,scale);}
  box(surface:Surface,p:XYZ,size:XYZ,rot:XYZ=[0,0,0],bevel=.02){const g=new RoundedBoxGeometry(...size,this.quality>0.8?2:1,bevel);this.add(surface,g,p,rot);}
  plate(surface:Surface,p:XYZ,outline:[number,number][],depth:number,rot:XYZ=[0,0,0],bevel=.015){
    const sh=new THREE.Shape();sh.moveTo(...outline[0]);for(const pt of outline.slice(1))sh.lineTo(...pt);sh.closePath();
    this.add(surface,new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:this.quality>.8?2:1,curveSegments:2}),p,rot);
  }
  // Tattered fabric surface with sculpted ridges, curved hem and real depth.
  drape(surface:Surface,p:XYZ,w:number,h:number,bow:number,tilt=0){
    const g=new THREE.PlaneGeometry(w,h,this.n(18,8),this.n(24,10));const a=g.attributes.position;
    for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),u=x/w+.5,t=y/h+.5;const flare=.72+(1-t)*.28;const fold=Math.sin(u*Math.PI*5+1.4*t)*.042*(.45+(1-t)*.55);a.setXYZ(i,x*flare+tilt*(1-t),y-(1-t)**5*.08*Math.sin(u*Math.PI*7),bow*(1-t)**1.2+fold);}
    g.computeVertexNormals();this.add(surface,g,p);
  }
  cook(){const out=new Map<Surface,THREE.BufferGeometry>();for(const [surface,list] of this.batches){const joined=mergeGeometries(list);if(!joined)throw Error('Enemy detail mesh could not be merged: '+surface);const welded=mergeVertices(joined,1e-5);joined.dispose();for(const g of list)g.dispose();welded.computeBoundingSphere();retainTemplateGeometry(welded);out.set(surface,welded);}return out;}
}

function install(target:THREE.Object3D|undefined,key:string,materials:EnemySculptMaterials,make:(b:Relief)=>void,distance=14){
  if(!target)return;
  const lod=new THREE.LOD();lod.name='EnemySculpt_'+key;
  // Push close-up anatomy above the previous tessellation while keeping a
  // compact distance mesh. The near level is culled by THREE.LOD; no extra
  // draw calls are introduced because each material surface is still batched.
  for(const [quality,suffix,range] of [[1.03,'near',0],[.60,'far',distance]] as const){
    const id=key+'_'+suffix;let cooked=cache.get(id);if(!cooked){
      // Common hordes get restrained default tessellation while bosses retain
      // their full close-up sculpture. The far level keeps every silhouette
      // feature with fewer radial/axial segments rather than hiding anatomy.
      const boss=key.startsWith('oracle')||key.startsWith('veilboss')||key.startsWith('cardinal');
      const sculptQuality=boss?quality:quality*(range===0?.80:.80);
      const builder=new Relief(sculptQuality);make(builder);cooked=builder.cook();cache.set(id,cooked);
    }
    const g=new THREE.Group();g.name='Sculpt_'+suffix;
    for(const [surface,geometry] of cooked){const m=new THREE.Mesh(geometry,materials[surface]);m.name=surface+' relief';m.castShadow=surface!=='weak'&&surface!=='socket';m.receiveShadow=true;g.add(m);}
    lod.addLevel(g,range,.12);g.visible=range===0;
  }
  target.add(lod);
}

function skull(b:Relief,c:XYZ,r:number,style:'cultist'|'prophet'|'wraith'|'flagellant'){
  const [x,y,z]=c;const s=style==='flagellant'?1.04:1,asym=style==='cultist'?1:0;
  // Brow bevels, sunken nasal cavity, bony cheek highpoints and teeth. The
  // existing weak point(s) remain exposed between the brows and cheek bones.
  for(const side of [-1,1]){
    b.ell('bone',[x+side*r*(.62+asym*side*.035),y-r*(.05+asym*(side>0?.095:0)),z+r*.69],[r*(.34+asym*side*.04),r*.31,r*.21],[0,side*.13,side*.30],.08,24,16);
    b.tube('bone',[[x+side*r*.24,y+r*.25,z+r*.88],[x+side*r*.62,y+r*.39,z+r*.86],[x+side*r*.87,y+r*.12,z+r*.65]],r*.055,r*.032,12,10);
    b.ell('bone',[x+side*r*.45,y-r*(.52+asym*side*.05),z+r*.65],[r*.24,r*(.23+asym*side*.04),r*.14],[side*.1,0,side*.18],.07);
    b.tube('socket',[[x+side*r*.65,y+r*.54,z+r*.64],[x+side*r*.48,y+r*.66,z+r*.58],[x+side*r*.39,y+r*.87,z+r*.38]],r*.021,r*.012,9,7);
  }
  b.plate('socket',[x,y-r*.06,z+r*.915],[[-r*.11,-r*.10],[r*.11,-r*.1],[r*.07,r*.12],[0,r*.24],[-r*.07,r*.12]],.004,[0,0,0],.004);
  b.ell('socket',[x,y-r*.53,z+r*.77],[r*.44,r*.16,r*.16],[0,0,0],.025,20,10);
  for(let i=-3;i<=3;i++){
    if(asym&&i===-2)continue;
    const toothW=r*.052*(i===0?1.12:1);const zz=z+r*(.92-Math.abs(i)*.055),xx=x+i*r*.111;
    b.ell('bone',[xx,y-r*.48-asym*.008*Math.sin(i),zz],[toothW,r*(.14+.025*Math.cos(i*3))*s,r*.065],[0,0,i*.014],.045,14,9);
    b.ell('bone',[xx,y-r*.70,zz-r*.012],[toothW*.92,r*.102,r*.058],[0,0,-i*.017],.035,12,8);
  }
  if(asym)b.tube('socket',[[x-r*.66,y+r*.73,z+r*.53],[x-r*.47,y+r*.49,z+r*.77],[x-r*.28,y+r*.39,z+r*.89]],.007,.003,14,8);
  if(style==='flagellant')for(const side of [-1,1])b.ell('socket',[x+side*r*.36,y+r*.05,z+r*.93],[r*.17,r*.11,r*.035],[0,0,side*.1],.01,18,12);
}
function spineRibs(b:Relief,y:number,z:number,width:number,rows:number,spacing:number){
  for(let i=0;i<rows;i++)for(const side of [-1,1]){
    const yy=y+i*spacing,w=width*(.87+.13*Math.cos(i*.5));
    b.tube('bone',[[side*.04,yy,z],[side*w*.53,yy+.035,z+.045],[side*w,yy+.10,z-.045],[side*w*.96,yy+.13,z-.13]],.022,.013,12,9);
  }
}
function decoratedBelt(b:Relief,y:number,w:number,z:number,height=.074){
  b.band('bronze',[0,y,z-.13],w,height*.36,[Math.PI/2,0,0],Math.PI*2,[1,1,.75]);
  for(let i=-3;i<=3;i++){
    const x=i*w*.22;b.ell('iron',[x,y,z-.025*Math.abs(i)],[height*.25,height*.25,height*.20],[0,0,0],.018,12,8);
  }
}

export function sculptEnemyDetails(kind:EnemyKind,group:THREE.Group,parts:EnemyMeshBundle['parts'],m:EnemySculptMaterials){
  // GLB-backed species already have complete authored anatomy and LODs. This
  // pass exclusively targets the remaining procedural enemies.
  const body=(fn:(b:Relief)=>void,distance=14)=>install(group,kind+'_anatomy',m,fn,distance);
  if(kind==='cultist'){
    body(b=>{
      skull(b,[0,1.78,.16],.24,'cultist');spineRibs(b,.98,.28,.28,4,.105);
      for(const side of [-1,1]){
        // Sinewy shoulder caps and a forearm anatomy/curved knuckle reconstruction.
        b.ell('flesh',[side*.38,1.42,.09],[.13,.14,.17],[0,0,side*.25]);
        b.tube('flesh',[[side*.42,1.39,.12],[side*.48,1.27,.35],[side*.40,1.2,.56]],.081,.065,17,14,.12);
        b.ell('bone',[side*.4,1.19,.66],[.096,.075,.09],[0,side*.15,0],.10);
        for(let i=-1;i<=1;i++){const x=side*.4+i*.043;b.tube('bone',[[x,1.19,.71],[x+side*.022,1.15,.85],[x+side*.035,1.09,1.01]],.026,.002,12,9);}
        b.drape('cloth',[side*.22,.60,.415],.29,.94,.18,side*.1);
        b.tube('bronze',[[side*.13,1.37,.32],[side*.37,1.42,.21],[side*.49,1.34,.04]],.025,.018,12,10);
      }
      decoratedBelt(b,.90,.40,.37);b.plate('iron',[0,.89,.41],[[-.095,-.08],[0,-.125],[.095,-.08],[.085,.06],[0,.095],[-.085,.06]],.035);
    });
  }else if(kind==='squid'){
    body(b=>{
      // Paired gills, knobby dorsal scutes and ridged cephalopod mantle. Keep all five eyes free.
      for(const side of [-1,1])for(let i=0;i<5;i++){
        const y=.18+i*.27,x=side*(.83-.064*i);
        b.ell('body',[x,y,-.06],[.125,.17,.22],[.2,side*.35,side*.11],.13,18,12);
        b.tube('flesh',[[x*.95,y-.06,.04],[x+side*.065,y,.17],[x*.91,y+.075,.22]],.025,.006,10,8);
      }
      for(let i=0;i<6;i++){
        const y=.12+i*.26,z=-.91+i*.073;
        b.ell('body',[0,y,z],[.21-i*.016,.15,.13],[0,0,0],.12,18,12);
        b.tube('bone',[[0,y,z-.07],[.018,y+.10,z-.20],[.035,y+.19,z-.22]],.05,.001,11,8);
      }
      for(const s of [-1,1]){
        b.tube('bone',[[s*.21,-.19,.34],[s*.27,-.32,.42],[s*.13,-.52,.52]],.068,.002,16,12);
        b.tube('flesh',[[s*.39,.56,.58],[s*.55,.72,.44],[s*.43,1.03,.22]],.034,.009,14,9);
      }
    });
  }else if(kind==='prophet'){
    body(b=>{
      skull(b,[0,1.50,.075],.25,'prophet');
      // Embroidered stole and split front drape; relief glyphs rather than a uniform tube.
      for(const s of [-1,1]){
        b.drape('cloth',[s*.245,.30,.49],.24,1.32,.16,s*.03);
        b.tube('bronze',[[s*.17,1.21,.38],[s*.28,.83,.49],[s*.28,.35,.55],[s*.34,-.23,.64]],.024,.018,20,10);
        for(let i=0;i<5;i++)b.band('bronze',[s*.28,.79-i*.19,.55+i*.023],.046,.009,[0,0,Math.PI*.25],Math.PI*2,[.74,1,1]);
        b.ell('bone',[s*.52,1.22,.55],[.115,.09,.13],[0,s*.12,0],.08);
        b.band('bronze',[s*.54,1.05,.58],.112,.028,[Math.PI/2,0,0]);
      }
      b.band('iron',[0,1.05,.46],.285,.026,[0,0,0],Math.PI*2,[.98,1.13,1]);
      for(let i=0;i<5;i++){
        const x=(i-2)*.10;b.tube('bronze',[[x,1.25,.43],[x*1.14,1.05,.65],[x*.75,.85,.43]],.014,.011,14,9);
      }
    });
    install(parts.ring,'prophet_halo',m,b=>{
      b.band('iron',[0,0,.035],.78,.028);b.band('bronze',[0,0,-.06],.955,.022);
      for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*.87,y=Math.sin(a)*.87;b.ell('bronze',[x,y,.04],[.06,.04,.027],[0,0,a],.075,14,10);}
    });
  }else if(kind==='mimic'){
    body(b=>{
      // Coffin-like shell rib structure with bolted hinge anchors, scarred lock and lower teeth.
      for(const s of [-1,1]){
        b.box('iron',[s*.59,.52,.49],[.14,.67,.085],[0,0,s*.08],.028);
        b.box('bronze',[s*.66,.45,0],[.085,.58,.82],[s*.015,0,0],.026);
        for(const z of [-.31,.31])for(let i=0;i<3;i++)b.ell('bone',[s*.705,.29+i*.15,z],[.032,.04,.04],[0,0,0],.06,12,8);
        for(let i=0;i<3;i++) b.ell('iron',[s*(.45-.17*i),.52,.555],[.037,.039,.023],[0,0,s*.2],.10,14,10);
      }
      b.plate('bronze',[0,.56,.54],[[-.19,.12],[0,.20],[.19,.12],[.16,-.15],[0,-.20],[-.16,-.15]],.052,[0,0,0],.017);
      b.plate('socket',[0,.55,.613],[[-.032,-.05],[.032,-.05],[.023,.008],[.048,.06],[0,.091],[-.048,.06],[-.023,.008]],.008,[0,0,0],.008);
      for(let i=-4;i<=4;i++){
        const x=i*.124;b.tube('flesh',[[x,.85,.36],[x,.90,.43],[x,.87,.49]],.056,.032,10,9);
        b.tube('bone',[[x,.88,.47],[x*.98,1.00,.49],[x*.94,1.10- Math.abs(i)*.013,.42]],.035,.001,12,9);
      }
    });
    // Details are attached to the existing moving lid and keep the original tentacles/eye.
    install(parts.jaw,'mimic_ornate_lid',m,b=>{
      for(let i=-2;i<=2;i++){
        const x=i*.22;
        b.tube('bronze',[[x,.06,.02],[x,.43,.28],[x,.47,.49],[x,.31,.73],[x,.06,.90]],.029,.025,19,10);
        b.ell('iron',[x,.08,.91],[.036,.039,.025],[0,0,0],.06,13,9);
      }
      for(let i=-4;i<=4;i++){
        const x=i*.128;b.tube('bone',[[x,-.045,.83],[x,-.19,.87],[x*.92,-.31+Math.abs(i)*.019,.72]],.043,.001,14,10);
      }
    });
  }else if(kind==='wraith'){
    body(b=>{
      skull(b,[0,1.56,.105],.23,'wraith');spineRibs(b,.91,.25,.24,3,.14);
      for(const side of [-1,1]){
        b.drape('cloth',[side*.29,.16,.29],.26,1.46,.18,side*.18);
        b.tube('bone',[[side*.10,1.27,.21],[side*.24,1.20,.38],[side*.16,1.03,.39]],.03,.014,14,9);
        // Small torn chains and bone shoulder fasteners.
        b.band('iron',[side*.33,1.36,.18],.105,.016,[0,side*.22,side*.3]);
        for(let i=0;i<3;i++)b.band('bronze',[side*(.39+i*.012),1.25-i*.085,.16+.026*i],.042,.011,[0,i*Math.PI/2,side*.25]);
      }
    });
    parts.wings?.forEach((w,i)=>{const s=i===0?-1:1;install(w,'wraith_spectral_hand_'+s,m,b=>{
      b.ell('bone',[s*.79,.66,.10],[.095,.09,.078],[0,0,s*.45],.10);
      for(let j=0;j<4;j++)b.tube('bone',[[s*(.76+.025*j),.65,.13],[s*(.78+.03*j),.52,.22],[s*(.82+.037*j),.43+Math.abs(j-1.5)*.045,.29]],.022,.003,14,9);
      b.drape('cloth',[s*.61,.86,.08],.24,.52,.09,s*.10);
    })});
  }else if(kind==='paladin'){
    body(b=>{
      // Articulated-looking lamellar gorget, pauldron edges, tassets and visor grille.
      for(const side of [-1,1]){
        for(let i=0;i<4;i++){
          const y=1.48-i*.16,x=side*(.30-i*.035);
          b.plate('iron',[x,y,.36],[[side*-.22,-.09],[side*.22,-.055],[side*.26,.08],[side*-.18,.11]],.065,[0,side*.18,-side*.1],.026);
          b.ell('bronze',[x+side*.16,y,.43],[.028,.028,.017],[0,0,0],.06,12,8);
        }
        b.ell('iron',[side*.56,1.74,.07],[.33,.16,.30],[0,side*.12,side*.22],.07,24,14);
        b.tube('bronze',[[side*.30,1.81,.20],[side*.57,1.87,.31],[side*.82,1.68,.22]],.038,.021,15,12);
        for(let j=0;j<3;j++)b.tube('iron',[[side*(.60+j*.072),1.86,.02],[side*(.72+j*.072),1.99,.005],[side*(.77+j*.072),2.10,-.04]],.045,.004,12,9);
        b.drape('cloth',[side*.32,.56,.37],.31,.80,.08,side*.045);
        // Plated boots share the same ground plane as the original body.
        b.ell('iron',[side*.22,.17,.08],[.18,.17,.28],[0,side*.16,0],.045,24,14);
        for(let k=0;k<3;k++)b.plate('iron',[side*.22,.13+k*.043,.28-k*.035],[[-.14,-.024],[.14,-.024],[.11,.042],[-.11,.042]],.04,[0,side*.10,0],.013);
        b.tube('bronze',[[side*.10,2.38,.22],[side*.22,2.33,.26],[side*.25,1.99,.24]],.025,.016,14,10);
      }
      for(let i=-2;i<=2;i++)b.box('iron',[i*.075,2.04,.302],[.025,.14,.044],[0,0,.12*i],.008);
      decoratedBelt(b,.91,.38,.35);
    });
    install(parts.shield,'paladin_relief_shield',m,b=>{
      b.tube('iron',[[-.38,-.55,.18],[-.45,.02,.18],[-.36,.51,.18],[0,.64,.18],[.36,.51,.18],[.45,.02,.18],[.38,-.55,.18],[0,-.73,.18],[-.38,-.55,.18]],.022,.022,30,10);
      for(const s of [-1,1])for(let i=0;i<4;i++)b.ell('bronze',[s*(.32+.045*Math.sin(i)),.42-i*.29,.213],[.038,.038,.020],[0,0,0],.04,14,9);
      b.ell('bronze',[0,-.29,.21],[.13,.16,.05],[0,0,0],.08,22,14);
      b.tube('iron',[[0,-.18,.258],[.068,-.24,.265],[0,-.36,.27],[-.068,-.24,.265],[0,-.18,.258]],.012,.012,16,8);
    });
    install(parts.bell,'paladin_hilt_finish',m,b=>{
      for(let i=0;i<5;i++)b.band('bronze',[0,.27+i*.041,0],.046,.009,[Math.PI/2,0,0]);
      for(const side of [-1,1])b.tube('bronze',[[0,.25,0],[side*.20,.25,.03],[side*.27,.15,.04]],.035,.01,12,10);
    });
  }else if(kind==='flagellant'){
    body(b=>{
      skull(b,[0,1.88,.07],.23,'flagellant');spineRibs(b,1.00,.27,.25,3,.125);
      for(const s of [-1,1]){
        b.drape('cloth',[s*.20,.6,.35],.24,1.10,.15,s*.12);
        b.ell('flesh',[s*.35,1.47,.05],[.14,.17,.16],[0,0,s*.22],.09);
        for(let i=0;i<5;i++)b.tube('socket',[[s*.17,1.42-i*.09,.285],[s*.30,1.37-i*.09,.28],[s*.39,1.32-i*.09,.20]],.013,.007,10,7);
      }
      b.band('iron',[0,1.32,.36],.273,.024,[0,0,0],Math.PI*2,[1.02,1.08,1]);
      decoratedBelt(b,.87,.38,.35);
    });
    install(parts.crown,'flagellant_thorn_crown',m,b=>{
      for(let i=0;i<10;i++){const a=i*Math.PI/5,cs=Math.cos(a),sn=Math.sin(a);
        b.tube('iron',[[cs*.39,sn*.39,.02],[cs*.50,sn*.50,.06],[cs*.57,sn*.57,-.06]],.024,.001,11,9);}
    });
    install(parts.bell,'flagellant_censer',m,b=>{
      // Linked chain profile and hollow ribs complement the animated burning core.
      for(let i=0;i<7;i++){const t=(i+1)/8;b.band('iron',[.20*Math.sin(t*2.7),-.78*t,.60*t],.051,.012,[Math.PI/4+i*Math.PI/2,0,.21],Math.PI*2,[.76,1,1]);}
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7,x=.18,z=.66,dx=Math.sin(a),dz=Math.cos(a);
        b.tube('bronze',[[x+dx*.06,-.55,z+dz*.06],[x+dx*.23,-.76,z+dz*.23],[x+dx*.20,-.94,z+dz*.20],[x+dx*.04,-1.07,z+dz*.04]],.024,.018,15,10);}
      b.band('iron',[.18,-.91,.66],.20,.029,[Math.PI/2,0,0]);
    });
  }else if(kind==='gargoyle'){
    body(b=>{
      // Predatory stone muzzle, cracked brow and inset cheek armour rather than simple faceted head.
      for(const s of [-1,1]){
        b.ell('body',[s*.22,2.11,.49],[.16,.11,.14],[0,s*.35,s*.28],.12,24,15);
        b.ell('body',[s*.19,1.95,.49],[.14,.13,.14],[0,0,s*.12],.09,20,14);
        b.tube('bone',[[s*.16,1.93,.55],[s*.20,1.81,.64],[s*.12,1.73,.60]],.05,.001,14,10);
        b.ell('body',[s*.44,1.53,.09],[.24,.23,.25],[0,0,s*.22],.10,24,16);
        for(let i=0;i<4;i++)b.plate('iron',[s*.19,1.66-i*.15,.46],[[-.19,-.09],[.19,-.07],[.14,.08],[-.13,.11]],.03,[0,s*.25,s*.11],.02);
      }
      b.ell('body',[0,1.99,.47],[.16,.10,.19],[0,0,0],.08,24,16);
      b.ell('socket',[0,1.94,.64],[.106,.037,.034],[0,0,0],.025,18,9);
      for(let i=0;i<5;i++){const y=.83+i*.22;b.tube('bone',[[0,y,-.43],[.045,y+.12,-.57],[.035,y+.21,-.63]],.066,.001,12,9);}
    });
    parts.wings?.forEach((w,i)=>{const s=i===0?-1:1;install(w,'gargoyle_wing_ribs_'+s,m,b=>{
      b.tube('body',[[0,0,.08],[s*.41,.59,.06],[s*.86,.78,.02],[s*1.64,1.04,-.04]],.075,.012,21,12);
      for(const [x,y] of [[.42,-.45],[.82,-.18],[1.15,-.32]] as const)b.tube('iron',[[s*.22,.31,.09],[s*x*.83,y*.22+.26,.045],[s*x,y,.07]],.042,.008,19,10);
      for(const [x,y] of [[.45,-.45],[1.15,-.32],[1.60,1.0]] as const)b.tube('bone',[[s*x,y,.07],[s*(x+.10),y-.035,-.01],[s*(x+.17),y-.14,-.035]],.04,.004,12,9);
    })});
  }else if(kind==='veilboss'){
    body(b=>{
      // Massive ribbed cardinal mantle, gilded shoulder plates and layered hanging cloth.
      for(const s of [-1,1]){
        for(let i=0;i<6;i++){
          const y=1.92-i*.35,x=s*(.93+.055*i);
          b.plate('bronze',[x,y,.25],[[s*-.38,.14],[s*.23,.24],[s*.40,-.03],[s*.12,-.22],[s*-.25,-.16]],.055,[0,s*.20,s*.11],.025);
          b.ell('iron',[x+s*.21,y,.36],[.05,.07,.035],[0,0,0],.07,15,10);
        }
        b.drape('cloth',[s*.54,.34,.86],.52,2.21,.35,s*.18);
        b.tube('bronze',[[s*.23,2.00,.49],[s*.53,1.31,.78],[s*.61,.49,.93],[s*.75,-.79,1.2]],.044,.025,26,12);
        for(let i=0;i<4;i++)b.band('bronze',[s*(.55+i*.04),1.02-i*.43,1.03],.12,.018,[0,s*.06,s*.23],Math.PI*2,[.75,1.15,1]);
        // Sternum ribs framing the eye, not blocking its existing marker.
        for(let i=0;i<3;i++)b.tube('bone',[[s*.16,1.18-i*.22,.55],[s*.48,1.07-i*.22,.85],[s*.77,1.14-i*.22,.67]],.043,.025,16,11);
      }
      b.band('iron',[0,1.55,.82],.68,.055,[0,0,0],Math.PI*2,[1,1.10,1]);
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5;const x=Math.cos(a)*.75,y=1.55+Math.sin(a)*.80;
        b.tube('bronze',[[x,y,.85],[x*1.13,1.55+(y-1.55)*1.13,.91],[x*1.24,1.55+(y-1.55)*1.24,.72]],.052,.008,12,10);
      }
    },18);
    install(parts.crown,'cardinal_mitre_filigree',m,b=>{
      for(const s of [-1,1]){
        b.tube('iron',[[s*.59,-.57,.22],[s*.56,.07,.25],[s*.34,.57,.22],[0,.94,.18]],.033,.021,20,12);
        for(let i=0;i<3;i++)b.ell('bronze',[s*(.24+.07*i),-.27+.16*i,.26],[.085,.085,.037],[0,0,s*.14],.09,18,12);
      }
      b.band('bronze',[0,.50,.29],.21,.035);
    },20);
  }else if(kind==='oracleboss'){
    // The massive eye and six individually targetable satellites remain original.
    body(b=>{
      for(const s of [-1,1]){
        b.tube('body',[[-1.40,s*.21,.48],[-.92,s*.94,.58],[0,s*1.27,.67],[.92,s*.94,.58],[1.40,s*.21,.48]],.13,.12,29,14);
        for(let i=0;i<6;i++){const x=(i-2.5)*.43,y=s*(1.17-.15*Math.abs(i-2.5));b.tube('flesh',[[x,y*.68,.83],[x*.96,y*.87,.68],[x*1.09,y,.58]],.039,.014,15,10);}
      }
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,x=Math.cos(a),y=Math.sin(a);
        b.tube('bone',[[x*1.2,y*1.2,-.12],[x*1.44,y*1.44,-.19],[x*1.53,y*1.53,-.42]],.074,.003,13,10);
      }
    },20);
    parts.petals?.forEach((p)=>install(p,'oracle_petal_ridge',m,b=>{
      // Organic carved ribs follow each original independently animated petal.
      b.tube('bone',[[0,.71,.39],[.025,1.55,.47],[-.02,2.40,.47],[0,3.54,.35]],.07,.008,25,11);
      for(const s of [-1,1])for(let j=0;j<4;j++){
        const y=1.0+j*.49,x=s*(.50-j*.075);
        b.tube('flesh',[[0,y,.44],[x*.55,y+.18,.42],[x,y+.39,.36]],.039,.010,14,9);
      }
      b.ell('bronze',[0,1.1,.42],[.15,.13,.044],[0,0,0],.07,18,12);
    },20));
    install(parts.ring,'oracle_ossuary_ring',m,b=>{
      b.band('iron',[0,0,.09],2.65,.058,[0,0,0]);
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9,x=Math.cos(a),y=Math.sin(a);
        b.tube('bronze',[[x*2.80,y*2.80,.11],[x*2.92,y*2.92,.17],[x*3.1,y*3.1,.025]],.057,.008,12,9);
      }
    },22);
  }

  // Supplemental micro-anatomy for every procedural enemy. The details are
  // merged into the same material batches as the primary sculpt, not spawned
  // as individual meshes. Weak-point anchors and combat transforms stay intact.
  const micro=(make:(b:Relief)=>void,distance=14)=>install(group,kind+'_microanatomy',m,make,distance);
  if(kind==='cultist'){
    micro(b=>{
      for(const side of [-1,1]){
        b.tube('flesh',[[side*.18,1.58,-.18],[side*.31,1.37,-.34],[side*.36,1.08,-.28]],.024,.009,14,9);
        b.tube('bone',[[side*.22,1.18,.54],[side*.29,1.08,.72],[side*.25,.99,.88]],.022,.0015,12,8);
      }
      b.ell('bone',[0,1.97,.24],[.055,.10,.045],[.08,0,0],.06,16,10);
    },15);
  }else if(kind==='squid'){
    micro(b=>{
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const y=.18+i*.31,x=side*(.91-i*.045);
        b.tube('flesh',[[x,y,-.09],[x+side*.12,y+.08,-.20],[x+side*.09,y+.19,-.25]],.035,.004,12,8);
      }
      b.tube('body',[[0,1.02,-.64],[.08,1.22,-.92],[0,1.08,-1.24],[-.08,.90,-1.35]],.084,.008,20,12);
      b.tube('bone',[[-.28,-.16,.37],[0,-.25,.48],[.28,-.16,.37]],.045,.012,14,9);
    },16);
  }else if(kind==='prophet'){
    micro(b=>{
      for(const side of [-1,1]){
        b.tube('bone',[[side*.16,1.53,.28],[side*.23,1.42,.39],[side*.18,1.30,.42]],.025,.007,13,9);
        b.tube('bronze',[[side*.18,1.16,.52],[side*.28,.93,.58],[side*.20,.72,.61]],.013,.005,16,8);
        for(let i=0;i<3;i++)b.band('bronze',[side*(.43+i*.035),1.25-i*.12,.48],.047,.008,[0,side*.12,side*.24],Math.PI*1.15,[.78,1,1]);
      }
      b.ell('bronze',[0,1.34,.40],[.055,.12,.038],[0,0,0],.08,16,10);
    },15);
  }else if(kind==='mimic'){
    micro(b=>{
      for(let i=-2;i<=2;i++){
        const x=i*.19;
        b.tube('bone',[[x,.30,.53],[x*.98,.20,.63],[x*.90,.07,.69]],.027,.0015,12,8);
      }
      for(const side of [-1,1]){
        b.plate('iron',[side*.61,.66,.48],[[-.10,-.13],[.10,-.10],[.12,.10],[-.08,.14]],.025,[0,0,side*.08],.008);
        b.tube('flesh',[[side*.48,.86,.46],[side*.62,.98,.50],[side*.70,1.04,.42]],.029,.008,12,8);
      }
    },16);
  }else if(kind==='wraith'){
    micro(b=>{
      for(const side of [-1,1]){
        b.tube('bone',[[side*.12,1.64,.26],[side*.21,1.58,.40],[side*.17,1.45,.44]],.026,.006,14,9);
        b.tube('iron',[[side*.32,1.18,.17],[side*.43,.93,.21],[side*.35,.72,.26]],.018,.010,15,8);
        b.tube('cloth',[[side*.18,.60,.42],[side*.35,.22,.46],[side*.29,-.18,.39]],.021,.006,16,8);
      }
      b.ell('bone',[0,1.80,.16],[.09,.12,.035],[0,0,0],.04,18,10);
    },16);
  }else if(kind==='paladin'){
    micro(b=>{
      for(const side of [-1,1]){
        for(let i=0;i<3;i++){
          const y=1.48-i*.16;
          b.tube('iron',[[side*.20,y,.43],[side*.32,y-.035,.46],[side*.42,y-.08,.37]],.018,.012,12,8);
        }
        b.plate('iron',[side*.56,1.72,.34],[[-.18,-.07],[.15,-.11],[.20,.04],[.06,.14],[-.16,.10]],.035,[0,side*.18,side*.16],.012);
        b.ell('bronze',[side*.24,.34,.31],[.045,.055,.028],[0,0,side*.1],.035,14,9);
      }
      for(let i=-2;i<=2;i++)b.tube('bronze',[[i*.055,2.05,.34],[i*.055,2.13,.37],[i*.055,2.20,.33]],.009,.003,8,7);
    },16);
  }else if(kind==='flagellant'){
    micro(b=>{
      for(const side of [-1,1]){
        for(let i=0;i<3;i++){
          const y=1.54-i*.13;
          b.tube('socket',[[side*.20,y,.27],[side*.31,y-.08,.31],[side*.36,y-.15,.23]],.014,.005,11,7);
        }
        b.tube('flesh',[[side*.30,1.50,.08],[side*.40,1.31,.25],[side*.35,1.10,.33]],.032,.010,15,9);
        b.ell('iron',[side*.18,1.85,.13],[.045,.075,.04],[0,0,side*.22],.07,14,9);
      }
      b.band('bronze',[0,1.26,.39],.31,.014,[0,0,0],Math.PI*1.7,[1,1,.8]);
    },16);
  }else if(kind==='gargoyle'){
    micro(b=>{
      for(const side of [-1,1]){
        b.tube('body',[[side*.12,2.20,.43],[side*.24,2.28,.39],[side*.34,2.22,.25]],.026,.004,14,9);
        b.tube('bone',[[side*.39,1.55,.14],[side*.48,1.39,.24],[side*.43,1.22,.30]],.048,.002,14,9);
        for(let i=0;i<3;i++)b.tube('iron',[[side*.40,1.55-i*.11,-.06],[side*.60,1.48-i*.11,-.10],[side*.78,1.38-i*.11,-.16]],.018,.006,12,8);
      }
      b.tube('body',[[0,1.82,.48],[.08,1.70,.57],[0,1.58,.60]],.038,.009,12,8);
    },16);
  }else if(kind==='veilboss'){
    micro(b=>{
      for(const side of [-1,1]){
        for(let i=0;i<3;i++){
          const y=1.82-i*.36;
          b.tube('cloth',[[side*.67,y,.90],[side*.82,y-.18,1.02],[side*.88,y-.38,1.08]],.023,.008,16,9);
          b.tube('bone',[[side*.88,1.72-i*.24,.42],[side*1.10,1.62-i*.24,.52],[side*1.22,1.47-i*.24,.40]],.032,.004,14,9);
        }
        b.ell('bronze',[side*1.08,2.05,.24],[.10,.13,.06],[0,side*.2,side*.25],.08,18,10);
      }
      b.band('iron',[0,2.25,.32],.42,.025,[0,0,0],Math.PI*1.35,[1,1,.72]);
    },20);
  }else if(kind==='oracleboss'){
    micro(b=>{
      // Stay outside the central eye and the six independently targetable eyes.
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a);
        b.tube('bone',[[x*3.18,y*3.18,.04],[x*3.34,y*3.34,.12],[x*3.48,y*3.48,-.08]],.043,.003,13,9);
      }
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        b.ell('bronze',[Math.cos(a)*3.12,Math.sin(a)*3.12,.08],[.085,.12,.045],[0,0,a],.07,16,10);
      }
    },22);
  }

}
