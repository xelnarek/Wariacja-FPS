import * as THREE from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Two curved ogive halves with true joints, separate stones and a moulded edge.
// Local endpoints nest into the existing asymmetric pillar capitals.
export function pointedArchPaths(){
 return [
  new THREE.CubicBezierCurve3(new THREE.Vector3(-2.4,6.42,0),new THREE.Vector3(-2.4,7.37,0),new THREE.Vector3(-.84,8.05,0),new THREE.Vector3(0,8.62,0)),
  new THREE.CubicBezierCurve3(new THREE.Vector3(0,8.62,0),new THREE.Vector3(.84,7.96,0),new THREE.Vector3(2.4,6.55,0),new THREE.Vector3(2.4,5.02,0))
 ];
}
export function makeArchMasonry():THREE.BufferGeometry {
 const pos:number[]=[],norm:number[]=[],uv:number[]=[];
 const base=new RoundedBoxGeometry(1,1,1,1,.065),p=base.getAttribute('position'),n=base.getAttribute('normal'),u=base.getAttribute('uv');
 const matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),v=new THREE.Vector3(),nv=new THREE.Vector3();
 const paths=pointedArchPaths();
 for(const path of paths)for(let i=0;i<16;i++){
  const a=path.getPointAt(i/16),b=path.getPointAt((i+1)/16),c=a.clone().add(b).multiplyScalar(.5),t=b.clone().sub(a);const length=t.length();
  matrix.compose(c,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),Math.atan2(t.y,t.x)),new THREE.Vector3(length-.016,.64,.76));normalMatrix.getNormalMatrix(matrix);
  for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k).applyMatrix4(matrix);nv.fromBufferAttribute(n,k).applyMatrix3(normalMatrix).normalize();pos.push(v.x,v.y,v.z);norm.push(nv.x,nv.y,nv.z);uv.push(u.getX(k),u.getY(k));}
 }
 base.dispose();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeBoundingSphere();return g;
}
// Sculpted wind-fold silhouette; static geometry moves on the existing bounded sway tick.
export function makeTatteredBanner():THREE.BufferGeometry {
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];const rows=32,cols=20;
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows;const width=.85*(1-.12*v);const rag=v**6*(.20*Math.cos(u*6*Math.PI)+.13*Math.sin(u*19));
  pos.push((u-.5)*width,-v*2.7+rag,.085*Math.sin(u*4*Math.PI+v*1.6)*(.35+v));uv.push(u,1-v);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;idx.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}

export function makeFlutedColumn(height:number):THREE.BufferGeometry {
 const p:number[]=[],uv:number[]=[],idx:number[]=[];
 const sides=96,rows=18;
 for(let j=0;j<=rows;j++)for(let i=0;i<=sides;i++){
  const t=j/rows,a=i/sides*Math.PI*2;
  const core=.42+.10*(1-t), flute=.026*Math.cos(a*12);
  const relief=.023*Math.sin(Math.PI*t)**2 + .009*Math.sin(t*Math.PI*8)*Math.sin(Math.PI*t);
  const r=core+flute+relief;
  p.push(r*Math.cos(a),height*(t-.5),r*Math.sin(a));uv.push(i/sides*3,t*2);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<sides;i++){const a=j*(sides+1)+i,b=a+1,c=a+sides+1,d=c+1;idx.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}

export function makeStoneWing():THREE.BufferGeometry {
 const path=new THREE.Shape();
 path.moveTo(.12,-.32);path.bezierCurveTo(.47,-.6,.91,-.38,1.14,-.10);
 path.bezierCurveTo(1.48,.24,1.41,.63,1.28,.76);
 path.bezierCurveTo(.98,.56,.47,.54,.12,.19);path.closePath();
 const g=new THREE.ExtrudeGeometry(path,{depth:.15,curveSegments:28,steps:1,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:4});
 g.translate(0,0,-.075);return g;
}
export function makeStoneWingRibs():THREE.BufferGeometry {
 const parts:THREE.BufferGeometry[]=[];
 // Individual raised folds of a folded, incomplete stone wing.
 for(let i=0;i<7;i++){
  const t=i/6,x=.35+t*.83, y=-.30+t*.62;
  const c=new THREE.CatmullRomCurve3([new THREE.Vector3(.16,.10,.08),new THREE.Vector3(x*.6,y*.5+.15,.125),new THREE.Vector3(x,y,.10)]);
  parts.push(new THREE.TubeGeometry(c,24,.035+(1-t)*.012,12,false));
 }
 const positions:number[]=[],normals:number[]=[],uv:number[]=[],index:number[]=[];
 for(const p of parts){const off=positions.length/3,vs=p.getAttribute('position'),ns=p.getAttribute('normal'),us=p.getAttribute('uv');
  for(let i=0;i<vs.count;i++){positions.push(vs.getX(i),vs.getY(i),vs.getZ(i));normals.push(ns.getX(i),ns.getY(i),ns.getZ(i));uv.push(us.getX(i),us.getY(i));}
  for(let i=0;i<p.index!.count;i++)index.push(off+p.index!.getX(i));p.dispose();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeBoundingSphere();return g;
}

/** One batched distant silhouette of drowned cathedrals / dock towers.
 * Behind the outer rim: actual 3D parallax, no collider or shadow cost. */
export function makeDistantArchitecture(radius:number,style:string){
  const pos:number[]=[],norm:number[]=[],cols:number[]=[];
  const scratch=new THREE.Vector3(),normal=new THREE.Vector3(),matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3();
  const tint=new THREE.Color(style==='port'?0x39464a:style==='city'?0x333042:style==='crypt'?0x373136:0x343e45);
  function add(g:THREE.BufferGeometry,x:number,y:number,z:number,rot:number,shade:number){
    const src=g.index?g.toNonIndexed():g;
    matrix.makeRotationY(rot);matrix.setPosition(x,y,z);normalMatrix.getNormalMatrix(matrix);
    const p=src.getAttribute('position'),n=src.getAttribute('normal');
    for(let i=0;i<p.count;i++){
      scratch.fromBufferAttribute(p,i).applyMatrix4(matrix);normal.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();
      pos.push(scratch.x,scratch.y,scratch.z);norm.push(normal.x,normal.y,normal.z);
      cols.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    if(src!==g)src.dispose();g.dispose();
  }
  for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2+.11+Math.sin(i*12.7)*.055;
    const r=radius*(1.60+.12*Math.sin(i*2.7));
    const x=Math.cos(a)*r,z=Math.sin(a)*r, h=16+Math.abs(Math.sin(i*22.9))*11,w=1.45+Math.abs(Math.cos(i*13.9))*1.65;
    const base=-12,top=base+h,rot=-a-Math.PI/2;
    const inX=-Math.cos(a),inZ=-Math.sin(a),sideX=Math.cos(rot),sideZ=-Math.sin(rot);
    const facade=(offset:number,y:number,depth:number,g:THREE.BufferGeometry,shade:number)=>add(g,x+inX*depth+sideX*offset,y,z+inZ*depth+sideZ*offset,rot,shade);
    add(new THREE.BoxGeometry(w,h,w*.85),x,base+h/2,z,rot,.66);
    // Stepped mouldings and tiny pinnacles form a gothic rather than pyramidal silhouette.
    for(const level of [.30,.66,.94])add(new THREE.BoxGeometry(w*(1.10+level*.045),.23,w*.98),x,base+h*level,z,rot,.90);
    add(new THREE.BoxGeometry(w*1.12,.34,w),x,top+.05,z,rot,.82);
    const roofH=5.0+Math.abs(Math.sin(i))*5.5;
    add(new THREE.ConeGeometry(w*.58,roofH,8),x,top+roofH/2,z,rot,.61);
    add(new THREE.ConeGeometry(w*.11,1.8,5),x,top+roofH+.78,z,rot,.76);
    for(const dir of [-1,1]){
      const ch=h*(.55+dir*.06);
      const ox=sideX*w*.63*dir, oz=sideZ*w*.63*dir;
      add(new THREE.BoxGeometry(w*.28,ch,w*.46),x+ox,base+ch/2,z+oz,rot,.54);
      add(new THREE.ConeGeometry(w*.20,3.8,6),x+ox,base+ch+1.6,z+oz,rot,.57);
      facade(dir*w*.39,base+h*.55,w*.43,new THREE.BoxGeometry(w*.105,h*.82,.23),.96);
      facade(dir*w*.38,top+.55,w*.43,new THREE.ConeGeometry(w*.13,1.8,6),.89);
    }
    // Real pointed recessed window silhouettes facing the arena.
    for(const level of [.40,.72]){
      const ww=w*.29,wh=h*.14;
      const shape=new THREE.Shape();
      shape.moveTo(-ww/2,-wh*.52);shape.lineTo(ww/2,-wh*.52);
      shape.lineTo(ww/2,wh*.16);shape.quadraticCurveTo(ww/2,wh*.42,0,wh*.60);
      shape.quadraticCurveTo(-ww/2,wh*.42,-ww/2,wh*.16);shape.closePath();
      facade(0,base+h*level,w*.427,new THREE.ShapeGeometry(shape,6),.24);
      facade(0,base+h*level,w*.435,new THREE.BoxGeometry(w*.035,wh*.93,.04),.82);
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.computeBoundingSphere();return geo;
}
