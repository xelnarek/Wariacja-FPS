import type { EnemyKind, GameMode, PactKind } from './types';

const shooters: readonly EnemyKind[] = ['squid', 'gargoyle', 'arachnid', 'oracleboss'];
export function isShooter(kind: EnemyKind) { return shooters.includes(kind); }

// Limit overlapping ranged windups, especially when surrounded or recovering.
export function pressure(wave: number, mode: GameMode, hpRatio: number, nearby: number, boss: boolean) {
  const relief = hpRatio < 0.28 || nearby >= 4;
  const siege = mode === 'siege';
  return {
    interval: Math.max(0.65, (siege ? 1.5 : 2.25) - (wave - 1) * 0.19)
      * (relief ? 1.8 : 1) * (boss || mode === 'bossrush' ? 1.35 : 1),
    volleyGap: relief ? 1.25 : Math.max(0.36, 0.95 - wave * 0.055 - (siege ? 0.12 : 0)),
    shooters: relief ? 1 : Math.min(5, 1 + Math.floor(wave / 2) + Number(siege)),
    reinforcements: !relief && !boss,
  };
}

export function balanceSpawn(candidate: EnemyKind, foes: readonly {kind: EnemyKind}[], cap: number): EnemyKind {
  if (candidate === 'centipede' && foes.filter(e => e.kind === 'centipede').length >= 2) return 'hound';
  if (candidate === 'prophet' && foes.some(e => e.kind === 'prophet')) return 'cultist';
  if (!isShooter(candidate)) return candidate;
  let count = 0;
  for (const foe of foes) if (isShooter(foe.kind)) count++;
  return count < cap ? candidate : foes.some(e => e.kind === 'hound') ? 'cultist' : 'hound';
}

export function pactToll(pact: PactKind, stage: number) {
  const tier = Math.max(1, Math.min(5, stage));
  return {
    hp: pact === 'blood' ? 4 + tier : 0,
    sanity: pact === 'whisper' ? 5 + tier : 0,
    obols: pact === 'blood' ? 10 + tier * 3 : 0,
    altar: pact === 'whisper' ? 1 : 0,
    ambush: pact === 'shadow',
  };
}
