import type { ArenaCollider } from './arenaBuilder';
import type { EnemyKind } from './types';
export function getEnemyVerticalBounds(kind: EnemyKind, baseY: number, height: number): [number, number] {
  if (kind === 'oracleboss') return [baseY - 2.35, baseY + 2.35];
  if (kind === 'veilboss') return [baseY - 1.9, baseY + 3.25];
  if (kind === 'squid') return [baseY - 1.45, baseY + 1.75];
  if (kind === 'prophet') return [baseY - 0.9, baseY + 2.05];
  if (kind === 'wraith') return [baseY - 0.65, baseY + 2.05];
  if (kind === 'gargoyle') return [baseY + 0.55, baseY + 2.35];
  return [baseY + Math.min(0.22, height * 0.12), baseY + height * 1.05];
}

/** Capsule endpoints lie INSIDE the silhouette; radius is applied only once.
 * Prevents shots above heads or outside the body counting as hits. */
export function enemyHitCapsule(kind:EnemyKind,baseY:number,height:number,radius:number){
 const [bottom,top]=getEnemyVerticalBounds(kind,baseY,height);
 const lo=kind==='oracleboss'||kind==='veilboss'||kind==='squid'||kind==='prophet'||kind==='wraith'||kind==='gargoyle'?bottom:baseY;
 const r=Math.max(.24,Math.min(radius*.90,(top-lo)*.49));
 return {bottom:lo+r,top:top-r,radius:r};
}

export function segmentVsPointDistSq(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  px: number,
  py: number,
  pz: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const lenSq = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (lenSq > 1e-8) {
    t = ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  const qx = ax + abx * t - px;
  const qy = ay + aby * t - py;
  const qz = az + abz * t - pz;
  return qx * qx + qy * qy + qz * qz;
}

export function segmentVsVerticalCapsuleDistSq(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy0: number,
  cy1: number,
  cz: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const evalAt = (s: number): number => {
    const px = ax + dx * s - cx;
    const pz = az + dz * s - cz;
    const py = ay + dy * s;
    const dySeg = py < cy0 ? cy0 - py : py > cy1 ? py - cy1 : 0;
    return px * px + pz * pz + dySeg * dySeg;
  };
  let best = Math.min(evalAt(0), evalAt(1));
  const horizLenSq = dx * dx + dz * dz;
  if (horizLenSq > 1e-8) {
    const sH = -((ax - cx) * dx + (az - cz) * dz) / horizLenSq;
    if (sH > 0 && sH < 1) {
      const d = evalAt(sH);
      if (d < best) best = d;
    }
  }
  const lenSq = horizLenSq + dy * dy;
  if (lenSq > 1e-8) {
    const s0 = -((ax - cx) * dx + (ay - cy0) * dy + (az - cz) * dz) / lenSq;
    if (s0 > 0 && s0 < 1) {
      const d = evalAt(s0);
      if (d < best) best = d;
    }
    const s1 = -((ax - cx) * dx + (ay - cy1) * dy + (az - cz) * dz) / lenSq;
    if (s1 > 0 && s1 < 1) {
      const d = evalAt(s1);
      if (d < best) best = d;
    }
  }
  return best;
}

export const _colHit = { hit: false, nx: 0, nz: 0, pushX: 0, pushZ: 0 };
export const _segHit = { hit: false, x: 0, y: 0, z: 0 };

export function resolveCircleVsArenaCollider(
  px: number,
  pz: number,
  py: number,
  pHeight: number,
  pRadius: number,
  col: ArenaCollider
): boolean {
  if (py >= col.height - 0.05 || py + pHeight < col.baseY) {
    _colHit.hit = false;
    return false;
  }
  if (col.kind === 'box' && col.halfW !== undefined && col.halfD !== undefined) {
    const rotY = col.rotY ?? 0;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const dx = px - col.x;
    const dz = pz - col.z;
    const lx = dx * cosR - dz * sinR;
    const lz = dx * sinR + dz * cosR;
    const hw = col.halfW;
    const hd = col.halfD;
    const cx = Math.max(-hw, Math.min(hw, lx));
    const cz = Math.max(-hd, Math.min(hd, lz));
    const rx = lx - cx;
    const rz = lz - cz;
    let lnx = 0;
    let lnz = 0;
    let pushDist = 0;
    if (rx !== 0 || rz !== 0) {
      const dSq = rx * rx + rz * rz;
      if (dSq >= pRadius * pRadius) {
        _colHit.hit = false;
        return false;
      }
      const d = Math.sqrt(dSq) || 0.001;
      lnx = rx / d;
      lnz = rz / d;
      pushDist = pRadius - d;
    } else {
      const penX = hw - Math.abs(lx);
      const penZ = hd - Math.abs(lz);
      if (penX < penZ) {
        lnx = lx >= 0 ? 1 : -1;
        lnz = 0;
        pushDist = penX + pRadius;
      } else {
        lnx = 0;
        lnz = lz >= 0 ? 1 : -1;
        pushDist = penZ + pRadius;
      }
    }
    const nx = lnx * cosR + lnz * sinR;
    const nz = -lnx * sinR + lnz * cosR;
    _colHit.hit = true;
    _colHit.nx = nx;
    _colHit.nz = nz;
    _colHit.pushX = nx * pushDist;
    _colHit.pushZ = nz * pushDist;
    return true;
  }

  const cdx = px - col.x;
  const cdz = pz - col.z;
  const minD = col.r + pRadius;
  const dSq = cdx * cdx + cdz * cdz;
  if (dSq >= minD * minD) {
    _colHit.hit = false;
    return false;
  }
  const d = Math.sqrt(dSq) || 0.001;
  const nx = cdx / d;
  const nz = cdz / d;
  const push = minD - d;
  _colHit.hit = true;
  _colHit.nx = nx;
  _colHit.nz = nz;
  _colHit.pushX = nx * push;
  _colHit.pushZ = nz * push;
  return true;
}

export function segmentVsArenaCollider(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  pRadius: number,
  col: ArenaCollider
): boolean {
  const rPad = pRadius * 0.78;
  const yMin = col.baseY - 0.06;
  const yMax = col.height + rPad;
  if (Math.min(ay, by) > yMax || Math.max(ay, by) < yMin) {
    _segHit.hit = false;
    return false;
  }

  const segDx = bx - ax;
  const segDy = by - ay;
  const segDz = bz - az;

  if (col.kind === 'box' && col.halfW !== undefined && col.halfD !== undefined) {
    const rotY = col.rotY ?? 0;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const dax = ax - col.x;
    const daz = az - col.z;
    const dbx = bx - col.x;
    const dbz = bz - col.z;
    const lax = dax * cosR - daz * sinR;
    const laz = dax * sinR + daz * cosR;
    const lbx = dbx * cosR - dbz * sinR;
    const lbz = dbx * sinR + dbz * cosR;
    const ldx = lbx - lax;
    const ldz = lbz - laz;
    const hw = col.halfW + rPad;
    const hd = col.halfD + rPad;

    let t0 = 0;
    let t1 = 1;
    const clip = (o: number, d: number, minB: number, maxB: number): boolean => {
      if (Math.abs(d) < 1e-8) return o >= minB && o <= maxB;
      const inv = 1 / d;
      let n0 = (minB - o) * inv;
      let n1 = (maxB - o) * inv;
      if (n0 > n1) {
        const tmp = n0;
        n0 = n1;
        n1 = tmp;
      }
      if (n0 > t0) t0 = n0;
      if (n1 < t1) t1 = n1;
      return t0 <= t1;
    };
    if (!clip(lax, ldx, -hw, hw) || !clip(ay, segDy, yMin, yMax) || !clip(laz, ldz, -hd, hd)) {
      _segHit.hit = false;
      return false;
    }
    _segHit.hit = true;
    _segHit.x = ax + segDx * t0;
    _segHit.y = ay + segDy * t0;
    _segHit.z = az + segDz * t0;
    return true;
  }

  // Intersect the interval inside the horizontal disc with the vertical
  // slab. Closest horizontal approach can lie above a cap that was crossed.
  const dx = ax - col.x, dz = az - col.z;
  const r = col.r + rPad;
  const aa = segDx * segDx + segDz * segDz;
  const bb = dx * segDx + dz * segDz;
  const cc = dx * dx + dz * dz - r * r;
  let enter = 0, leave = 1;
  _segHit.hit = false;
  if (aa < 1e-12) {
    if (cc > 0) return false;
  } else {
    const disc = bb * bb - aa * cc;
    if (disc < 0) return false;
    const root = Math.sqrt(disc);
    enter = Math.max(enter, (-bb - root) / aa);
    leave = Math.min(leave, (-bb + root) / aa);
  }
  if (Math.abs(segDy) > 1e-10) {
    const a = (yMin - ay) / segDy, b = (yMax - ay) / segDy;
    enter = Math.max(enter, Math.min(a,b));
    leave = Math.min(leave, Math.max(a,b));
  }
  if (enter > leave) return false;
  _segHit.hit = true;
  _segHit.x = ax + segDx * enter;
  _segHit.y = ay + segDy * enter;
  _segHit.z = az + segDz * enter;
  return true;
}
