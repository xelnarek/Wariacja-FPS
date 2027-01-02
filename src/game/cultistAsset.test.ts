import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { attachCultistAsset } from './cultistAsset';

function mesh(name: string, material = new THREE.MeshStandardMaterial({ name })) {
  const result = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), material);
  result.name = name;
  return result;
}

function syntheticAsset(omitSecondArm = false) {
  const model = new THREE.Group();
  const bodyMaterial = new THREE.MeshStandardMaterial({ name: 'Cultist_Flesh_Wet_Burgundy' });
  const weakMaterial = new THREE.MeshStandardMaterial({ name: 'WEAKPOINT_Cultist_Living_Crux' });
  const body = mesh('CULTIST_BODY_RUNTIME', bodyMaterial);
  body.position.set(0, 1.15, 0);
  const multiPrimitive=new THREE.Group();multiPrimitive.name='CULTIST_BODY_RUNTIME';body.name='FleshPrimitive';multiPrimitive.add(body);model.add(multiPrimitive);
  const weak = mesh('WEAKPOINT_CULTIST_CORE', weakMaterial);
  weak.position.set(0.086, 1.78, 0.418);
  model.add(weak);

  for (let index = 0; index < (omitSecondArm ? 1 : 2); index++) {
    const pivot = new THREE.Group();
    pivot.name = 'RUNTIME_CULTIST_ATTACK_ARM_' + index;
    pivot.position.set(index === 0 ? -0.39 : 0.39, 1.44, 0.02);
    pivot.add(mesh('CULTIST_ATTACK_ARM_' + index + '_GEOMETRY'));
    model.add(pivot);
  }
  return { model, bodyMaterial, weakMaterial };
}

describe('Authored Cultist asset adapter', () => {
  it('aligns the visible eye to the unchanged combat weakpoint and retains both animation pivots', () => {
    const parent = new THREE.Group();
    parent.position.set(3, -2, 4);
    parent.rotation.set(0.12, 0.83, -0.08);
    const fallback = new THREE.Group();
    const authoritative = mesh('original_combat_weakpoint');
    authoritative.position.set(0.086, 1.78, 0.418);
    fallback.add(authoritative);
    parent.add(fallback);
    parent.updateWorldMatrix(true, true);

    const { model, bodyMaterial, weakMaterial } = syntheticAsset();
    const rig = attachCultistAsset(parent, model, authoritative);

    expect(rig).not.toBeNull();
    expect(rig!.attackArms).toHaveLength(2);
    expect(rig!.attackArms[0].name).toContain('_Y_UP_HINGE');
    expect(rig!.attackArms[1].name).toContain('_Y_UP_HINGE');
    expect(rig!.visualWeakPoint).toBe(model.getObjectByName('WEAKPOINT_CULTIST_CORE'));
    expect(rig!.visualWeakPoint.getWorldPosition(new THREE.Vector3()).distanceTo(
      authoritative.getWorldPosition(new THREE.Vector3())
    )).toBeLessThan(1e-6);
    expect(authoritative.parent).toBe(fallback);
    expect(fallback.visible).toBe(false);
    expect(parent.getObjectByName('AuthoredCultistGLB')).toBe(model);
    expect(rig!.bodyMat).not.toBe(bodyMaterial);
    expect(rig!.bodyMat.name).toMatch(/Flesh/i);
    expect(rig!.weakMat).not.toBe(weakMaterial);
  });

  it('rejects a malformed GLB without hiding or replacing the procedural fallback', () => {
    const parent = new THREE.Group();
    const fallback = new THREE.Group();
    const authoritative = mesh('original_combat_weakpoint');
    fallback.add(authoritative);
    parent.add(fallback);
    const { model } = syntheticAsset(true);

    expect(attachCultistAsset(parent, model, authoritative)).toBeNull();
    expect(fallback.visible).toBe(true);
    expect(authoritative.parent).toBe(fallback);
    expect(model.parent).toBeNull();
    expect(parent.getObjectByName('AuthoredCultistGLB')).toBeUndefined();
  });

  it('rejects a duplicate visual attachment', () => {
    const parent = new THREE.Group();
    const fallback = new THREE.Group();
    const authoritative = mesh('original_combat_weakpoint');
    fallback.add(authoritative);
    parent.add(fallback);
    const first = syntheticAsset();
    expect(attachCultistAsset(parent, first.model, authoritative)).not.toBeNull();

    const duplicate = syntheticAsset();
    expect(attachCultistAsset(parent, duplicate.model, authoritative)).toBeNull();
  });
});
