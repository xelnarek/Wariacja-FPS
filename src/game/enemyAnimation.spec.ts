import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { animateEnemyVisuals } from './enemyAnimation';

const frame = (overrides: Partial<Parameters<typeof animateEnemyVisuals>[2]> = {}) => ({
  age: 1.2,
  bobSeed: 0.4,
  moveFactor: 1,
  hitFlash: 0,
  staggerTimer: 0,
  staggerDirX: 0,
  staggerDirZ: 0,
  chargeState: 0,
  phaseCycle: 0,
  enraged: false,
  ...overrides,
});

describe('enemy visual animation', () => {
  it('drives quadruped legs and jaw without changing the root world position', () => {
    const group = new THREE.Group();
    group.position.set(3, 0, -2);
    const leg = new THREE.Group();
    const jaw = new THREE.Group();
    group.add(leg, jaw);

    animateEnemyVisuals({ group, parts: { legs: [leg], jaw } }, 'hound', frame());

    expect(Math.abs(leg.rotation.x)).toBeGreaterThan(0.01);
    expect(jaw.rotation.x).toBeGreaterThan(0.02);
    expect(group.position.toArray()).toEqual([3, 0, -2]);
  });

  it('retains authored tentacle rest rotation while adding independent motion', () => {
    const group = new THREE.Group();
    const tentacle = new THREE.Group();
    tentacle.rotation.x = -0.8;
    group.add(tentacle);

    animateEnemyVisuals({ group, parts: { tentacles: [tentacle] } }, 'rlyeh', frame({ age: 0.7 }));

    expect(tentacle.rotation.x).not.toBeCloseTo(-0.8, 3);
    expect(Number.isFinite(tentacle.rotation.z)).toBe(true);
  });

  it('animates the Ripper cleaver arm during windup and strike phases', () => {
    const group = new THREE.Group();
    const arm = new THREE.Group();
    group.add(arm);

    animateEnemyVisuals({ group, parts: { bell: arm } }, 'ripper', frame({ phaseCycle: 2.7, chargeState: 1 }));
    const windupX = arm.rotation.x;
    animateEnemyVisuals({ group, parts: { bell: arm } }, 'ripper', frame({ phaseCycle: 3.32, chargeState: 2 }));

    expect(windupX).toBeLessThan(-0.5);
    expect(arm.rotation.x).toBeGreaterThan(windupX);
    expect(Number.isFinite(arm.rotation.z)).toBe(true);
  });

  it('adds a directional hit reaction without affecting simulation transforms', () => {
    const group = new THREE.Group();
    const position = group.position.clone();

    animateEnemyVisuals(
      { group, parts: {} },
      'cultist',
      frame({ hitFlash: 1, staggerTimer: 0.4, staggerDirX: 1 })
    );

    expect(group.rotation.z).not.toBe(0);
    expect(group.position.equals(position)).toBe(true);
  });
});

it('keeps combat root orientation fixed and uses diagonal quadruped gait',()=>{
 const group=new THREE.Group(),legs=Array.from({length:4},()=>new THREE.Group());
 legs.forEach(l=>group.add(l));group.rotation.set(.03,.4,.02);const original=group.rotation.clone();
 animateEnemyVisuals({group,parts:{legs}},'hound',frame({preserveRoot:true,hitFlash:1}));
 expect(group.rotation.equals(original)).toBe(true);
 expect(legs[0].rotation.x).toBeCloseTo(legs[3].rotation.x,8);
 expect(legs[1].rotation.x).toBeCloseTo(legs[2].rotation.x,8);
 expect(Math.sign(legs[0].rotation.x)).not.toBe(Math.sign(legs[1].rotation.x));
});
