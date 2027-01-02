import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { castRelief } from './relicCraft';
import type { FocusMode } from './types';

/** Original ornamental geometry for the fictional relics. Every detail is
 * part of the actual 3D surface, not a billboard or a gameplay collider. */
export type ReliefId=FocusMode|'mercuryLeft'|'mercuryRight'|'wand'|'cylinder';
export interface ArmoryReliefMaterials {
  metal:THREE.Material;
  patina:THREE.Material;
  bone:THREE.Material;
  dark:THREE.Material;
}
type Vec=readonly[number,number,number];
const ZERO:Vec=[0,0,0],ONE:Vec=[1,1,1];
class Forge {
  private bins=new Map<THREE.Material,THREE.BufferGeometry[]>();
  private transform=new THREE.Object3D();
  constructor(private parent:THREE.Object3D,private name:string,private m:ArmoryReliefMaterials){}
  piece(g:THREE.BufferGeometry,mat:THREE.Material,pos:Vec=ZERO,rot:Vec=ZERO,sc:Vec=ONE){
    this.transform.position.set(...pos);this.transform.rotation.set(...rot);this.transform.scale.set(...sc);this.transform.updateMatrix();
    g.applyMatrix4(this.transform.matrix); if(g.index){const flat=g.toNonIndexed();g.dispose();g=flat;}
    const bin=this.bins.get(mat)??[];bin.push(g);this.bins.set(mat,bin);
  }
  rib(points:Vec[],r:number,mat=this.m.patina,steps=24,sides=8){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    this.piece(new THREE.TubeGeometry(curve,steps,r,sides,false),mat);
  }
  cusp(points:Vec[],start:number,end:number,mat=this.m.bone,steps=20,sides=10){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const g=new THREE.TubeGeometry(curve,steps,start,sides,false);
    const p=g.getAttribute('position'),center=new THREE.Vector3(),v=new THREE.Vector3();
    for(let i=0;i<=steps;i++){
      const t=i/steps;curve.getPointAt(t,center);
      const taper=(start*(1-t)**.82+end*t)/start;
      for(let j=0;j<=sides;j++){
        const k=i*(sides+1)+j;v.fromBufferAttribute(p,k).sub(center).multiplyScalar(taper).add(center);p.setXYZ(k,v.x,v.y,v.z);
      }
    }
    g.computeVertexNormals();this.piece(g,mat);
  }
  rivet(pos:Vec,size=.005,mat=this.m.patina,rot:Vec=ZERO){
    this.piece(new THREE.SphereGeometry(size,10,7),mat,pos,rot,[1,.48,1]);
  }
  ring(pos:Vec,r:number,t=.004,mat=this.m.patina,rot:Vec=ZERO){
    this.piece(new THREE.TorusGeometry(r,t,8,36),mat,pos,rot);
  }
  // Bevelled silhouette plaques; sides catch light independently of the face.
  shield(pos:Vec,width:number,height:number,rot:Vec,mat=this.m.metal){
    const s=new THREE.Shape();s.moveTo(0,height*.54);
    s.bezierCurveTo(width*.16,height*.34,width*.50,height*.45,width*.48,height*.14);
    s.bezierCurveTo(width*.42,-height*.20,width*.16,-height*.44,0,-height*.54);
    s.bezierCurveTo(-width*.16,-height*.44,-width*.42,-height*.20,-width*.48,height*.14);
    s.bezierCurveTo(-width*.5,height*.45,-width*.16,height*.34,0,height*.54);
    const g=new THREE.ExtrudeGeometry(s,{depth:.0025,curveSegments:12,bevelEnabled:true,bevelSegments:3,bevelSize:.0018,bevelThickness:.0017});
    g.translate(0,0,-.00125);this.piece(g,mat,pos,rot);
  }
  forgedBand(pos:Vec,r:number,rot:Vec=ZERO,width=.020){
    this.piece(castRelief([[r-.002,-width/2],[r+.003,-width*.39],[r+.001,-width*.20],
      [r+.005,0],[r+.001,width*.20],[r+.003,width*.39],[r-.002,width/2]],44,2,12,.028),this.m.patina,pos,rot);
  }
  toothRow(x:number,y:number,z:number,side:number,count=4){
    for(let i=0;i<count;i++){
      const p=z-i*.026;
      this.cusp([[x,y,p],[x+side*.009,y+.009,p-.011],[x+side*.007,y+.005,p-.021]],.0058,.001,this.m.bone,11,8);
    }
  }
  finish(){
    let tris=0;
    for(const [mat,parts] of this.bins){
      const combined=mergeGeometries(parts);
      parts.forEach(g=>g.dispose());
      if(!combined)throw Error('Relief batch incompatible');
      combined.computeBoundingSphere();combined.computeBoundingBox();
      const mesh=new THREE.Mesh(combined,mat);mesh.name='ForgedRelief_'+this.name+'_'+mat.uuid.slice(0,8);
      this.parent.add(mesh);tris+=combined.getAttribute('position').count/3;
    }
    return tris;
  }
}

/** Mounted beside the existing animated pieces, preserving all weapon timing,
 * reload pivots, grip scale and muzzle positions. Geometry is merged by
 * original PBR material in a handful of static draws. */
export function attachArmoryRelief(parent:THREE.Object3D,id:ReliefId,m:ArmoryReliefMaterials){
  const f=new Forge(parent,id,m);
  const xRot:Vec=[Math.PI/2,0,0],sideRot:Vec=[0,Math.PI/2,Math.PI/2];
  switch(id){
    case 'daggers':
      // Ribbed oxidized receiver and open Gothic tracery along the upper shroud.
      for(const s of [-1,1]){
        f.shield([s*.027,.013,-.065],.085,.036,[0,s*Math.PI/2,Math.PI/2],m.dark);
        f.rib([[s*.030,.019,.079],[s*.036,.025,.026],[s*.035,.024,-.042],[s*.030,.018,-.085]],.004,m.patina,27,10);
        f.cusp([[s*.022,.043,-.102],[s*.028,.052,-.15],[s*.018,.047,-.202]],.006,.001,m.bone);
        for(let i=0;i<5;i++)f.rivet([s*.025,.024,-.092+i*.029],.0042,m.bone,[0,0,Math.PI/2]);
        f.rib([[s*.020,-.063,.06],[s*.026,-.10,.084],[s*.021,-.131,.12]],.0045,m.patina,20);
      }
      f.forgedBand([0,.018,-.386],.030,xRot,.018);
      f.forgedBand([0,.018,-.166],.030,xRot,.019);
      f.ring([0,.018,-.437],.022,.003,m.dark);
      f.rib([[0,.054,-.14],[0,.057,-.267],[0,.055,-.353]],.004,m.metal,28);
      break;
    case 'cylinder':
      // Individual embossed flutes visibly rotate with the chamber assembly.
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3, at=(r:number,z:number)=>[r*Math.cos(a),r*Math.sin(a),z] as const;
        f.rib([at(.046,-.034),at(.049,-.015),at(.049,.016),at(.046,.036)],.0036,m.patina,18,8);
        f.rivet(at(.049,.024),.004,m.bone,[0,0,a]);
      }
      f.forgedBand([0,0,-.042],.046,xRot,.014);
      break;
    case 'lance':
      // Scalloped black-iron flared muzzle, etched ribs and ivory talons near breech.
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,p=(r:number,z:number)=>[r*Math.cos(a),.014+r*Math.sin(a),z] as const;
        f.rib([p(.043,-.381),p(.057,-.424),p(.076,-.484),p(.087,-.512)],.0045,m.metal,24,9);
        f.rivet(p(.061,-.447),.0047,m.patina,[a,0,0]);
      }
      f.forgedBand([0,.014,-.503],.087,xRot,.016);
      f.forgedBand([0,.014,-.299],.037,xRot,.024);
      for(const s of [-1,1]){
        f.shield([s*.039,.013,-.125],.105,.044,[0,s*Math.PI/2,Math.PI/2],m.dark);
        f.rib([[s*.042,.03,-.082],[s*.043,.037,-.151],[s*.044,.022,-.195]],.004,m.patina,24);
        f.toothRow(s*.037,.025,-.104,s,3);
      }
      break;
    case 'scythe':
      // Arc-shaped laminates and split bone filigree atop the bow limbs.
      for(const s of [-1,1]){
        f.cusp([[s*.028,.027,-.322],[s*.13,.039,-.354],[s*.22,.043,-.326],[s*.286,.031,-.269]],.010,.002,m.bone,35,12);
        f.rib([[s*.047,.029,-.326],[s*.148,.034,-.354],[s*.24,.030,-.318]],.006,m.patina,26,10);
        f.cusp([[s*.13,.020,-.348],[s*.165,.048,-.352],[s*.198,.035,-.329]],.008,.001,m.metal,16,10);
        f.shield([s*.032,.011,-.085],.09,.042,[0,s*Math.PI/2,Math.PI/2],m.dark);
        for(let i=0;i<5;i++)f.rivet([s*.023,.025,-.06-i*.060],.004,m.patina);
      }
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        f.cusp([[.042,.022+Math.cos(a)*.024,.05+Math.sin(a)*.024],[.052,.022+Math.cos(a)*.048,.05+Math.sin(a)*.048]],.0033,.002,m.metal,10,8);
      }
      break;
    case 'emberstar':
      // Crown of ossuary lancets, real claw-shaped bronze ribs around the coal.
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,p=(r:number,y:number,b=a)=>[r*Math.cos(b),y,r*Math.sin(b)] as const;
        f.cusp([p(.068,-.066),p(.105,-.027),p(.112,.032),p(.082,.069),p(.063,.092,a+.11)],.008,.002,m.patina,28,10);
        f.cusp([p(.081,-.037),p(.101,-.055),p(.104,-.073,a+.12)],.007,.0015,m.bone,14,9);
        f.rivet(p(.108,-.009),.0047,m.metal,[0,0,a]);
      }
      f.forgedBand([0,-.064,0],.065,ZERO,.022);
      f.forgedBand([0,.025,0],.106,ZERO,.012);
      break;
    case 'stormorb':
      // Real raised leather-binding relief, corner bosses and marginal glyphs.
      for(const s of [-1,1]){
        const x=s*.059;
        for(const z of [-.070,.070]){
          f.shield([x,.020,z],.037,.033,[-Math.PI/2,0,.4*s],m.patina);
          f.rivet([x,.025,s*z],.0048,m.bone);
        }
        // Open filigree glyph: visible from viewmodel and turntable.
        f.rib([[x-.028,.034,-.042],[x,.037,-.052],[x+.026,.034,-.031],[x+.017,.036,.014],[x-.025,.034,.044]],.0025,m.dark,26,8);
        for(let i=0;i<5;i++)f.rib([[x-.029,.031,-.035+i*.016],[x-.009,.035,-.034+i*.016],[x+.008,.033,-.035+i*.016]],.0015,m.patina,12,7);
      }
      for(let i=0;i<7;i++){
        const z=-.072+i*.024;
        f.rib([[-.011,-.002,z],[0,.008,z],[.011,-.002,z]],.0028,m.patina,12,8);
      }
      break;
    case 'wand':
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3, p=(r:number,z:number)=>[.085+r*Math.cos(a),.028+r*Math.sin(a),z] as const;
        f.cusp([p(.025,-.309),p(.043,-.348),p(.039,-.388),p(.022,-.403)],.0055,.0012,m.bone,20,10);
      }
      f.forgedBand([.085,.024,-.320],.031,xRot,.017);
      break;
    case 'halberd':
      // Dark steel socket plates and bone tendons on the executioner's relic;
      // shape stays inside the original swing silhouette.
      for(const s of [-1,1]){
        f.shield([s*.024,.011,-.382],.13,.061,[0,s*Math.PI/2,Math.PI/2],m.dark);
        f.rib([[s*.026,.022,-.294],[s*.031,.035,-.356],[s*.031,.046,-.414],[s*.023,.025,-.483]],.005,m.patina,28,10);
        f.cusp([[s*.024,.027,-.428],[s*.039,.057,-.467],[s*.02,.042,-.508]],.009,.0015,m.bone,19,10);
        for(let i=0;i<4;i++)f.rivet([s*.029,.017,-.342-i*.034],.004,m.patina,[0,0,Math.PI/2]);
      }
      f.forgedBand([0,.001,-.407],.037,xRot,.022);
      f.forgedBand([0,-.018,-.258],.029,xRot,.022);
      break;
    case 'mercuryLeft':
    case 'mercuryRight':{
      const x=id==='mercuryLeft'?-.11:.09;
      const s=id==='mercuryLeft'?-1:1;
      // Mirrored twin relics: lancet-shaped plate, mercury channels and a
      // split ivory brace. All geometry follows its own recoil group.
      f.shield([x+s*.021,.014,-.11],.109,.035,[0,s*Math.PI/2,Math.PI/2],m.dark);
      for(let j=0;j<2;j++)f.rib([[x+s*(.015+j*.006),.039,-.13],[x+s*(.015+j*.006),.045,-.245],[x+s*(.012+j*.005),.039,-.342]],.0032,m.patina,24);
      for(let i=0;i<5;i++)f.rivet([x+s*.021,.035,-.153-i*.031],.0032,m.bone);
      f.cusp([[x+s*.015,.006,-.074],[x+s*.025,-.022,-.044],[x+s*.018,-.077,-.012]],.006,.0015,m.bone,20,10);
      f.forgedBand([x,.020,-.389],.023,xRot,.016);
      f.forgedBand([x,.020,-.176],.024,xRot,.016);
      break;}
    case 'plaguebell':
      // Worn fluted bell rim and vertical skull-mask tracery; forged relief
      // sits on the existing hollow shell without filling its aperture.
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4, p=(r:number,y:number,b=a)=>[r*Math.cos(b),y,-.26+r*Math.sin(b)] as const;
        f.cusp([p(.048,.067),p(.067,.018),p(.086,-.035),p(.119,-.078),p(.138,-.098)],.0066,.002,m.patina,24,10);
        f.cusp([p(.077,-.039),p(.101,-.065),p(.122,-.077,a+.09)],.0055,.001,m.bone,14,9);
        f.rivet(p(.123,-.092),.0046,m.dark,[0,0,a]);
      }
      f.forgedBand([0,-.103,-.26],.134,ZERO,.016);
      f.forgedBand([0,-.030,-.26],.077,ZERO,.015);
      break;
    case 'mercurypistol': break;
  }
  return f.finish();
}
