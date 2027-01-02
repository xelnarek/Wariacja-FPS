import {test,expect} from 'vitest';
import {makeTrailAccentGeometry,trailAccentFor} from './flightDetail';
import {TRAIL_STYLE} from './spectralTrail';
import {FOCUS_ORDER} from './types';
test('trail accents are dimensionally sculpted, bounded, and selected by historical shot type',()=>{
 const kinds=['ring','ember','feather','shard','blade'] as const;
 const counts=kinds.map(id=>{
  const g=makeTrailAccentGeometry(id);g.computeBoundingBox();
  const extent=g.boundingBox!.max.clone().sub(g.boundingBox!.min);
  expect(extent.z).toBeGreaterThan(.01);expect(extent.length()).toBeLessThan(1.7);
  const tris=(g.index?.count??g.getAttribute('position').count)/3;
  expect(tris).toBeLessThan(400);return tris;
 });
 expect(new Set(counts).size).toBe(5);
 expect(new Set(FOCUS_ORDER.map(k=>trailAccentFor(TRAIL_STYLE[k].shape))).size).toBe(5);
});
