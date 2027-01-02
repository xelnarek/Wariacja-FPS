import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { EnemyKind } from './types';

export type EnemyMorphologyVariant = 0 | 1 | 2;
type Surface = 'body' | 'bone' | 'flesh' | 'cloth' | 'bronze' | 'iron';
type Point = readonly [number, number, number];
export type EnemyMorphologyMaterials = Record<Surface, THREE.Material>;

const SUPPORTED: EnemyKind[] = [
  'cultist', 'prophet', 'wraith', 'paladin', 'gargoyle', 'veilboss', 'oracleboss',
];

/**
 * A visual-only form selector. Enemy IDs are stable across checkpoint saves,
 * unlike Math.random() or the gameplay RNG. Rebuilding the same enemy therefore
 * recreates the same anatomy without consuming a combat/spawn random number.
 */
export function enemyMorphologyVariant(kind: EnemyKind, seed: number): EnemyMorphologyVariant {
  if (!SUPPORTED.includes(kind)) return 0;
  const stableSeed = Number.isFinite(seed) ? Math.abs(Math.trunc(seed)) : 0;
  const kindOffset = SUPPORTED.indexOf(kind) * 2 + 1;
  return ((stableSeed + kindOffset) % 3) as EnemyMorphologyVariant;
}

class FormBatch {
  private readonly batches = new Map<Surface, THREE.BufferGeometry[]>();

  private add(surface: Surface, geometry: THREE.BufferGeometry): void {
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
    // Normalize topology before batching mixed primitives. This also keeps
    // the final form to one draw per material instead of one draw per spike.
    if (geometry.index) {
      const flat = geometry.toNonIndexed();
      geometry.dispose();
      geometry = flat;
    }
    for (const name of Object.keys(geometry.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) geometry.deleteAttribute(name);
    }
    const parts = this.batches.get(surface) ?? [];
    parts.push(geometry);
    this.batches.set(surface, parts);
  }

  tube(surface: Surface, points: Point[], radius: number, tip = 0.003, radial = 7, axial = 14): void {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    const safeAxial = Math.min(12, Math.max(7, axial));
    const safeRadial = Math.min(6, Math.max(5, radial));
    const geometry = new THREE.TubeGeometry(curve, safeAxial, radius, safeRadial, false);
    const position = geometry.getAttribute('position');
    const center = new THREE.Vector3();
    const vertex = new THREE.Vector3();
    for (let ring = 0; ring <= safeAxial; ring++) {
      const t = ring / safeAxial;
      curve.getPointAt(t, center);
      const taper = Math.pow(1 - t, 0.72) + (tip / radius) * t;
      for (let side = 0; side <= safeRadial; side++) {
        const index = ring * (safeRadial + 1) + side;
        vertex.fromBufferAttribute(position, index).sub(center).multiplyScalar(taper).add(center);
        position.setXYZ(index, vertex.x, vertex.y, vertex.z);
      }
    }
    geometry.computeVertexNormals();
    this.add(surface, geometry);
  }

  spike(surface: Surface, base: Point, tip: Point, radius: number, radial = 7): void {
    const from = new THREE.Vector3(...base);
    const to = new THREE.Vector3(...tip);
    const delta = to.clone().sub(from);
    const length = delta.length();
    if (length < 0.025) return;
    const geometry = new THREE.ConeGeometry(radius, length, Math.min(6, radial), 2);
    const orientation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    const midpoint = from.clone().add(to).multiplyScalar(0.5);
    geometry.applyMatrix4(new THREE.Matrix4().compose(midpoint, orientation, new THREE.Vector3(1, 1, 1)));
    this.add(surface, geometry);
  }

  orb(surface: Surface, center: Point, radius: Point, segments = 12, rings = 8): void {
    const geometry = new THREE.SphereGeometry(1, segments, rings);
    const position = geometry.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      const theta = Math.atan2(v.z, v.x);
      const ridge = 1 + 0.035 * Math.sin(theta * 5 + v.y * 7) + 0.014 * Math.cos(theta * 11 - v.y * 9);
      position.setXYZ(i, v.x * radius[0] * ridge + center[0], v.y * radius[1] * ridge + center[1], v.z * radius[2] * ridge + center[2]);
    }
    geometry.computeVertexNormals();
    this.add(surface, geometry);
  }

  arc(surface: Surface, center: Point, radius: number, thickness: number, start: number, arc: number, rotation = 0): void {
    const geometry = new THREE.TorusGeometry(radius, thickness, 4, 14, arc);
    geometry.rotateZ(rotation);
    geometry.translate(...center);
    this.add(surface, geometry);
  }

  plate(surface: Surface, position: Point, points: Array<[number, number]>, depth = 0.045, bevel = 0.012, mirror = 1): void {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0] * mirror, points[0][1]);
    for (const point of points.slice(1)) shape.lineTo(point[0] * mirror, point[1]);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 1,
      curveSegments: 2,
    });
    geometry.translate(...position);
    this.add(surface, geometry);
  }

  finish(parent: THREE.Object3D, materials: EnemyMorphologyMaterials, kind: EnemyKind, variant: EnemyMorphologyVariant): number {
    let triangles = 0;
    for (const [surface, pieces] of this.batches) {
      const merged = mergeGeometries(pieces);
      for (const geometry of pieces) geometry.dispose();
      if (!merged) throw new Error('Could not merge bestiary morphology: ' + kind + '/' + variant + '/' + surface);
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, materials[surface]);
      mesh.name = 'Morphology_' + kind + '_' + variant + '_' + surface;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      triangles += (merged.index?.count ?? merged.getAttribute('position').count) / 3;
    }
    return triangles;
  }
}

function cultistForm(b: FormBatch, variant: EnemyMorphologyVariant): void {
  if (variant === 0) {
    // Antlered penitent: a high, branching silhouette above the skull-mask.
    for (const side of [-1, 1]) {
      b.tube('bone', [[side * .16, 1.93, .02], [side * .25, 2.12, -.04], [side * .31, 2.37, -.16], [side * .51, 2.54, -.28]], .072, .003, 8, 18);
      b.tube('bone', [[side * .30, 2.28, -.13], [side * .48, 2.36, -.12], [side * .57, 2.49, -.08]], .045, .002, 7, 12);
      b.spike('iron', [side * .28, 2.28, -.13], [side * .39, 2.57, -.03], .046);
      b.orb('bronze', [side * .24, 1.96, .03], [.105, .09, .09]);
    }
  } else if (variant === 1) {
    // Ossuary-backed: three rib blades break the robe outline behind the shoulders.
    for (let row = 0; row < 3; row++) {
      const y = 1.50 - row * .20;
      for (const side of [-1, 1]) {
        b.tube('bone', [[side * .18, y, -.12], [side * .43, y + .12, -.35], [side * .72, y + .18, -.54]], .067 - row * .009, .004, 7, 13);
        b.spike('bone', [side * .58, y + .16, -.48], [side * .83, y + .32, -.70], .061);
      }
    }
    b.arc('iron', [0, 1.74, -.36], .34, .042, .28, Math.PI * 1.42, -.14);
  } else {
    // Four-armed silhouette: long secondary hooks frame the ordinary attacking arms.
    for (const side of [-1, 1]) {
      b.orb('flesh', [side * .37, 1.44, -.14], [.15, .16, .15]);
      b.tube('flesh', [[side * .38, 1.42, -.14], [side * .65, 1.27, .02], [side * .81, .91, .30], [side * .72, .66, .47]], .092, .009, 8, 18);
      b.tube('bone', [[side * .72, .68, .47], [side * .81, .52, .59], [side * .93, .50, .72]], .035, .0015, 7, 12);
      b.spike('bone', [side * .87, .55, .63], [side * 1.02, .44, .79], .034);
    }
  }
}

function prophetForm(b: FormBatch, variant: EnemyMorphologyVariant): void {
  if (variant === 0) {
    // Broken triple halo: segmented rings and outward-facing reliquary thorns.
    for (let layer = 0; layer < 3; layer++) {
      const r = .70 + layer * .19, y = 1.74 + layer * .08, z = -.28 - layer * .035;
      b.arc('bronze', [0, y, z], r, .034, .25 + layer * .42, Math.PI * 1.48, layer * .48);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5 + layer * .31;
        const x = Math.cos(a) * r, yy = y + Math.sin(a) * r;
        b.spike('bone', [x, yy, z], [x * 1.18, yy + .12, z - .05], .036);
      }
    }
  } else if (variant === 1) {
    // Choir wings: two broad, torn side vanes with rib spars.
    for (const side of [-1, 1]) {
      b.plate('cloth', [side * .29, 1.05, -.36], [[0, 0], [.35, .43], [.91, .74], [1.12, .43], [.84, .19], [.72, -.22], [.43, -.10], [.26, -.44]], .032, .008, side);
      b.tube('bone', [[side * .30, 1.05, -.31], [side * .65, 1.40, -.36], [side * 1.20, 1.78, -.39]], .048, .003, 7, 16);
      for (let i = 0; i < 3; i++) {
        const y = 1.12 + i * .16;
        b.tube('bronze', [[side * .43, y, -.34], [side * (.72 + i * .08), y + .18, -.40], [side * (1.0 + i * .06), y + .29, -.42]], .018, .003, 6, 10);
      }
    }
  } else {
    // Reliquary satellites: three small skull-orbs chained behind the head.
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + .32;
      const x = Math.cos(a) * .76, y = 1.72 + Math.sin(a) * .52;
      b.tube('bronze', [[0, 1.75, -.27], [x * .56, y + .12, -.43], [x, y, -.48]], .022, .004, 6, 12);
      b.orb('bone', [x, y, -.47], [.15, .17, .13]);
      b.orb('iron', [x, y + .015, -.34], [.061, .067, .035]);
      b.spike('bone', [x, y + .12, -.47], [x * 1.1, y + .34, -.49], .043);
    }
  }
}

function wraithForm(b: FormBatch, variant: EnemyMorphologyVariant): void {
  if (variant === 0) {
    // Lament shroud: large ragged sail panels make the silhouette wider and lower.
    for (const side of [-1, 1]) {
      b.plate('cloth', [side * .24, .12, -.35], [[0, .95], [.32, 1.12], [.70, .83], [1.20, .92], [1.02, .40], [.88, .18], [.72, -.22], [.41, -.50], [.29, -.12]], .026, .004, side);
      b.tube('bone', [[side * .24, 1.06, -.31], [side * .68, 1.34, -.40], [side * 1.18, 1.05, -.43]], .026, .002, 6, 13);
      b.tube('cloth', [[side * .87, .55, -.37], [side * 1.04, .20, -.48], [side * 1.18, -.22, -.52]], .034, .002, 6, 14);
    }
  } else if (variant === 1) {
    // Hooked revenant: elongated forearms and hooked phalanges extend from the veil.
    for (const side of [-1, 1]) {
      b.orb('flesh', [side * .38, 1.23, .10], [.12, .14, .13]);
      b.tube('flesh', [[side * .38, 1.24, .10], [side * .69, 1.00, .30], [side * .92, .62, .46], [side * 1.04, .36, .51]], .075, .006, 7, 16);
      for (let claw = 0; claw < 3; claw++) {
        const x = side * (1.02 + claw * .045);
        b.tube('bone', [[x, .38, .52], [x + side * .06, .20, .61], [x + side * .10, .06, .72]], .026, .001, 6, 10);
      }
    }
  } else {
    // Spinal lantern: dorsal rib cage, long trailing vertebrae and a broken nimbus.
    for (let i = 0; i < 5; i++) {
      const y = 1.48 - i * .19;
      b.tube('bone', [[-.16, y, -.10], [-.36, y + .10, -.34], [-.58, y + .03, -.56]], .032, .002, 6, 11);
      b.tube('bone', [[.16, y, -.10], [.36, y + .10, -.34], [.58, y + .03, -.56]], .032, .002, 6, 11);
    }
    b.tube('bronze', [[0, 1.10, -.22], [0, .64, -.58], [.08, .20, -.90], [0, -.42, -1.12]], .055, .004, 7, 20);
    b.arc('iron', [0, 1.88, -.24], .40, .026, .16, Math.PI * 1.25, .48);
  }
}

function paladinForm(b: FormBatch, variant: EnemyMorphologyVariant): void {
  if (variant === 0) {
    // Cathedral crown: an unmistakably taller helm and broad shoulder silhouette.
    for (const side of [-1, 1]) {
      b.tube('iron', [[side * .13, 2.35, -.02], [side * .24, 2.62, -.09], [side * .34, 2.94, -.20], [side * .52, 3.05, -.31]], .073, .002, 8, 17);
      b.tube('bronze', [[side * .29, 2.72, -.18], [side * .48, 2.76, -.11], [side * .60, 2.91, -.08]], .034, .001, 6, 10);
      b.plate('iron', [side * .58, 1.78, -.12], [[-.18, -.08], [.20, -.16], [.37, .08], [.13, .27], [-.17, .16]], .10, .025, side);
    }
    b.arc('bronze', [0, 2.36, -.12], .32, .048, .24, Math.PI * 1.52, -.08);
  } else if (variant === 1) {
    // Bastion back: layered rear pauldrons and vertical ossuary vanes.
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const y = 1.86 - row * .20;
        b.plate('iron', [side * (.36 + row * .07), y, -.34], [[-.12, -.13], [.15, -.17], [.34, .06], [.13, .21], [-.15, .12]], .08, .018, side);
      }
      b.tube('bone', [[side * .42, 1.82, -.36], [side * .70, 2.18, -.56], [side * .77, 2.52, -.62]], .066, .002, 7, 15);
      b.spike('bronze', [side * .72, 2.20, -.56], [side * .94, 2.48, -.64], .055);
    }
  } else {
    // Executioner form: a long spinal blade and heavy, hooked tassets.
    b.plate('iron', [0, 1.46, -.48], [[-.26, -.82], [.26, -.82], [.14, .10], [0, .68], [-.14, .10]], .10, .025);
    for (const side of [-1, 1]) {
      b.tube('bronze', [[side * .38, 1.24, -.25], [side * .60, .85, -.44], [side * .52, .38, -.56]], .042, .002, 7, 16);
      b.spike('bone', [side * .52, .44, -.55], [side * .75, .12, -.73], .057);
    }
  }
}

function gargoyleForm(b: FormBatch, variant: EnemyMorphologyVariant): void {
  if (variant === 0) {
    // Ruin-drake: long segmented tail, dorsal ridge and a hooked terminal blade.
    b.tube('body', [[0, .82, -.28], [.18, .46, -.88], [-.16, .56, -1.54], [0, .25, -2.05]], .13, .018, 8, 22);
    for (let i = 0; i < 5; i++) {
      const z = -.55 - i * .24;
      b.spike('bone', [.08 * Math.sin(i), .72 - i * .07, z], [.16 * Math.sin(i), .98 - i * .06, z - .14], .078);
    }
    b.spike('iron', [0, .30, -1.91], [.22, .09, -2.38], .10);
  } else if (variant === 1) {
    // Cathedral head: split brow horns, jaw tusks and layered ear-fins.
    for (const side of [-1, 1]) {
      b.tube('bone', [[side * .18, 2.20, .12], [side * .35, 2.51, .00], [side * .44, 2.84, -.14]], .078, .003, 8, 17);
      b.spike('bone', [side * .15, 1.90, .62], [side * .20, 1.60, .89], .067);
      b.plate('iron', [side * .24, 2.03, -.12], [[0, 0], [.24, .36], [.58, .54], [.44, .12], [.25, -.18]], .06, .012, side);
    }
    b.orb('body', [0, 1.88, .48], [.20, .12, .14]);
  } else {
    // Winged ruin: extended outer wing spars and hooked trailing bones.
    for (const side of [-1, 1]) {
      b.tube('body', [[side * .30, 1.68, -.20], [side * .88, 2.08, -.34], [side * 1.54, 2.22, -.47], [side * 2.02, 2.10, -.58]], .085, .006, 8, 18);
      for (let rib = 0; rib < 3; rib++) {
        const x = .72 + rib * .38;
        b.tube('iron', [[side * x, 1.94, -.33], [side * (x + .24), 1.56 - rib * .10, -.47], [side * (x + .40), 1.26 - rib * .14, -.55]], .038, .003, 7, 13);
      }
      b.spike('bone', [side * 1.78, 2.12, -.55], [side * 2.18, 1.83, -.72], .062);
    }
  }
}

function veilbossForm(b: FormBatch, variant: EnemyMorphologyVariant): void {
  if (variant === 0) {
    // Many-handed cardinal: four ribbed auxiliary arms frame, but do not cover, the chest eye.
    for (const side of [-1, 1]) {
      for (let row = 0; row < 2; row++) {
        const y = 1.67 - row * .47;
        b.orb('flesh', [side * .78, y, .46], [.14, .15, .15]);
        b.tube('flesh', [[side * .78, y, .46], [side * 1.12, y - .12, .70], [side * 1.48, y - .35, .82], [side * 1.62, y - .68, .74]], .105 - row * .018, .006, 8, 18);
        b.tube('bone', [[side * 1.62, y - .68, .74], [side * 1.76, y - .79, .84], [side * 1.91, y - .90, .89]], .052, .002, 7, 12);
      }
    }
  } else if (variant === 1) {
    // Crown of the old church: a broken outer halo and a fan of long bone rays.
    b.arc('bronze', [0, 2.72, -.40], .88, .074, .2, Math.PI * 1.68, -.18);
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9;
      const x = Math.cos(a), y = 2.72 + Math.sin(a) * .88;
      b.spike('bone', [x * .84, y, -.42], [x * 1.25, y + Math.sin(a) * .22, -.55], .075);
    }
  } else {
    // Reliquary ribs: a taller rear frame around the central eye and mantle.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const y = .78 + i * .30;
        b.tube('bone', [[side * .18, y, .58], [side * .76, y + .18, .36], [side * 1.34, y + .10, -.06]], .060, .003, 7, 15);
        b.spike('bronze', [side * 1.25, y + .10, -.06], [side * 1.54, y + .30, -.25], .050);
      }
    }
  }
}

function oraclebossForm(b: FormBatch, variant: EnemyMorphologyVariant): void {
  if (variant === 0) {
    // Outer ossuary crown remains outside the six targetable satellite eyes.
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, x = Math.cos(a), y = Math.sin(a);
      b.tube('bone', [[x * 3.12, y * 3.12, -.12], [x * 3.38, y * 3.38, -.08], [x * 3.58, y * 3.58, -.26]], .062, .002, 7, 14);
      b.spike('bronze', [x * 3.43, y * 3.43, -.10], [x * 3.77, y * 3.77, -.24], .052);
    }
  } else if (variant === 1) {
    // Tendril corona: six outward-curving rays with hooked tips.
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + .18, x = Math.cos(a), y = Math.sin(a);
      b.tube('flesh', [[x * 2.96, y * 2.96, -.18], [x * 3.30, y * 3.30, -.24], [x * 3.62, y * 3.62, -.46]], .095, .005, 5, 10);
      b.spike('bone', [x * 3.52, y * 3.52, -.42], [x * 3.82, y * 3.82, -.55], .072);
    }
  } else {
    // Six carapace blades sit behind the orbital eyes and preserve their sightlines.
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, x = Math.cos(a), y = Math.sin(a);
      b.plate('iron', [x * 3.12, y * 3.12, -.42], [[-.08, -.22], [.02, .36], [.18, .74], [.42, .94], [.28, .36]], .09, .02, 1);
      b.tube('bone', [[x * 2.96, y * 2.96, -.36], [x * 3.35, y * 3.35, -.45], [x * 3.72, y * 3.72, -.54]], .052, .002, 7, 14);
    }
  }
}

const RECIPES: Partial<Record<EnemyKind, (batch: FormBatch, variant: EnemyMorphologyVariant) => void>> = {
  cultist: cultistForm,
  prophet: prophetForm,
  wraith: wraithForm,
  paladin: paladinForm,
  gargoyle: gargoyleForm,
  veilboss: veilbossForm,
  oracleboss: oraclebossForm,
};

/**
 * Adds one of three full-silhouette mutations to selected enemies. These are
 * genuine renderable surfaces, not UI overlays or shader-only tricks. Every
 * material is batched, the source model and authoritative weakpoint are kept,
 * and no gameplay stats, collision shapes or attack code are touched.
 */
export function attachEnemyMorphology(
  kind: EnemyKind,
  target: THREE.Object3D,
  materials: EnemyMorphologyMaterials,
  seed: number
): { variant: EnemyMorphologyVariant; triangles: number } {
  const recipe = RECIPES[kind];
  if (!recipe) return { variant: 0, triangles: 0 };
  const variant = enemyMorphologyVariant(kind, seed);
  const existing = target.getObjectByName('EnemyMorphology_' + kind + '_' + variant);
  if (existing) return { variant, triangles: Number(existing.userData.triangles) || 0 };

  const form = new THREE.Group();
  form.name = 'EnemyMorphology_' + kind + '_' + variant;
  const batch = new FormBatch();
  recipe(batch, variant);
  const triangles = batch.finish(form, materials, kind, variant);
  form.userData = { kind, variant, seed: Math.trunc(seed), triangles };
  target.add(form);
  return { variant, triangles };
}
