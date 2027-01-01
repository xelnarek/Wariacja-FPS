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
import { RARITY_COLORS, type WeaponDropSpec } from './worldRules';

export interface EnemyMeshBundle {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  weakPoint: THREE.Object3D | null;
  weakMat: THREE.MeshStandardMaterial | null;
  telegraphRing: THREE.Mesh | null;
  parts: {
    ring?: THREE.Object3D;
    crown?: THREE.Object3D;
    jaw?: THREE.Object3D;
    tentacles?: THREE.Object3D[];
    legs?: THREE.Object3D[];
    petals?: THREE.Object3D[];
    wings?: THREE.Object3D[];
    shield?: THREE.Object3D;
    bell?: THREE.Object3D;
    orbitEyes?: THREE.Mesh[];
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
  inward = false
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
  const tubeGeo = new THREE.TubeGeometry(curve, 22, thickness * 0.72, 12, false);
  const pos = tubeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const t = Math.max(0, Math.min(1, -py / Math.max(0.1, length)));
    const taper = 1 - t * 0.82;
    const center = curve.getPointAt(t);
    pos.setXYZ(
      i,
      center.x + (pos.getX(i) - center.x) * taper,
      center.y + (pos.getY(i) - center.y) * taper,
      center.z + (pos.getZ(i) - center.z) * taper
    );
  }
  tubeGeo.computeVertexNormals();
  const tube = new THREE.Mesh(tubeGeo, mat);
  root.add(tube);

  // Raised organic suckers along underside (higher tessellation)
  for (let s = 1; s <= 5; s++) {
    const t = s * 0.16;
    const pt = curve.getPointAt(t);
    const sr = Math.max(0.02, thickness * (0.48 - t * 0.3));
    const sucker = new THREE.Mesh(new THREE.TorusGeometry(sr, sr * 0.3, 8, 16), ringMat);
    sucker.position.set(pt.x - dirX * sr * 0.45, pt.y, pt.z - dirZ * sr * 0.45);
    sucker.lookAt(pt.x - dirX, pt.y, pt.z - dirZ);
    root.add(sucker);
  }
  return root;
}

export function buildEnemyModel(kind: EnemyKind, tex: ProceduralTextures): EnemyMeshBundle {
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
    kind === 'squid' || kind === 'rlyeh' || kind === 'mimic' || kind === 'arachnid';

  const bodyColor =
    kind === 'squid'
      ? 0x4b3b5c
      : kind === 'cultist'
        ? 0x733a40
        : kind === 'rlyeh'
          ? 0x3b6358
          : kind === 'prophet'
            ? 0x56356b
            : kind === 'hound'
              ? 0x423d4a
              : kind === 'ripper'
                ? 0x614045
                : kind === 'mimic'
                  ? 0x6e4a30
                  : kind === 'wraith'
                    ? 0x3c5261
                    : kind === 'brute'
                      ? 0x693937
                      : kind === 'arachnid'
                        ? 0x3c4f4a
                        : kind === 'paladin'
                          ? 0x585e70
                          : kind === 'flagellant'
                            ? 0x7a2b20
                            : kind === 'gargoyle'
                              ? 0x3e3b47
                              : kind === 'veilboss'
                                ? 0x5e2a39
                                : 0x364861;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    map: isFlesh ? tex.fleshMap : isChitin ? tex.chitinMap : tex.stoneMap,
    normalMap: isFlesh ? tex.fleshNormal : isChitin ? tex.chitinNormal : tex.stoneNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    ...(isFlesh || isChitin ? {} : { roughnessMap: tex.stoneRough }),
    roughness: isChitin ? 0.38 : isFlesh ? 0.56 : 0.72,
    metalness: kind === 'paladin' || kind === 'veilboss' ? 0.55 : isChitin ? 0.28 : 0.14,
  });

  const boneMat = new THREE.MeshStandardMaterial({
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xb0a089,
    roughness: 0.72,
    metalness: 0.06,
  });

  const bloodFleshMat = new THREE.MeshStandardMaterial({
    map: tex.fleshMap,
    normalMap: tex.fleshNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    color: 0x8c2028,
    emissive: 0x2e070b,
    emissiveIntensity: 0.28,
    roughness: 0.38,
    metalness: 0.12,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x8c643b,
    map: tex.bronzeMap,
    normalMap: tex.bronzeNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.4,
    metalness: 0.84,
  });

  const ironArmorMat = new THREE.MeshStandardMaterial({
    color: 0x4c515e,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.44,
    metalness: 0.82,
  });

  const socketMat = new THREE.MeshBasicMaterial({ color: 0x030205 });

  // Sculpted fluted robe/cloak silhouette (replaces flat ConeGeometry on humanoid/boss enemies)
  const makeDrapedRobe = (
    topR: number,
    waistR: number,
    hemR: number,
    height: number,
    folds: number,
    openEnd = false
  ): THREE.BufferGeometry => {
    const profile: THREE.Vector2[] = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = (t - 0.5) * height;
      const r =
        t < 0.45
          ? THREE.MathUtils.lerp(hemR, waistR, t / 0.45)
          : THREE.MathUtils.lerp(waistR, topR, (t - 0.45) / 0.55);
      const flare = i === 0 ? 1.07 : 1 + Math.sin(t * Math.PI * 2) * 0.04;
      profile.push(new THREE.Vector2(Math.max(0.03, r * flare), y));
    }
    const geo = new THREE.LatheGeometry(profile, 28);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const a = Math.atan2(pz, px);
      const t = Math.max(0, 1 - (py + height * 0.5) / height);
      const fold = 1 + Math.sin(a * folds + py * 0.8) * (0.04 + t * 0.09);
      const hemJag = t > 0.85 && openEnd ? Math.sin(a * (folds + 1)) * 0.14 : 0;
      pos.setXYZ(i, px * fold, py + hemJag, pz * fold);
    }
    geo.computeVertexNormals();
    return geo;
  };

  if (kind === 'squid') {
    // 1. Kałamarnica Otchłani: 8 macek z przyssawkami, głęboko osadzone oczy, chitynowy dziób
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xc2651c,
      emissive: 0xb55312,
      emissiveIntensity: 0.85,
      roughness: 0.22,
    });
    const mantleGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.04, 1.72),
        new THREE.Vector2(0.32, 1.48),
        new THREE.Vector2(0.62, 1.08),
        new THREE.Vector2(0.88, 0.42),
        new THREE.Vector2(0.76, -0.02),
        new THREE.Vector2(0.56, -0.18),
      ],
      16
    );
    const mp = mantleGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < mp.count; i++) {
      const px = mp.getX(i);
      const py = mp.getY(i);
      const pz = mp.getZ(i);
      const a = Math.atan2(pz, px);
      const ridge = 1 + Math.sin(a * 5 + py * 1.4) * 0.08 + Math.cos(py * 4) * 0.04;
      mp.setXYZ(i, px * ridge, py, pz * ridge * (pz < 0 ? 1.18 : 0.96));
    }
    mantleGeo.computeVertexNormals();
    const mantle = new THREE.Mesh(mantleGeo, bodyMat);
    group.add(mantle);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.11, 8, 22), bronzeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.08;
    group.add(collar);
    parts.crown = collar;

    const eyeSpecs = [
      { pos: [0.35, 0.48, 0.56], r: 0.18 },
      { pos: [-0.28, 0.65, 0.52], r: 0.13 },
      { pos: [0.02, 0.26, 0.68], r: 0.11 },
      { pos: [-0.52, 0.34, 0.4], r: 0.095 },
      { pos: [0.58, 0.22, 0.3], r: 0.09 },
    ];
    eyeSpecs.forEach((es, idx) => {
      const sock = new THREE.Mesh(new THREE.SphereGeometry(es.r * 1.28, 8, 6), socketMat);
      sock.position.set(es.pos[0] * 0.96, es.pos[1], es.pos[2] * 0.94);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(es.r, 10, 8), weakMat!);
      eye.position.set(es.pos[0], es.pos[1], es.pos[2]);
      group.add(sock, eye);
      if (idx === 0) weakPoint = eye;
    });

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 5), boneMat);
    beak.rotation.x = Math.PI;
    beak.position.set(0, -0.26, 0.22);
    group.add(beak);

    const tentacles: THREE.Object3D[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tChain = makeTentacleChain(a, 0.5, -0.1, 1.85, 0.12, bodyMat, bloodFleshMat);
      group.add(tChain);
      tentacles.push(tChain);
    }
    parts.tentacles = tentacles;
  } else if (kind === 'cultist') {
    // 2. Oskórowany Kultysta: krwawe szaty, odsłonięte żebra, szpony, pęknięta maska
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xb8161f,
      emissive: 0xa60f18,
      emissiveIntensity: 0.85,
      roughness: 0.28,
    });
    const robe = new THREE.Mesh(makeDrapedRobe(0.28, 0.38, 0.68, 1.56, 6, true), bodyMat);
    robe.position.y = 0.78;
    group.add(robe);

    const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 7, 14), bodyMat);
    cowl.rotation.x = Math.PI / 2 - 0.18;
    cowl.position.set(0, 1.48, 0.02);
    group.add(cowl);

    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.27 - r * 0.015, 0.032, 6, 12, Math.PI), boneMat);
      rib.position.set(0, 1.04 + r * 0.12, 0.16);
      rib.rotation.x = Math.PI * 0.4;
      group.add(rib);
    }

    const mask = new THREE.Mesh(new THREE.DodecahedronGeometry(0.27, 1), boneMat);
    mask.scale.set(0.92, 1.15, 0.96);
    mask.position.set(0, 1.68, 0.12);
    group.add(mask);
    const eyeSlash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.1), weakMat);
    eyeSlash.position.set(0.03, 1.7, 0.35);
    eyeSlash.rotation.z = 0.16;
    group.add(eyeSlash);
    weakPoint = eyeSlash;

    for (const s of [-1, 1]) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.34, 1.42, 0.06),
        new THREE.Vector3(s * 0.46, 1.32, 0.34),
        new THREE.Vector3(s * 0.4, 1.24, 0.68),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 8, 0.075, 7, false), bloodFleshMat);
      const wristBand = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 6, 10), bronzeMat);
      wristBand.position.set(s * 0.4, 1.24, 0.66);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.36, 5), boneMat);
      claw.rotation.x = Math.PI / 2 + 0.15;
      claw.position.set(s * 0.4, 1.2, 0.86);
      group.add(arm, wristBand, claw);
    }
  } else if (kind === 'rlyeh') {
    // 3. Sługa R’lyeh: wielka macka-ręka, kolce kości, bijące oko w piersi
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xc2651c,
      emissive: 0xa6131c,
      emissiveIntensity: 0.9,
      roughness: 0.22,
    });
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 0), bodyMat);
    torso.scale.set(1.05, 1.25, 0.9);
    torso.position.y = 1.2;
    group.add(torso);

    const chestSocket = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), socketMat);
    chestSocket.position.set(0, 1.22, 0.64);
    const chestEye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), weakMat);
    chestEye.position.set(0, 1.22, 0.73);
    group.add(chestSocket, chestEye);
    weakPoint = chestEye;

    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 5), boneMat);
      spike.position.set((i % 2 === 0 ? 1 : -1) * 0.22, 1.65 + (i % 3) * 0.2, -0.45);
      spike.rotation.x = -0.55;
      group.add(spike);
    }

    const tentArm = makeTentacleChain(0.4, 0.85, 1.5, 2.2, 0.22, bodyMat, bloodFleshMat);
    tentArm.rotation.x = -0.8;
    group.add(tentArm);
    parts.tentacles = [tentArm];
    telegraphRing = makeTelegraphRing(2.6, 0x2e8f7b);
  } else if (kind === 'prophet') {
    // 4. Śpiewający Prorok
    weakMat = new THREE.MeshStandardMaterial({
      color: 0x7d36ab,
      emissive: 0x561b87,
      emissiveIntensity: 0.9,
      roughness: 0.24,
    });
    const robe = new THREE.Mesh(makeDrapedRobe(0.32, 0.46, 0.84, 2.24, 7, true), bodyMat);
    robe.position.y = 0.22;
    group.add(robe);

    const stole = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 6, 16), bronzeMat);
    stole.rotation.x = Math.PI / 2 - 0.15;
    stole.position.set(0, 1.18, 0.04);
    group.add(stole);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), boneMat);
    head.position.set(0, 1.48, 0.05);
    const hood = new THREE.Mesh(makeDrapedRobe(0.06, 0.36, 0.44, 0.82, 5, false), bodyMat);
    hood.position.set(0, 1.66, -0.02);
    hood.rotation.x = -0.18;
    group.add(head, hood);

    const stitchBand = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 6, 12, Math.PI * 1.15), bloodFleshMat);
    stitchBand.rotation.x = Math.PI * 0.48;
    stitchBand.rotation.z = -0.08;
    stitchBand.position.set(0, 1.5, 0.12);
    group.add(stitchBand);

    const throatRelic = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), weakMat);
    throatRelic.position.set(0, 1.05, 0.42);
    group.add(throatRelic);
    weakPoint = throatRelic;

    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 1.5, -0.2);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.052, 8, 28), bronzeMat);
    haloGroup.add(halo);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.32, 5), bronzeMat);
      spoke.position.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0);
      spoke.rotation.z = a - Math.PI / 2;
      haloGroup.add(spoke);
    }
    group.add(haloGroup);
    parts.ring = haloGroup;
    telegraphRing = makeTelegraphRing(4.2, 0x8d45bf);
  } else if (kind === 'hound') {
    // 5. Ogar Cieni
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xb8161f,
      emissive: 0x9c1018,
      emissiveIntensity: 0.9,
      roughness: 0.22,
    });
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 1.35), bodyMat);
    spine.position.y = 0.68;
    group.add(spine);

    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 5, 10), boneMat);
      rib.position.set(0, 0.65, i * 0.22);
      group.add(rib);
    }

    const skull = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 5), boneMat);
    skull.rotation.x = Math.PI / 2;
    skull.position.set(0, 0.82, 0.85);
    group.add(skull);

    const spineCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.21, 0), weakMat);
    spineCore.position.set(0, 0.96, 0.15);
    group.add(spineCore);
    weakPoint = spineCore;

    const legs: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(sx * 0.3, 0.62, sz * 0.5);
        const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.12), bodyMat);
        legMesh.position.y = -0.3;
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 4), boneMat);
        claw.position.set(0, -0.62, 0.08);
        claw.rotation.x = Math.PI * 0.7;
        pivot.add(legMesh, claw);
        group.add(pivot);
        legs.push(pivot);
      }
    }
    parts.legs = legs;
  } else if (kind === 'ripper') {
    // 6. Rozdzieracz Kości
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xc2651c,
      emissive: 0xa6131c,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.46, 1.68, 14), bodyMat);
    torso.position.y = 1.25;
    group.add(torso);

    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), weakMat);
    chestCore.position.set(0, 1.32, 0.56);
    group.add(chestCore);
    weakPoint = chestCore;

    for (const s of [-1, 1]) {
      const sk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), boneMat);
      sk.position.set(s * 0.72, 2.0, 0);
      group.add(sk);
    }

    const hookArm = new THREE.Group();
    hookArm.position.set(0.75, 1.35, 0.25);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 1.32, 12), bronzeMat);
    bar.position.y = -0.3;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 10, 24, Math.PI * 1.25), boneMat);
    hook.position.set(0, -0.95, 0.2);
    hookArm.add(bar, hook);
    group.add(hookArm);
    parts.bell = hookArm;

    telegraphRing = makeTelegraphRing(3.0, 0xcc1b24);
  } else if (kind === 'mimic') {
    // 7. Mimik Reliktu
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xc2651c,
      emissive: 0xa6131c,
      emissiveIntensity: 0.9,
      roughness: 0.18,
    });
    const baseChest = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 0.95), bodyMat);
    baseChest.position.y = 0.55;
    const bands = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.18, 0.99), bronzeMat);
    bands.position.y = 0.55;
    group.add(baseChest, bands);

    const palate = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), weakMat);
    palate.position.set(0, 0.92, 0.18);
    group.add(palate);
    weakPoint = palate;

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.95, -0.45);
    lidPivot.rotation.x = -0.55;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.36, 0.95), bronzeMat);
    lid.position.set(0, 0.18, 0.45);
    lidPivot.add(lid);
    for (let f = -2; f <= 2; f++) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 4), boneMat);
      fang.position.set(f * 0.24, -0.05, 0.86);
      fang.rotation.x = Math.PI;
      lidPivot.add(fang);
    }
    group.add(lidPivot);
    parts.jaw = lidPivot;

    const tentacles: THREE.Object3D[] = [];
    for (let t = 0; t < 4; t++) {
      const a = (t / 4) * Math.PI * 2 + 0.3;
      const tc = makeTentacleChain(a, 0.28, 0.95, 1.35, 0.09, bloodFleshMat, boneMat);
      tc.rotation.x = 0.6;
      group.add(tc);
      tentacles.push(tc);
    }
    parts.tentacles = tentacles;
    telegraphRing = makeTelegraphRing(2.8, 0xd47a28);
  } else if (kind === 'wraith') {
    // 8. Widmo Katakumb: poszarpany całun, odsłonięte żebra, widmowy rdzeń
    weakMat = new THREE.MeshStandardMaterial({
      color: 0x359c87,
      emissive: 0x207362,
      emissiveIntensity: 0.9,
      roughness: 0.22,
    });
    const shroudMat = new THREE.MeshStandardMaterial({
      map: tex.fleshMap,
      normalMap: tex.fleshNormal,
      color: 0x162229,
      roughness: 0.82,
      metalness: 0.12,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const cloak = new THREE.Mesh(makeDrapedRobe(0.28, 0.46, 0.84, 2.15, 7, true), shroudMat);
    cloak.position.y = 0.46;
    group.add(cloak);

    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.26 - r * 0.03, 0.026, 6, 12, Math.PI), boneMat);
      rib.position.set(0, 0.9 + r * 0.14, 0.11);
      rib.rotation.x = Math.PI * 0.42;
      group.add(rib);
    }
    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 1), boneMat);
    skull.scale.set(0.9, 1.12, 0.94);
    skull.position.set(0, 1.56, 0.08);
    const hood = new THREE.Mesh(makeDrapedRobe(0.06, 0.34, 0.42, 0.72, 5, false), bodyMat);
    hood.position.set(0, 1.72, 0.0);
    hood.rotation.x = -0.22;
    group.add(skull, hood);

    const wraithCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), weakMat);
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
      const arm = new THREE.Mesh(new THREE.TubeGeometry(sleeveCurve, 8, 0.11, 7, false), shroudMat);
      group.add(arm);
      wings.push(arm);
    }
    parts.wings = wings;
  } else if (kind === 'brute') {
    // 9. Mięsisty Kolos: asymetryczna masa ciała, wielka maczuga z kości i mięsa, rogowe płyty
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xcc1b24,
      emissive: 0x8a0f18,
      emissiveIntensity: 0.9,
      roughness: 0.24,
    });
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.08, 1), bloodFleshMat);
    torso.scale.set(1.18, 1.28, 1.0);
    torso.position.y = 1.45;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), boneMat);
    head.position.set(0, 2.32, 0.42);
    const crownPlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.65), ironArmorMat);
    crownPlate.position.set(-0.45, 2.25, 0);
    crownPlate.rotation.z = 0.25;
    group.add(head, crownPlate);

    const heartSocket = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), socketMat);
    heartSocket.position.set(0.12, 1.48, 0.88);
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), weakMat);
    heart.position.set(0.12, 1.48, 0.96);
    group.add(heartSocket, heart);
    weakPoint = heart;

    // Massive club arm
    const clubArm = new THREE.Group();
    clubArm.position.set(1.05, 1.6, 0.2);
    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.15, 7), bloodFleshMat);
    bicep.position.y = -0.5;
    const mace = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 0), ironArmorMat);
    mace.position.set(0, -1.15, 0.12);
    clubArm.add(bicep, mace);
    group.add(clubArm);
    parts.bell = clubArm;
    telegraphRing = makeTelegraphRing(3.5, 0xcc1b24);
  } else if (kind === 'arachnid') {
    // 10. Chitynowy Pajęczak: pękaty odwłok jadowy, chitynowe szczypce, 6 przegubowych nóg
    weakMat = new THREE.MeshStandardMaterial({
      color: 0x62ba46,
      emissive: 0x2f7520,
      emissiveIntensity: 0.9,
      roughness: 0.24,
    });
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), bodyMat);
    thorax.scale.set(1.1, 0.72, 1.3);
    thorax.position.set(0, 0.68, 0.15);
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), weakMat);
    abdomen.scale.set(1.0, 0.88, 1.28);
    abdomen.position.set(0, 0.86, -0.68);
    group.add(thorax, abdomen);
    weakPoint = abdomen;

    for (let e = -1; e <= 1; e++) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(e === 0 ? 0.09 : 0.065, 6, 6),
        bloodFleshMat
      );
      eye.position.set(e * 0.16, 0.78, 0.7);
      group.add(eye);
    }

    const legs: THREE.Object3D[] = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.42, 0.66, 0.35 - i * 0.35);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.09), bodyMat);
        upper.position.set(side * 0.28, 0.14, 0);
        upper.rotation.z = side * -0.45;
        const lower = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.76, 4), boneMat);
        lower.position.set(side * 0.56, -0.25, 0);
        lower.rotation.z = Math.PI + side * 0.2;
        pivot.add(upper, lower);
        group.add(pivot);
        legs.push(pivot);
      }
    }
    parts.legs = legs;
  } else if (kind === 'paladin') {
    // 11. Upadły Paladyn: ciężka zbroja katedralna, rogaty hełm, wielka tarcza i miecz
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xd47a28,
      emissive: 0x993e0e,
      emissiveIntensity: 0.9,
      roughness: 0.22,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 1.55, 8), ironArmorMat);
    torso.position.y = 1.15;
    group.add(torso);

    const chestFissure = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), weakMat);
    chestFissure.position.set(0, 1.32, 0.52);
    group.add(chestFissure);
    weakPoint = chestFissure;

    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.5, 10), ironArmorMat);
    helm.position.set(0, 2.15, 0);
    group.add(helm);
    const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.12), weakMat);
    visorSlit.position.set(0, 2.16, 0.24);
    group.add(visorSlit);
    for (const s of [-1, 1]) {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.2, 2.34, 0),
        new THREE.Vector3(s * 0.36, 2.58, 0.04),
        new THREE.Vector3(s * 0.28, 2.86, 0.12),
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 8, 0.048, 6, false), bronzeMat);
      group.add(horn);
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), bronzeMat);
      pauldron.scale.set(1.2, 0.72, 1.0);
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
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), bronzeMat);
    pommel.position.y = 0.48;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.24, 8), bodyMat);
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
    const robe = new THREE.Mesh(makeDrapedRobe(0.28, 0.36, 0.72, 1.68, 8, true), bodyMat);
    robe.position.y = 0.84;
    group.add(robe);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.85, 16), bloodFleshMat);
    torso.position.y = 1.32;
    group.add(torso);

    const heartCage = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 18), ironArmorMat);
    heartCage.position.set(0, 1.32, 0.22);
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 2), weakMat);
    heart.position.set(0, 1.32, 0.26);
    group.add(heartCage, heart);
    weakPoint = heart;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), boneMat);
    head.position.set(0, 1.88, 0.04);
    group.add(head);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 10, 24), ironArmorMat);
    halo.position.set(0, 2.02, 0.02);
    halo.rotation.x = 0.32;
    group.add(halo);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.26, 6), bronzeMat);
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
    const torsoGeo = new THREE.SphereGeometry(0.54, 20, 16);
    torsoGeo.scale(1.05, 1.38, 0.88);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.y = 1.25;
    group.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.3, 0.85, 12), ironArmorMat);
    chestPlate.position.set(0, 1.36, 0.22);
    chestPlate.scale.set(1.0, 1.0, 0.55);
    group.add(chestPlate);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 2), bodyMat);
    head.position.set(0, 2.08, 0.24);
    group.add(head);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), weakMat);
      eye.position.set(s * 0.14, 2.12, 0.52);
      group.add(eye);
      if (s === 1) weakPoint = eye;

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
    // BOSS I: Kardynał Zgnilizny
    weakMat = new THREE.MeshStandardMaterial({
      color: 0xc2651c,
      emissive: 0xa6131c,
      emissiveIntensity: 0.95,
      roughness: 0.22,
    });
    const cloak = new THREE.Mesh(makeDrapedRobe(0.68, 1.05, 1.78, 3.85, 9, true), bodyMat);
    cloak.position.y = 0.45;
    group.add(cloak);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.16, 10, 32), bronzeMat);
    frame.scale.set(1.0, 1.28, 0.72);
    frame.position.y = 1.2;
    group.add(frame);

    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 10), socketMat);
    eyeSocket.position.set(0, 1.55, 0.8);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), weakMat);
    eye.position.set(0, 1.55, 0.92);
    group.add(eyeSocket, eye);
    weakPoint = eye;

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
      const tChain = makeTentacleChain(a, 1.15, -0.3, 2.5, 0.18, bodyMat, bloodFleshMat);
      group.add(tChain);
      tentacles.push(tChain);
    }
    parts.tentacles = tentacles;
    telegraphRing = makeTelegraphRing(3.8, 0xcc1b24);
  } else {
    // BOSS II: Awatar Zatonionego Oka
    weakMat = new THREE.MeshStandardMaterial({
      color: 0x267a68,
      emissive: 0x1e6959,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(1.22, 32, 24), weakMat);
    group.add(eye);
    weakPoint = eye;

    const iris = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.28, 28),
      new THREE.MeshBasicMaterial({ color: 0x05060b })
    );
    iris.rotation.x = Math.PI / 2;
    iris.position.z = 1.12;
    group.add(iris);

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

    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.14, 14, 60), bronzeMat);
    group.add(ring);
    parts.ring = ring;

    const orbitEyes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const orbEyeMat = new THREE.MeshStandardMaterial({
        color: 0xc2651c,
        emissive: 0xa6131c,
        emissiveIntensity: 0.9,
        roughness: 0.22,
      });
      const orbEye = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), orbEyeMat);
      orbEye.position.set(Math.cos(a) * 2.75, Math.sin(a) * 2.75, 0.35);
      orbEye.userData.eyeHp = 8;
      orbEye.userData.eyeAlive = true;
      ring.add(orbEye);
      orbitEyes.push(orbEye);
    }
    parts.orbitEyes = orbitEyes;

    const crown = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 12, 48), bronzeMat);
    crown.rotation.x = Math.PI / 2;
    group.add(crown);
    parts.crown = crown;
    telegraphRing = makeTelegraphRing(4.2, 0x2e8f7b);
  }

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

  const coreGeo =
    kind === 'veil'
      ? new THREE.OctahedronGeometry(0.36, 0)
      : kind === 'haste'
        ? new THREE.ConeGeometry(0.3, 0.72, 4)
        : kind === 'bloodfury'
          ? new THREE.TetrahedronGeometry(0.4, 0)
          : kind === 'chrono'
            ? new THREE.CylinderGeometry(0.28, 0.28, 0.64, 6)
            : kind === 'aegis'
              ? new THREE.DodecahedronGeometry(0.36, 0)
              : new THREE.IcosahedronGeometry(0.36, 0);

  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 1.42;
  g.add(core);

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.045, 6, 22), bronzeMat);
  ring1.position.y = 1.42;
  g.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.03, 6, 22), coreMat);
  ring2.position.y = 1.42;
  ring2.rotation.x = Math.PI / 2;
  g.add(ring2);

  return g;
}

export function buildWeaponDropModel(spec: WeaponDropSpec, tex: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const rarityColor = RARITY_COLORS[spec.rarity];

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x4c4657,
    map: tex.stoneMap,
    normalMap: tex.stoneNormal,
    roughness: 0.78,
    metalness: 0.25,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x626778,
    roughness: 0.34,
    metalness: 0.86,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x9c7042,
    map: tex.bronzeMap,
    normalMap: tex.bronzeNormal,
    roughness: 0.36,
    metalness: 0.84,
  });
  const sigilMat = new THREE.MeshStandardMaterial({
    color: rarityColor,
    emissive: rarityColor,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.28, 6), plinthMat);
  plinth.position.y = 0.14;
  const sigilRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.035, 6, 24), sigilMat);
  sigilRing.rotation.x = Math.PI / 2;
  sigilRing.position.y = 0.06;
  g.add(plinth, sigilRing);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.y = 0.92;
  weaponGroup.rotation.z = 0.25;

  if (spec.weapon === 'halberd') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.35, 6), bronzeMat);
    const axe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.05), ironMat);
    axe.position.set(0.16, 0.45, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 4), sigilMat);
    tip.position.y = 0.78;
    weaponGroup.add(pole, axe, tip);
  } else if (spec.weapon === 'mercurypistol') {
    for (const sx of [-0.14, 0.14]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.55, 6), ironMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(sx, 0, -0.05);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.08), bronzeMat);
      grip.position.set(sx, -0.14, 0.15);
      weaponGroup.add(barrel, grip);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), sigilMat);
    weaponGroup.add(core);
  } else if (spec.weapon === 'plaguebell') {
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 0.44, 8), bronzeMat);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), sigilMat);
    core.position.y = -0.12;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), ironMat);
    handle.position.y = 0.36;
    weaponGroup.add(bell, core, handle);
  } else if (spec.weapon === 'scythe') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.85), bronzeMat);
    const prod = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.08), ironMat);
    prod.position.z = -0.28;
    weaponGroup.add(stock, prod);
  } else if (spec.weapon === 'lance') {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.88, 8), ironMat);
    barrel.rotation.x = Math.PI / 2;
    weaponGroup.add(barrel);
  } else if (spec.weapon === 'emberstar') {
    const thurible = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), bronzeMat);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), sigilMat);
    weaponGroup.add(thurible, orb);
  } else if (spec.weapon === 'stormorb') {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.56), bronzeMat);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), sigilMat);
    gem.position.y = 0.16;
    weaponGroup.add(book, gem);
  } else {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), ironMat);
    barrel.rotation.x = Math.PI / 2;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.1), bronzeMat);
    grip.position.set(0, -0.14, 0.2);
    weaponGroup.add(barrel, grip);
  }

  g.add(weaponGroup);
  g.userData.weaponMesh = weaponGroup;
  return g;
}

export function buildGauntletRig(
  skinId: WeaponSkinId,
  focus: FocusMode,
  chromaId: WeaponChromaId = 'native',
  muzzleTex?: THREE.Texture
): GauntletRig {
  const skin = WEAPON_SKINS[skinId] ?? WEAPON_SKINS.bronze;
  const fMeta = FOCUS_META[focus];
  const root = new THREE.Group();

  const bracerMat = new THREE.MeshPhysicalMaterial({
    color: skin.metalHex,
    roughness: skin.roughness,
    metalness: skin.metalness,
    clearcoat: skin.clearcoat,
    clearcoatRoughness: 0.2,
    iridescence: skin.iridescence,
    iridescenceIOR: 1.35,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: skin.trimHex,
    roughness: Math.max(0.14, skin.roughness - 0.08),
    metalness: Math.min(1, skin.metalness + 0.08),
    clearcoat: 0.55,
  });
  const boneGripMat = new THREE.MeshStandardMaterial({
    color: 0x9c8c77,
    roughness: 0.68,
    metalness: 0.08,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: fMeta.color,
    emissive: fMeta.emissive,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: fMeta.color,
    emissive: fMeta.emissive,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.3,
  });

  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.098, 0.38, 16), bracerMat);
  forearm.rotation.x = Math.PI / 2 - 0.12;
  forearm.position.set(0.02, -0.14, 0.22);
  root.add(forearm);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.011, 10, 24), trimMat);
  cuff.position.set(0.02, -0.12, 0.04);
  root.add(cuff);

  const fingers: THREE.Group[] = [];
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 1), coreMat);
  core.position.set(0, -0.02, -0.18);
  root.add(core);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.0065, 10, 28), runeMat);
  ring.position.copy(core.position);
  root.add(ring);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0055, 10, 28), trimMat);
  ring2.position.copy(core.position);
  ring2.rotation.x = Math.PI / 2;
  root.add(ring2);

  const mkForm = () => {
    const fg = new THREE.Group();
    fg.position.set(0, -0.02, -0.14);
    fg.visible = false;
    root.add(fg);
    return fg;
  };

  // Sculpted bone grip profile (shared LatheGeometry for pistols/revolver)
  const gripGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.022, -0.075),
      new THREE.Vector2(0.028, -0.03),
      new THREE.Vector2(0.022, 0.02),
      new THREE.Vector2(0.025, 0.065),
    ],
    14
  );
  gripGeo.scale(0.85, 1.0, 1.28);

  // 1. Rewolwer z Kości i Srebra (daggers) — high-poly fluted cylinder, beveled frame & barrel rib
  const fRevolver = mkForm();
  const revGrip = new THREE.Mesh(gripGeo, boneGripMat);
  revGrip.position.set(0, -0.085, 0.08);
  revGrip.rotation.x = 0.28;
  const revFrameShape = new THREE.Shape();
  revFrameShape.moveTo(-0.08, -0.028);
  revFrameShape.lineTo(0.08, -0.028);
  revFrameShape.lineTo(0.085, 0.035);
  revFrameShape.lineTo(-0.08, 0.035);
  revFrameShape.closePath();
  const revFrameGeo = new THREE.ExtrudeGeometry(revFrameShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  revFrameGeo.center();
  revFrameGeo.rotateY(Math.PI / 2);
  const revFrame = new THREE.Mesh(revFrameGeo, bracerMat);
  const revBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.36, 16), trimMat);
  revBarrel.rotation.x = Math.PI / 2;
  revBarrel.position.set(0, 0.015, -0.23);
  const revRib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.34), bracerMat);
  revRib.position.set(0, 0.038, -0.22);
  const revSight = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.024, 6), runeMat);
  revSight.position.set(0, 0.048, -0.37);
  const revolverCylinder = new THREE.Group();
  revolverCylinder.position.set(0, 0.008, -0.02);
  const cylBody = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.082, 18), bracerMat);
  cylBody.rotation.x = Math.PI / 2;
  revolverCylinder.add(cylBody);
  for (let ch = 0; ch < 6; ch++) {
    const a = (ch / 6) * Math.PI * 2;
    const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.086, 8), runeMat);
    flute.rotation.x = Math.PI / 2;
    flute.position.set(Math.cos(a) * 0.024, Math.sin(a) * 0.024, 0);
    revolverCylinder.add(flute);
  }
  fRevolver.add(revGrip, revFrame, revBarrel, revRib, revSight, revolverCylinder);

  // 2. Garłacz na Sól i Krew (lance) — brass flared bell muzzle, banded oak stock & glowing vial
  const fBlunder = mkForm();
  const blStock = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.085, 0.3), boneGripMat);
  blStock.position.set(0, -0.045, 0.06);
  const blBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.32, 18), bracerMat);
  blBarrel.rotation.x = Math.PI / 2;
  blBarrel.position.set(0, 0.01, -0.16);
  const blFunnelProfile = [
    new THREE.Vector2(0.028, 0),
    new THREE.Vector2(0.034, 0.05),
    new THREE.Vector2(0.054, 0.11),
    new THREE.Vector2(0.074, 0.155),
    new THREE.Vector2(0.064, 0.158),
  ];
  const blFunnel = new THREE.Mesh(new THREE.LatheGeometry(blFunnelProfile, 24), trimMat);
  blFunnel.rotation.x = -Math.PI / 2;
  blFunnel.position.set(0, 0.01, -0.31);
  const blCollar = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 8, 20), trimMat);
  blCollar.position.set(0, 0.01, -0.19);
  const saltVial = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 12), runeMat);
  saltVial.rotation.x = Math.PI / 2;
  saltVial.position.set(-0.044, 0.01, -0.12);
  fBlunder.add(blStock, blBarrel, blFunnel, blCollar, saltVial);

  // 3. Kusza z Kołowrotkiem (scythe) — curved steel prods, spoked wheel & beveled bolt
  const fCrossbow = mkForm();
  const cbStock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.058, 0.44), boneGripMat);
  cbStock.position.set(0, -0.02, -0.12);
  for (const s of [-1, 1]) {
    const limbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.01, -0.28),
      new THREE.Vector3(s * 0.14, 0.012, -0.31),
      new THREE.Vector3(s * 0.25, 0.014, -0.24),
    ]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 12, 0.015, 8, false), bracerMat);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 1), trimMat);
    tip.position.set(s * 0.25, 0.014, -0.24);
    const stringCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.25, 0.014, -0.24),
      new THREE.Vector3(0, 0.018, -0.08),
    ]);
    const bowStr = new THREE.Mesh(new THREE.TubeGeometry(stringCurve, 4, 0.003, 6, false), runeMat);
    fCrossbow.add(limb, tip, bowStr);
  }
  const crossbowWheel = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 10, 24), trimMat);
  crossbowWheel.rotation.y = Math.PI / 2;
  crossbowWheel.position.set(0.036, 0.02, 0.05);
  const cbBolt = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.28, 6), runeMat);
  cbBolt.rotation.x = -Math.PI / 2;
  cbBolt.position.set(0, 0.02, -0.29);
  fCrossbow.add(cbStock, crossbowWheel, cbBolt);

  // 4. Kadzielnica Płomienia (emberstar) — ornate pierced censer cage & ember heart
  const fCenser = mkForm();
  const censerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.36, 14), bracerMat);
  censerHandle.rotation.x = Math.PI / 2 - 0.35;
  censerHandle.position.set(0, -0.02, -0.08);
  const censerHead = new THREE.Group();
  censerHead.position.set(0, 0.01, -0.28);
  const thurible = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 1), trimMat);
  const flameCore = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), runeMat);
  const cageRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.009, 10, 28), bracerMat);
  const cageRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.008, 10, 28), trimMat);
  cageRing2.rotation.x = Math.PI / 2;
  censerHead.add(thurible, flameCore, cageRing, cageRing2);
  fCenser.add(censerHandle, censerHead);

  // 5. Księga / Różdżka Otchłani (stormorb) — gilded grimoire covers & sculpted wand
  const fTome = mkForm();
  const tomePages = new THREE.Group();
  tomePages.position.set(-0.06, -0.02, -0.14);
  tomePages.rotation.set(0.45, 0.25, -0.15);
  const coverL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.018, 0.165), bracerMat);
  coverL.position.x = -0.056;
  coverL.rotation.z = 0.28;
  const coverR = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.018, 0.165), bracerMat);
  coverR.position.x = 0.056;
  coverR.rotation.z = -0.28;
  const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 16), trimMat);
  clasp.position.set(0, 0.005, 0);
  const sigilPage = new THREE.Mesh(new THREE.PlaneGeometry(0.092, 0.135), runeMat);
  sigilPage.rotation.x = -Math.PI / 2;
  sigilPage.position.set(0.042, 0.016, 0);
  tomePages.add(coverL, coverR, clasp, sigilPage);

  const wandShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.36, 14), boneGripMat);
  wandShaft.rotation.x = Math.PI / 2 - 0.15;
  wandShaft.position.set(0.08, 0, -0.16);
  const wandTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 1), runeMat);
  wandTip.position.set(0.08, 0.03, -0.35);
  const wandHalo = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.005, 8, 22), trimMat);
  wandHalo.position.copy(wandTip.position);
  fTome.add(tomePages, wandShaft, wandTip, wandHalo);

  // 6. Halabarda Katowska (halberd) — high-poly crescent axe head + blood groove + spear tip
  const fHalberd = mkForm();
  const halShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 0.64, 16), boneGripMat);
  halShaft.rotation.x = Math.PI / 2 - 0.1;
  halShaft.position.set(0, -0.04, -0.18);
  const halCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.095, 16), bracerMat);
  halCollar.rotation.x = Math.PI / 2 - 0.1;
  halCollar.position.set(0, 0.0, -0.38);
  const axeShape = new THREE.Shape();
  axeShape.moveTo(0, -0.065);
  axeShape.quadraticCurveTo(-0.19, -0.12, -0.23, 0.01);
  axeShape.quadraticCurveTo(-0.17, 0.15, 0, 0.105);
  axeShape.lineTo(0, -0.065);
  const axeGeo = new THREE.ExtrudeGeometry(axeShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.007,
    bevelSegments: 3,
  });
  const halBlade = new THREE.Mesh(axeGeo, trimMat);
  halBlade.position.set(-0.01, 0.015, -0.36);
  halBlade.rotation.y = Math.PI * 0.5;
  halBlade.rotation.z = 0.15;
  const halEdge = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.0065, 8, 28, Math.PI * 0.85), runeMat);
  halEdge.position.set(-0.01, 0.02, -0.44);
  halEdge.rotation.y = Math.PI / 2;
  halEdge.rotation.z = Math.PI * 0.55;
  const halSpike = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.22, 8), trimMat);
  halSpike.rotation.x = -Math.PI / 2;
  halSpike.position.set(0, 0.022, -0.55);
  const halBack = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.12, 8), runeMat);
  halBack.rotation.z = Math.PI / 2;
  halBack.position.set(0.072, 0.018, -0.39);
  fHalberd.add(halShaft, halCollar, halBlade, halEdge, halSpike, halBack);

  // 7. Dwa Pistolety na Rtęć (mercurypistol) — sculpted grips, fluted barrels, brass guards
  const fMercury = mkForm();
  for (const sx of [-0.11, 0.09]) {
    const pFrame = new THREE.Mesh(revFrameGeo, bracerMat);
    pFrame.scale.set(0.75, 0.82, 1.45);
    pFrame.position.set(sx, 0, -0.12);
    const pBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.019, 0.27, 14), runeMat);
    pBarrel.rotation.x = Math.PI / 2;
    pBarrel.position.set(sx, 0.016, -0.26);
    const pTip = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 8, 18), trimMat);
    pTip.position.set(sx, 0.016, -0.39);
    const pGrip = new THREE.Mesh(gripGeo, boneGripMat);
    pGrip.scale.setScalar(0.8);
    pGrip.position.set(sx, -0.07, -0.02);
    pGrip.rotation.x = 0.24;
    fMercury.add(pFrame, pBarrel, pTip, pGrip);
  }

  // 8. Dzwon Zarazy (plaguebell) — sculpted LatheGeometry cast-bronze bell with rune band
  const fBell = mkForm();
  const bellGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.29, 14), boneGripMat);
  bellGrip.rotation.x = Math.PI / 2 - 0.3;
  bellGrip.position.set(0, -0.04, -0.04);
  const bellProf = [
    new THREE.Vector2(0.012, 0.08),
    new THREE.Vector2(0.048, 0.06),
    new THREE.Vector2(0.064, -0.01),
    new THREE.Vector2(0.098, -0.07),
    new THREE.Vector2(0.118, -0.095),
    new THREE.Vector2(0.104, -0.098),
  ];
  const bellBody = new THREE.Mesh(new THREE.LatheGeometry(bellProf, 28), trimMat);
  bellBody.position.set(0, 0.0, -0.26);
  const bellCore = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 12), runeMat);
  bellCore.position.set(0, -0.075, -0.26);
  const bellRing = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.008, 10, 28), runeMat);
  bellRing.position.set(0, -0.085, -0.26);
  bellRing.rotation.x = Math.PI / 2;
  fBell.add(bellGrip, bellBody, bellCore, bellRing);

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
      bracerMat.roughness = sk.roughness;
      bracerMat.metalness = sk.metalness;
      bracerMat.clearcoat = sk.clearcoat;
      bracerMat.iridescence = sk.iridescence;

      trimMat.color.setHex(sk.trimHex);
      trimMat.roughness = Math.max(0.14, sk.roughness - 0.08);
      trimMat.metalness = Math.min(1, sk.metalness + 0.08);
    }

    const meta = FOCUS_META[mode];
    const ch = WEAPON_CHROMAS[activeChroma] ?? WEAPON_CHROMAS.native;
    const col = ch.color ?? meta.color;
    const em = ch.emissive ?? meta.emissive;

    coreMat.color.setHex(col);
    coreMat.emissive.setHex(em);
    coreMat.emissiveIntensity = evolved ? 1.85 : 1.25;
    runeMat.color.setHex(col);
    runeMat.emissive.setHex(em);
    runeMat.emissiveIntensity = evolved ? 1.5 : 1.05;
    flareMat.color.setHex(col);
    slashRibbonMat.color.setHex(col);
    core.scale.setScalar(evolved ? 1.2 : 0.95);
    (Object.keys(weaponForms) as FocusMode[]).forEach((k) => {
      weaponForms[k].visible = k === mode;
    });
  };
  setFocusVisual(focus, false, skinId, chromaId);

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
): { group: THREE.Group; update: (t: number) => void; dispose: () => void } {
  const rig = buildGauntletRig(skinId, mode, chromaId);
  const group = new THREE.Group();
  rig.root.position.set(0.05, -0.02, 0.24);
  rig.root.rotation.set(0.08, 0.45, 0);
  rig.root.scale.setScalar(1.95);
  rig.flare.visible = false;
  rig.flareCore.visible = false;
  rig.slashRibbon.visible = false;
  group.add(rig.root);

  return {
    group,
    update: (t: number) => {
      rig.core.rotation.y = t * 1.4;
      rig.ring.rotation.z = t * 1.1;
      rig.ring2.rotation.y = -t * 0.9;
      if (rig.weaponForms.plaguebell?.visible) {
        rig.weaponForms.plaguebell.rotation.z = Math.sin(t * 2.2) * 0.14;
      }
      if (rig.weaponForms.emberstar?.visible) {
        rig.censerHead.rotation.y = t * 1.6;
      }
    },
    dispose: () => {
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
