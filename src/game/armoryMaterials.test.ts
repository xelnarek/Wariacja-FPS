import {test,expect} from 'vitest';
import {makeSurfaceTile,createArmorySurfaces,disposeArmorySurfaces,type ArmorySurface} from './armoryMaterials';
test('four original PBR surface tiles are deterministic, opaque and differentiated',()=>{
 const ids:ArmorySurface[]=['iron','hide','bone','parchment'];
 const colors=ids.map(id=>{const a=makeSurfaceTile(id,32),b=makeSurfaceTile(id,32);expect(a.color).toEqual(b.color);expect(a.normal.length).toBe(4096);expect(new Set(a.rough).size).toBeGreaterThan(4);expect(a.normal[3]).toBe(255);return a.color.slice(0,3).join(',');});
 expect(new Set(colors).size).toBe(4);
 const m=createArmorySurfaces(32);expect(m.iron.map.colorSpace).not.toBe(m.iron.normal.colorSpace);disposeArmorySurfaces(m);
});
