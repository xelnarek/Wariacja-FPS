import * as THREE from 'three/webgpu';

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
 const base=new THREE.BoxGeometry(1,1,1).toNonIndexed(),p=base.getAttribute('position'),n=base.getAttribute('normal'),u=base.getAttribute('uv');
 const matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),v=new THREE.Vector3(),nv=new THREE.Vector3();
 const paths=pointedArchPaths();
 for(const path of paths)for(let i=0;i<12;i++){
  const a=path.getPointAt(i/12),b=path.getPointAt((i+1)/12),c=a.clone().add(b).multiplyScalar(.5),t=b.clone().sub(a);const length=t.length();
  matrix.compose(c,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),Math.atan2(t.y,t.x)),new THREE.Vector3(length-.016,.64,.76));normalMatrix.getNormalMatrix(matrix);
  for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k).applyMatrix4(matrix);nv.fromBufferAttribute(n,k).applyMatrix3(normalMatrix).normalize();pos.push(v.x,v.y,v.z);norm.push(nv.x,nv.y,nv.z);uv.push(u.getX(k),u.getY(k));}
 }
 base.dispose();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeBoundingSphere();return g;
}
// Sculpted wind-fold silhouette; static geometry moves on the existing bounded sway tick.
export function makeTatteredBanner():THREE.BufferGeometry {
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];const rows=22,cols=12;
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows;const width=.85*(1-.12*v);const rag=v**6*(.20*Math.cos(u*6*Math.PI)+.13*Math.sin(u*19));
  pos.push((u-.5)*width,-v*2.7+rag,.085*Math.sin(u*4*Math.PI+v*1.6)*(.35+v));uv.push(u,1-v);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;idx.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}

export function makeFlutedColumn(height:number):THREE.BufferGeometry {
 const p:number[]=[],uv:number[]=[],idx:number[]=[];
 const sides=72,rows=10;
 for(let j=0;j<=rows;j++)for(let i=0;i<=sides;i++){
  const t=j/rows,a=i/sides*Math.PI*2;
  const core=.42+.10*(1-t), flute=.021*Math.cos(a*12);
  const relief=.017*Math.sin(Math.PI*t)*Math.sin(Math.PI*t);
  const r=core+flute+relief;
  p.push(r*Math.cos(a),height*(t-.5),r*Math.sin(a));uv.push(i/sides*3,t*2);
 }
 for(let j=0;j<rows;j++)for(let i=0;i<sides;i++){const a=j*(sides+1)+i,b=a+1,c=a+sides+1,d=c+1;idx.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
