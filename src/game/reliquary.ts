import * as THREE from 'three/webgpu';
import type { RelicKind } from './types';

// All six silhouettes share the altar's metals. Shape cutouts leave the
// background visible through the sigils even on the lowest lighting preset.
export function relicIcon(kind: RelicKind, enamel: THREE.Material, metal: THREE.Material) {
  const icon = new THREE.Group();
  function plate(shape: THREE.Shape, material = enamel) {
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
      depth:0.065, bevelEnabled:true, bevelThickness:0.018, bevelSize:0.014,
      bevelSegments:2, curveSegments:12,
    }),material);
    mesh.position.z = -0.035;
    icon.add(mesh);
    return mesh;
  }
  const s = new THREE.Shape();
  if (kind === 'bloodfury') {
    s.moveTo(0,-0.41);
    s.bezierCurveTo(-0.88,0.25,-0.22,0.54,0,0.22);
    s.bezierCurveTo(0.22,0.54,0.88,0.25,0,-0.41);
    plate(s);
    const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.06,0.98,7),metal);
    thorn.rotation.z = -0.52;
    thorn.position.z = 0.08;
    icon.add(thorn);
  } else if (kind === 'chrono') {
    const sand = new THREE.LatheGeometry([
      new THREE.Vector2(0,-0.35), new THREE.Vector2(0.22,-0.35),
      new THREE.Vector2(0.18,-0.21), new THREE.Vector2(0.024,-0.015),
      new THREE.Vector2(0.024,0.015), new THREE.Vector2(0.18,0.21),
      new THREE.Vector2(0.22,0.35), new THREE.Vector2(0,0.35),
    ],16);
    icon.add(new THREE.Mesh(sand,enamel));
    for (const sign of [-1,1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29,0.29,0.055,12),metal);
      cap.position.y = sign * 0.37;
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.73,6),metal);
      column.position.x = sign * 0.26;
      icon.add(cap,column);
    }
  } else if (kind === 'aegis') {
    s.moveTo(0,0.41); s.lineTo(0.34,0.27);
    s.quadraticCurveTo(0.35,-0.21,0,-0.43);
    s.quadraticCurveTo(-0.35,-0.21,-0.34,0.27); s.closePath();
    plate(s,metal);
    const face = plate(s); face.scale.set(0.79,0.79,1); face.position.z += 0.04;
    const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.105),metal);
    stud.position.z = 0.12;
    icon.add(stud);
  } else if (kind === 'haste') {
    for (const side of [-1,1]) {
      const wing = new THREE.Shape();
      wing.moveTo(0.04*side,-0.33); wing.lineTo(0.04*side,0.13);
      wing.lineTo(0.44*side,0.36);
      for(let i=0;i<3;i++) {
        wing.lineTo((0.27-0.09*i)*side,0.08-i*0.18);
        wing.lineTo((0.38-0.09*i)*side,0.12-i*0.18);
      }
      wing.closePath(); plate(wing);
    }
  } else if (kind === 'veil') {
    s.moveTo(-0.46,0); s.quadraticCurveTo(0,0.53,0.46,0); s.quadraticCurveTo(0,-0.53,-0.46,0);
    const iris = new THREE.Path();
    iris.absarc(0,0,0.18,0,Math.PI*2,false);
    s.holes.push(iris);
    plate(s);
    const pupil = new THREE.Mesh(new THREE.OctahedronGeometry(0.15),metal);
    pupil.scale.x = 0.55;
    icon.add(pupil);
  } else {
    icon.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.19,1),metal));
    for (const angle of [-0.74,0.74]) {
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.41,0.034,6,32),enamel);
      orbit.rotation.set(1.09,0,angle,'ZXY');
      icon.add(orbit);
    }
  }
  return icon;
}
