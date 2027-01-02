import * as THREE from 'three/webgpu';
import { attribute } from 'three/tsl';

export const EMBER_LIMIT = 180;

/** Simulation data only. The batch supplies the GPU material and transform. */
export class EmberParticle {
  readonly position = new THREE.Vector3();
  readonly scale = new THREE.Vector3();
  readonly quaternion = new THREE.Quaternion();
  readonly color = new THREE.Color();
  rotation = 0;
  opacity = 1;
}

// Additive particles don't require back-to-front sorting. Keep the two crossed
// planes for sparks and use camera-oriented quads for wisps.
export class EmberBatch {
  private readonly mesh: THREE.InstancedMesh;
  private readonly alpha = new THREE.InstancedBufferAttribute(new Float32Array(EMBER_LIMIT), 1);
  private readonly transform = new THREE.Matrix4();
  private readonly forward = new THREE.Vector3(0, 0, 1);

  constructor(scene: THREE.Scene, map: THREE.Texture, geometry?: THREE.BufferGeometry) {
    const geom = geometry ?? new THREE.PlaneGeometry(1, 1);
    geom.setAttribute('particleAlpha', this.alpha.setUsage(THREE.DynamicDrawUsage));
    const material = new THREE.MeshBasicNodeMaterial();
    material.map = map;
    material.opacityNode = attribute('particleAlpha', 'float');
    material.transparent = true;
    material.blending = THREE.AdditiveBlending;
    material.depthWrite = false;
    material.side = geometry ? THREE.DoubleSide : THREE.FrontSide;
    material.forceSinglePass = true;
    const mesh = this.mesh = new THREE.InstancedMesh(geom, material, EMBER_LIMIT);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, new THREE.Color());
    mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh); // releaseTree(scene) owns the mesh, geometry and material.
  }

  update(items: readonly {particle: EmberParticle}[], camera?: THREE.Camera) {
    const mesh = this.mesh;
    mesh.count = items.length;
    mesh.visible = items.length > 0;
    if (!mesh.visible) return;
    for (let i = 0; i < items.length; i++) {
      const p = items[i].particle;
      if (camera) p.quaternion.setFromAxisAngle(this.forward, p.rotation).premultiply(camera.quaternion);
      mesh.setMatrixAt(i, this.transform.compose(p.position, p.quaternion, p.scale));
      mesh.setColorAt(i, p.color);
      this.alpha.setX(i, p.opacity);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    this.alpha.needsUpdate = true;
  }
}
