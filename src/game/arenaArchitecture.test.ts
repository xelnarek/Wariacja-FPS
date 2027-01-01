import {test,expect} from 'vitest';
import {makeArchMasonry,pointedArchPaths,makeTatteredBanner} from './arenaArchitecture';
test('gothic arch is anchored at both capitals, bounded and includes a continuous peak',()=>{
 const paths=pointedArchPaths();expect(paths[0].getPoint(0).toArray()).toEqual([-2.4,6.42,0]);expect(paths[0].getPoint(1).toArray()).toEqual(paths[1].getPoint(0).toArray());expect(paths[1].getPoint(1).toArray()).toEqual([2.4,5.02,0]);const g=makeArchMasonry();g.computeBoundingBox();expect(g.boundingBox!.min.y).toBeLessThan(5.3);expect(g.boundingBox!.max.y).toBeGreaterThan(8.5);expect(g.getAttribute('position').count).toBeLessThan(1000);g.dispose();const banner=makeTatteredBanner();banner.computeBoundingBox();expect(banner.boundingBox!.min.y).toBeGreaterThan(-3.1);expect(banner.boundingBox!.max.y).toBeLessThan(.001);banner.dispose();
});
