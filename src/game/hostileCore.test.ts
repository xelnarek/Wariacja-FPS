import {test,expect} from 'vitest';
import {makeHostileCore,hostileCoreFor} from './hostileCore';
test('enemy projectiles have unique real geometry in a bounded shared mesh',()=>{
 const shapes=['eye','venom','cinder'] as const;
 const models=shapes.map(k=>makeHostileCore(k));
 expect(new Set(models.map(g=>g.attributes.position.count)).size).toBe(3);
 for(const g of models){expect(g.boundingSphere!.radius).toBeCloseTo(.26,4);expect(g.attributes.position.count).toBeLessThan(15000);expect(g.attributes.color.count).toBe(g.attributes.position.count);g.dispose();}
 expect(hostileCoreFor(0x4ba870)).toBe('venom');
});
