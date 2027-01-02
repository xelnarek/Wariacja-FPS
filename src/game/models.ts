import {meleeProfile} from './meleeAttack';
import {ENEMY_INFO} from './types';
import {createArmorySurfaces,disposeArmorySurfaces,type ArmorySurfaceMaps} from './armoryMaterials';
import {sculptStock,castRelief,carvedShaft} from './relicCraft';
import {makeReliquaryShell,makeCenserCage,makeForgedBlade,makePageLayers} from './weaponSculpt';
import { attachGripGlove } from './weaponHands';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { visualMuzzle } from './weaponFeedback';
import { relicIcon } from './reliquary';
import { makeSpine } from './centipede';
import * as THREE from 'three/webgpu';
import {
  FOCUS_META,
  HERO_META,
  WEAPON_CHROMAS,
  WEAPON_SKINS,
  type EnemyKind,
  type FocusMode,
  type HeroId,
  type RelicKind,
  type WeaponChromaId,
  type WeaponSkinId,
} from './types';
import type { ProceduralTextures } from './textures';
import type { WeaponDropSpec } from './worldRules';
import { skinBossTentacle } from './bossMotion';
import { attachOrnament, makeOrnamentMaterial } from './weaponFinish';
import { attachArmoryRelief } from './armoryRelief';
import { sculptEnemyDetails } from './enemySculpt';
import { attachEnemyMorphology } from './enemyMorphology';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface EnemyMeshBundle {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  weakPoint: THREE.Object3D | null;
  weakMat: THREE.MeshStandardMaterial | null;
  telegraphRing: THREE.Mesh | null;
  parts: {
    spine?: ReturnType<typeof makeSpine>;
    ring?: THREE.Object3D;
    crown?: THREE.Object3D;
    jaw?: THREE.Object3D;
    mandibles?: THREE.Object3D[];
    tentacles?: THREE.Object3D[];
    bossJoints?: THREE.Bone[][];
    legs?: THREE.Object3D[];
    petals?: THREE.Object3D[];
    wings?: THREE.Object3D[];
    attackArms?: THREE.Object3D[];
    shield?: THREE.Object3D;
    bell?: THREE.Object3D;
    orbitEyes?: THREE.Object3D[];
    lane?: THREE.Mesh;
  };
  shadow: THREE.Mesh;
}

export interface GauntletRig {
  root: THREE.Group;
  bracerMat: THREE.MeshPhysicalMaterial;
  trimMat: THREE.MeshPhysicalMaterial;
  coreMat: THREE.MeshStandardMaterial;
  runeMat: THREE.MeshStandardMaterial;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  ring2: THREE.Mesh;
  fingers: THREE.Group[];
  flare: THREE.Mesh;
  flareMat: THREE.MeshBasicMaterial;
  flareCore: THREE.Mesh;
  flareCoreMat: THREE.MeshBasicMaterial;
  weaponForms: Record<FocusMode, THREE.Group>;
  poseWeapon: (mode:FocusMode, reload:number, kick:number, parity:number, time:number, motion:number) => void;
  syncMuzzle: (mode:FocusMode, parity:number) => void;
  revolverCylinder: THREE.Group;
  crossbowWheel: THREE.Mesh;
  censerHead: THREE.Group;
  tomePages: THREE.Group;
  slashRibbon: THREE.Mesh;
  slashRibbonMat: THREE.MeshBasicMaterial;
  setFocusVisual: (
    mode: FocusMode,
    evolved: boolean,
    skinId?: WeaponSkinId,
    chromaId?: WeaponChromaId
  ) => void;
}

function makeShadowDisc(tex: ProceduralTextures, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2.5, radius * 2.5);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.04;
  return mesh;
}

function makeTelegraphRing(radius: number, color: number): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius * 0.84, radius, 32);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.06;
  return mesh;
}

function makeTentacleChain(
  angle: number,
  radiusOffset: number,
  yStart: number,
  length: number,
  thickness: number,
  mat: THREE.Material,
  ringMat: THREE.Material,
  inward = false, skinBound = false
): THREE.Group {
  const root = new THREE.Group();
  root.position.set(Math.cos(angle) * radiusOffset, yStart, Math.sin(angle) * radiusOffset);
  const dirX = Math.cos(angle) * (inward ? -1 : 1);
  const dirZ = Math.sin(angle) * (inward ? -1 : 1);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(dirX * length * 0.22, -length * 0.3, dirZ * length * 0.22),
    new THREE.Vector3(dirX * length * 0.42 + dirZ * 0.14, -length * 0.65, dirZ * length * 0.42 - dirX * 0.14),
    new THREE.Vector3(dirX * length * 0.24, -length * 1.0, dirZ * length * 0.24),
  ]);
  // Keep the cross-section centred on its actual arc-length sample. The
  // old taper inferred arc length from Y and skewed the curved segments.
  const axial = 28, radial = 14;
  const tubeGeo = new THREE.TubeGeometry(curve, axial, thickness * 0.79, radial, false);
  const pos = tubeGeo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  for(let ring=0;ring<=axial;ring++){
    const t=ring/axial;curve.getPointAt(t,center);
    const taper=1-t*.86+Math.sin(t*Math.PI*9)*.055*(1-t);
    for(let i=0;i<=radial;i++){
      const idx=ring*(radial+1)+i;
      pos.setXYZ(idx,center.x+(pos.getX(idx)-center.x)*taper,center.y+(pos.getY(idx)-center.y)*taper,center.z+(pos.getZ(idx)-center.z)*taper);
    }
  }
  tubeGeo.computeVertexNormals();root.add(new THREE.Mesh(tubeGeo,mat));
  // Actual sculpted concave cups, not hollow decorative toruses. Static cups
  // are merged into one draw per moving limb. Cardinal cups stay independent
  // so its existing bone attachment contract remains valid.
  const cups:THREE.BufferGeometry[]=[];
  for(let j=1;j<=6;j++){
    const t=j*.131,pt=curve.getPointAt(t),sr=Math.max(.014,thickness*(.54-t*.40));
    const profile=[new THREE.Vector2(sr*.22,-sr*.07),new THREE.Vector2(sr*.68,-sr*.16),new THREE.Vector2(sr*.98,sr*.05),new THREE.Vector2(sr*.91,sr*.34),new THREE.Vector2(sr*.55,sr*.29),new THREE.Vector2(sr*.35,sr*.06),new THREE.Vector2(sr*.22,-sr*.07)];
    const geo=new THREE.LatheGeometry(profile,18).rotateX(Math.PI/2);
    const sucker=new THREE.Mesh(geo,ringMat);
    sucker.position.set(pt.x-dirX*sr*.50,pt.y,pt.z-dirZ*sr*.50);
    sucker.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(-dirX,0,-dirZ).normalize());
    if(skinBound)root.add(sucker);else {sucker.updateMatrix();geo.applyMatrix4(sucker.matrix);cups.push(geo);}
  }
  if(cups.length){const merged=mergeGeometries(cups);for(const g of cups)g.dispose();if(merged)root.add(new THREE.Mesh(merged,ringMat));}

  return root;
}

export function buildEnemyModel(kind: EnemyKind, tex: ProceduralTextures, visualSeed = 0): EnemyMeshBundle {
  const group = new THREE.Group();
  const parts: EnemyMeshBundle['parts'] = {};
  let weakPoint: THREE.Object3D | null = null;
  let weakMat: THREE.MeshStandardMaterial | null = null;
  let telegraphRing: THREE.Mesh | null = null;

  const isFlesh =
    kind === 'cultist' ||
    kind === 'prophet' ||
    kind === 'ripper' ||
    kind === 'wraith' ||
    kind === 'brute' ||
    kind === 'flagellant';
  const isChitin =
    kind === 'squid' || kind === 'rlyeh' || kind === 'mimic' || kind === 'arachnid' || kind === 'centipede';

  const bodyColor =
    kind === 'squid'
      ? 0x423354
      : kind === 'cultist'
        ? 0x5c2930
        : kind === 'rlyeh'
          ? 0x2e5249
          : kind === 'prophet'
            ? 0x452857
            : kind === 'hound'
              ? 0x36313d
              : kind === 'ripper'
                ? 0x543238
                : kind === 'mimic'
                  ? 0x593a24
                  : kind === 'wraith'
                    ? 0x2d424f
                    : kind === 'brute'
                      ? 0x592b2b
                      : kind === 'arachnid'
                        ? 0x2e3f3b
                        : kind === 'paladin'
                          ? 0x484e5e
                          : kind === 'flagellant'
                            ? 0x632119
                            : kind === 'gargoyle'
                              ? 0x3a3742
                              : kind === 'veilboss'
                                ? 0x52212e
                                : 0x2c3c52;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyColor).lerp(new THREE.Color(0xe9ddd1), 0.19),
    emissive: bodyColor,
    emissiveIntensity: 0.12,
    map: isFlesh ? tex.fleshMap : isChitin ? tex.chitinMap : tex.stoneMap,
    normalMap: isFlesh ? tex.fleshNormal : isChitin ? tex.chitinNormal : tex.stoneNormal,
    normalScale: new THREE.Vector2(1.3, 1.3),
    ...(isFlesh || isChitin ? {} : { roughnessMap: tex.stoneRough }),
    roughness: isChitin ? 0.59 : isFlesh ? 0.69 : 0.78,
    metalness: kind === 'paladin' || kind === 'veilboss' ? 0.52 : isChitin ? 0.10 : 0.03,
  });

  const darkRobeMat = new THREE.MeshStandardMaterial({
    map: tex.armory?.hide.map ?? tex.fleshMap,
    roughnessMap:tex.armory?.hide.rough,
    normalMap: tex.armory?.hide.normal ?? tex.stoneNormal,
    normalScale: new THREE.Vector2(0.92, 0.92),
    side:THREE.DoubleSide,
    color: kind === 'veilboss' ? 0x812533 : 0x664451,
    emissive: 0x210f12,
    emissiveIntensity: 0.55,
    roughness: 0.88,
    metalness: 0.06,
  });

  // Aged weathered ossuary bone (avoids flat chalk-white cartoon rings)
  const boneMat = new THREE.MeshStandardMaterial({
    map:tex.armory?.bone.map,
    roughnessMap:tex.armory?.bone.rough,
    normalMap:tex.armory?.bone.normal ?? tex.stoneNormal,
    normalScale: new THREE.Vector2(0.68, 0.68),
    color: 0xcbb38b,
    emissive: 0x402c18,
    emissiveIntensity: 0.23,
    roughness: 0.92,
    metalness: 0.05,
  });

  const bloodFleshMat = new THREE.MeshStandardMaterial({
    map: tex.fleshMap,
    normalMap: tex.fleshNormal,
    normalScale: new THREE.Vector2(1.45, 1.45),
    color: 0xb54b48,
    emissive: 0x260509,
    emissiveIntensity: 0.22,
    roughness: 0.57,
    metalness: 0.03,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x875f38,
    map: tex.bronzeMap,
    normalMap: tex.bronzeNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.42,
    metalness: 0.82,
  });

  const ironArmorMat = new THREE.MeshStandardMaterial({
    color: 0x888c96,
    map:tex.armory?.iron.map,
    roughnessMap:tex.armory?.iron.rough,
    normalMap:tex.armory?.iron.normal ?? tex.stoneNormal,
    normalScale: new THREE.Vector2(1.02, 1.02),
    roughness: 1.0,
    metalness: 0.60,
  });

  const socketMat = new THREE.MeshBasicMaterial({ color: 0x050307 });

  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe8ef,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.28,
  });

  // Multi-layered anatomical Eldritch eye (sclera, socket rim, glowing iris ring, dark slit pupil, clearcoat cornea)
  const makeAnatomicalEye = (
    radius: number,
    irisMat: THREE.Material,
    rimMat: THREE.Material,
    slit = true
  ): { root: THREE.Group; core: THREE.Mesh } => {
    const eg = new THREE.Group();
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.04, radius * 0.2, 12, 24),
      rimMat
    );
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.98, 18, 14), socketMat);
    bowl.scale.set(1.0, 1.0, 0.62);
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.92, 20, 16),
      new THREE.MeshStandardMaterial({
        map: tex.fleshMap,
        normalMap: tex.fleshNormal,
        color: 0x9c7b78,
        roughness: 0.28,
        metalness: 0.05,
      })
    );
    sclera.scale.set(1.0, 1.0, 0.74);
    sclera.position.z = radius * 0.1;

    const iris = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.42, radius * 0.15, 12, 24), irisMat);
    iris.position.z = radius * 0.74;

    const pupilGeo = slit
      ? new THREE.CylinderGeometry(radius * 0.09, radius * 0.04, radius * 0.66, 8)
      : new THREE.SphereGeometry(radius * 0.22, 12, 10);
    const pupil = new THREE.Mesh(pupilGeo, socketMat);
    pupil.scale.set(slit ? 1.0 : 1.0, slit ? 1.0 : 1.35, 0.35);
    pupil.position.z = radius * 0.78;

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.96, 20, 16), corneaMat);
    cornea.scale.set(1.0, 1.0, 0.78);
    cornea.position.z = radius * 0.14;

    eg.add(orbit, bowl, sclera, iris, pupil, cornea);
    return { root: eg, core: sclera };
  };

  // Sculpted fluted robe/cloak silhouette (28 radial segs)
  const makeDrapedRobe = (
    topR: number,
    waistR: number,
    hemR: number,
    height: number,
    folds: number,
    openEnd = false
  ): THREE.BufferGeometry => {
    const profile: THREE.Vector2[] = [];
    const steps = 26;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = (t - 0.5) * height;
      const r =
        t < 0.45
          ? THREE.MathUtils.lerp(hemR, waistR, THREE.MathUtils.smoothstep(t,0,.45))
          : THREE.MathUtils.lerp(waistR, topR, THREE.MathUtils.smoothstep(t,.45,1));
      const flare = i === 0 ? 1.08 : 1 + Math.sin(t * Math.PI * 2) * 0.04;
      profile.push(new THREE.Vector2(Math.max(0.03, r * flare), y));
    }
    const geo = new THREE.LatheGeometry(profile, 52);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const a = Math.atan2(pz, px);
      const t = Math.max(0, 1 - (py + height * 0.5) / height);
      const fold = 1 + Math.sin(a * folds + py * 0.8) * (0.055 + t * 0.12) + Math.sin(a * folds * 2.0 - py * 1.8) * (0.018 + t * 0.022) + Math.cos(a * 3 + py * .7)*.021;
      const hemJag = openEnd ? THREE.MathUtils.smoothstep(t,.82,1)*(Math.sin(a * (folds + 1))*.095+Math.sin(a * 3+.7)*.062) : 0;
      pos.setXYZ(i, px * fold, py + hemJag, pz * fold);
    }
    geo.computeVertexNormals();
    return geo;
  };

  if (kind === 'squid') {
    // 1. Kałamarnica Otchłani: organiczny płaszcz z płetwami bocznymi, anatomiczne oczy i macki
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xd97524,
      emissive: 0xc25814,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const mantleGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.03, 1.82),
        new THREE.Vector2(0.24, 1.62),
        new THREE.Vector2(0.54, 1.24),
        new THREE.Vector2(0.84, 0.72),
        new THREE.Vector2(0.92, 0.28),
        new THREE.Vector2(0.74, -0.05),
        new THREE.Vector2(0.54, -0.22),
      ].flatMap((point,i,profile)=>{
        if(i===profile.length-1)return [point];
        const next=profile[i+1];return [point,point.clone().lerp(next,.25),point.clone().lerp(next,.5),point.clone().lerp(next,.75)];
      }),
      52
    );
    const mp = mantleGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < mp.count; i++) {
      const px = mp.getX(i);
      const py = mp.getY(i);
      const pz = mp.getZ(i);
      const a = Math.atan2(pz, px);
      const ridge = 1 + Math.sin(a * 6 + py * 1.6) * 0.09 + Math.cos(py * 5) * 0.04 + Math.sin(a*12-py*2.7)*.027;
      mp.setXYZ(i, px * ridge, py, pz * ridge * (pz < 0 ? 1.22 : 0.94));
    }
    mantleGeo.computeVertexNormals();
    const mantle = new THREE.Mesh(mantleGeo, bodyMat);
    group.add(mantle);

    // Sculpted lateral cranial fins on mantle crest
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.quadraticCurveTo(0.46, 0.45, 0.22, 0.88);
    finShape.quadraticCurveTo(0.06, 0.62, 0, 0.35);
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    for (const s of [-1, 1]) {
      const fin = new THREE.Mesh(finGeo, bloodFleshMat);
      fin.position.set(s * 0.36, 0.82, -0.18);
      fin.scale.x = s;
      fin.rotation.y = s * -0.45;
      fin.rotation.z = s * -0.18;
      group.add(fin);
    }

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.11, 12, 28), bronzeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.08;
    group.add(collar);
    parts.crown = collar;

    const eyeSpecs = [
      { pos: [0.34, 0.48, 0.56], r: 0.18 },
      { pos: [-0.28, 0.65, 0.52], r: 0.14 },
      { pos: [0.02, 0.26, 0.68], r: 0.12 },
      { pos: [-0.52, 0.34, 0.4], r: 0.1 },
      { pos: [0.58, 0.22, 0.3], r: 0.095 },
    ];
    eyeSpecs.forEach((es, idx) => {
      const { root: eyeObj, core } = makeAnatomicalEye(es.r, weakMat!, bloodFleshMat, true);
      eyeObj.position.set(es.pos[0], es.pos[1], es.pos[2]);
      eyeObj.lookAt(es.pos[0] * 1.4, es.pos[1] + 0.08, es.pos[2] + 1.4);
      group.add(eyeObj);
      if (idx === 0) weakPoint = core;
    });

    for (const b of [-1, 1]) {
      const mandible = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 8), boneMat);
      mandible.rotation.x = Math.PI - 0.18;
      mandible.rotation.z = b * 0.26;
      mandible.position.set(b * 0.11, -0.24, 0.22);
      group.add(mandible);
    }

    const tentacles: THREE.Object3D[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tChain = makeTentacleChain(a, 0.5, -0.1, 1.85, 0.12, bodyMat, bloodFleshMat);
      group.add(tChain);
      tentacles.push(tChain);
    }
    parts.tentacles = tentacles;
  } else if (kind === 'cultist') {
    // 2. Oskórowany Kultysta: zgarbione ramiona, klatka z postarzonej kości, wyrzeźbiona maska czaszki, szpony
    weakMat = new THREE.MeshStandardMaterial({
      color: 0x8c1b19,
      emissive: 0xba2718,
      emissiveIntensity: 0.68,
      roughness: 0.24,
    });
    boneMat.color.setHex(0xc0ad8e);boneMat.emissiveIntensity=.19;
    darkRobeMat.color.setHex(0x3e3034);
    const robe = new THREE.Mesh(makeDrapedRobe(0.3, 0.4, 0.72, 1.56, 7, true), darkRobeMat);
    robe.position.y = 0.78;
    group.add(robe);

    const torsoCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.25, 0.68, 16),
      bloodFleshMat
    );
    torsoCore.position.set(0, 1.18, 0.04);
    group.add(torsoCore);

    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), darkRobeMat);
    shoulders.scale.set(1.38, 0.62, 0.92);
    shoulders.position.set(0, 1.48, 0.02);
    group.add(shoulders);

    const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.11, 10, 20), darkRobeMat);
    cowl.rotation.x = Math.PI / 2 - 0.22;
    cowl.position.set(0, 1.54, 0.04);
    group.add(cowl);

    // Recessed ossuary ribs seated cleanly against sinewy chest
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.25 - r * 0.015, 0.024, 8, 16, Math.PI), boneMat);
      rib.position.set(0, 0.98 + r * 0.11, 0.22);
      rib.rotation.x = Math.PI * 0.45;
      group.add(rib);
    }

    // Sculpted skull-mask with recessed eye sockets & bronze brow plate
    const skullGeo=new THREE.SphereGeometry(.24,30,22);
    const skullP=skullGeo.attributes.position;
    for(let i=0;i<skullP.count;i++){
      const x=skullP.getX(i),y=skullP.getY(i),z=skullP.getZ(i),t=y/.24;
      // Angular, collapsed maxilla and asymmetrical brow. Important: retain
      // the original skull object and separate eye target centre unchanged.
      const taper=t<-.12?.82+.15*(t+1):.98+.05*Math.sin(t*7);
      skullP.setXYZ(i,x*taper+.007*Math.sin(y*18),y-.014*Math.sin(x*12+z*9),z*(z>0?.96:1.04)+.008*Math.cos(y*18+x*7));
    }
    skullGeo.computeVertexNormals();
    const cranium = new THREE.Mesh(skullGeo,boneMat);
    cranium.scale.set(0.88, 1.10, 0.98);
    cranium.position.set(0, 1.78, 0.16);
    const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.18, 10), boneMat);
    jaw.position.set(0, 1.59, 0.23);
    const browPlate = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 8, 16, Math.PI), bronzeMat);
    browPlate.position.set(0, 1.81, 0.26);
    browPlate.rotation.x = -0.35;
    group.add(cranium, jaw, browPlate);
    // Split ossuary mitre keeps the mask visible above the collar.
    for (const side of [-1, 1]) {
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(side*.20,1.87,.018),new THREE.Vector3(side*.27,2.01,-.02),new THREE.Vector3(side*.34,side===1?2.16:2.08,-.075)]);
      const seg=14,rad=12,geo=new THREE.TubeGeometry(curve,seg,.077,rad,false),pos=geo.attributes.position;
      for(let j=0;j<=seg;j++){const c=curve.getPointAt(j/seg),k=1-.97*j/seg;for(let i=0;i<=rad;i++){const ix=j*(rad+1)+i;pos.setXYZ(ix,c.x+(pos.getX(ix)-c.x)*k,c.y+(pos.getY(ix)-c.y)*k,c.z+(pos.getZ(ix)-c.z)*k);}}
      geo.computeVertexNormals();group.add(new THREE.Mesh(geo,boneMat));
    }

    for (const sx of [-0.085, 0.085]) {
      const sock = new THREE.Mesh(new THREE.SphereGeometry(0.061, 16, 12), socketMat);
      sock.position.set(sx, 1.78, 0.388);sock.scale.set(1.35,.67,.67);sock.rotation.z=sx>0?.20:-.20;
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), weakMat);
      glow.position.set(sx, 1.78, 0.418);glow.scale.set(.98,.40,.72);glow.rotation.z=sx>0?.20:-.20;
      group.add(sock, glow);
      if (sx > 0) weakPoint = glow;
    }

    parts.attackArms=[];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();pivot.position.set(side*.38,1.44,.04);
      const armCurve=new THREE.CatmullRomCurve3([
        new THREE.Vector3(0,0,0),new THREE.Vector3(side*.10,-.16,.28),new THREE.Vector3(side*.02,-.24,.64)
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve,22,.083,14,false),bloodFleshMat);
      const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(.104,.086,.16,18),bronzeMat);
      wristBand.rotation.x=Math.PI/2;wristBand.position.set(side*.02,-.24,.60);pivot.add(arm,wristBand);
      // Three sharply curved, bevelled talons in a single fitted hand assembly.
      const palm=new THREE.Mesh(new THREE.SphereGeometry(.115,18,14),boneMat);palm.scale.set(.95,.60,1.25);palm.position.set(side*.02,-.24,.73);pivot.add(palm);
      const shape=new THREE.Shape();shape.moveTo(-.027,0);shape.quadraticCurveTo(-.052,.19,.014,.39);shape.quadraticCurveTo(.075,.20,.034,0);shape.closePath();
      for(const fi of [-.072,0,.072]){
        const geometry=new THREE.ExtrudeGeometry(shape,{depth:.027,curveSegments:12,bevelEnabled:true,bevelSegments:2,bevelSize:.009,bevelThickness:.008});
        geometry.rotateX(Math.PI/2);
        const claw=new THREE.Mesh(geometry,ironArmorMat);claw.position.set(side*.02+fi,-.22,.78);claw.rotation.z=fi*2.7;pivot.add(claw);
      }
      group.add(pivot);parts.attackArms.push(pivot);
    }
  } else if (kind === 'rlyeh') {
    // 3. Sługa R’lyeh: pancerz głębinowy z grzebieniem grzbietowym, anatomiczne oko piersiowe
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xd97524,
      emissive: 0xb81a24,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const torsoGeo = new THREE.IcosahedronGeometry(0.92, 2);
    const tp = torsoGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) {
      const px = tp.getX(i);
      const py = tp.getY(i);
      const pz = tp.getZ(i);
      const ridge = 1 + Math.sin(px * 4.5 + py * 3.2) * 0.09;
      tp.setXYZ(i, px * 1.08 * ridge, py * 1.26, pz * 0.92 * ridge);
    }
    torsoGeo.computeVertexNormals();
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.y = 1.25;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), bodyMat);
    head.scale.set(1.0, 0.85, 1.15);
    head.position.set(0, 2.25, 0.25);
    group.add(head);

    const { root: chestEyeObj, core: chestCore } = makeAnatomicalEye(0.36, weakMat, bloodFleshMat, true);
    chestEyeObj.position.set(0, 1.26, 0.72);
    group.add(chestEyeObj);
    weakPoint = chestCore;

    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 8), boneMat);
      spike.position.set((i % 2 === 0 ? 1 : -1) * 0.22, 1.45 + i * 0.16, -0.52);
      spike.rotation.x = -0.62;
      group.add(spike);
    }

    const tentArm = makeTentacleChain(0.4, 0.85, 1.5, 2.2, 0.22, bodyMat, bloodFleshMat);
    tentArm.rotation.x = -0.8;
    group.add(tentArm);
    parts.tentacles = [tentArm];
    telegraphRing = makeTelegraphRing(2.6, 0x2e8f7b);
  } else if (kind === 'prophet') {
    // 4. Śpiewający Prorok: bogate szaty chóralne, złota stuła, relikwiarz i korona z 12 kolców
    weakMat = new THREE.MeshStandardMaterial({
      color: 0x9b4fd4,
      emissive: 0x6b22a8,
      emissiveIntensity: 1.05,
      roughness: 0.22,
    });
    const robe = new THREE.Mesh(makeDrapedRobe(0.32, 0.48, 0.86, 2.24, 8, true), darkRobeMat);
    robe.position.y = 0.22;
    group.add(robe);

    const stole = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.085, 10, 24), bronzeMat);
    stole.rotation.x = Math.PI / 2 - 0.15;
    stole.position.set(0, 1.2, 0.04);
    group.add(stole);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), boneMat);
    head.scale.set(0.9, 1.15, 0.96);
    head.position.set(0, 1.5, 0.06);
    const hood = new THREE.Mesh(makeDrapedRobe(0.06, 0.36, 0.44, 0.82, 6, false), bodyMat);
    hood.position.set(0, 1.66, -0.02);
    hood.rotation.x = -0.18;
    group.add(head, hood);

    const blindfold = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 18, Math.PI * 1.15), bloodFleshMat);
    blindfold.rotation.x = Math.PI * 0.48;
    blindfold.rotation.z = -0.08;
    blindfold.position.set(0, 1.52, 0.12);
    group.add(blindfold);

    const throatCage = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.03, 8, 18), bronzeMat);
    throatCage.position.set(0, 1.05, 0.42);
    const throatRelic = new THREE.Mesh(new THREE.OctahedronGeometry(0.23, 2), weakMat);
    throatRelic.position.set(0, 1.05, 0.42);
    group.add(throatCage, throatRelic);
    weakPoint = throatRelic;

    for (const s of [-1, 1]) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.38, 1.22, 0.04),
        new THREE.Vector3(s * 0.62, 1.06, 0.28),
        new THREE.Vector3(s * 0.54, 1.25, 0.56),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.068, 8, false), darkRobeMat);
      const handBell = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 10), bronzeMat);
      handBell.position.set(s * 0.54, 1.16, 0.58);
      group.add(arm, handBell);
    }

    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 1.55, -0.22);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.055, 12, 36), bronzeMat);
    haloGroup.add(halo);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.34, 6), bronzeMat);
      spoke.position.set(Math.cos(a) * 1.04, Math.sin(a) * 1.04, 0);
      spoke.rotation.z = a - Math.PI / 2;
      haloGroup.add(spoke);
    }
    group.add(haloGroup);
    parts.ring = haloGroup;
    telegraphRing = makeTelegraphRing(4.2, 0x8d45bf);
  } else if (kind === 'hound') {
    // 5. Ogar Cieni: muskularne ciało LatheGeometry, czaszka z żuchwą i rogiem, 4 łapy z dwoma stawami
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xd4222c,
      emissive: 0xb0121b,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const torsoProf = [
      new THREE.Vector2(0.04, -0.78),
      new THREE.Vector2(0.22, -0.58),
      new THREE.Vector2(0.26, -0.15),
      new THREE.Vector2(0.36, 0.32),
      new THREE.Vector2(0.34, 0.62),
      new THREE.Vector2(0.18, 0.78),
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoProf, 18);
    torsoGeo.rotateX(Math.PI / 2);
    torsoGeo.scale(0.88, 1.05, 1.0);
    const body = new THREE.Mesh(torsoGeo, bodyMat);
    body.position.y = 0.7;
    group.add(body);

    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.27 - Math.abs(i) * 0.02, 0.026, 8, 14), boneMat);
      rib.position.set(0, 0.68, i * 0.21);
      group.add(rib);
    }

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), boneMat);
    cranium.scale.set(0.85, 0.85, 1.35);
    cranium.position.set(0, 0.88, 0.84);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.38, 10), boneMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.82, 1.12);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.34), bloodFleshMat);
    lowerJaw.position.set(0, 0.71, 1.05);
    lowerJaw.rotation.x = 0.22;
    group.add(cranium, snout, lowerJaw);

    for (const sx of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), weakMat);
      eye.position.set(sx, 0.92, 1.0);
      group.add(eye);
    }

    const spineCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), weakMat);
    spineCore.position.set(0, 1.02, 0.16);
    group.add(spineCore);
    weakPoint = spineCore;

    const legs: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(sx * 0.28, 0.66, sz * 0.5);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.055, 0.38, 10), bodyMat);
        upper.position.set(0, -0.16, -0.05);
        upper.rotation.x = -0.3;
        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, 0.36, 10), boneMat);
        lower.position.set(0, -0.46, 0.02);
        lower.rotation.x = 0.24;
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 6), ironArmorMat);
        claw.position.set(0, -0.64, 0.09);
        claw.rotation.x = Math.PI * 0.55;
        pivot.add(upper, lower, claw);
        group.add(pivot);
        legs.push(pivot);
      }
    }
    parts.legs = legs;
  } else if (kind === 'ripper') {
    // 6. Rozdzieracz Kości: muskularny kat w masce z żelaza i wielkim tasakiem na łańcuchu
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xd97524,
      emissive: 0xb81a24,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const torsoGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.42, 0.0),
        new THREE.Vector2(0.48, 0.55),
        new THREE.Vector2(0.68, 1.15),
        new THREE.Vector2(0.74, 1.55),
        new THREE.Vector2(0.45, 1.8),
      ],
      22
    );
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.y = 0.2;
    group.add(torso);

    const apron = new THREE.Mesh(makeDrapedRobe(0.5, 0.52, 0.62, 1.25, 4, true), darkRobeMat);
    apron.position.set(0, 0.72, 0.08);
    group.add(apron);

    const ironHelm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.44, 14), ironArmorMat);
    ironHelm.position.set(0, 2.08, 0.08);
    group.add(ironHelm);

    const chestCage = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 18), ironArmorMat);
    chestCage.position.set(0, 1.34, 0.6);
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 2), weakMat);
    chestCore.position.set(0, 1.34, 0.62);
    group.add(chestCage, chestCore);
    weakPoint = chestCore;

    for (const s of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 8), ironArmorMat);
      spike.position.set(s * 0.64, 1.85, -0.05);
      spike.rotation.z = s * -0.4;
      const sk = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), boneMat);
      sk.scale.set(0.92, 1.12, 0.96);
      sk.position.set(s * 0.72, 2.04, -0.05);
      group.add(spike, sk);
    }

    const hookArm = new THREE.Group();
    hookArm.position.set(0.76, 1.4, 0.22);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.85, 12), bloodFleshMat);
    forearm.position.y = -0.35;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.25, 12), bronzeMat);
    bar.position.y = -0.65;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 12, 24, Math.PI * 1.25), ironArmorMat);
    hook.position.set(0, -1.25, 0.2);
    hookArm.add(forearm, bar, hook);
    group.add(hookArm);
    parts.bell = hookArm;

    telegraphRing = makeTelegraphRing(3.0, 0xcc1b24);
  } else if (kind === 'mimic') {
    // 7. Mimik Reliktu: rzeźbiona skrzynia z żeliwa i brązu ze sklepionym wiekiem, szponiastym językiem i oczami
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xd97524,
      emissive: 0xb81a24,
      emissiveIntensity: 1.05,
      roughness: 0.18,
    });
    const baseChest = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.72, 0.95), bodyMat);
    baseChest.position.y = 0.52;
    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 1.01), bronzeMat);
    trimBand.position.y = 0.48;
    const lockPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), bronzeMat);
    lockPlate.rotation.x = Math.PI / 2;
    lockPlate.position.set(0, 0.58, 0.49);
    group.add(baseChest, trimBand, lockPlate);

    const { root: palateEye, core: palateCore } = makeAnatomicalEye(0.28, weakMat, bloodFleshMat, true);
    palateEye.position.set(0, 0.92, 0.24);
    group.add(palateEye);
    weakPoint = palateCore;

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.92, -0.45);
    lidPivot.rotation.x = -0.58;
    const lidVault = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 1.34, 16, 1, false, 0, Math.PI),
      bodyMat
    );
    lidVault.rotation.z = Math.PI / 2;
    lidVault.position.set(0, 0.05, 0.45);
    const lidRim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 1.0), bronzeMat);
    lidRim.position.set(0, 0.04, 0.45);
    lidPivot.add(lidVault, lidRim);
    for (let f = -3; f <= 3; f++) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 6), boneMat);
      fang.position.set(f * 0.18, -0.1, 0.88);
      fang.rotation.x = Math.PI;
      lidPivot.add(fang);
    }
    group.add(lidPivot);
    parts.jaw = lidPivot;

    const tentacles: THREE.Object3D[] = [];
    for (let t = 0; t < 4; t++) {
      const a = (t / 4) * Math.PI * 2 + 0.3;
      const tc = makeTentacleChain(a, 0.28, 0.92, 1.35, 0.09, bloodFleshMat, boneMat);
      tc.rotation.x = 0.6;
      group.add(tc);
      tentacles.push(tc);
    }
    parts.tentacles = tentacles;
    telegraphRing = makeTelegraphRing(2.8, 0xd47a28);
  } else if (kind === 'wraith') {
    // 8. Widmo Katakumb: powłóczysty całun, czaszka w głębokim kapturze, żebra z kości i widmowy rdzeń
    weakMat = new THREE.MeshStandardMaterial({
      color: 0x3eb098,
      emissive: 0x227d6b,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const shroudMat = new THREE.MeshStandardMaterial({
      map: tex.fleshMap,
      normalMap: tex.fleshNormal,
      color: 0x162229,
      roughness: 0.84,
      metalness: 0.1,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const cloak = new THREE.Mesh(makeDrapedRobe(0.28, 0.48, 0.88, 2.15, 8, true), shroudMat);
    cloak.position.y = 0.46;
    group.add(cloak);

    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.25 - r * 0.025, 0.024, 8, 16, Math.PI), boneMat);
      rib.position.set(0, 0.9 + r * 0.14, 0.11);
      rib.rotation.x = Math.PI * 0.44;
      group.add(rib);
    }
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), boneMat);
    skull.scale.set(0.88, 1.16, 0.96);
    skull.position.set(0, 1.56, 0.08);
    const hood = new THREE.Mesh(makeDrapedRobe(0.06, 0.35, 0.44, 0.74, 6, false), darkRobeMat);
    hood.position.set(0, 1.72, 0.0);
    hood.rotation.x = -0.22;
    group.add(skull, hood);

    const wraithCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 2), weakMat);
    wraithCore.position.set(0, 1.15, 0.25);
    group.add(wraithCore);
    weakPoint = wraithCore;

    const wings: THREE.Object3D[] = [];
    for (const s of [-1, 1]) {
      const sleeveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.36, 1.38, 0.04),
        new THREE.Vector3(s * 0.66, 1.18, 0.24),
        new THREE.Vector3(s * 0.78, 0.68, 0.1),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(sleeveCurve, 12, 0.11, 10, false), shroudMat);
      group.add(arm);
      wings.push(arm);
    }
    parts.wings = wings;
  } else if (kind === 'centipede') {
    bodyMat.color.setHex(0x463336);
    weakMat = new THREE.MeshStandardMaterial({color:0xffcb70, emissive:0xe65716, emissiveIntensity:1.6});
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.61, 18, 12), bodyMat);
    head.position.y = 0.65;
    head.scale.set(1.12, 0.86, 1);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), weakMat);
    eye.position.set(0, 0.8, 0.55);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), darkRobeMat);
    pupil.position.set(0, 0.8, 0.75);
    pupil.scale.set(0.55, 1.75, 0.55);
    weakPoint = eye;
    const jaws = new THREE.Group();
    jaws.position.set(0, 0.51, 0.32);
    for (const sign of [-1, 1]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sign * 0.38, 0, 0), new THREE.Vector3(sign * 0.86, -0.2, 0.48),
        new THREE.Vector3(sign * 0.12, 0.04, 0.78));
      const fang = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.078, 6), boneMat);
      jaws.add(fang);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.86, 7), boneMat);
      horn.position.set(sign * 0.43, 1.15, 0);
      horn.rotation.set(-0.74, 0, -sign * 0.48);
      group.add(horn);
    }
    parts.jaw = jaws;
    group.add(head, eye, pupil, jaws);
    parts.spine = makeSpine(group, bodyMat, boneMat, bloodFleshMat);
    telegraphRing = makeTelegraphRing(1.24, 0xff932d);
    // Head lunge corridor (two narrow rails and arrow tip); no glowing wall.
    const lane = new THREE.Shape();
    lane.moveTo(-2.04,0);lane.lineTo(-2.04,0.82);lane.lineTo(0,1);lane.lineTo(2.04,0.82);
    lane.lineTo(2.04,0);lane.lineTo(1.88,0);lane.lineTo(1.88,0.80);lane.lineTo(0,0.97);
    lane.lineTo(-1.88,0.80);lane.lineTo(-1.88,0);lane.closePath();
    parts.lane = new THREE.Mesh(new THREE.ShapeGeometry(lane).rotateX(Math.PI/2),
      new THREE.MeshBasicMaterial({color:0xff6935,side:THREE.DoubleSide,transparent:true,opacity:0.87,depthWrite:false}));
    parts.lane.position.y=0.12;parts.lane.visible=false;
    telegraphRing.add(parts.lane);
    telegraphRing.visible = false;
  } else if (kind === 'brute') {
    group.scale.setScalar(1.3);
    // 9. Mięsisty Kolos: asymetryczna muskulatura, nity żelazne na ramieniu, odsłonięte serce i wielka maczuga
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xd92630,
      emissive: 0xa6101a,
      emissiveIntensity: 1.05,
      roughness: 0.22,
    });
    const torsoGeo = new THREE.IcosahedronGeometry(1.06, 2);
    const bp = torsoGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i++) {
      const px = bp.getX(i);
      const py = bp.getY(i);
      const pz = bp.getZ(i);
      const lump = 1 + Math.sin(px * 3.8 + py * 2.7) * 0.1;
      bp.setXYZ(i, px * 1.16 * lump, py * 1.24, pz * 0.96 * lump);
    }
    torsoGeo.computeVertexNormals();
    const torso = new THREE.Mesh(torsoGeo, bloodFleshMat);
    torso.position.y = 1.48;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), boneMat);
    head.scale.set(0.95, 1.12, 1.05);
    head.position.set(0, 2.34, 0.42);
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12), ironArmorMat);
    pauldron.scale.set(1.25, 0.72, 1.05);
    pauldron.position.set(-0.68, 2.18, 0.02);
    pauldron.rotation.z = 0.35;
    group.add(head, pauldron);

    const heartSocket = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 10, 20), boneMat);
    heartSocket.position.set(0.12, 1.48, 0.92);
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 2), weakMat);
    heart.position.set(0.12, 1.48, 0.96);
    group.add(heartSocket, heart);
    weakPoint = heart;

    // Massive spiked war-club arm
    const clubArm = new THREE.Group();
    clubArm.position.set(1.08, 1.62, 0.2);
    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.15, 14), bloodFleshMat);
    bicep.position.y = -0.5;
    const mace = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), ironArmorMat);
    mace.position.set(0, -1.16, 0.12);
    for (let sp = 0; sp < 6; sp++) {
      const a = (sp / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), boneMat);
      spike.position.set(Math.cos(a) * 0.42, -1.16, 0.12 + Math.sin(a) * 0.42);
      spike.rotation.z = -Math.cos(a) * Math.PI * 0.5;
      spike.rotation.x = Math.sin(a) * Math.PI * 0.5;
      clubArm.add(spike);
    }
    clubArm.add(bicep, mace);
    group.add(clubArm);
    parts.bell = clubArm;
    telegraphRing = makeTelegraphRing(5.2, 0xec4333);
    telegraphRing.visible = false;
  } else if (kind === 'arachnid') {
    // 10. Chitynowy Pajęczak: żłobiony pancerz, 5 błyszczących oczu, kły jadowe, 6 dwusegmentowych nóg
    weakMat = new THREE.MeshStandardMaterial({
      color: 0x62ba46,
      emissive: 0x2f7520,
      emissiveIntensity: 1.0,
      roughness: 0.22,
    });
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 16), bodyMat);
    thorax.scale.set(1.12, 0.72, 1.32);
    thorax.position.set(0, 0.68, 0.15);
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.64, 24, 18), weakMat);
    abdomen.scale.set(1.0, 0.88, 1.28);
    abdomen.position.set(0, 0.88, -0.7);
    group.add(thorax, abdomen);
    weakPoint = abdomen;

    for (let e = -2; e <= 2; e++) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(e === 0 ? 0.085 : Math.abs(e) === 1 ? 0.062 : 0.045, 10, 8),
        corneaMat
      );
      const glow = new THREE.Mesh(new THREE.SphereGeometry(e === 0 ? 0.072 : 0.05, 8, 8), bloodFleshMat);
      glow.position.set(e * 0.12, 0.78 + (e === 0 ? 0.04 : 0), 0.72 - Math.abs(e) * 0.04);
      eye.position.copy(glow.position).add(new THREE.Vector3(0, 0, 0.01));
      group.add(glow, eye);
    }

    for (const s of [-1, 1]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 8), boneMat);
      fang.position.set(s * 0.18, 0.56, 0.76);
      fang.rotation.x = Math.PI * 0.75;
      group.add(fang);
    }

    const legs: THREE.Object3D[] = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.42, 0.66, 0.35 - i * 0.35);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.048, 0.56, 10), bodyMat);
        upper.position.set(side * 0.26, 0.16, 0);
        upper.rotation.z = side * -1.05;
        const lower = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.78, 8), boneMat);
        lower.position.set(side * 0.58, -0.25, 0);
        lower.rotation.z = Math.PI + side * 0.18;
        pivot.add(upper, lower);
        group.add(pivot);
        legs.push(pivot);
      }
    }
    parts.legs = legs;
  } else if (kind === 'paladin') {
    // 11. Upadły Paladyn: wyprofilowana zbroja płytowa LatheGeometry, rogaty hełm, fazowana tarcza i miecz
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xe6842c,
      emissive: 0xa8420c,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const armorProf = [
      new THREE.Vector2(0.56, -0.78),
      new THREE.Vector2(0.44, -0.25),
      new THREE.Vector2(0.38, 0.05),
      new THREE.Vector2(0.58, 0.55),
      new THREE.Vector2(0.52, 0.78),
      new THREE.Vector2(0.28, 0.85),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(armorProf, 20), ironArmorMat);
    torso.position.y = 1.15;
    group.add(torso);

    const chestFissure = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), weakMat);
    chestFissure.position.set(0, 1.34, 0.55);
    group.add(chestFissure);
    weakPoint = chestFissure;

    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.52, 18), ironArmorMat);
    helm.position.set(0, 2.15, 0);
    group.add(helm);
    const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.065, 0.14), weakMat);
    visorSlit.position.set(0, 2.16, 0.24);
    group.add(visorSlit);
    for (const s of [-1, 1]) {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.2, 2.34, 0),
        new THREE.Vector3(s * 0.36, 2.58, 0.04),
        new THREE.Vector3(s * 0.28, 2.86, 0.12),
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 12, 0.048, 8, false), bronzeMat);
      group.add(horn);
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), bronzeMat);
      pauldron.scale.set(1.22, 0.72, 1.04);
      pauldron.position.set(s * 0.62, 1.78, 0);
      group.add(pauldron);
    }

    const shieldShape = new THREE.Shape();
    shieldShape.moveTo(0, -0.78);
    shieldShape.quadraticCurveTo(0.46, -0.45, 0.46, 0.52);
    shieldShape.lineTo(0, 0.68);
    shieldShape.lineTo(-0.46, 0.52);
    shieldShape.quadraticCurveTo(-0.46, -0.45, 0, -0.78);
    const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
    });
    const shield = new THREE.Mesh(shieldGeo, bronzeMat);
    shield.position.set(-0.66, 1.18, 0.44);
    shield.rotation.y = 0.28;
    const shieldCross = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.04), weakMat);
    shieldCross.position.set(0, -0.02, 0.14);
    const shieldBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.11, 0.04), weakMat);
    shieldBar.position.set(0, 0.18, 0.14);
    shield.add(shieldCross, shieldBar);
    group.add(shield);
    parts.shield = shield;

    const swordArm = new THREE.Group();
    swordArm.position.set(0.7, 1.38, 0.22);
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.065, 0.09), bronzeMat);
    hilt.position.y = 0.25;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 1), bronzeMat);
    pommel.position.y = 0.48;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.24, 12), darkRobeMat);
    grip.position.y = 0.36;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.075, 0.22);
    bladeShape.lineTo(0.075, 0.22);
    bladeShape.lineTo(0.055, -1.18);
    bladeShape.lineTo(0, -1.46);
    bladeShape.lineTo(-0.055, -1.18);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    bladeGeo.center();
    const blade = new THREE.Mesh(bladeGeo, ironArmorMat);
    blade.position.y = -0.58;
    blade.rotation.x = 0.42;
    swordArm.add(hilt, grip, pommel, blade);
    group.add(swordArm);
    parts.bell = swordArm;
    telegraphRing = makeTelegraphRing(3.1, 0xd47a28);
  } else if (kind === 'flagellant') {
    // 12. Biczownik Popiołów: żelazna korona cierniowa, fałdowane szaty, płonący cep-kadzielnica
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xff6e24,
      emissive: 0xd93814,
      emissiveIntensity: 1.15,
      roughness: 0.22,
    });
    const robe = new THREE.Mesh(makeDrapedRobe(0.28, 0.36, 0.72, 1.68, 8, true), darkRobeMat);
    robe.position.y = 0.84;
    group.add(robe);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.85, 18), bloodFleshMat);
    torso.position.y = 1.32;
    group.add(torso);

    const heartCage = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 10, 22), ironArmorMat);
    heartCage.position.set(0, 1.32, 0.22);
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 2), weakMat);
    heart.position.set(0, 1.32, 0.26);
    group.add(heartCage, heart);
    weakPoint = heart;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), boneMat);
    head.scale.set(0.92, 1.12, 0.96);
    head.position.set(0, 1.88, 0.04);
    group.add(head);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 10, 26), ironArmorMat);
    halo.position.set(0, 2.02, 0.02);
    halo.rotation.x = 0.32;
    group.add(halo);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.26, 6), bronzeMat);
      spike.position.set(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0);
      spike.rotation.z = a - Math.PI / 2;
      halo.add(spike);
    }
    parts.crown = halo;

    const flailArm = new THREE.Group();
    flailArm.position.set(0.54, 1.48, 0.14);
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.24, -0.35, 0.32),
      new THREE.Vector3(0.18, -0.78, 0.62),
    ]);
    const flailChain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 14, 0.032, 8, false), ironArmorMat);
    const censer = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), bronzeMat);
    censer.position.set(0.18, -0.82, 0.66);
    const emberCore = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), weakMat);
    emberCore.position.copy(censer.position);
    flailArm.add(flailChain, censer, emberCore);
    group.add(flailArm);
    parts.bell = flailArm;
    telegraphRing = makeTelegraphRing(2.8, 0xff5a1f);
  } else if (kind === 'gargoyle') {
    // 13. Kamienny Gargulec: skrzydła ExtrudeGeometry z fazą, bazaltowy tors, ogniste oczy i rogi
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xff8a24,
      emissive: 0xcc3f0c,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const torsoGeo = new THREE.SphereGeometry(0.54, 22, 18);
    torsoGeo.scale(1.05, 1.38, 0.88);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.y = 1.25;
    group.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.3, 0.85, 14), ironArmorMat);
    chestPlate.position.set(0, 1.36, 0.22);
    chestPlate.scale.set(1.0, 1.0, 0.55);
    group.add(chestPlate);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 2), bodyMat);
    head.position.set(0, 2.08, 0.24);
    group.add(head);

    for (const s of [-1, 1]) {
      const { root: eyeObj, core } = makeAnatomicalEye(0.11, weakMat, ironArmorMat, true);
      eyeObj.position.set(s * 0.14, 2.12, 0.48);
      group.add(eyeObj);
      if (s === 1) weakPoint = core;

      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.16, 2.28, 0.18),
        new THREE.Vector3(s * 0.36, 2.58, -0.05),
        new THREE.Vector3(s * 0.28, 2.86, -0.32),
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 12, 0.055, 8, false), bronzeMat);
      group.add(horn);
    }

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.65, 0.9, 1.65, 1.05);
    wingShape.quadraticCurveTo(1.38, 0.35, 1.15, -0.32);
    wingShape.quadraticCurveTo(0.7, -0.1, 0.45, -0.45);
    wingShape.quadraticCurveTo(0.22, -0.18, 0, 0);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    const wings: THREE.Object3D[] = [];
    for (const s of [-1, 1]) {
      const wPivot = new THREE.Group();
      wPivot.position.set(s * 0.32, 1.62, -0.18);
      const wMesh = new THREE.Mesh(wingGeo, bodyMat);
      wMesh.scale.x = s;
      wMesh.rotation.y = s * -0.22;
      wPivot.add(wMesh);
      group.add(wPivot);
      wings.push(wPivot);
    }
    parts.wings = wings;

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.72, -0.32),
      new THREE.Vector3(0.18, 0.42, -0.95),
      new THREE.Vector3(-0.12, 0.65, -1.42),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.065, 8, false), ironArmorMat);
    group.add(tail);
    telegraphRing = makeTelegraphRing(3.0, 0xd47a28);
  } else if (kind === 'veilboss') {
    // BOSS I: Kardynał Zgnilizny — warstwowe szaty, wielkie oko w piersi i złota mitra
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xd97524,
      emissive: 0xb81a24,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const cloak = new THREE.Mesh(makeDrapedRobe(0.68, 1.05, 1.78, 3.85, 10, true), darkRobeMat);
    cloak.position.y = 0.45;
    group.add(cloak);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.16, 12, 36), bronzeMat);
    frame.scale.set(1.0, 1.28, 0.72);
    frame.position.y = 1.2;
    group.add(frame);

    const { root: bossEyeObj, core: bossEyeCore } = makeAnatomicalEye(0.56, weakMat, bloodFleshMat, true);
    bossEyeObj.position.set(0, 1.55, 0.72);
    group.add(bossEyeObj);
    weakPoint = bossEyeCore;

    const crown = new THREE.Group();
    crown.position.y = 2.65;
    const mitreShape = new THREE.Shape();
    mitreShape.moveTo(-0.72, -0.55);
    mitreShape.quadraticCurveTo(-0.82, 0.35, 0, 1.22);
    mitreShape.quadraticCurveTo(0.82, 0.35, 0.72, -0.55);
    mitreShape.closePath();
    const mitreGeo = new THREE.ExtrudeGeometry(mitreShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    mitreGeo.center();
    const mitre = new THREE.Mesh(mitreGeo, bronzeMat);
    const mitreCrest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.25, 0.56), weakMat);
    mitreCrest.position.set(0, 0.12, 0);
    const mitreBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.56), weakMat);
    mitreBar.position.set(0, 0.25, 0);
    crown.add(mitre, mitreCrest, mitreBar);
    group.add(crown);
    parts.crown = crown;

    const tentacles: THREE.Object3D[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tChain = makeTentacleChain(a, 1.15, -0.3, 2.5, 0.18, bodyMat, bloodFleshMat, false, true);
      const tube=tChain.children[0] as THREE.Mesh;
      (parts.bossJoints??=[]).push(skinBossTentacle(tChain,tube,2.5));
      group.add(tChain);
      tentacles.push(tChain);
    }
    parts.tentacles = tentacles;
    telegraphRing = makeTelegraphRing(3.8, 0xcc1b24);
    const lane = new THREE.Shape();
    lane.moveTo(-2.95,0); lane.lineTo(-2.95,0.86); lane.lineTo(0,1);
    lane.lineTo(2.95,0.86); lane.lineTo(2.95,0); lane.lineTo(2.68,0);
    lane.lineTo(2.68,0.84); lane.lineTo(0,0.97);
    lane.lineTo(-2.68,0.84); lane.lineTo(-2.68,0); lane.closePath();
    parts.lane = new THREE.Mesh(new THREE.ShapeGeometry(lane).rotateX(Math.PI/2),
      new THREE.MeshBasicMaterial({color:0xff6935,side:THREE.DoubleSide,transparent:true,opacity:0.87,depthWrite:false}));
    parts.lane.position.y = 0.12;
    parts.lane.visible = false;
    telegraphRing.add(parts.lane);
  } else {
    // BOSS II: Awatar Zatopionego Oka — potężna wielowarstwowa anatomia oka otchłani z żyłami i powiekami
    weakMat = new THREE.MeshStandardMaterial({
      color: 0x34a88e,
      emissive: 0x227865,
      emissiveIntensity: 1.05,
      roughness: 0.18,
    });
    const { root: mainEye, core: mainCore } = makeAnatomicalEye(1.26, weakMat, bloodFleshMat, true);
    group.add(mainEye);
    weakPoint = mainCore;

    // Sculpted outer chitin eyelids framing the abyssal eye
    for (const sy of [-1, 1]) {
      const lid = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.14, 12, 32, Math.PI), bodyMat);
      lid.position.set(0, sy * 0.18, 0.35);
      lid.rotation.z = sy > 0 ? 0 : Math.PI;
      lid.rotation.x = sy * -0.32;
      group.add(lid);
    }

    const petalShape = new THREE.Shape();
    petalShape.moveTo(-0.55, 0.65);
    petalShape.quadraticCurveTo(-0.82, 2.05, 0, 3.38);
    petalShape.quadraticCurveTo(0.82, 2.05, 0.55, 0.65);
    petalShape.closePath();
    const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    const petals: THREE.Object3D[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.rotation.z = a;
      const petal = new THREE.Mesh(petalGeo, bodyMat);
      petal.position.set(0, 0.25, 0.14);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, 0.26), bronzeMat);
      trim.position.set(0, 1.85, 0.28);
      pivot.add(petal, trim);
      group.add(pivot);
      petals.push(pivot);
    }
    parts.petals = petals;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.15, 14, 60), bronzeMat);
    group.add(ring);
    parts.ring = ring;

    const orbitEyes: THREE.Object3D[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const orbEyeMat = new THREE.MeshStandardMaterial({
        color: 0xd97524,
        emissive: 0xb81a24,
        emissiveIntensity: 1.0,
        roughness: 0.2,
      });
      const { root: satObj, core: satCore } = makeAnatomicalEye(0.42, orbEyeMat, bronzeMat, true);
      satObj.position.set(Math.cos(a) * 2.75, Math.sin(a) * 2.75, 0.35);
      satCore.userData.eyeHp = 8;
      satCore.userData.eyeAlive = true;
      ring.add(satObj);
      orbitEyes.push(satObj);
    }
    parts.orbitEyes = orbitEyes;

    const crown = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 12, 48), bronzeMat);
    crown.rotation.x = Math.PI / 2;
    group.add(crown);
    parts.crown = crown;
    telegraphRing = makeTelegraphRing(4.2, 0x2e8f7b);
  }

  const intent=meleeProfile(kind);
  if(intent){
    // Ground marker shares the exact radius and angular sector used by damage.
    // Replace old decorative permanent ring; no extra per-frame allocation.
    if(telegraphRing){telegraphRing.geometry.dispose();(telegraphRing.material as THREE.Material).dispose();}
    const r=ENEMY_INFO[kind].radius+intent.reach,half=Math.acos(intent.arcCos);
    const warningGeo=new THREE.RingGeometry(r*.89,r,40,1,-Math.PI/2-half,half*2).rotateX(-Math.PI/2);
    telegraphRing=new THREE.Mesh(warningGeo,new THREE.MeshBasicMaterial({color:intent.color,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide}));
    telegraphRing.position.y=.06;telegraphRing.visible=false;
  }
  if(kind==='ripper'&&telegraphRing){
    // A readable two-rail corridor follows the same locked heading as the cleaver.
    const lane=new THREE.Shape();
    lane.moveTo(-2.2,0);lane.lineTo(-2.2,.82);lane.lineTo(0,1);lane.lineTo(2.2,.82);
    lane.lineTo(2.2,0);lane.lineTo(2.04,0);lane.lineTo(2.04,.80);lane.lineTo(0,.965);lane.lineTo(-2.04,.80);lane.lineTo(-2.04,0);lane.closePath();
    parts.lane=new THREE.Mesh(new THREE.ShapeGeometry(lane).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0xe75a2d,side:THREE.DoubleSide,transparent:true,opacity:.85,depthWrite:false}));
    parts.lane.position.y=.10;parts.lane.visible=false;
    telegraphRing.add(parts.lane);telegraphRing.visible=false;
  }

  sculptEnemyDetails(kind,group,parts,{
    body:bodyMat,cloth:darkRobeMat,bone:boneMat,flesh:bloodFleshMat,bronze:bronzeMat,iron:ironArmorMat,socket:socketMat,weak:weakMat!,
  });
  const morphology = attachEnemyMorphology(kind, group, {
    body: bodyMat,
    bone: boneMat,
    flesh: bloodFleshMat,
    cloth: darkRobeMat,
    bronze: bronzeMat,
    iron: ironArmorMat,
  }, visualSeed);
  group.userData.enemyMorphology = morphology;

  // Enable shadow casting & receiving across all enemy solid meshes for crisp grounding
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material !== weakMat && obj.material !== corneaMat && obj.material !== socketMat) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const shadowRadius =
    kind === 'oracleboss'
      ? 2.9
      : kind === 'veilboss'
        ? 2.4
        : kind === 'rlyeh' || kind === 'ripper' || kind === 'prophet' || kind === 'brute' || kind === 'paladin'
          ? 1.35
          : 0.85;
  const shadow = makeShadowDisc(tex, shadowRadius);

  return { group, bodyMat, weakPoint, weakMat, telegraphRing, parts, shadow };
}

export function buildRelicModel(kind: RelicKind, tex?: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const palette: Record<RelicKind, { color: number; emissive: number }> = {
    veil: { color: 0x2e8f7b, emissive: 0x164a3e },
    haste: { color: 0xd47a28, emissive: 0x73380a },
    gravity: { color: 0x7b3aa8, emissive: 0x3b1559 },
    bloodfury: { color: 0xb8161f, emissive: 0x6b0b12 },
    chrono: { color: 0x2e8f7b, emissive: 0x134f43 },
    aegis: { color: 0xc26c22, emissive: 0x6e380d },
  };
  const { color, emissive } = palette[kind] ?? palette.veil;

  const coreMat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.85,
    roughness: 0.24,
    metalness: 0.35,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x4b4a57,
    normalMap: tex?.stoneNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.45,
    metalness: 0.84,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x996d42,
    map: tex?.bronzeMap,
    normalMap: tex?.bronzeNormal,
    roughness: 0.38,
    metalness: 0.86,
  });

  // Heavy gothic reliquary pedestal & chalice (NO tall laser beam!)
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 0.36, 8), ironMat);
  plinth.position.y = 0.18;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.48, 8), bronzeMat);
  stem.position.y = 0.56;
  const chaliceBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.34, 8), bronzeMat);
  chaliceBowl.position.y = 0.92;
  g.add(plinth, stem, chaliceBowl);

  const reliquary = new THREE.Group();
  reliquary.name = 'reliquary';
  reliquary.position.y = 1.55;
  const icon = relicIcon(kind, coreMat, bronzeMat);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.035, 8, 36), bronzeMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.017, 6, 36), coreMat);
  ring2.rotation.x = Math.PI / 2;
  reliquary.add(icon,ring1,ring2);
  g.add(reliquary);

  return g;
}

/** Display the actual weapon silhouette on a low, non-emissive reliquary.
 * Copies own geometry and materials, sharing only the engine texture atlas. */
export function buildWeaponDropModel(spec: WeaponDropSpec, tex: ProceduralTextures, source:THREE.Group): THREE.Group {
 const g=new THREE.Group();
 const stone=new THREE.MeshStandardMaterial({color:0x706963,map:tex.stoneMap,normalMap:tex.stoneNormal,roughness:.89,metalness:.08});
 const iron=new THREE.MeshStandardMaterial({color:0x5d5954,roughness:.63,metalness:.72});
 const bronze=new THREE.MeshStandardMaterial({color:0x99805e,map:tex.bronzeMap,normalMap:tex.bronzeNormal,roughness:.64,metalness:.58});
 const linen=new THREE.MeshStandardMaterial({color:0xc2b7a0,roughness:.96,metalness:0});
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.86,.99,.22,12),stone);base.position.y=.11;g.add(base);
 const lower=new THREE.Mesh(new THREE.CylinderGeometry(.63,.78,.13,12),bronze);lower.position.y=.27;g.add(lower);
 for(const side of [-1,1]){
  const rail=new THREE.Mesh(new THREE.CylinderGeometry(.055,.078,.91,12),iron);rail.position.set(side*.67,.78,0);g.add(rail);
  const finial=new THREE.Mesh(new THREE.SphereGeometry(.09,14,10),bronze);finial.position.set(side*.67,1.27,0);g.add(finial);
 }
 const table=new THREE.Mesh(new RoundedBoxGeometry(1.82,.13,1.02,3,.04),stone);table.position.y=1.15;g.add(table);
 const runner=new THREE.Mesh(new RoundedBoxGeometry(1.59,.035,.80,2,.014),linen);runner.position.y=1.235;g.add(runner);
 // A high, narrow pennant works as a recognizable silhouette at distance.
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.025,.037,2.1,14),iron);pole.position.set(.82,1.28,-.38);g.add(pole);
 const knob=new THREE.Mesh(new THREE.OctahedronGeometry(.10,1),bronze);knob.position.set(.82,2.39,-.38);g.add(knob);
 const cloth=new THREE.MeshStandardMaterial({color:0x67433b,roughness:.96,side:THREE.DoubleSide});
 const bannerShape=new THREE.Shape();bannerShape.moveTo(-.23,.33);bannerShape.lineTo(.23,.33);bannerShape.lineTo(.23,-.26);bannerShape.lineTo(0,-.39);bannerShape.lineTo(-.23,-.26);bannerShape.closePath();
 const flag=new THREE.Mesh(new THREE.ShapeGeometry(bannerShape,8),cloth);flag.position.set(.58,2.03,-.35);g.add(flag);
 const emblem=new THREE.Mesh(new THREE.TorusGeometry(.11,.017,8,4),linen);emblem.rotation.z=Math.PI/4;emblem.position.set(.58,2.08,-.326);g.add(emblem);
 // Three engraved notches signify the rarity without neon.
 const rank=spec.rarity==='ancient'?3:spec.rarity==='cursed'?2:1;
 for(let i=0;i<rank;i++){
  const mark=new THREE.Mesh(new THREE.BoxGeometry(.075,.035,.035),bronze);
  mark.position.set((i-(rank-1)/2)*.14,.28,.66);g.add(mark);
 }
 const weaponGroup=new THREE.Group();weaponGroup.name='LootWeaponDisplay';
 const display=source.clone(true);display.visible=true;display.rotation.set(0,0,0);display.position.set(0,0,0);
 const omit:THREE.Object3D[]=[];
 display.traverse(o=>{if(o!==display&&(o.name==='HeldGripGlove'||!o.visible))omit.push(o)});
 for(const o of omit)o.removeFromParent();
 const mats=new Map<THREE.Material,THREE.Material>(),geos=new Map<THREE.BufferGeometry,THREE.BufferGeometry>();
 const material=(m:THREE.Material)=>{
  let copy=mats.get(m);
  if(!copy){copy=m.clone();if(copy instanceof THREE.MeshStandardMaterial){
    copy.emissive.setHex(0);copy.emissiveIntensity=0;copy.roughness=Math.max(.56,copy.roughness);
    copy.color.lerp(new THREE.Color(0x9a8d7b),.22);
   }mats.set(m,copy);}
  return copy;
 };
 display.traverse(o=>{
  if(o instanceof THREE.Mesh){
   const old=o.geometry as THREE.BufferGeometry;const geo=geos.get(old)??old.clone();geos.set(old,geo);o.geometry=geo;
   o.material=Array.isArray(o.material)?o.material.map(material):material(o.material);
   o.castShadow=false;o.receiveShadow=true;
  }
 });
 // Horizontal weapons are displayed broadside; polearms stay diagonal upright.
 display.rotation.y=Math.PI/2;
 if(spec.weapon==='halberd')display.rotation.z=-.42;
 weaponGroup.add(display);weaponGroup.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(display);
 const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 const scale=Math.min(2.5,1.8/Math.max(.15,size.x,size.y,size.z));
 display.scale.multiplyScalar(scale);display.position.sub(center.multiplyScalar(scale));
 display.position.y+=size.y*scale/2+.035;
 weaponGroup.position.y=1.255;
 g.add(weaponGroup);g.userData.weaponMesh=weaponGroup;
 return g;
}

export function buildGauntletRig(
  skinId: WeaponSkinId,
  focus: FocusMode,
  chromaId: WeaponChromaId = 'native',
  muzzleTex?: THREE.Texture,
  tex?: ProceduralTextures,
  armoryOverride?:ArmorySurfaceMaps
): GauntletRig {
  const armoryMaps=tex?.armory??armoryOverride;
  const skin = WEAPON_SKINS[skinId] ?? WEAPON_SKINS.bronze;
  const fMeta = FOCUS_META[focus];
  const root = new THREE.Group();

  const bracerMat = new THREE.MeshPhysicalMaterial({
    color: skin.metalHex,
    map:armoryMaps?.iron.map??null,
    normalMap:armoryMaps?.iron.normal??null,
    roughnessMap:armoryMaps?.iron.rough??null,
    normalScale: new THREE.Vector2(.7,.7),
    roughness: Math.max(0.42, skin.roughness),
    metalness: skin.metalness,
    clearcoat: Math.min(0.25, skin.clearcoat),
    clearcoatRoughness: 0.25,
    iridescence: skin.iridescence,
    iridescenceIOR: 1.35,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: skin.trimHex,
    map: tex?.bronzeMap ?? null,
    normalMap: tex?.bronzeNormal ?? null,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: Math.max(.54, skin.roughness),
    metalness: Math.min(0.95, skin.metalness + 0.06),
    clearcoat: .08,
  });
  const gunSteelMat = new THREE.MeshStandardMaterial({
    color: 0x87919b,
    map:armoryMaps?.iron.map??null,
    normalMap:armoryMaps?.iron.normal??null,
    roughnessMap:armoryMaps?.iron.rough??null,
    normalScale:new THREE.Vector2(.65,.65),
    roughness: .8,
    metalness: .72,
  });
  const brightEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2b0,
    roughness: 0.36,
    metalness: 0.85,
  });
  const woodStockMat = new THREE.MeshStandardMaterial({
    map: tex?.woodMap ?? null,
    normalMap:armoryMaps?.hide.normal??null,
    normalScale: new THREE.Vector2(.3,.3),
    color: 0xa18b69,
    roughness: 0.78,
    metalness: 0.06,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    map:armoryMaps?.hide.map??null,
    normalMap:armoryMaps?.hide.normal??null,
    roughnessMap:armoryMaps?.hide.rough??null,
    normalScale:new THREE.Vector2(.9,.9),
    color: 0x63544b,
    roughness: .95,
    metalness: 0.06,
  });
  const boneGripMat = new THREE.MeshStandardMaterial({
    map:armoryMaps?.bone.map??null,
    normalMap:armoryMaps?.bone.normal??null,
    roughnessMap:armoryMaps?.bone.rough??null,
    normalScale:new THREE.Vector2(.8,.8),
    color: 0xa59c8b,
    roughness: .92,
    metalness: 0.06,
  });
  const parchmentMat = new THREE.MeshStandardMaterial({
    color: 0xc3b292,
    side: THREE.DoubleSide,
    map:armoryMaps?.parchment.map??null,
    normalMap:armoryMaps?.parchment.normal??null,
    roughnessMap:armoryMaps?.parchment.rough??null,
    normalScale:new THREE.Vector2(.55,.55),
    roughness: .96,
    metalness: 0.02,
  });
  // Restrained localized rune inlays (never paints whole barrels/blades as glowsticks)
  const runeMat = new THREE.MeshStandardMaterial({
    color: fMeta.color,
    emissive: fMeta.emissive,
    emissiveIntensity: 0.52,
    roughness: 0.24,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: fMeta.color,
    emissive: fMeta.emissive,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.28,
  });

  // Sculpted armored gauntlet vambrace, wrist cuffs & articulated fingers gripping weapon
  const vambraceProf = [
    new THREE.Vector2(0.095, -0.2),
    new THREE.Vector2(0.082, -0.04),
    new THREE.Vector2(0.068, 0.14),
    new THREE.Vector2(0.072, 0.21),
  ];
  const forearm = new THREE.Mesh(castRelief(vambraceProf.map(p=>[p.x,p.y] as const),80,9,10,.045), bracerMat);
  forearm.rotation.x = Math.PI / 2 - 0.14;
  forearm.position.set(0.015, -0.145, 0.22);
  root.add(forearm);

  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.071, 0.011, 10, 24), trimMat);
  cuff.position.set(0.015, -0.115, 0.045);
  root.add(cuff);

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.056, 0.088), leatherMat);
  palm.position.set(0.012, -0.085, -0.018);
  palm.rotation.x = 0.22;
  palm.visible=false;
  root.add(palm);

  const fingers: THREE.Group[] = [];
  for (let fi = 0; fi < 4; fi++) {
    const fg = new THREE.Group();
    fg.position.set(-0.02 + fi * 0.014, -0.068 - fi * 0.012, -0.032 - fi * 0.008);
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.018, 0.028), bracerMat);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.015, 0.026), leatherMat);
    tip.position.set(-0.014, -0.006, -0.018);
    tip.rotation.y = 0.72;
    fg.add(knuckle, tip);
    fg.visible=false;
    root.add(fg);
    fingers.push(fg);
  }

  // Compact wrist astrolabe focus sigil mounted near cuff
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 1), coreMat);
  core.position.set(0.055, -0.085, 0.02);
  root.add(core);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.0045, 8, 24), runeMat);
  ring.position.copy(core.position);
  root.add(ring);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.004, 8, 24), trimMat);
  ring2.position.copy(core.position);
  ring2.rotation.x = Math.PI / 2;
  root.add(ring2);

  const mkForm = () => {
    const fg = new THREE.Group();
    fg.position.set(0, -0.01, -0.14);
    fg.visible = false;
    root.add(fg);
    return fg;
  };

  // Sculpted anatomical bone grip profile
  const gripGeo = sculptStock([[-.082,.0001,.0001,0],[-.078,.026,.031,0],[-.03,.032,.037,0],[.024,.025,.030,.004],[.065,.028,.030,0],[.072,.0001,.0001,0]],64,44,.075).rotateX(-Math.PI/2);
  gripGeo.scale(0.86, 1.0, 1.32);

  // 1. Rewolwer z Kości i Srebra (daggers) — heavy octagonal barrel, underlug shroud, brass trigger guard, hammer spur & 6-shot dark steel drum
  const fRevolver = mkForm();
  const revGrip = new THREE.Mesh(gripGeo, boneGripMat);
  revGrip.position.set(0, -0.088, 0.088);
  revGrip.rotation.x = 0.28;
  const revButt = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.032, 0.018, 14), trimMat);
  revButt.position.set(0, -0.155, 0.112);
  revButt.rotation.x = 0.28;

  const revFrameShape = new THREE.Shape();
  revFrameShape.moveTo(-0.095, -0.018);
  revFrameShape.quadraticCurveTo(-0.096,-0.034,-0.078,-0.034);
  revFrameShape.lineTo(0.065,-0.034);
  revFrameShape.quadraticCurveTo(0.092,-0.028,0.091,0.008);
  revFrameShape.quadraticCurveTo(0.09,0.041,0.066,0.042);
  revFrameShape.lineTo(-0.072,0.042);
  revFrameShape.quadraticCurveTo(-0.095,0.042,-0.095,0.018);
  revFrameShape.closePath();
  const revFrameGeo = new THREE.ExtrudeGeometry(revFrameShape, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  revFrameGeo.center();
  revFrameGeo.rotateY(Math.PI / 2);
  const revFrame = new THREE.Mesh(revFrameGeo, gunSteelMat);

  const revGuard = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0055, 8, 16, Math.PI * 1.4), trimMat);
  revGuard.rotation.y = Math.PI / 2;
  revGuard.position.set(0, -0.042, 0.022);
  const revHammer = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.028, 0.034), trimMat);
  revHammer.position.set(0, 0.045, 0.072);
  revHammer.rotation.x = -0.52;

  const revBarrel = new THREE.Mesh(castRelief([[.031,-.195],[.032,-.18],[.029,-.145],[.027,.12],[.03,.17],[.029,.195],[.019,.195],[.019,.172]],80,4,8,.032), gunSteelMat);
  revBarrel.rotation.x = Math.PI / 2;
  revBarrel.position.set(0, 0.018, -0.24);
  const revUnderlug = new THREE.Mesh(new RoundedBoxGeometry(.028,.024,.33,5,.008), bracerMat);
  revUnderlug.position.set(0, -0.01, -0.21);
  const revRib = new THREE.Mesh(new RoundedBoxGeometry(.018,.016,.38,4,.004), trimMat);
  revRib.position.set(0, 0.044, -0.23);
  const revSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.024), brightEdgeMat);
  revSight.position.set(0, 0.056, -0.39);
  const revRuneInlay = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 0.09), runeMat);
  revRuneInlay.position.set(0, 0.052, -0.24);
  revRuneInlay.scale.x = 0.22;
  const hoop = new THREE.TorusGeometry(0.033, 0.0045, 6, 16);
  for (const z of [-0.411, -0.365, -0.124]) {
    const ferrule = new THREE.Mesh(hoop, trimMat);
    ferrule.position.set(0, 0.018, z);
    fRevolver.add(ferrule);
  }
  const rearPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.037, 0.017, 8), bracerMat);
  rearPlate.rotation.x = Math.PI / 2;
  rearPlate.position.set(0, 0.002, 0.081);
  const seal = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.003, 5, 20), trimMat);
  seal.position.set(0, 0.002, 0.092);
  const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.011), runeMat);
  ember.position.set(0, 0.002, 0.093);
  ember.scale.y = 1.5;
  fRevolver.add(rearPlate, seal, ember);

  const revolverCylinder = new THREE.Group();
  revolverCylinder.position.set(0, 0.008, -0.012);
  const cylBody = new THREE.Mesh(castRelief([[.045,-.046],[.049,-.038],[.048,-.025],[.046,.027],[.049,.039],[.045,.046],[.021,.046],[.021,-.046],[.045,-.046]],72,3,6,.10), gunSteelMat);
  cylBody.rotation.x = Math.PI / 2;
  revolverCylinder.add(cylBody);
  const cylBand = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.0035, 8, 24), trimMat);
  revolverCylinder.add(cylBand);
  for (let ch = 0; ch < 6; ch++) {
    const a = (ch / 6) * Math.PI * 2;
    const chamber = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.096, 10), bracerMat);
    chamber.rotation.x = Math.PI / 2;
    chamber.position.set(Math.cos(a) * 0.029, Math.sin(a) * 0.029, 0);
    const primer = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.099, 8), trimMat);
    primer.rotation.x = Math.PI / 2;
    primer.position.copy(chamber.position);
    revolverCylinder.add(chamber, primer);
  }
  fRevolver.add(revGrip, revButt, revFrame, revGuard, revHammer, revBarrel, revUnderlug, revRib, revSight, revRuneInlay, revolverCylinder);

  // 2. Garłacz na Sól i Krew (lance) — heavy walnut stock, thick iron breech, brass hoops & thick-walled flared bell muzzle
  const fBlunder = mkForm();
  const blStock = new THREE.Mesh(sculptStock([[-.18,.0001,.0001,0],[-.165,.028,.025,.005],[-.09,.033,.036,.012],[.035,.035,.043,-.004],[.12,.034,.045,-.014],[.17,.029,.042,-.008],[.18,.001,.001,0]],64,48,.045), woodStockMat);
  blStock.position.set(0, -0.052, 0.05);
  const blButtPlate = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.104, 0.022), trimMat);
  blButtPlate.position.set(0, -0.054, 0.22);
  const blLockPlate = new THREE.Mesh(new RoundedBoxGeometry(0.076, 0.052, 0.12, 2, .007), gunSteelMat);
  blLockPlate.position.set(0, -0.012, -0.02);
  const blCock = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.048, 8), trimMat);
  blCock.position.set(-0.042, 0.025, -0.02);
  blCock.rotation.x = -0.45;
  const blBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.35, 20), gunSteelMat);
  blBarrel.rotation.x = Math.PI / 2;
  blBarrel.position.set(0, 0.014, -0.17);
  const blFunnelProfile = [
    new THREE.Vector2(0.036, 0),
    new THREE.Vector2(0.042, 0.05),
    new THREE.Vector2(0.068, 0.12),
    new THREE.Vector2(0.09, 0.17),
    new THREE.Vector2(0.074, 0.175),
    new THREE.Vector2(0.032, 0.01),
  ];
  const blFunnel = new THREE.Mesh(castRelief(blFunnelProfile.map(p=>[p.x,p.y] as const),96,6,12,.045), trimMat);
  blFunnel.rotation.x = -Math.PI / 2;
  blFunnel.position.set(0, 0.014, -0.34);
  const breech = new THREE.Group();
  for (const bz of [-0.11, -0.24]) {
    const blCollar = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.009, 10, 22), trimMat);
    blCollar.position.set(0, 0.014, bz);
    breech.add(blCollar);
  }
  const saltCage = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 10, 1, true), trimMat);
  saltCage.rotation.x = Math.PI / 2;
  saltCage.position.set(-0.052, 0.012, -0.13);
  const saltVial = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 12), runeMat);
  saltVial.rotation.x = Math.PI / 2;
  saltVial.position.copy(saltCage.position);
  breech.add(blBarrel, blFunnel, saltCage, saltVial);
  fBlunder.add(blStock, blButtPlate, blLockPlate, blCock, breech);

  // 3. Kusza z Kołowrotkiem (scythe) — sculpted walnut tiller, steel stirrup, twin laminated prods, geared windlass & heavy iron bolt
  const fCrossbow = mkForm();
  const cbStock = new THREE.Mesh(sculptStock([[-.25,.001,.001,0],[-.235,.024,.021,0],[-.12,.031,.028,.005],[.015,.033,.037,-.004],[.14,.026,.034,-.012],[.235,.027,.030,0],[.25,.001,.001,0]],64,46,.065), woodStockMat);
  cbStock.position.set(0, -0.022, -0.12);
  const cbRail = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.44), gunSteelMat);
  cbRail.position.set(0, 0.018, -0.15);
  const cbStirrup = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 8, 18), gunSteelMat);
  cbStirrup.rotation.x = Math.PI / 2;
  cbStirrup.position.set(0, -0.01, -0.41);
  for (const s of [-1, 1]) {
    const limbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.02, 0.012, -0.32),
      new THREE.Vector3(s * 0.16, 0.014, -0.35),
      new THREE.Vector3(s * 0.29, 0.016, -0.26),
    ]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 52, 0.019, 18, false), gunSteelMat);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.02, 1), trimMat);
    tip.position.set(s * 0.29, 0.016, -0.26);
    const stringCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.29, 0.016, -0.26),
      new THREE.Vector3(0, 0.022, -0.08),
    ]);
    const bowStr = new THREE.Mesh(new THREE.TubeGeometry(stringCurve, 4, 0.004, 6, false), leatherMat);
    fCrossbow.add(limb, tip, bowStr);
  }
  const crossbowWheel = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 10, 24), trimMat);
  crossbowWheel.rotation.y = Math.PI / 2;
  crossbowWheel.position.set(0.042, 0.022, 0.05);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12), gunSteelMat);
  wheelHub.rotation.z = Math.PI / 2;
  wheelHub.position.copy(crossbowWheel.position);
  const cbBoltShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.34, 10), woodStockMat);
  cbBoltShaft.rotation.x = Math.PI / 2;
  cbBoltShaft.position.set(0, 0.026, -0.22);
  const cbBoltHead = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.09, 4), brightEdgeMat);
  cbBoltHead.rotation.x = -Math.PI / 2;
  cbBoltHead.position.set(0, 0.026, -0.41);
  const cbBoltVane = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.004, 0.06), runeMat);
  cbBoltVane.position.set(0, 0.028, -0.08);
  const bolt = new THREE.Group();
  bolt.add(cbBoltShaft, cbBoltHead, cbBoltVane);
  fCrossbow.add(cbStock, cbRail, cbStirrup, crossbowWheel, wheelHub, bolt);

  // 4. Kadzielnica Płomienia (emberstar) — heavy pierced cast-bronze gothic censer cage housing glowing coal ember core
  const fCenser = mkForm();
  const censerHandle = new THREE.Mesh(carvedShaft(.38,.028,.022,.09), woodStockMat);
  censerHandle.rotation.x = Math.PI / 2 - 0.35;
  censerHandle.position.set(0, -0.02, -0.07);
  const censerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 8, 18), trimMat);
  censerGuard.position.set(0, 0.015, -0.2);
  const censerHead = new THREE.Group();
  censerHead.position.set(0, 0.015, -0.31);
  const censerBase = new THREE.Mesh(castRelief([[.043,-.035],[.053,-.028],[.062,-.017],[.078,.002],[.088,.022],[.084,.035],[.067,.035],[.047,-.024],[.043,-.035]],88,4,12,.075), trimMat);
  censerBase.position.y = -0.065;
  const censerCrown = new THREE.Mesh(castRelief([[.082,-.042],[.083,-.035],[.068,-.024],[.057,-.014],[.038,.015],[.021,.026],[.008,.041],[.0001,.043]],88,4,8,.075), trimMat);
  censerCrown.position.y = 0.078;
  const flameCore = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), runeMat);
  const cage = new THREE.Mesh(makeCenserCage(),gunSteelMat); cage.name='SculptedLancetCage'; censerHead.add(cage);
  const censerBelt = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.011, 10, 24), trimMat);
  censerBelt.rotation.x = Math.PI / 2;
  censerHead.add(censerBase, censerCrown, flameCore, censerBelt);
  fCenser.add(censerHandle, censerGuard, censerHead);

  // 5. Księga / Różdżka Otchłani (stormorb) — leather & brass-clasped grimoire + bone catalyst staff with gem setting
  const fTome = mkForm();
  const tomePages = new THREE.Group();
  tomePages.position.set(-0.065, -0.02, -0.14);
  tomePages.rotation.set(0.45, 0.25, -0.15);
  const coverL = new THREE.Mesh(new RoundedBoxGeometry(.125,.022,.178,6,.007), leatherMat);
  coverL.position.x = -0.06;
  coverL.rotation.z = 0.28;
  const coverR = new THREE.Mesh(new RoundedBoxGeometry(.125,.022,.178,6,.007), leatherMat);
  coverR.position.x = 0.06;
  coverR.rotation.z = -0.28;
  const pageBlockL = new THREE.Mesh(makePageLayers(), parchmentMat);
  pageBlockL.position.set(-0.056, 0.014, 0);
  pageBlockL.rotation.z = 0.28;
  const pageBlockR = new THREE.Mesh(makePageLayers(), parchmentMat);
  pageBlockR.position.set(0.056, 0.014, 0);
  pageBlockR.rotation.z = -0.28;
  const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 16), trimMat);
  clasp.position.set(0, 0.005, 0);
  const sigilPage = new THREE.Mesh(new THREE.RingGeometry(0.024, 0.032, 16), runeMat);
  sigilPage.rotation.x = -Math.PI / 2;
  sigilPage.position.set(0.056, 0.024, 0);
  tomePages.add(coverL, coverR, pageBlockL, pageBlockR, clasp, sigilPage);

  const wandShaft = new THREE.Mesh(carvedShaft(.38,.028,.016,.12), woodStockMat);
  wandShaft.rotation.x = Math.PI / 2 - 0.15;
  wandShaft.position.set(0.085, 0, -0.16);
  const wandCage = new THREE.Mesh(castRelief([[.02,-.03],[.025,-.024],[.033,.01],[.034,.03],[.026,.03],[.016,-.025],[.02,-.03]],72,4,8,.085), trimMat);
  wandCage.rotation.x = Math.PI / 2;
  wandCage.position.set(0.085, 0.024, -0.33);
  const wandTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 1), runeMat);
  wandTip.position.set(0.085, 0.03, -0.37);
  const wandHalo = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.006, 8, 22), trimMat);
  wandHalo.position.copy(wandTip.position);
  fTome.add(tomePages, wandShaft, wandCage, wandTip, wandHalo);

  // 6. Halabarda Katowska (halberd) — heavy oak pole, iron langets, dark gunsteel crescent axe blade + bright forged cutting edge
  const fHalberd = mkForm();
  const halShaft = new THREE.Mesh(carvedShaft(.68,.026,.02,.065), woodStockMat);
  halShaft.rotation.x = Math.PI / 2 - 0.1;
  halShaft.position.set(0, -0.04, -0.18);
  const halCollar = new THREE.Mesh(castRelief([[.031,-.06],[.035,-.054],[.031,-.034],[.035,.034],[.038,.052],[.036,.06],[.025,.06],[.025,-.06],[.031,-.06]],72,4,8,.06), gunSteelMat);
  halCollar.rotation.x = Math.PI / 2 - 0.1;
  halCollar.position.set(0, 0.0, -0.38);
  const halRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.007, 8, 18), trimMat);
  halRing.position.set(0, -0.005, -0.32);
  const axeGeo=makeForgedBlade();
  const halBlade = new THREE.Mesh(axeGeo, gunSteelMat);
  halBlade.position.set(-0.01, 0.015, -0.36);
  halBlade.rotation.y = Math.PI * 0.5;
  halBlade.rotation.z = 0.15;
  const halEdge = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.006, 8, 28, Math.PI * 0.85), brightEdgeMat);
  halEdge.position.set(-0.01, 0.02, -0.455);
  halEdge.rotation.y = Math.PI / 2;
  halEdge.rotation.z = Math.PI * 0.55;
  const halSpike = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.24, 6), brightEdgeMat);
  halSpike.rotation.x = -Math.PI / 2;
  halSpike.position.set(0, 0.024, -0.57);
  const halBack = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.13, 6), gunSteelMat);
  halBack.rotation.z = Math.PI / 2;
  halBack.position.set(0.076, 0.018, -0.39);
  const halRuneStud = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 1), runeMat);
  halRuneStud.position.set(-0.015, 0.015, -0.41);
  fHalberd.add(halShaft, halCollar, halRing, halBlade, halEdge, halSpike, halBack, halRuneStud);

  // 7. Dwa Pistolety na Rtęć (mercurypistol) — twin heavy octagonal dark-steel dueling flintlocks with brass locks & subtle mercury rib inlay
  const fMercury = mkForm();
  const pistols: THREE.Group[] = [];
  for (const sx of [-0.11, 0.09]) {
    const pStock = new THREE.Mesh(sculptStock([[-.11,.001,.001,0],[-.10,.014,.017,0],[-.045,.018,.021,.002],[.04,.018,.023,-.003],[.10,.016,.019,0],[.11,.001,.001,0]],52,32,.065), woodStockMat);
    pStock.position.set(sx, -0.012, -0.14);
    const pFrame = new THREE.Mesh(revFrameGeo, bracerMat);
    pFrame.scale.set(0.82, 0.88, 1.35);
    pFrame.position.set(sx, 0.005, -0.11);
    const pBarrel = new THREE.Mesh(castRelief([[.024,-.145],[.026,-.13],[.023,-.1],[.019,.095],[.022,.126],[.021,.145],[.013,.145],[.013,.127]],72,4,8,.04), gunSteelMat);
    pBarrel.rotation.x = Math.PI / 2;
    pBarrel.position.set(sx, 0.02, -0.26);
    const pInlay = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.005, 0.18), runeMat);
    pInlay.position.set(sx, 0.041, -0.25);
    const pTip = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.005, 8, 18), trimMat);
    pTip.position.set(sx, 0.02, -0.4);
    const pGuard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0045, 8, 14, Math.PI * 1.4), trimMat);
    pGuard.rotation.y = Math.PI / 2;
    pGuard.position.set(sx, -0.032, -0.06);
    const pGrip = new THREE.Mesh(gripGeo, boneGripMat);
    pGrip.scale.setScalar(0.84);
    pGrip.position.set(sx, -0.072, -0.01);
    pGrip.rotation.x = 0.24;
    const gun = new THREE.Group();
    gun.add(pStock,pFrame,pBarrel,pInlay,pTip,pGuard,pGrip);
    pistols.push(gun);
    fMercury.add(gun);
  }

  // 8. Dzwon Zarazy (plaguebell) — heavy relief-banded cast-bronze Plague Bell with walnut handle & iron clapper
  const fBell = mkForm();
  const bellGrip = new THREE.Mesh(carvedShaft(.31,.028,.022,.08), woodStockMat);
  bellGrip.rotation.x = Math.PI / 2 - 0.3;
  bellGrip.position.set(0, -0.04, -0.04);
  const bellYoke = new THREE.Mesh(new RoundedBoxGeometry(.11,.03,.045,5,.009), gunSteelMat);
  bellYoke.position.set(0, 0.075, -0.26);
  const bellBody = new THREE.Mesh(makeReliquaryShell(),trimMat); bellBody.name='HollowCastReliquary';
  bellBody.position.set(0, 0.0, -0.26);
  const bellWaistBand = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.008, 10, 28), gunSteelMat);
  bellWaistBand.rotation.x = Math.PI / 2;
  bellWaistBand.position.set(0, -0.01, -0.26);
  const bellCore = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), gunSteelMat);
  bellCore.position.set(0, -0.078, -0.26);
  const bellRing = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.0055, 8, 28), runeMat);
  bellRing.position.set(0, -0.09, -0.26);
  bellRing.rotation.x = Math.PI / 2;
  fBell.add(bellGrip, bellYoke, bellBody, bellWaistBand, bellCore, bellRing);

  // Original render meshes baked in Blender, attached to existing animated
  // components rather than replacing their state or movement logic.
  // Grip-specific gloves close the visible gap between weapon and wrist.
  // The twin form has independent hand shells that follow its two moving guns.
  attachGripGlove(fRevolver,[0,-.083,.084],leatherMat,gunSteelMat);
  attachGripGlove(fBlunder,[0,-.069,.115],leatherMat,gunSteelMat);
  attachGripGlove(fCrossbow,[0,-.055,.084],leatherMat,gunSteelMat);
  attachGripGlove(fCenser,[0,-.045,.077],leatherMat,gunSteelMat);
  attachGripGlove(fTome,[.085,-.026,.018],leatherMat,gunSteelMat);
  attachGripGlove(fHalberd,[0,-.041,.103],leatherMat,gunSteelMat);
  attachGripGlove(pistols[0],[-.11,-.075,-.01],leatherMat,gunSteelMat,true);
  attachGripGlove(pistols[1],[.09,-.075,-.01],leatherMat,gunSteelMat,true);
  attachGripGlove(fBell,[0,-.043,.056],leatherMat,gunSteelMat);
  const ornamentMaterial = makeOrnamentMaterial();
  attachOrnament(fRevolver,'revolver',ornamentMaterial);
  attachOrnament(breech,'blunder',ornamentMaterial);
  attachOrnament(fCrossbow,'crossbow',ornamentMaterial);
  attachOrnament(censerHead,'censer',ornamentMaterial);
  attachOrnament(tomePages,'tome',ornamentMaterial);
  attachOrnament(fHalberd,'halberd',ornamentMaterial);
  attachOrnament(pistols[0],'mercuryLeft',ornamentMaterial);
  attachOrnament(pistols[1],'mercuryRight',ornamentMaterial);
  attachOrnament(fBell,'bell',ornamentMaterial);

  // Raised original sculpture follows existing reload/attack pivots.
  const reliefMats={metal:gunSteelMat,patina:trimMat,bone:boneGripMat,dark:bracerMat};
  attachArmoryRelief(fRevolver,'daggers',reliefMats);
  attachArmoryRelief(revolverCylinder,'cylinder',reliefMats);
  attachArmoryRelief(breech,'lance',reliefMats);
  attachArmoryRelief(fCrossbow,'scythe',reliefMats);
  attachArmoryRelief(censerHead,'emberstar',reliefMats);
  attachArmoryRelief(tomePages,'stormorb',reliefMats);
  attachArmoryRelief(fTome,'wand',reliefMats);
  attachArmoryRelief(fHalberd,'halberd',reliefMats);
  attachArmoryRelief(pistols[0],'mercuryLeft',reliefMats);
  attachArmoryRelief(pistols[1],'mercuryRight',reliefMats);
  attachArmoryRelief(fBell,'plaguebell',reliefMats);

  const weaponForms: Record<FocusMode, THREE.Group> = {
    daggers: fRevolver,
    lance: fBlunder,
    scythe: fCrossbow,
    emberstar: fCenser,
    stormorb: fTome,
    halberd: fHalberd,
    mercurypistol: fMercury,
    plaguebell: fBell,
  };

  const flareMat = new THREE.MeshBasicMaterial({
    color: fMeta.color,
    map: muzzleTex ?? null,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const flare = new THREE.Mesh(
    muzzleTex ? new THREE.PlaneGeometry(0.32, 0.32) : new THREE.OctahedronGeometry(0.1, 0),
    flareMat
  );
  flare.position.set(0, 0.01, -0.54);
  root.add(flare);

  const flareCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffd79e,
    map: muzzleTex ?? null,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const flareCore = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), flareCoreMat);
  flareCore.position.set(0, 0.01, -0.56);
  root.add(flareCore);

  // Crescent melee slash ribbon for Halabarda & executions (no spherical projectiles!)
  const slashRibbonMat = new THREE.MeshBasicMaterial({
    color: 0xd92832,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const slashRibbon = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), slashRibbonMat);
  slashRibbon.position.set(-0.18, 0.08, -0.68);
  slashRibbon.rotation.x = -0.35;
  root.add(slashRibbon);

  let activeSkin = skinId;
  let activeChroma = chromaId;

  const setFocusVisual = (
    mode: FocusMode,
    evolved: boolean,
    nextSkin?: WeaponSkinId,
    nextChroma?: WeaponChromaId
  ) => {
    const skinChanged = Boolean(nextSkin && nextSkin !== activeSkin);
    if (nextSkin) activeSkin = nextSkin;
    if (nextChroma) activeChroma = nextChroma;

    if (skinChanged || bracerMat.color.getHex() !== (WEAPON_SKINS[activeSkin] ?? WEAPON_SKINS.bronze).metalHex) {
      const sk = WEAPON_SKINS[activeSkin] ?? WEAPON_SKINS.bronze;
      bracerMat.color.setHex(sk.metalHex);
      bracerMat.roughness = Math.max(0.42, sk.roughness);
      bracerMat.metalness = sk.metalness;
      bracerMat.clearcoat = Math.min(0.25, sk.clearcoat);
      bracerMat.iridescence = sk.iridescence;

      trimMat.color.setHex(sk.trimHex);
      trimMat.roughness = Math.max(.54,sk.roughness);
      trimMat.metalness = Math.min(0.95, sk.metalness + 0.06);
    }

    const meta = FOCUS_META[mode];
    const ch = WEAPON_CHROMAS[activeChroma] ?? WEAPON_CHROMAS.native;
    const col = ch.color ?? meta.color;
    const em = ch.emissive ?? meta.emissive;

    coreMat.color.setHex(col);
    coreMat.emissive.setHex(em);
    coreMat.emissiveIntensity = evolved ? 1.1 : 0.72;
    runeMat.color.setHex(col);
    runeMat.emissive.setHex(em);
    runeMat.emissiveIntensity = evolved ? 0.85 : 0.52;
    flareMat.color.setHex(col);
    slashRibbonMat.color.setHex(col);
    core.scale.setScalar(evolved ? 1.15 : 0.92);
    (Object.keys(weaponForms) as FocusMode[]).forEach((k) => {
      weaponForms[k].visible = k === mode;
    });
  };
  function syncMuzzle(mode:FocusMode,parity:number) {
    const [x,y,z]=visualMuzzle(mode,parity);
    flare.position.set(x,y,z);
    flareCore.position.set(x,y,z-.018);
  }
  function poseWeapon(mode:FocusMode, reload:number, kick:number, parity:number, time:number, motion:number) {
    syncMuzzle(mode,parity);
    const open = Math.sin(Math.PI * reload);
    const cock = THREE.MathUtils.smoothstep(reload, 0.15, 0.84);
    const stroke = Math.min(1,kick * 3.6);
    switch (mode) {
      case 'daggers':
        revolverCylinder.position.x = -0.094 * open;
        revolverCylinder.rotation.z = (parity + cock * 6 - stroke) * Math.PI / 3;
        revHammer.rotation.x = -0.52 + stroke * 0.8;
        break;
      case 'lance':
        breech.rotation.x = -0.66 * open * motion;
        blCock.rotation.x = -0.45 + 0.68 * (stroke - open);
        saltVial.position.z = -0.13 + open * 0.11;
        break;
      case 'scythe':
        crossbowWheel.rotation.x = cock * Math.PI * 4 - stroke * Math.PI;
        bolt.position.z = -stroke * 0.14;
        bolt.position.y = open * 0.065;
        bolt.visible = stroke < 0.75 && (!reload || reload > 0.4);
        break;
      case 'emberstar':
        censerHead.rotation.y = time * 1.6 + cock * Math.PI * 2;
        censerCrown.position.y = 0.078 + 0.077 * open;
        flameCore.scale.setScalar(1 + 0.15 * Math.sin(time*8) + kick);
        break;
      case 'stormorb':
        tomePages.rotation.x = 0.45 + open * 0.65;
        tomePages.position.y = -0.02 + 0.04 * open + 0.03 * stroke;
        wandHalo.rotation.y = Math.PI * 2 * cock;
        sigilPage.position.y = 0.024 + 0.07 * open;
        break;
      case 'halberd':
        fHalberd.rotation.z = motion * (0.055 * Math.sin(time * 2.5) - 0.82 * stroke + 0.6 * open);
        fHalberd.position.x = -motion * stroke * 0.19;
        fHalberd.rotation.y = -motion * open * 0.56;
        break;
      case 'mercurypistol':
        pistols.forEach((gun,i) => {
          const side = i ? 1 : -1;
          gun.rotation.z = side * open * motion * 0.8;
          gun.rotation.x = motion * stroke * (i === parity % 2 ? 0.35 : 0.14);
          gun.position.y = -0.04 * open * (1 + side * Math.cos(reload * Math.PI));
        });
        break;
      case 'plaguebell':
        fBell.rotation.z = motion * (0.08 * Math.sin(time*2.5) + stroke * 0.56);
        bellCore.position.x = 0.068 * Math.sin(22*time) * (open + stroke);
        bellRing.position.y = -0.09 + 0.12 * open;
        break;
    }
  }
  setFocusVisual(focus, false, skinId, chromaId);
  syncMuzzle(focus,0);

  return {
    root,
    bracerMat,
    trimMat,
    coreMat,
    runeMat,
    core,
    ring,
    ring2,
    fingers,
    flare,
    flareMat,
    flareCore,
    flareCoreMat,
    weaponForms,
    poseWeapon,
    syncMuzzle,
    revolverCylinder,
    crossbowWheel,
    censerHead,
    tomePages,
    slashRibbon,
    slashRibbonMat,
    setFocusVisual,
  };
}

export function buildWeaponPreviewRig(
  mode: FocusMode,
  skinId: WeaponSkinId,
  chromaId: WeaponChromaId
) {
  const armoryMaps=createArmorySurfaces(256);
  const rig = buildGauntletRig(skinId, mode, chromaId, undefined,undefined,armoryMaps);
  const group = new THREE.Group();
  group.add(rig.root);
  // Only the selected weapon belongs on the turntable. Hands stay in the FPS view.
  const forms = Object.values(rig.weaponForms);
  for (const child of rig.root.children) child.visible = forms.some(f => f === child && f.visible);
  rig.root.traverse(o => { if (o.name === 'HeldGripGlove') o.visible = false; });
  let current = mode;
  let diameter = 1, height = 1;
  function select(next: FocusMode, skin: WeaponSkinId, chroma: WeaponChromaId) {
    current = next;
    rig.setFocusVisual(next, false, skin, chroma);
    rig.root.position.setScalar(0);
    group.scale.setScalar(1);
    group.rotation.set(0,0,0);
    rig.weaponForms.plaguebell.rotation.z = 0;
    rig.censerHead.rotation.y = 0;
    group.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const part = new THREE.Box3();
    rig.weaponForms[next].traverseVisible(obj => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      box.union(part.copy(obj.geometry.boundingBox!).applyMatrix4(obj.matrixWorld));
    });
    box.getCenter(rig.root.position).negate();
    const size = box.getSize(new THREE.Vector3());
    // Envelope of the full rotation, with a slight downward viewing angle.
    diameter = Math.hypot(size.x,size.z);
    height = size.y + diameter * .15;
    group.rotation.x = .15;
  }
  select(mode,skinId,chromaId);
  return {
    group, select,
    fit: (aspect: number) => {
      group.scale.setScalar(Math.min(1.76 * aspect / diameter, 1.48 / height));
    },
    update: (t: number) => {
      if (current === 'plaguebell') {
        rig.weaponForms.plaguebell.rotation.z = Math.sin(t * 2.2) * 0.14;
      }
      if (current === 'emberstar') {
        rig.censerHead.rotation.y = t * 1.6;
      }
    },
    dispose: () => {
      disposeArmorySurfaces(armoryMaps);
      const seen = new Set<object>();
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry && !seen.has(obj.geometry)) {
            seen.add(obj.geometry);
            obj.geometry.dispose();
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m && !seen.has(m)) {
              seen.add(m);
              m.dispose();
            }
          }
        }
      });
    },
  };
}

export interface HeroShowcaseBundle {
  group: THREE.Group;
  ring: THREE.Mesh;
  weaponPivot: THREE.Group;
  accentLight: THREE.PointLight;
  accentHex: number;
  dispose: () => void;
}

export function buildHeroShowcaseModel(
  heroId: HeroId,
  tex: ProceduralTextures
): HeroShowcaseBundle {
  const meta = HERO_META[heroId];
  const accentColor = new THREE.Color(meta.accentHex);
  const accentHex = accentColor.getHex();
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x221d28,
    map: tex.stoneMap,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: tex.stoneRough,
    roughness: 0.82,
    metalness: 0.14,
  });
  const armorMat = new THREE.MeshPhysicalMaterial({
    color:
      heroId === 'inquisitor'
        ? 0x3b181b
        : heroId === 'surgeon'
          ? 0x192a25
          : heroId === 'maiden'
            ? 0x281838
            : heroId === 'penitent'
              ? 0x26262e
              : 0x221d22,
    roughness: 0.36,
    metalness: 0.74,
    clearcoat: 0.4,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: accentColor.clone().multiplyScalar(0.28),
    roughness: 0.88,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x996d42,
    map: tex.bronzeMap,
    normalMap: tex.bronzeNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.38,
    metalness: 0.84,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.1,
    roughness: 0.22,
  });
  disposables.push(stoneMat, armorMat, cloakMat, bronzeMat, glowMat);

  const baseGeo = new THREE.CylinderGeometry(1.45, 1.72, 0.36, 8);
  const rimGeo = new THREE.TorusGeometry(1.42, 0.055, 8, 24);
  const base = new THREE.Mesh(baseGeo, stoneMat);
  base.position.y = 0.18;
  const rim = new THREE.Mesh(rimGeo, bronzeMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.37;
  group.add(base, rim);
  disposables.push(baseGeo, rimGeo);

  const ringGeo = new THREE.TorusGeometry(1.62, 0.028, 6, 36);
  const ringMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI * 0.48;
  ring.position.y = 1.55;
  group.add(ring);
  disposables.push(ringGeo, ringMat);

  const body = new THREE.Group();
  body.position.y = 0.36;
  group.add(body);

  const legsGeo = new THREE.CylinderGeometry(0.32, 0.48, 1.25, 7);
  const torsoGeo = new THREE.CylinderGeometry(0.46, 0.3, 1.05, 8);
  const pauldronGeo = new THREE.SphereGeometry(0.28, 10, 8);
  const headGeo = new THREE.DodecahedronGeometry(0.29, 0);
  const cloakGeo = new THREE.ConeGeometry(0.76, 1.95, 7, 1, true);
  disposables.push(legsGeo, torsoGeo, pauldronGeo, headGeo, cloakGeo);

  const legs = new THREE.Mesh(legsGeo, cloakMat);
  legs.position.y = 0.62;
  const torso = new THREE.Mesh(torsoGeo, armorMat);
  torso.position.y = 1.55;
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
  chestCore.position.set(0, 1.62, 0.38);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 6, 16), bronzeMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.08;
  const cloak = new THREE.Mesh(cloakGeo, cloakMat);
  cloak.position.set(0, 1.12, -0.26);
  cloak.rotation.x = 0.22;
  body.add(legs, torso, chestCore, belt, cloak);
  disposables.push(chestCore.geometry, belt.geometry);

  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(pauldronGeo, bronzeMat);
    p.scale.set(1.15, 0.78, 1.0);
    p.position.set(s * 0.52, 1.96, 0);
    body.add(p);
  }

  const head = new THREE.Mesh(headGeo, armorMat);
  head.position.y = 2.38;
  body.add(head);
  const visorGeo = new THREE.BoxGeometry(0.34, 0.075, 0.14);
  const visor = new THREE.Mesh(visorGeo, glowMat);
  visor.position.set(0, 2.4, 0.24);
  body.add(visor);
  disposables.push(visorGeo);

  if (heroId === 'hunter') {
    const brimGeo = new THREE.CylinderGeometry(0.58, 0.62, 0.06, 12);
    const hatGeo = new THREE.ConeGeometry(0.32, 0.58, 8);
    const brim = new THREE.Mesh(brimGeo, armorMat);
    brim.position.y = 2.64;
    const hat = new THREE.Mesh(hatGeo, armorMat);
    hat.position.y = 2.92;
    body.add(brim, hat);
    disposables.push(brimGeo, hatGeo);
  } else if (heroId === 'inquisitor') {
    const crownGeo = new THREE.TorusGeometry(0.38, 0.036, 6, 20);
    const crown = new THREE.Mesh(crownGeo, bronzeMat);
    crown.position.set(0, 2.66, 0);
    crown.rotation.x = Math.PI / 2;
    const spikeGeo = new THREE.ConeGeometry(0.055, 0.42, 4);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, glowMat);
      sp.position.set(Math.cos(a) * 0.34, 2.8, Math.sin(a) * 0.34);
      body.add(sp);
    }
    body.add(crown);
    disposables.push(crownGeo, spikeGeo);
  } else if (heroId === 'surgeon') {
    const beakGeo = new THREE.ConeGeometry(0.14, 0.55, 5);
    const beak = new THREE.Mesh(beakGeo, stoneMat);
    beak.rotation.x = Math.PI / 2 + 0.15;
    beak.position.set(0, 2.36, 0.45);
    body.add(beak);
    disposables.push(beakGeo);
  } else if (heroId === 'maiden') {
    const haloGeo = new THREE.TorusGeometry(0.55, 0.03, 6, 24);
    const halo = new THREE.Mesh(haloGeo, glowMat);
    halo.position.set(0, 2.55, -0.22);
    body.add(halo);
    disposables.push(haloGeo);
  } else {
    const bellGeo = new THREE.CylinderGeometry(0.28, 0.42, 0.62, 8);
    const bell = new THREE.Mesh(bellGeo, bronzeMat);
    bell.position.y = 2.56;
    body.add(bell);
    disposables.push(bellGeo);
  }

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.95, 1.95, 0.25);
  group.add(weaponPivot);

  if (meta.startForm === 'scythe') {
    const prodGeo = new THREE.BoxGeometry(0.95, 0.06, 0.08);
    const stockGeo = new THREE.BoxGeometry(0.12, 1.15, 0.14);
    weaponPivot.add(new THREE.Mesh(prodGeo, bronzeMat), new THREE.Mesh(stockGeo, glowMat));
    disposables.push(prodGeo, stockGeo);
  } else if (meta.startForm === 'lance') {
    const barrelGeo = new THREE.CylinderGeometry(0.16, 0.07, 1.45, 8);
    const barrel = new THREE.Mesh(barrelGeo, bronzeMat);
    weaponPivot.add(barrel);
    disposables.push(barrelGeo);
  } else if (meta.startForm === 'stormorb') {
    const orbGeo = new THREE.IcosahedronGeometry(0.3, 1);
    const cageGeo = new THREE.TorusGeometry(0.46, 0.03, 6, 20);
    const orb = new THREE.Mesh(orbGeo, glowMat);
    const c1 = new THREE.Mesh(cageGeo, bronzeMat);
    const c2 = new THREE.Mesh(cageGeo, glowMat);
    c2.rotation.y = Math.PI / 2;
    weaponPivot.add(orb, c1, c2);
    disposables.push(orbGeo, cageGeo);
  } else if (meta.startForm === 'emberstar') {
    const cenGeo = new THREE.OctahedronGeometry(0.32, 0);
    weaponPivot.add(new THREE.Mesh(cenGeo, glowMat));
    disposables.push(cenGeo);
  } else {
    const barGeo = new THREE.BoxGeometry(0.1, 0.9, 0.14);
    weaponPivot.add(new THREE.Mesh(barGeo, bronzeMat));
    disposables.push(barGeo);
  }

  const accentLight = new THREE.PointLight(accentHex, 2.8, 12, 1.8);
  accentLight.position.set(0.2, 2.4, 1.6);
  group.add(accentLight);

  return {
    group,
    ring,
    weaponPivot,
    accentLight,
    accentHex,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
