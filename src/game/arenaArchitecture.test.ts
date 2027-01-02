import {test,expect} from 'vitest';
import {makeArchMasonry,pointedArchPaths,makeTatteredBanner,makeFlutedColumn,makeStoneWing,makeStoneWingRibs} from './arenaArchitecture';
test('gothic arch is anchored at both capitals, bounded and includes a continuous peak',()=>{
 const paths=pointedArchPaths();expect(paths[0].getPoint(0).toArray()).toEqual([-2.4,6.42,0]);expect(paths[0].getPoint(1).toArray()).toEqual(paths[1].getPoint(0).toArray());expect(paths[1].getPoint(1).toArray()).toEqual([2.4,5.02,0]);const g=makeArchMasonry();g.computeBoundingBox();expect(g.boundingBox!.min.y).toBeLessThan(5.3);expect(g.boundingBox!.max.y).toBeGreaterThan(8.5);expect(g.getAttribute('position').count).toBeGreaterThan(1000);expect(g.getAttribute('position').count).toBeLessThan(12000);g.dispose();const banner=makeTatteredBanner();banner.computeBoundingBox();expect(banner.boundingBox!.min.y).toBeGreaterThan(-3.1);expect(banner.boundingBox!.max.y).toBeLessThan(.001);banner.dispose();
});
test('fluted stone column has outward normals and stays inside its unchanged collider',()=>{
 const g=makeFlutedColumn(5);
 const p=g.getAttribute('position'),n=g.getAttribute('normal');
 expect(p.count).toBeGreaterThan(1700);expect(p.count).toBeLessThan(2000);
 for(let i=0;i<p.count;i++){
  expect(Math.hypot(p.getX(i),p.getZ(i))).toBeLessThan(.65);
  expect(p.getX(i)*n.getX(i)+p.getZ(i)*n.getZ(i)).toBeGreaterThan(0);
 }
 g.dispose();
});
test('carved wings have finite detailed sculpt surfaces and remain bounded',()=>{
 for(const g of [makeStoneWing(),makeStoneWingRibs()]){
  g.computeBoundingBox();expect(g.getAttribute('position').count).toBeGreaterThan(200);
  expect(g.boundingBox!.max.x).toBeLessThan(1.6);expect(g.boundingBox!.min.x).toBeGreaterThan(0);
  expect([...g.getAttribute('normal').array].every(Number.isFinite)).toBe(true);g.dispose();
 }
});

test('distant cathedral silhouettes are a single finite geometry outside gameplay radius',async()=>{
 const {makeDistantArchitecture}=await import('./arenaArchitecture');
 const g=makeDistantArchitecture(46,'cathedral'),p=g.getAttribute('position');
 expect(p.count).toBeGreaterThan(1000);expect(p.count).toBeLessThan(28000);
 for(let i=0;i<p.count;i++){expect(Math.hypot(p.getX(i),p.getZ(i))).toBeGreaterThan(46);expect(Number.isFinite(p.getY(i))).toBe(true);}
 g.dispose();
});
