import { describe, expect, it } from 'vitest';
import { makeHostileCore, hostileCoreFor, type HostileCore } from './hostileCore';

function triangleCount(geometry: ReturnType<typeof makeHostileCore>): number {
  return (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
}

describe('Lovecraftian hostile projectile cores', () => {
  it.each([
    ['eye', 4_000],
    ['venom', 2_000],
    ['cinder', 100_000],
  ] as const)('builds a dense %s silhouette within the shared visual envelope', (kind, minimumTriangles) => {
    const geometry = makeHostileCore(kind);
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const color = geometry.getAttribute('color');

    expect(triangleCount(geometry)).toBeGreaterThan(minimumTriangles);
    expect(normal.count).toBe(position.count);
    expect(color.count).toBe(position.count);
    expect(geometry.boundingSphere).not.toBeNull();
    expect(geometry.boundingSphere!.radius).toBeCloseTo(0.26, 4);

    for (let i = 0; i < position.count; i += Math.max(1, Math.floor(position.count / 1200))) {
      expect(Number.isFinite(position.getX(i))).toBe(true);
      expect(Number.isFinite(position.getY(i))).toBe(true);
      expect(Number.isFinite(position.getZ(i))).toBe(true);
      expect(Number.isFinite(normal.getX(i))).toBe(true);
      expect(Number.isFinite(normal.getY(i))).toBe(true);
      expect(Number.isFinite(normal.getZ(i))).toBe(true);
    }
    geometry.dispose();
  });

  it('routes each shooter colour to its own geometry family', () => {
    const kinds: HostileCore[] = ['eye', 'venom', 'cinder'];
    expect(hostileCoreFor(0x2e8f7b)).toBe(kinds[0]);
    expect(hostileCoreFor(0x4ba870)).toBe(kinds[1]);
    expect(hostileCoreFor(0xff7a24)).toBe(kinds[2]);
  });
});
