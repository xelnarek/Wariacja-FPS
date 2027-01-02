import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type HostileCore = 'eye' | 'venom' | 'cinder';
export const hostileCoreFor = (color: number): HostileCore =>
  color === 0x4ba870 ? 'venom' : color === 0xff7a24 ? 'cinder' : 'eye';

const addTube = (
  points: THREE.Vector3[],
  radius: number,
  radialSegments: number,
  shade: number,
  parts: THREE.BufferGeometry[]
) => {
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, 18, radius, radialSegments, false);
  addSurface(geometry, shade, parts);
};

function addSurface(geometry: THREE.BufferGeometry, shade: number, parts: THREE.BufferGeometry[]) {
  if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();

  const position = flat.getAttribute('position');
  const normal = flat.getAttribute('normal');
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const angle = Math.atan2(y, x);
    const striation = Math.sin(angle * 9 + z * 39 + Math.sin(y * 16) * 1.8);
    const pitting = Math.sin(x * 47 + y * 31 + z * 53);
    const facing = Math.max(0, normal.getZ(i) * 0.5 + 0.5);
    const value = THREE.MathUtils.clamp(
      shade * (0.54 + facing * 0.24 + striation * 0.105 + pitting * 0.055),
      0.025,
      1
    );
    colors[i * 3] = value;
    colors[i * 3 + 1] = value;
    colors[i * 3 + 2] = value;
  }
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  parts.push(flat);
}

function addHook(
  angle: number,
  originRadius: number,
  length: number,
  width: number,
  shade: number,
  parts: THREE.BufferGeometry[],
  twist = 0
) {
  const radial = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
  const tangent = new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0);
  const start = radial.clone().multiplyScalar(originRadius).add(new THREE.Vector3(0, 0, -0.015));
  const mid = start.clone().addScaledVector(radial, length * 0.42)
    .addScaledVector(tangent, twist * length).add(new THREE.Vector3(0, 0, -length * 0.34));
  const tip = start.clone().addScaledVector(radial, length * 0.48)
    .addScaledVector(tangent, twist * length * 1.7).add(new THREE.Vector3(0, 0, -length));
  const curve = new THREE.CatmullRomCurve3([start, mid, tip]);
  addSurface(new THREE.TubeGeometry(curve, 13, width, 9, false), shade, parts);
  const barb = new THREE.ConeGeometry(width * 0.86, length * 0.32, 12, 2);
  barb.rotateZ(Math.PI / 2 + angle);
  barb.translate(mid.x, mid.y, mid.z);
  addSurface(barb, shade * 0.76, parts);
}

/**
 * Shared, prebuilt hostile projectile silhouettes.
 * Geometry is intentionally rich but merged into one mesh/draw call per shot.
 * The physics radius, velocity and damage are controlled elsewhere and are untouched.
 */
export function makeHostileCore(kind: HostileCore): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  if (kind === 'eye') {
    // Wet multi-layer eye: asymmetrical sclera, iris membrane, vertical pupil,
    // raised orbital cartilage and fine barbed tendrils trailing behind it.
    const sclera = new THREE.SphereGeometry(0.205, 48, 32);
    sclera.scale(1.0, 0.84, 0.94);
    const p = sclera.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(y, x);
      const ridge = 1 + 0.025 * Math.sin(a * 8 + z * 14) + 0.012 * Math.sin(a * 17 - z * 23);
      p.setXYZ(i, x * ridge, y * ridge, z * (1 + 0.018 * Math.sin(a * 6 + y * 19)));
    }
    sclera.computeVertexNormals();
    addSurface(sclera, 0.88, parts);

    addSurface(new THREE.TorusGeometry(0.197, 0.027, 14, 64), 0.58, parts);
    addSurface(new THREE.TorusGeometry(0.156, 0.016, 12, 56).rotateY(Math.PI / 2), 0.72, parts);
    addSurface(new THREE.TorusGeometry(0.116, 0.009, 10, 48), 0.92, parts);

    const iris = new THREE.SphereGeometry(0.076, 32, 22);
    iris.scale(1.0, 1.0, 0.38);
    iris.translate(0, 0, 0.177);
    addSurface(iris, 0.17, parts);
    const pupil = new THREE.SphereGeometry(0.019, 20, 14);
    pupil.scale(0.78, 1.65, 0.35);
    pupil.translate(0, 0, 0.205);
    addSurface(pupil, 0.035, parts);

    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI * 2 / 10 + 0.12;
      const r = 0.196;
      const ridge = new THREE.TorusGeometry(0.024, 0.0065, 7, 18, Math.PI * 0.92);
      ridge.rotation.z = a;
      ridge.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.012);
      addSurface(ridge, i % 2 ? 0.62 : 0.82, parts);
    }
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7 + 0.27;
      addHook(a, 0.15, 0.16 + (i % 3) * 0.018, 0.0085, 0.63 + (i % 2) * 0.12, parts, (i % 2 ? 1 : -1) * 0.16);
    }
    // A few tiny sensory pits ring the optic nerve, readable only at close range.
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const pit = new THREE.SphereGeometry(0.012, 10, 8);
      pit.scale(1.0, 1.0, 0.42).translate(Math.cos(a) * 0.135, Math.sin(a) * 0.135, -0.145);
      addSurface(pit, 0.09, parts);
    }
  } else if (kind === 'venom') {
    // A pressurised venom bladder with several constriction rings and a hooked barb.
    const profile = [
      new THREE.Vector2(0, -0.36),
      new THREE.Vector2(0.025, -0.34),
      new THREE.Vector2(0.052, -0.30),
      new THREE.Vector2(0.073, -0.23),
      new THREE.Vector2(0.087, -0.15),
      new THREE.Vector2(0.101, -0.06),
      new THREE.Vector2(0.108, 0.02),
      new THREE.Vector2(0.096, 0.10),
      new THREE.Vector2(0.078, 0.17),
      new THREE.Vector2(0.054, 0.24),
      new THREE.Vector2(0.028, 0.30),
      new THREE.Vector2(0, 0.37),
    ];
    const sac = new THREE.LatheGeometry(profile, 56).rotateX(Math.PI / 2);
    const sp = sac.getAttribute('position');
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
      const a = Math.atan2(y, x);
      const ripple = 1 + 0.042 * Math.sin(a * 9 + z * 34) + 0.014 * Math.sin(a * 18 - z * 52);
      sp.setXYZ(i, x * ripple, y * ripple, z * (1 + 0.012 * Math.cos(a * 6)));
    }
    sac.computeVertexNormals();
    addSurface(sac, 0.91, parts);

    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const fold = new THREE.TorusGeometry(0.083 - i * 0.003, 0.008, 8, 36, Math.PI * 1.55);
      fold.rotation.set(0.12, 0, a);
      fold.position.set(Math.cos(a) * 0.028, Math.sin(a) * 0.028, 0.055 - i * 0.034);
      addSurface(fold, 0.56 + i * 0.06, parts);
      addHook(a, 0.078, 0.14 + (i % 2) * 0.025, 0.008, 0.72, parts, i % 2 ? 0.17 : -0.17);
    }
    // Rear sting and paired side fins keep the flight direction legible.
    const sting = new THREE.ConeGeometry(0.052, 0.26, 28, 4);
    sting.rotateX(Math.PI / 2);
    sting.position.z = -0.34;
    addSurface(sting, 0.48, parts);
    for (const side of [-1, 1]) {
      const fin = new THREE.ConeGeometry(0.052, 0.22, 18, 3);
      fin.rotation.z = side * 0.62;
      fin.position.set(side * 0.07, 0, -0.19);
      addSurface(fin, 0.65, parts);
    }
  } else {
    // A cinder from an impossible furnace: high-frequency fractured surface,
    // five unequal obsidian plates and incandescent-looking cracks baked as grooves.
    const core = new THREE.IcosahedronGeometry(0.225, 7);
    const cp = core.getAttribute('position');
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
      const r = 1 + 0.095 * Math.cos(x * 33 + z * 29) * Math.sin(y * 37)
        + 0.032 * Math.sin(x * 71 - z * 55 + y * 23);
      cp.setXYZ(i, x * r, y * r * (1 + 0.025 * Math.sin(z * 24)), z * r * 1.08);
    }
    core.computeVertexNormals();
    addSurface(core, 0.98, parts);

    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7 + 0.18;
      const r = 0.18 + (i % 3) * 0.018;
      const plate = new THREE.ConeGeometry(0.052 + (i % 2) * 0.012, 0.18 + (i % 3) * 0.035, 18, 3);
      plate.rotation.z = Math.PI / 2 + a;
      plate.position.set(Math.cos(a) * r, Math.sin(a) * r, (i % 2 ? -0.04 : 0.035));
      addSurface(plate, 0.42 + (i % 3) * 0.1, parts);
    }
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const crack = new THREE.TorusGeometry(0.16, 0.006, 5, 32, 0.36);
      crack.rotation.set(Math.PI / 2 + i * 0.17, 0.28 * Math.sin(a), a);
      crack.position.set(0, 0, -0.11 + i * 0.035);
      addSurface(crack, 0.12, parts);
    }
  }

  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!merged) throw new Error('Failed to merge hostile projectile geometry: ' + kind);

  merged.computeBoundingSphere();
  const radius = merged.boundingSphere?.radius ?? 0;
  if (!Number.isFinite(radius) || radius <= 0) {
    merged.dispose();
    throw new Error('Invalid hostile projectile bounds: ' + kind);
  }
  const scale = 0.26 / radius;
  merged.scale(scale, scale, scale);
  merged.computeBoundingSphere();
  return merged;
}
