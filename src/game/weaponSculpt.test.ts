import {test,expect} from 'vitest';
import {makeReliquaryShell,makeCenserCage,makeForgedBlade,makeSpellCore} from './weaponSculpt';
test('hollow shells, open cage and tapered blade use finite detailed surfaces and normals',()=>{
 for(const g of [makeReliquaryShell(),makeCenserCage(),makeForgedBlade()]){
  const p=g.getAttribute('position'),n=g.getAttribute('normal');
  expect(p.count).toBeGreaterThan(500);expect(n.count).toBe(p.count);
  expect([...p.array].every(Number.isFinite)).toBe(true);
  g.computeBoundingSphere();expect(g.boundingSphere!.radius).toBeLessThan(.5);
 }
});
test('all player-only projectile cores are bounded and distinct silhouettes',()=>{
 const ids=['needle','scatter','fletch','flame','eye','crescent','twin','pulse'] as const;
 const count=ids.map(id=>{const g=makeSpellCore(id);g.computeBoundingBox();expect(g.boundingBox!.min.toArray().every(Number.isFinite)).toBe(true);return g.getAttribute('position').count;});
 expect(new Set(count).size).toBeGreaterThanOrEqual(6);
});
