import {castRelief} from './relicCraft';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeFlutedColumn, makeArchMasonry,makeTatteredBanner,pointedArchPaths,makeStoneWing,makeStoneWingRibs,makeDistantArchitecture } from './arenaArchitecture';
import { makeArenaSurface, makeFloorInlays, shadeArchitecture } from './arenaSurface';
import { batchArchitecture, releaseTree } from './sceneResources';
import * as THREE from 'three/webgpu';
import {
  abs,
  clamp,
  cos,
  exp,
  float,
  length,
  mix,
  normalize,
  positionWorld,
  pow,
  sin,
  smoothstep,
  step,
  texture,
  uv,
  time,
  uniform,
  vec2,
} from 'three/tsl';
import { ARENA_CONSTANTS, type ArenaSize, type ArenaStyle } from './types';
import { buildArenaPalette, type ProceduralTextures } from './textures';
import { groundHeightAt } from './worldRules';

export interface CrowEntity {
  pivot: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  radius: number;
  speed: number;
  phase: number;
  baseY: number;
}

export interface ChainEntity {
  pivot: THREE.Group;
  phase: number;
}

export interface FirePlumeEntity {
  group: THREE.Group;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  glowSprite: THREE.Sprite;
  phase: number;
  baseScale: number;
}

export interface ArenaCollider {
  kind: 'cylinder' | 'box';
  x: number;
  z: number;
  r: number;
  halfW?: number;
  halfD?: number;
  rotY?: number;
  baseY: number;
  height: number;
}

export interface ArenaSceneRig {
  group: THREE.Group;
  readonly floatingMonoliths: THREE.Object3D[];
  readonly astrolabes: THREE.Object3D[];
  readonly giantTentacles: THREE.Object3D[];
  readonly crows: CrowEntity[];
  readonly chains: ChainEntity[];
  readonly swayingBells: THREE.Object3D[];
  readonly firePlumes: FirePlumeEntity[];
  readonly colliders: ArenaCollider[];
  readonly trackingEye: THREE.Object3D | null;
  portalGroup: THREE.Group;
  portalCore: THREE.Mesh;
  secretWall: THREE.Mesh;
  secretShrine: THREE.Group;
  readonly secretBroken: boolean;
  setSecretBroken: (broken: boolean) => void;
  setPortalActive: (active: boolean) => void;
  floorUniforms: {
    uTime: { value: number };
    uPulse: { value: number };
    uAccent: { value: THREE.Color };
  };
  skyUniforms: {
    topColor: { value: THREE.Color };
    bottomColor: { value: THREE.Color };
    accentColor: { value: THREE.Color };
  };
  runeOverlay: THREE.Mesh;
  rebuildLayout: (style: ArenaStyle, size: ArenaSize) => void;
  applyTheme: (
    style: ArenaStyle,
    scene: THREE.Scene,
    keyLight: THREE.DirectionalLight,
    hemi: THREE.HemisphereLight,
    rimLight: THREE.DirectionalLight
  ) => void;
}

export function buildArenaEnvironment(
  tex: ProceduralTextures,
  initialStyle: ArenaStyle,
  initialSize: ArenaSize
): ArenaSceneRig {
  const group = new THREE.Group();
  const dynamicRoot = new THREE.Group();
  group.add(dynamicRoot);

  let floatingMonoliths: THREE.Object3D[] = [];
  let astrolabes: THREE.Object3D[] = [];
  let giantTentacles: THREE.Object3D[] = [];
  let crows: CrowEntity[] = [];
  let chains: ChainEntity[] = [];
  let swayingBells: THREE.Object3D[] = [];
  let firePlumes: FirePlumeEntity[] = [];
  let colliders: ArenaCollider[] = [];
  let trackingEye: THREE.Object3D | null = null;
  let secretBroken = false;

  const uTime = uniform(0);
  const uPulse = uniform(0);
  const uAccent = uniform(new THREE.Color(0x8a0f18));
  const uSkyTop = uniform(new THREE.Color(0x020105));
  const uSkyBottom = uniform(new THREE.Color(0x0c0612));
  const uSkyAccent = uniform(new THREE.Color(0x521218));

  const floorUniforms = {
    uTime: uTime as unknown as { value: number },
    uPulse: uPulse as unknown as { value: number },
    uAccent: uAccent as unknown as { value: THREE.Color },
  };

  const skyUniforms = {
    topColor: uSkyTop as unknown as { value: THREE.Color },
    bottomColor: uSkyBottom as unknown as { value: THREE.Color },
    accentColor: uSkyAccent as unknown as { value: THREE.Color },
  };

  // Multi-biome PBR floor materials with vertex colors & TSL combat pulse
  const xzLen = length(positionWorld.xz);
  const pulseDiff = abs(xzLen.sub(uPulse.mul(68.0))).mul(0.55);
  const pulseWave = exp(pulseDiff.mul(pulseDiff).negate())
    .mul(step(0.01, uPulse))
    .mul(float(1.0).sub(uPulse));
  const floorPulseEmissive = uAccent.mul(pulseWave.mul(0.32));

  const floorMat = new THREE.MeshStandardNodeMaterial({
    map: tex.basaltMap,
    normalMap: tex.basaltNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: tex.basaltRough,
    roughness: 0.88,
    metalness: 0.13,
    color: 0x867a94,
    vertexColors: true,
  });
  floorMat.emissiveNode = floorPulseEmissive;

  const cobbleFloorMat = new THREE.MeshStandardNodeMaterial({
    map: tex.cobbleMap,
    normalMap: tex.cobbleNormal,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughness: 0.88,
    metalness: 0.08,
    color: 0x8f8498,
    vertexColors: true,
  });
  cobbleFloorMat.emissiveNode = floorPulseEmissive;

  const cryptFloorMat = new THREE.MeshStandardNodeMaterial({
    map: tex.marbleMap,
    normalMap: tex.marbleNormal,
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughness: 0.74,
    metalness: 0.12,
    color: 0x948488,
    vertexColors: true,
  });
  cryptFloorMat.emissiveNode = floorPulseEmissive;

  const cityFloorMat = new THREE.MeshStandardNodeMaterial({
    map: tex.crystalMap,
    normalMap: tex.crystalNormal,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughness: 0.62,
    metalness: 0.24,
    color: 0x847ea6,
    vertexColors: true,
  });
  cityFloorMat.emissiveNode = floorPulseEmissive;

  const portFloorMat = new THREE.MeshStandardNodeMaterial({
    map: tex.woodMap,
    normalMap: tex.woodNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.72,
    metalness: 0.12,
    color: 0x8a7e72,
    vertexColors: true,
  });
  portFloorMat.emissiveNode = floorPulseEmissive;

  const runeMat = new THREE.MeshBasicMaterial({
    map: tex.runeDisc,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const runeOverlay = new THREE.Mesh(
    new THREE.BufferGeometry(),
    runeMat
  );
  runeOverlay.position.y = 0.014;
  group.add(runeOverlay);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.stoneMap,
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: tex.stoneRough,
    roughness: 0.94,
    metalness: 0.02,
    color: 0x766982,
  });

  const mudMat = new THREE.MeshStandardMaterial({
    map: tex.basaltMap,
    normalMap: tex.basaltNormal,
    normalScale: new THREE.Vector2(1.6, 1.6),
    roughnessMap: tex.basaltRough,
    roughness: 0.9,
    metalness: 0.06,
    color: 0x61555f,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0x454957,
    roughness: 0.44,
    metalness: 0.82,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.woodMap,
    normalMap: tex.woodNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.88,
    metalness: 0.05,
    color: 0x7a6859,
  });

  const boneMat = new THREE.MeshStandardMaterial({
    normalMap: tex.stoneNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    color: 0xa69784,
    roughness: 0.74,
    metalness: 0.06,
  });

  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xb09264,
    roughness: 0.52,
    metalness: 0.05,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    map: tex.bronzeMap,
    normalMap: tex.bronzeNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.4,
    metalness: 0.84,
    color: 0x996f44,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    map: tex.bronzeMap,
    normalMap: tex.bronzeNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.44,
    metalness: 0.8,
    color: 0x75573d,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x6e0e14,
    emissive: 0x6e0e14,
    emissiveIntensity: 0.65,
    roughness: 0.35,
  });

  // Mirror the city across the horizon. Veil the far hemisphere above
  // the skyline, so only one eclipse is visible from the arena.
  const skyGeo = new THREE.SphereGeometry(200, 144, 72);
  const coords = skyGeo.getAttribute('uv');
  for (let i = 0; i < coords.count; i++) {
    coords.setXY(i, 0.46 + (0.75 - coords.getX(i)) * 2, 0.37 + (coords.getY(i) - 0.5) * 2.25);
  }
  const skyMat = new THREE.MeshBasicNodeMaterial({
    fog: false,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sDir = normalize(positionWorld);
  const sH = clamp(sDir.y.mul(0.5).add(0.5), 0.0, 1.0);
  const baseSky = mix(uSkyBottom, uSkyTop, pow(sH, float(0.6)));
  const bandWave = sin(sDir.x.mul(3.4).add(time.mul(0.06)))
    .mul(cos(sDir.z.mul(2.9).sub(time.mul(0.05))))
    .mul(0.5)
    .add(0.5);
  const horizonGlow = exp(abs(sDir.y.add(0.03)).mul(-7.2)).mul(0.14);
  const eclipseMask = smoothstep(0.64, 0.85, sDir.y);
  const eyeLen = length(sDir.xz);
  const eclipseRim = exp(pow(abs(eyeLen.sub(0.23)).mul(16.0), float(2.0)).negate()).mul(
    eclipseMask
  );
  const eclipseCore = smoothstep(0.18, 0.13, eyeLen).mul(eclipseMask);
  const skyFinal = baseSky
    .add(uSkyAccent.mul(bandWave.mul(0.075).add(horizonGlow)))
    .add(uSkyAccent.mul(eclipseRim.mul(0.28)))
    .mul(float(1.0).sub(eclipseCore.mul(0.88)));
  const rear = smoothstep(-0.15, 0.3, sDir.z);
  const veil = smoothstep(0.06, 0.24, uv().y)
    .mul(float(1).sub(smoothstep(0.85, 1, uv().y)))
    .mul(float(1).sub(rear.mul(smoothstep(0.49, 0.69, uv().y))));
  const skyline = texture(tex.skyline, uv()).rgb.mul(0.46);
  // Two continuously advected, tileable cloud fields over the static horizon.
  // Mask out the near horizon and bright eclipse rather than adding a second sun.
  const drift = texture(tex.skyCloud,vec2(sDir.x.mul(.82).add(time.mul(.008)),sDir.z.mul(.82).sub(time.mul(.006)))).r;
  const turbulence = texture(tex.skyCloud,vec2(sDir.z.mul(1.65).sub(time.mul(.004)),sDir.x.mul(1.65).add(time.mul(.003)))).r;
  const cloudMask=smoothstep(.43,.80,drift.mul(.72).add(turbulence.mul(.28)))
    .mul(smoothstep(.02,.24,sDir.y)).mul(float(1).sub(eclipseRim.mul(.8)));
  const paintedSky=mix(skyFinal, skyline.add(uSkyAccent.mul(0.018)), veil);
  skyMat.colorNode=paintedSky.mul(float(1).sub(cloudMask.mul(.22))).add(uSkyAccent.mul(cloudMask.mul(.045)));
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // Portal Gate & Secret Shrine persistent objects
  const portalGroup = new THREE.Group();
  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.24, 10, 28), bronzeMat);
  const portalCoreMat = new THREE.MeshBasicMaterial({
    color: 0x2e8f7b,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const portalCore = new THREE.Mesh(new THREE.CircleGeometry(1.85, 24), portalCoreMat);
  const portalSeal=new THREE.Group();
  const sealMaterial=new THREE.MeshStandardMaterial({color:0x624839,roughness:.72,metalness:.65});
  for(const angle of [-Math.PI/4,Math.PI/4]){
    const bar=new THREE.Mesh(new THREE.BoxGeometry(3.55,.18,.18),sealMaterial);
    bar.rotation.z=angle;bar.position.z=.19;portalSeal.add(bar);
  }
  const lock=new THREE.Mesh(new THREE.OctahedronGeometry(.33,1),sealMaterial);lock.position.z=.3;portalSeal.add(lock);
  portalGroup.add(portalRing, portalCore,portalSeal);
  portalGroup.userData.portalOpen=false;
  portalGroup.visible = true;
  group.add(portalGroup);

  const secretShrine = new THREE.Group();
  const shrinePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), stoneMat);
  shrinePlinth.position.y = 0.6;
  const shrineRelic = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({
      color: 0x7a481a,
      emissive: 0x236b5c,
      emissiveIntensity: 0.75,
      roughness: 0.26,
    })
  );
  shrineRelic.position.y = 1.75;
  secretShrine.add(shrinePlinth, shrineRelic);
  secretShrine.visible = false;
  group.add(secretShrine);

  const secretWall = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.6, 0.8),
    new THREE.MeshStandardMaterial({
      map: tex.stoneMap,
      normalMap: tex.stoneNormal,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: tex.stoneRough,
      color: 0x321f24,
      emissive: 0x2a080c,
      emissiveIntensity: 0.16,
      roughness: 0.9,
    })
  );
  group.add(secretWall);

  const addCage = (x: number, y: number, z: number) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 8, 5), ironMat);
    chain.position.y = 4.6;
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.06, 6, 12), ironMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = 0.9;
    const botRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.06, 6, 12), ironMat);
    botRing.rotation.x = Math.PI / 2;
    botRing.position.y = -0.6;
    cg.add(chain, topRing, botRing);
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.5, 5), ironMat);
      bar.position.set(Math.cos(a) * 0.62, 0.15, Math.sin(a) * 0.62);
      cg.add(bar);
    }
    const skullInside = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), boneMat);
    skullInside.position.y = -0.25;
    cg.add(skullInside);
    dynamicRoot.add(cg);
    chains.push({ pivot: cg, phase: x * 0.37 + z * 0.21 });
  };

  const addHangingChain = (x: number, y: number, z: number, len = 6.5) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const links = Math.max(4, Math.floor(len / 0.65));
    for (let l = 0; l < links; l++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 5, 10), ironMat);
      link.position.y = -l * 0.24 - 0.12;
      link.rotation.y = (l % 2) * (Math.PI / 2);
      pivot.add(link);
    }
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 5, 10, Math.PI * 1.35), ironMat);
    hook.position.y = -links * 0.24 - 0.18;
    pivot.add(hook);
    dynamicRoot.add(pivot);
    chains.push({ pivot, phase: x * 0.45 + z * 0.31 });
  };

  const addCrow = (radius: number, baseY: number, speed: number, phase: number) => {
    const pivot = new THREE.Group();
    const crowMat = new THREE.MeshStandardMaterial({
      color: 0x0b0a10,
      roughness: 0.65,
      metalness: 0.2,
    });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 5), crowMat);
    body.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), crowMat);
    head.position.set(0, 0.04, 0.28);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), boneMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.02, 0.4);
    const wingGeo = new THREE.BoxGeometry(0.46, 0.03, 0.18);
    const wingL = new THREE.Mesh(wingGeo, crowMat);
    wingL.position.set(-0.24, 0.03, 0.02);
    const wingR = new THREE.Mesh(wingGeo, crowMat);
    wingR.position.set(0.24, 0.03, 0.02);
    pivot.add(body, head, beak, wingL, wingR);
    pivot.position.set(Math.cos(phase) * radius, baseY, Math.sin(phase) * radius);
    dynamicRoot.add(pivot);
    crows.push({ pivot, wingL, wingR, radius, speed, phase, baseY });
  };

  const addTombstone = (x: number, z: number, radius: number, rotY: number, tilt: number) => {
    const y = groundHeightAt(x, z, radius);
    const g = new THREE.Group();
    g.position.set(x, y - 0.08, z);
    g.rotation.set(tilt * 0.5, rotY, tilt);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.35, 0.24), stoneMat);
    slab.position.y = 0.65;
    slab.castShadow = true;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.28), stoneMat);
    crossH.position.y = 1.05;
    g.add(slab, crossH);
    dynamicRoot.add(g);
  };

  const addIronFenceSegment = (a0: number, a1: number, radius: number) => {
    const midA = (a0 + a1) * 0.5;
    const r = radius - 0.2;
    const x = Math.cos(midA) * r;
    const z = Math.sin(midA) * r;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = -midA + Math.PI / 2;

    const chord = 2 * r * Math.sin(Math.abs(a1 - a0) * 0.5);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(chord, 0.06, 0.06), ironMat);
    railTop.position.y = 1.25;
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(chord, 0.06, 0.06), ironMat);
    railBot.position.y = 0.35;
    g.add(railTop, railBot);

    const pickets = 5;
    for (let p = 0; p < pickets; p++) {
      const px = ((p / (pickets - 1)) - 0.5) * (chord * 0.9);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.45, 5), ironMat);
      bar.position.set(px, 0.72, 0);
      const spear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 4), ironMat);
      spear.position.set(px, 1.54, 0);
      g.add(bar, spear);
    }
    dynamicRoot.add(g);
  };

  const addMudMound = (x: number, z: number, radius: number, scale: number) => {
    const y = groundHeightAt(x, z, radius);
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * scale, 1), mudMat);
    mound.scale.set(1.4, 0.28, 1.15);
    mound.position.set(x, y - 0.06, z);
    mound.receiveShadow = true;
    dynamicRoot.add(mound);
  };

  const addSkullPile = (x: number, z: number, radius: number) => {
    const y = groundHeightAt(x, z, radius);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    for (let s = 0; s < 4; s++) {
      const sk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), boneMat);
      const a = (s / 3) * Math.PI * 2;
      sk.position.set(
        s === 3 ? 0 : Math.cos(a) * 0.16,
        s === 3 ? 0.25 : 0.1,
        s === 3 ? 0 : Math.sin(a) * 0.16
      );
      g.add(sk);
    }
    dynamicRoot.add(g);
  };

  const addEmbeddedSword = (x: number, z: number, radius: number, rotY: number) => {
    const y = groundHeightAt(x, z, radius);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(0.16, rotY, -0.14);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.025), ironMat);
    blade.position.y = 0.45;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.06), bronzeMat);
    guard.position.y = 0.96;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 6), woodMat);
    grip.position.y = 1.1;
    g.add(blade, guard, grip);
    dynamicRoot.add(g);
  };

  const addDeadTree = (x: number, z: number, radius: number, style: ArenaStyle, scale = 1.0, rotY = 0) => {
    const y = groundHeightAt(x, z, radius, style);
    const tree = new THREE.Group();
    tree.position.set(x, y - 0.1, z);
    tree.rotation.y = rotY;
    tree.scale.setScalar(scale);

    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.28, 1.8, 0.15),
      new THREE.Vector3(-0.22, 3.8, -0.18),
      new THREE.Vector3(0.18, 5.9, 0.1),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.24, 7, false), woodMat);
    trunk.castShadow = true;
    tree.add(trunk);

    const branches = [
      [new THREE.Vector3(0.1, 3.0, 0), new THREE.Vector3(1.2, 4.1, 0.4), new THREE.Vector3(2.1, 4.8, 0.2)],
      [new THREE.Vector3(-0.15, 3.8, -0.1), new THREE.Vector3(-1.3, 4.9, -0.3), new THREE.Vector3(-2.1, 5.7, 0.25)],
      [new THREE.Vector3(0.1, 4.8, 0.05), new THREE.Vector3(0.95, 6.2, -0.7), new THREE.Vector3(1.5, 7.1, -1.1)],
      [new THREE.Vector3(-0.05, 5.1, 0.05), new THREE.Vector3(-0.85, 6.5, 0.7), new THREE.Vector3(-1.25, 7.2, 1.15)],
    ];
    for (const pts of branches) {
      const bCurve = new THREE.CatmullRomCurve3(pts);
      const bMesh = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, 0.09, 5, false), woodMat);
      tree.add(bMesh);
    }
    dynamicRoot.add(tree);
    colliders.push({ kind: 'cylinder', x, z, r: 0.46 * scale, baseY: y - 0.2, height: 6.2 * scale });
  };

  const addOverheadBell = (x: number, y: number, z: number, scale = 1.0) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    pivot.scale.setScalar(scale);

    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.0, 6), ironMat);
    chain.position.y = -3.0;
    pivot.add(chain);

    const yoke = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.42), woodMat);
    yoke.position.y = -6.0;
    pivot.add(yoke);

    const bellProfile = [
      new THREE.Vector2(0.15, 0.0),
      new THREE.Vector2(0.62, -0.22),
      new THREE.Vector2(0.76, -0.95),
      new THREE.Vector2(0.95, -1.65),
      new THREE.Vector2(1.22, -2.05),
      new THREE.Vector2(1.06, -2.08),
    ];
    const bellGeo = new THREE.LatheGeometry(bellProfile, 32);
    const bellMesh = new THREE.Mesh(bellGeo, bronzeMat);
    bellMesh.position.y = -6.1;
    pivot.add(bellMesh);

    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), ironMat);
    clapper.position.y = -8.1;
    pivot.add(clapper);

    dynamicRoot.add(pivot);
    swayingBells.push(pivot);
  };

  const addStoneStatueMonument = (x: number, z: number, radius: number, style: ArenaStyle, rotY: number, scale = 1.0) => {
    const y = groundHeightAt(x, z, radius, style);
    const g = new THREE.Group();
    g.position.set(x, y - 0.12, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);

    const plinth = new THREE.Mesh(new RoundedBoxGeometry(2.1,1.35,2.1,3,.12), stoneMat);
    plinth.position.y = 0.65;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const robe = new THREE.Mesh(castRelief([[.84,-1.35],[.86,-1.29],[.76,-1.13],[.73,-.68],[.65,-.19],[.59,.48],[.48,1.35]],48,3,14,.095), stoneMat);
    robe.position.y = 2.6;
    robe.castShadow = true;
    const chest = new THREE.Mesh(castRelief([[.47,-.575],[.51,-.49],[.57,-.2],[.62,.12],[.59,.36],[.36,.54],[.28,.575]],48,3,8,.045), bronzeMat);
    chest.position.y = 4.1;
    const hood = new THREE.Mesh(castRelief([[.51,-.52],[.54,-.46],[.51,-.22],[.45,.04],[.35,.24],[.24,.39],[.11,.48],[.015,.52]],64,3,8,.055), stoneMat);
    hood.position.set(0, 4.95, 0.08);
    hood.rotation.x = 0.24;
    const wingGeos=[makeStoneWing(),makeStoneWingRibs()];
    const wings=[];
    for(const side of [-1,1]){
      const wing=new THREE.Group();wing.position.set(side*.28,4.0,-.25);wing.scale.x=side;
      wing.rotation.z=side*.16;
      for(const geo of wingGeos){const m=new THREE.Mesh(geo,stoneMat);m.castShadow=true;m.receiveShadow=true;wing.add(m);}
      wings.push(wing);
    }
    const face=new THREE.Mesh(new THREE.SphereGeometry(.24,24,16),ironMat);
    face.scale.set(.76,1.12,.52);face.position.set(0,4.77,.35);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.08), ironMat);
    sword.position.set(0, 2.55, 0.62);
    g.add(plinth,robe,chest,hood,face,...wings,sword);
    dynamicRoot.add(g);
    colliders.push({
      kind: 'box',
      x,
      z,
      r: 1.55 * scale,
      halfW: 1.12 * scale,
      halfD: 1.12 * scale,
      rotY,
      baseY: y - 0.15,
      height: 5.5 * scale,
    });
  };

  const addRuinedArch = (x: number, z: number, radius: number, style: ArenaStyle, rotY: number, scale = 1.0) => {
    const y = groundHeightAt(x, z, radius, style);
    const g = new THREE.Group();
    g.position.set(x, y - 0.15, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);

    for (const sx of [-2.4, 2.4]) {
      const colH = sx < 0 ? 5.6 : 4.2;
      const base = new THREE.Mesh(new RoundedBoxGeometry(1.15,.8,1.15,2,.07), stoneMat);
      base.position.set(sx, 0.4, 0);
      const shaft = new THREE.Mesh(makeFlutedColumn(colH), stoneMat);
      shaft.position.set(sx, 0.8 + colH * 0.5, 0);
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      const cap = new THREE.Mesh(new RoundedBoxGeometry(1.08,.46,1.08,3,.06), bronzeMat);
      cap.position.set(sx, 0.8 + colH, 0);
      g.add(base, shaft, cap);
      for(const h of [1.05,2.25,0.8+colH-.28]){
        const collar=new THREE.Mesh(new THREE.TorusGeometry(.51,.065,8,24),stoneMat);
        collar.rotation.x=Math.PI/2;collar.position.set(sx,h,0);collar.castShadow=true;g.add(collar);
      }
    }
    const archSpan = new THREE.Mesh(makeArchMasonry(),stoneMat);
    archSpan.castShadow = true;archSpan.receiveShadow=true;g.add(archSpan);
    for(const path of pointedArchPaths()){
      const molding=new THREE.Mesh(new THREE.TubeGeometry(path,24,.10,6,false),bronzeMat);
      molding.position.z=.40;molding.castShadow=true;g.add(molding);
    }
    if(style!=='port') {
      const pivot = new THREE.Group();pivot.position.set(-1.72,6.6,.24);
      const banner = new THREE.Mesh(makeTatteredBanner(),new THREE.MeshStandardMaterial({color:style==='city'?0x381d4b:0x651e26,roughness:.92,metalness:0,side:THREE.DoubleSide}));
      banner.castShadow = true;banner.receiveShadow=true;
      const rail=new THREE.Mesh(new THREE.BoxGeometry(1.0,.07,.07),bronzeMat);pivot.add(rail,banner);g.add(pivot);
      chains.push({pivot,phase:x*.31+z*.17});
    }
    const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), stoneMat);
    rubble.scale.set(1.5, 0.45, 1.2);
    rubble.position.set(1.8, 0.25, 0.9);
    g.add(rubble);
    dynamicRoot.add(g);
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    for (const sx of [-2.4, 2.4]) {
      const wx = x + sx * scale * cosR;
      const wz = z - sx * scale * sinR;
      colliders.push({
        kind: 'cylinder',
        x: wx,
        z: wz,
        r: 0.65 * scale,
        baseY: y - 0.15,
        height: (sx < 0 ? 6.5 : 5.1) * scale,
      });
    }
  };

  const addBrokenObelisk = (x: number, z: number, radius: number, style: ArenaStyle, rotY: number, scale = 1.0) => {
    const y = groundHeightAt(x, z, radius, style);
    const g = new THREE.Group();
    g.position.set(x, y - 0.1, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.18, 0.75, 10), stoneMat);
    plinth.position.y = 0.35;
    plinth.receiveShadow = true;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.62, 4.6, 6), stoneMat);
    shaft.position.set(0.1, 2.8, 0);
    shaft.rotation.z = -0.11;
    shaft.castShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 18), bronzeMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0.05, 2.2, 0);
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.55, 6), bronzeMat);
    shard.position.set(1.05, 0.48, 0.45);
    shard.rotation.z = -1.25;
    g.add(plinth, shaft, band, shard);
    dynamicRoot.add(g);
    colliders.push({ kind: 'cylinder', x, z, r: 0.96 * scale, baseY: y - 0.15, height: 4.8 * scale });
  };

  const addBoneAltar = (x: number, z: number, radius: number, style: ArenaStyle, rotY: number) => {
    const y = groundHeightAt(x, z, radius, style);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 1.2), stoneMat);
    slab.position.y = 0.46;
    slab.castShadow = true;
    slab.receiveShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 1.42), bronzeMat);
    top.position.y = 0.98;
    g.add(slab, top);
    for (let s = -2; s <= 2; s++) {
      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), boneMat);
      skull.position.set(s * 0.42, 1.18, (s % 2) * 0.18);
      g.add(skull);
    }
    dynamicRoot.add(g);
    colliders.push({
      kind: 'box',
      x,
      z,
      r: 1.65,
      halfW: 1.44,
      halfD: 0.72,
      rotY,
      baseY: y - 0.1,
      height: 1.32,
    });
  };

  const addPerimeterParapet = (radius: number) => {
    const segCount = 48;
    const curbR = radius + 0.25;
    const chord = (2 * Math.PI * curbR) / segCount + 0.28;
    for (let i = 0; i < segCount; i++) {
      const a = (i / segCount) * Math.PI * 2;
      const gx = Math.cos(a) * curbR;
      const gz = Math.sin(a) * curbR;
      const seg = new THREE.Group();
      seg.position.set(gx, 0, gz);
      seg.rotation.y = -a + Math.PI / 2;

      // Low continuous fortified parapet curb so edge is unmistakable and solid
      const curb = new THREE.Mesh(new THREE.BoxGeometry(chord, 1.15, 0.95), stoneMat);
      curb.position.y = 0.48;
      curb.receiveShadow = true;
      seg.add(curb);

      // Every 2nd segment gets a gothic merlon/crenellation; every 4th gets a buttress pillar
      if (i % 4 === 0) {
        const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.85, 1.35), stoneMat);
        buttress.position.y = 1.25;
        buttress.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.26, 1.55), bronzeMat);
        cap.position.y = 2.75;
        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 8), bronzeMat);
        finial.position.y = 3.35;
        seg.add(buttress, cap, finial);
      } else if (i % 2 === 0) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(chord * 0.56, 0.65, 0.92), stoneMat);
        merlon.position.y = 1.35;
        seg.add(merlon);
      }
      // Iron spiked crest rail between buttresses
      const rail = new THREE.Mesh(new THREE.BoxGeometry(chord, 0.08, 0.1), ironMat);
      rail.position.y = 1.75;
      seg.add(rail);
      for (let sp = -1; sp <= 1; sp++) {
        const spear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.52, 6), ironMat);
        spear.position.set(sp * (chord * 0.28), 2.02, 0);
        seg.add(spear);
      }
      dynamicRoot.add(seg);
    }
  };

  let layoutKey = '';
  const rebuildLayout = (style: ArenaStyle, size: ArenaSize) => {
    if (layoutKey === style + size) return;
    layoutKey = style + size;
    releaseTree(dynamicRoot);
    while (dynamicRoot.children.length > 0) {
      dynamicRoot.remove(dynamicRoot.children[0]);
    }
    floatingMonoliths = [];
    astrolabes = [];
    giantTentacles = [];
    crows = [];
    chains = [];
    swayingBells = [];
    firePlumes = [];
    colliders = [];
    trackingEye = null;

    const radius = size === 'wide' ? ARENA_CONSTANTS.wideRadius : ARENA_CONSTANTS.radius;

    const prevRuneGeo = runeOverlay.geometry;
    prevRuneGeo.dispose();

    // 1. Flat, correctly wound PBR pavement with distinct biome materials
    const surfaceGeo = makeArenaSurface(radius, style);
    const inlay = surfaceGeo.clone();
    const points = inlay.getAttribute('position');
    const ink = inlay.getAttribute('uv');
    for (let i = 0; i < points.count; i++) {
      ink.setXY(i, 0.5 + points.getX(i) / (radius * 2), 0.5 - points.getZ(i) / (radius * 2));
    }
    runeOverlay.geometry = inlay;
    const chosenFloorMat =
      style === 'port'
        ? portFloorMat
        : style === 'crypt'
          ? cryptFloorMat
          : style === 'city'
            ? cityFloorMat
            : style === 'hub' || style === 'corridors'
              ? cobbleFloorMat
              : floorMat;
    const surfaceMesh = new THREE.Mesh(surfaceGeo, chosenFloorMat);
    surfaceMesh.receiveShadow = true;
    dynamicRoot.add(surfaceMesh);
    const inlays = new THREE.Mesh(makeFloorInlays(radius,style),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.37,roughness:.64,side:THREE.DoubleSide}));
    inlays.receiveShadow=true;
    dynamicRoot.add(inlays);

    // 2. Solid disc plinth & abyssal under-spire below top surface (high poly)
    const discHeight = 3.2;
    const plinthGeo = new THREE.CylinderGeometry(radius + 0.8, radius - 1.6, discHeight, 144, 3);
    const plinthMesh = new THREE.Mesh(plinthGeo, stoneMat);
    plinthMesh.position.y = -discHeight / 2 - 0.85;
    plinthMesh.receiveShadow = true;
    dynamicRoot.add(plinthMesh);

    const underSpire = new THREE.Mesh(new THREE.ConeGeometry(radius - 1.4, 58, 36), stoneMat);
    underSpire.rotation.x = Math.PI;
    underSpire.position.y = -discHeight - 28.54;
    dynamicRoot.add(underSpire);

    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.14, 0.34, 20, 144), rimMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.08;
    dynamicRoot.add(rimRing);

    // Distant 3D skyline adds parallax behind the in-game arena and sky dome.
    const skylineMesh=new THREE.Mesh(makeDistantArchitecture(radius,style),new THREE.MeshBasicMaterial({vertexColors:true}));
    skylineMesh.name='DistantArchitecture';skylineMesh.castShadow=false;skylineMesh.receiveShadow=false;
    dynamicRoot.add(skylineMesh);
    // 3. Continuous fortified gothic perimeter parapet wall (prevents falling off!)
    addPerimeterParapet(radius);

    // 4. Expanded ruined arches, broken obelisks, bone altars, weathered statues & ground cover (NO blinding torches/lanterns!)
    const ruinCount = style === 'hub' ? 4 : 8;
    for (let i = 0; i < ruinCount; i++) {
      const a = (i / ruinCount) * Math.PI * 2 + 0.18;
      const dist = radius * (0.62 + (i % 2) * 0.14);
      const rx = Math.cos(a) * dist;
      const rz = Math.sin(a) * dist;
      if (i % 4 === 0) {
        addRuinedArch(rx, rz, radius, style, -a + Math.PI * 0.5, 1.05 + (i % 2) * 0.22);
      } else if (i % 4 === 1) {
        addBrokenObelisk(rx, rz, radius, style, -a, 1.0 + (i % 3) * 0.18);
      } else if (i % 4 === 2) {
        addBoneAltar(rx, rz, radius, style, -a + 0.4);
      } else {
        addStoneStatueMonument(rx, rz, radius, style, -a + Math.PI * 0.5, 0.95);
      }
    }

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.28;
      const dist = radius * (0.56 + (i % 4) * 0.09);
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      const gy = groundHeightAt(x, z, radius, style);
      if (i % 2 === 0) {
        const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * (0.95 + (i % 3) * 0.26), 1), mudMat);
        mound.scale.set(1.4, 0.28, 1.15);
        mound.position.set(x, gy - 0.06, z);
        mound.receiveShadow = true;
        dynamicRoot.add(mound);
      } else {
        const g = new THREE.Group();
        g.position.set(x, gy, z);
        for (let s = 0; s < 4; s++) {
          const sk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), boneMat);
          const sa = (s / 3) * Math.PI * 2;
          sk.position.set(
            s === 3 ? 0 : Math.cos(sa) * 0.16,
            s === 3 ? 0.25 : 0.1,
            s === 3 ? 0 : Math.sin(sa) * 0.16
          );
          g.add(sk);
        }
        dynamicRoot.add(g);
      }
      if (style !== 'hub' && i % 2 === 1) {
        const tx = Math.cos(a + 0.12) * (radius - 2.3);
        const tz = Math.sin(a + 0.12) * (radius - 2.3);
        const ty = groundHeightAt(tx, tz, radius, style);
        const tg = new THREE.Group();
        const rotT = -a;
        const tilt = ((i % 3) - 1) * 0.12;
        tg.position.set(tx, ty - 0.08, tz);
        tg.rotation.set(tilt * 0.5, rotT, tilt);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.35, 0.24), stoneMat);
        slab.position.y = 0.65;
        slab.castShadow = true;
        const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.28), stoneMat);
        crossH.position.y = 1.05;
        tg.add(slab, crossH);
        dynamicRoot.add(tg);
        colliders.push({ kind: 'cylinder', x: tx, z: tz, r: 0.45, baseY: ty - 0.1, height: 1.4 });
      }
    }
    for (const [sx, sz, sRot] of [
      [-radius * 0.44, radius * 0.3, 0.7],
      [radius * 0.38, -radius * 0.46, -1.1],
      [-radius * 0.32, -radius * 0.52, 2.2],
      [radius * 0.52, radius * 0.28, 1.5],
    ] as const) {
      const sy = groundHeightAt(sx, sz, radius, style);
      const sg = new THREE.Group();
      sg.position.set(sx, sy, sz);
      sg.rotation.set(0.16, sRot, -0.14);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.025), ironMat);
      blade.position.y = 0.45;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.06), bronzeMat);
      guard.position.y = 0.96;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 6), woodMat);
      grip.position.y = 1.1;
      sg.add(blade, guard, grip);
      dynamicRoot.add(sg);
    }
    addDeadTree(-radius * 0.68, -radius * 0.44, radius, style, 1.15, 0.7);
    addDeadTree(radius * 0.7, -radius * 0.38, radius, style, 1.05, -1.1);
    addDeadTree(-radius * 0.58, radius * 0.6, radius, style, 0.95, 2.2);
    addDeadTree(radius * 0.56, radius * 0.62, radius, style, 1.0, -2.4);

    // 5. Overhead circling crows across expanded sky
    const crowCount = style === 'hub' ? 7 : 14;
    for (let c = 0; c < crowCount; c++) {
      addCrow(
        radius * (0.48 + (c % 5) * 0.15),
        11 + (c % 4) * 3.8,
        (c % 2 === 0 ? 1 : -1) * (0.26 + (c % 3) * 0.06),
        (c / crowCount) * Math.PI * 2
      );
    }

    // Position Portal & Secret Alcove cleanly at opposite rim points
    portalGroup.position.set(0, 2.15, -(radius - 2.6));
    portalGroup.rotation.set(0, 0, 0);
    secretWall.position.set(radius - 1.8, 1.8, 0);
    secretWall.rotation.y = Math.PI / 2;
    secretWall.visible = style !== 'hub' && !secretBroken;
    secretShrine.position.set(radius - 1.2, 0, 0);
    secretShrine.visible = style !== 'hub' && secretBroken;
    if (secretWall.visible) {
      colliders.push({
        kind: 'box',
        x: radius - 1.8,
        z: 0,
        r: 1.9,
        halfW: 1.7,
        halfD: 0.42,
        rotY: Math.PI / 2,
        baseY: -0.1,
        height: 3.7,
      });
    }

    if (style === 'hub') {
      // 1. OBÓZ / ZBROJOWNIA (Hub 3D): cold ash pit, weapon rack, KRONIKA lectern, monumental guardian statue
      const ashPit = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.6, 6), woodMat);
        log.position.set(Math.cos(a) * 0.45, 0.18, Math.sin(a) * 0.45);
        log.rotation.z = Math.PI / 2 - 0.35;
        log.rotation.y = a;
        ashPit.add(log);
      }
      const ashRing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.14, 12), stoneMat);
      ashRing.position.y = 0.05;
      ashPit.add(ashRing);
      dynamicRoot.add(ashPit);

      const rack = new THREE.Group();
      const rackY = groundHeightAt(-7.5, -4.5, radius, style);
      rack.position.set(-7.5, rackY, -4.5);
      rack.rotation.y = 0.55;
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 0.24), woodMat);
      postL.position.set(-1.6, 1.4, 0);
      const postR = postL.clone();
      postR.position.x = 1.6;
      const crossBar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 0.28), bronzeMat);
      crossBar.position.y = 2.4;
      rack.add(postL, postR, crossBar);
      for (let w = 0; w < 5; w++) {
        const sil = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 0.22), ironMat);
        sil.position.set(-1.2 + w * 0.6, 1.5, 0.12);
        rack.add(sil);
      }
      dynamicRoot.add(rack);
      colliders.push({ kind: 'box', x: -7.5, z: -4.5, r: 1.9, halfW: 1.85, halfD: 0.35, rotY: 0.55, baseY: rackY, height: 2.8 });

      const lectern = new THREE.Group();
      const lecY = groundHeightAt(7.5, -4.5, radius, style);
      lectern.position.set(7.5, lecY, -4.5);
      lectern.rotation.y = -0.55;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 1.4, 6), stoneMat);
      ped.position.y = 0.7;
      const tome = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.8), bronzeMat);
      tome.position.y = 1.48;
      tome.rotation.x = 0.35;
      const page = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.04, 0.68),
        new THREE.MeshStandardMaterial({ color: 0xa6947a, roughness: 0.85 })
      );
      page.position.set(0, 1.58, 0);
      page.rotation.x = 0.35;
      lectern.add(ped, tome, page);
      dynamicRoot.add(lectern);
      colliders.push({ kind: 'cylinder', x: 7.5, z: -4.5, r: 0.7, baseY: lecY, height: 1.7 });

      addStoneStatueMonument(-8.5, 4.5, radius, style, 0.65, 1.15);

      portalGroup.visible = true;
      portalCoreMat.opacity = 0.4;
      portalCoreMat.color.setHex(0x8a481a);
    } else if (style === 'cathedral') {
      // 2. ZATOPIONA KATEDRA: shattered Gothic rose-window sanctuary wall, gothic columns, hanging cages, Giant Tracking Eye
      const colRadius = radius + 6.2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const cg = new THREE.Group();
        cg.position.set(Math.cos(a) * colRadius, -2.5, Math.sin(a) * colRadius);
        cg.rotation.y = -a + Math.PI / 2;
        const isTall = i % 2 === 0;
        const h = isTall ? 28 : 20;

        const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.8, 3.6), stoneMat);
        plinth.position.y = 1.9;
        plinth.castShadow = true;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.44, h, 8), stoneMat);
        shaft.position.y = 3.8 + h / 2;
        shaft.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.6, 3.3), stoneMat);
        cap.position.y = 3.8 + h;
        const collar = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.2, 6, 14), bronzeMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 3.8 + h - 1.2;
        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.65, 4.4, 5), bronzeMat);
        finial.position.y = 3.8 + h + 3.0;
        cg.add(plinth, shaft, cap, collar, finial);

        if (isTall) {
          const arch = new THREE.Mesh(new THREE.TorusGeometry(7.8, 0.58, 6, 20, Math.PI), stoneMat);
          arch.position.set(8.0, 3.8 + h - 1.6, 0);
          arch.rotation.y = Math.PI / 12;
          cg.add(arch);
        }
        if (i % 4 === 0) {
          addHangingChain(Math.cos(a) * (radius + 1.8), 16, Math.sin(a) * (radius + 1.8), 7);
        }
        dynamicRoot.add(cg);
      }
      // Monumental Shattered Rose-Window Wall & Flying Buttresses beyond north rim
      const roseWall = new THREE.Group();
      roseWall.position.set(0, 0, -(radius + 5.0));
      const frameRing = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.65, 10, 32), stoneMat);
      frameRing.position.y = 14.5;
      roseWall.add(frameRing);
      const tracery = new THREE.Group();
      tracery.position.set(0, 14.5, 0.17);
      const petal = new THREE.TorusGeometry(1, 0.085, 6, 24);
      const pane = new THREE.CircleGeometry(1, 24);
      const glass = [0x6a2a19, 0xb06434, 0x214446].map(color =>
        new THREE.MeshBasicMaterial({ color, fog: false }));
      const lancet = new THREE.ConeGeometry(1.7, 7.4, 4);
      for (const sign of [-1, 1]) {
        const pinnacle = new THREE.Mesh(lancet, stoneMat);
        pinnacle.position.set(sign * 7.8, 26.7, 0.8);
        roseWall.add(pinnacle);
      }
      for (let sp = 0; sp < 12; sp++) {
        const spoke = new THREE.Group();
        spoke.rotation.z = sp * Math.PI / 6;
        const lead = new THREE.Mesh(petal, bronzeMat);
        const light = new THREE.Mesh(pane, glass[sp % 3]);
        for (const part of [lead, light]) {
          part.scale.set(0.91, 2.07, 1);
          part.position.set(0, 3.92, part === lead ? 0.15 : 0);
          spoke.add(part);
        }
        const roundel = new THREE.Mesh(petal, bronzeMat);
        roundel.position.set(1.35, 5.02, 0.15);
        roundel.scale.setScalar(0.58);
        spoke.add(roundel);
        tracery.add(spoke);
      }
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.97, 0.19, 8, 36), bronzeMat);
      tracery.add(bezel);
      roseWall.add(tracery);
      for (const sx of [-7.8, 7.8]) {
        const buttress = new THREE.Mesh(new THREE.BoxGeometry(2.6, 24, 3.2), stoneMat);
        buttress.position.set(sx, 11, 0.8);
        buttress.castShadow = true;
        roseWall.add(buttress);
      }
      dynamicRoot.add(roseWall);

      addCage(-11, 7.5, -8);
      addCage(11, 8.2, 7);
      addStoneStatueMonument(-16, -4, radius, style, 1.35, 1.15);
      addStoneStatueMonument(16, -4, radius, style, -1.35, 1.15);
      addOverheadBell(0, 21.5, -9.5, 1.15);

      const eyeGrp = new THREE.Group();
      eyeGrp.position.set(0, 14.5, -(radius + 4.8));
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(1.85, 32, 18),
        new THREE.MeshStandardMaterial({ color: 0xc98a6e, map: tex.fleshMap,
          normalMap: tex.fleshNormal, roughness: 0.31, emissive: 0x401913 }));
      const iris = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 18),
        new THREE.MeshStandardMaterial({ color: 0x953807, map: tex.bronzeMap,
          emissive: 0xff6816, emissiveMap: tex.bronzeMap, emissiveIntensity: 2, roughness: 0.18 }));
      iris.scale.z = 0.56;
      iris.position.z = 1.41;
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x100604 }));
      pupil.position.z = 1.95;
      pupil.scale.set(0.55, 1.5, 0.47);
      eyeGrp.add(sclera, iris, pupil);
      dynamicRoot.add(eyeGrp);
      trackingEye = eyeGrp;
    } else if (style === 'corridors') {
      // 3. KORYTARZE SZEPTÓW: sculpted crypt corridor walls WITH FULL ORIENTED-BOX COLLIDERS, sunken spike traps, cages
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const wallDist = radius * 0.56;
        const wx = Math.cos(a) * wallDist;
        const wz = Math.sin(a) * wallDist;
        const wy = groundHeightAt(wx, wz, radius, style);
        const rotY = -a;
        const pillarWall = new THREE.Group();
        pillarWall.position.set(wx, wy - 0.15, wz);
        pillarWall.rotation.y = rotY;
        const slab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 7.2, 4.6), stoneMat);
        slab.position.y = 3.6;
        slab.castShadow = true;
        slab.receiveShadow = true;
        const archCap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 5.2), bronzeMat);
        archCap.position.y = 7.2;
        const niche = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.4, 8), ironMat);
        niche.position.set(0.55, 3.0, 0);
        pillarWall.add(slab, archCap, niche);
        dynamicRoot.add(pillarWall);

        colliders.push({
          kind: 'box',
          x: wx,
          z: wz,
          r: 2.65,
          halfW: 0.92,
          halfD: 2.42,
          rotY,
          baseY: wy - 0.2,
          height: 7.7,
        });

        const tx = Math.cos(a + 0.35) * (radius * 0.72);
        const tz = Math.sin(a + 0.35) * (radius * 0.72);
        const ty = groundHeightAt(tx, tz, radius, style);
        const trapPad = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 2.4), ironMat);
        trapPad.position.set(tx, ty + 0.04, tz);
        for (let sx = -0.6; sx <= 0.6; sx += 0.6) {
          for (let sz = -0.6; sz <= 0.6; sz += 0.6) {
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 4), bronzeMat);
            spike.position.set(sx, 0.28, sz);
            trapPad.add(spike);
          }
        }
        dynamicRoot.add(trapPad);
      }
      addCage(-8, 5.5, 9);
      addCage(8, 5.5, -9);
      addHangingChain(-4, 11, -6, 5.5);
      addHangingChain(5, 11, 6, 5.5);
    } else if (style === 'port') {
      // 4. PORT CIENIA (Innsmouth): black sea, tidal piers, colossal Leviathan ribcage, galleon wrecks & giant tentacles
      const sea = new THREE.Mesh(
        new THREE.CircleGeometry(150, 48),
        new THREE.MeshStandardMaterial({
          map: tex.oozeMap,
          color: 0x05100f,
          roughness: 0.2,
          metalness: 0.65,
        })
      );
      sea.rotation.x = -Math.PI / 2;
      sea.position.y = -3.8;
      dynamicRoot.add(sea);

      // Colossal Leviathan Bone Ribcage arching above outer harbor
      for (let rb = 0; rb < 6; rb++) {
        const zOff = -16 + rb * 6.4;
        for (const side of [-1, 1]) {
          const ribCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * (radius * 0.68), -1.5, zOff),
            new THREE.Vector3(side * (radius * 0.72), 6.2, zOff + 0.6),
            new THREE.Vector3(side * (radius * 0.34), 12.6, zOff),
            new THREE.Vector3(side * 2.2, 14.2, zOff - 0.5),
          ]);
          const ribMesh = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 14, 0.52, 8, false), boneMat);
          ribMesh.castShadow = true;
          dynamicRoot.add(ribMesh);
        }
        const rxL = -(radius * 0.68);
        const rxR = radius * 0.68;
        colliders.push({ kind: 'cylinder', x: rxL, z: zOff, r: 0.75, baseY: groundHeightAt(rxL, zOff, radius, style), height: 6.0 });
        colliders.push({ kind: 'cylinder', x: rxR, z: zOff, r: 0.75, baseY: groundHeightAt(rxR, zOff, radius, style), height: 6.0 });
      }

      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const dist = radius + 2.8 + (i % 2) * 3.5;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 9.5, 7), woodMat);
        post.position.set(Math.cos(a) * dist, 1.2, Math.sin(a) * dist);
        post.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
        dynamicRoot.add(post);
      }

      for (const angle of [0.9, 3.8]) {
        const wreck = new THREE.Group();
        const d = radius + 12;
        wreck.position.set(Math.cos(angle) * d, -2.0, Math.sin(angle) * d);
        wreck.rotation.y = angle + 1.2;
        wreck.rotation.z = 0.28;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.2, 16), woodMat);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 15, 7), woodMat);
        mast.position.y = 7.2;
        const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 7.5, 6), woodMat);
        yard.position.y = 10;
        yard.rotation.z = Math.PI / 2 + 0.18;
        wreck.add(hull, mast, yard);
        dynamicRoot.add(wreck);
      }

      const tentacleMat = new THREE.MeshStandardMaterial({
        map: tex.chitinMap,
        normalMap: tex.chitinNormal,
        normalScale: new THREE.Vector2(1.2, 1.2),
        color: 0x102824,
        roughness: 0.32,
        metalness: 0.25,
      });
      for (let t = 0; t < 6; t++) {
        const a = (t / 6) * Math.PI * 2 + 0.4;
        const tPivot = new THREE.Group();
        tPivot.position.set(Math.cos(a) * (radius + 7.2), -4.5, Math.sin(a) * (radius + 7.2));
        tPivot.userData.phase = t * 1.1;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(Math.cos(a) * -1.4, 6.5, Math.sin(a) * -1.4),
          new THREE.Vector3(Math.cos(a) * -0.4, 13.5, Math.sin(a) * -0.4),
          new THREE.Vector3(Math.cos(a) * -2.2, 18.0, Math.sin(a) * -2.2),
        ]);
        const tMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.95, 7, false), tentacleMat);
        tPivot.add(tMesh);
        dynamicRoot.add(tPivot);
        giantTentacles.push(tPivot);
      }
    } else if (style === 'crypt') {
      // 5. KRYPTA KOŚCI I WOSKU: dark stone sarcophagi WITH ORIENTED-BOX COLLIDERS, bone arches, cold melted wax tapers
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const dist = radius * 0.62;
        const sx = Math.cos(a) * dist;
        const sz = Math.sin(a) * dist;
        const sy = groundHeightAt(sx, sz, radius, style);
        const rotY = -a + Math.PI / 2;
        const sarc = new THREE.Group();
        sarc.position.set(sx, sy - 0.1, sz);
        sarc.rotation.y = rotY;
        const tomb = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 3.8), stoneMat);
        tomb.position.y = 0.68;
        tomb.castShadow = true;
        tomb.receiveShadow = true;
        const lid = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 4.0), bronzeMat);
        lid.position.y = 1.48;
        sarc.add(tomb, lid);

        for (let c = -1; c <= 1; c++) {
          const candle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.1, 0.13, 0.55 + (c === 0 ? 0.25 : 0), 6),
            waxMat
          );
          candle.position.set(c * 0.55, 1.9, 1.2);
          sarc.add(candle);
        }
        const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), boneMat);
        skull.position.set(0, 1.9, -1.2);
        sarc.add(skull);
        dynamicRoot.add(sarc);

        colliders.push({
          kind: 'box',
          x: sx,
          z: sz,
          r: 2.35,
          halfW: 1.22,
          halfD: 2.02,
          rotY,
          baseY: sy - 0.15,
          height: 1.9,
        });
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 14, 7), stoneMat);
        col.position.set(Math.cos(a) * (radius + 4.8), 6, Math.sin(a) * (radius + 4.8));
        dynamicRoot.add(col);
      }
      addStoneStatueMonument(0, 16, radius, style, 0, 1.15);
      addHangingChain(-6, 12, -5, 6);
      addHangingChain(6, 12, 5, 6);
    } else {
      // 6. MIASTO PRADAWNYCH (Finał): non-Euclidean tilted monoliths, buried obsidian colossus statues, levitating stairs, eldritch astrolabe
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const dist = radius + 6 + (i % 3) * 5;
        const mon = new THREE.Mesh(new THREE.BoxGeometry(2.8, 26, 2.8), i % 2 === 0 ? stoneMat : ironMat);
        mon.position.set(Math.cos(a) * dist, 8, Math.sin(a) * dist);
        mon.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.12);
        mon.rotation.x = (i % 3 === 0 ? -1 : 1) * 0.22;
        mon.userData.baseY = 8;
        mon.userData.phase = i * 0.7;
        mon.userData.speed = 0.35;
        dynamicRoot.add(mon);
        floatingMonoliths.push(mon);
      }

      // Colossal tilted obsidian statues rising from the fractures inside the outer ring
      addStoneStatueMonument(-18, 12, radius, style, 0.9, 1.35);
      addStoneStatueMonument(18, -12, radius, style, -2.1, 1.35);

      for (let s = 0; s < 18; s++) {
        const a = s * 0.42;
        const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 1.6), stoneMat);
        const dist = radius + 2.5 + s * 0.35;
        const baseY = 1.8 + s * 1.15;
        stepMesh.position.set(Math.cos(a) * dist, baseY, Math.sin(a) * dist);
        stepMesh.rotation.y = -a;
        stepMesh.rotation.z = 0.12;
        stepMesh.userData.baseY = baseY;
        stepMesh.userData.phase = s * 0.45;
        stepMesh.userData.speed = 0.6;
        dynamicRoot.add(stepMesh);
        floatingMonoliths.push(stepMesh);
      }

      const astro = new THREE.Group();
      astro.position.set(0, 23, 0);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(10 + i * 3.5, 0.28, 8, 44), bronzeMat);
        ring.rotation.x = i * 0.7;
        ring.rotation.y = i * 0.4;
        astro.add(ring);
      }
      dynamicRoot.add(astro);
      astrolabes.push(astro);
    }

    // Distant jagged basalt spires for framing
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.14;
      const dist = radius + 26 + (i % 4) * 8;
      const baseY = -9 + (i % 5) * 6;
      const mon = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.9 + (i % 3) * 0.9, 0),
        i % 3 === 0 ? bronzeMat : stoneMat
      );
      mon.scale.set(0.7, 3.1, 0.7);
      mon.position.set(Math.cos(a) * dist, baseY, Math.sin(a) * dist);
      mon.userData.baseY = baseY;
      mon.userData.phase = i * 0.7;
      mon.userData.speed = 0.24 + (i % 4) * 0.08;
      dynamicRoot.add(mon);
      floatingMonoliths.push(mon);
    }
    const moving = new Set<THREE.Object3D>([
      ...floatingMonoliths, ...astrolabes, ...giantTentacles, ...swayingBells,
      ...crows.map(c => c.pivot), ...chains.map(c => c.pivot), ...firePlumes.map(f => f.group),
    ]);
    if (trackingEye) moving.add(trackingEye);
    shadeArchitecture(surfaceGeo, colliders);
    shadeArchitecture(inlays.geometry, colliders);
    batchArchitecture(dynamicRoot, moving);
  };

  const applyTheme = (
    style: ArenaStyle,
    scene: THREE.Scene,
    keyLight: THREE.DirectionalLight,
    hemi: THREE.HemisphereLight,
    rimLight: THREE.DirectionalLight
  ) => {
    const pal = buildArenaPalette(style);
    if (scene.background instanceof THREE.Color) {
      scene.background.setHex(pal.fogHex);
    } else {
      scene.background = new THREE.Color(pal.fogHex);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.setHex(pal.fogHex);
      scene.fog.density = pal.fogDensity;
    } else {
      scene.fog = new THREE.FogExp2(pal.fogHex, pal.fogDensity);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(new THREE.Color(0x46525c), 0.31);
      scene.fog.density *= 0.85;
    }
    floorMat.color.setHex(pal.floorTint).lerp(new THREE.Color(0xe4ddca), 0.32);
    stoneMat.color.setHex(pal.stoneTint).lerp(new THREE.Color(0xe6dad1), 0.24);
    glowMat.color.setHex(pal.accentHex);
    glowMat.emissive.setHex(pal.accentHex);
    floorUniforms.uAccent.value.setHex(pal.accentHex);

    keyLight.color.setHex(pal.keyLightHex);
    hemi.color.setHex(pal.hemiSkyHex).lerp(new THREE.Color(0xb9c0d0),.24);
    hemi.groundColor.setHex(pal.hemiGroundHex).lerp(new THREE.Color(0x9b8981),.18);
    hemi.intensity=2.7;
    rimLight.color.setHex(pal.accentHex).lerp(new THREE.Color(pal.secondaryHex),.35).lerp(new THREE.Color(0xb5a7bc),.24);
    rimLight.intensity=1.15;

    skyUniforms.topColor.value.setHex(pal.skyTop);
    skyUniforms.bottomColor.value.setHex(pal.skyBottom);
    skyUniforms.accentColor.value.setHex(pal.accentHex);
  };

  rebuildLayout(initialStyle, initialSize);

  return {
    group,
    get floatingMonoliths() {
      return floatingMonoliths;
    },
    get astrolabes() {
      return astrolabes;
    },
    get giantTentacles() {
      return giantTentacles;
    },
    get crows() {
      return crows;
    },
    get chains() {
      return chains;
    },
    get swayingBells() {
      return swayingBells;
    },
    get firePlumes() {
      return firePlumes;
    },
    get colliders() {
      return colliders;
    },
    get trackingEye() {
      return trackingEye;
    },
    portalGroup,
    portalCore,
    secretWall,
    secretShrine,
    get secretBroken() {
      return secretBroken;
    },
    setSecretBroken: (broken: boolean) => {
      secretBroken = broken;
      secretWall.visible = !broken;
      secretShrine.visible = broken;
    },
    setPortalActive: (active: boolean) => {
      portalGroup.visible = true;portalGroup.userData.portalOpen=active;
      portalSeal.visible=!active;
      const mat=portalCore.material as THREE.MeshBasicMaterial;
      mat.opacity=active?.52:.075;mat.color.setHex(active?0x2e8f7b:0x8a481a);
    },
    floorUniforms,
    skyUniforms,
    runeOverlay,
    rebuildLayout,
    applyTheme,
  };
}
