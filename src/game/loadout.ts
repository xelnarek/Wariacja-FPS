import { ALL_WEAPON_MODES, type FocusModeId, type WeaponDropSpec } from './worldRules';

export const DROP_KILLS = 40;
export const DROP_SECONDS = 90;

export interface WeaponSlot {
  weapon: FocusModeId;
  primaryAt?: number;
  secondaryAt?: number;
  spec: WeaponDropSpec | null;
}

export function equip(slots: WeaponSlot[], current: FocusModeId, next: WeaponSlot) {
  const result = slots.slice(0, 2);
  const duplicate = result.findIndex(s => s.weapon === next.weapon);
  const active = result.findIndex(s => s.weapon === current);
  if (duplicate >= 0) result[duplicate] = next;
  else if (result.length < 2) result.push(next);
  else result[Math.max(0, active)] = next;
  return result;
}

export function restoreSlots(current: FocusModeId, starter: FocusModeId, slots?: WeaponSlot[]): WeaponSlot[] {
  const valid = slots?.filter(s => s && ALL_WEAPON_MODES.includes(s.weapon)
    && (!s.spec || s.spec.weapon === s.weapon)) ?? [];
  if (valid.length === 2 && valid[0].weapon !== valid[1].weapon && valid.some(s => s.weapon === current)) return valid;
  if (valid.length === 1 && valid[0].weapon === current) return valid;
  return [...new Set([starter, current])].map(weapon => ({weapon, spec: null}));
}
