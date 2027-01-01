import * as THREE from 'three/webgpu';
import {
  ALL_AMULETS,
  ALL_HORROR_EVENTS,
  type AmuletId,
  type ArenaStyle,
  type CircleNode,
  type EnemyKind,
  type HorrorEventId,
} from './types';

export interface BlackHoleEntity {
  pullRadius?: number;
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  pos: THREE.Vector3;
  life: number;
  maxLife: number;
  tickTimer: number;
  damage: number;
}

export function buildCircleMapNodes(currentStage = 0, currentLoc: ArenaStyle = 'cathedral'): CircleNode[] {
  // Branching Darkest Dungeon / Slay the Spire style progression through 6 horror locations
  const nodes: CircleNode[] = [
    {
      id: 'stage0_hub',
      stage: 0,
      row: 0,
      location: 'hub',
      nodeType: 'hub',
      cleared: currentStage > 0,
      available: currentStage === 0,
      nextIds: ['stage1_cathedral', 'stage1_corridors'],
    },
    {
      id: 'stage1_cathedral',
      stage: 1,
      row: 0,
      location: 'cathedral',
      nodeType: 'combat',
      cleared: currentStage > 1 || (currentStage === 1 && currentLoc === 'cathedral'),
      available: currentStage === 1 || currentStage === 0,
      nextIds: ['stage2_corridors', 'stage2_port'],
    },
    {
      id: 'stage1_corridors',
      stage: 1,
      row: 1,
      location: 'corridors',
      nodeType: 'secret',
      cleared: currentStage > 1 || (currentStage === 1 && currentLoc === 'corridors'),
      available: currentStage === 1 || currentStage === 0,
      nextIds: ['stage2_port', 'stage2_altar'],
    },
    {
      id: 'stage2_corridors',
      stage: 2,
      row: 0,
      location: 'corridors',
      nodeType: 'curio',
      cleared: currentStage > 2,
      available: currentStage === 2,
      nextIds: ['stage3_port', 'stage3_crypt'],
    },
    {
      id: 'stage2_port',
      stage: 2,
      row: 1,
      location: 'port',
      nodeType: 'relic',
      cleared: currentStage > 2,
      available: currentStage === 2,
      nextIds: ['stage3_port', 'stage3_crypt'],
    },
    {
      id: 'stage2_altar',
      stage: 2,
      row: 2,
      location: 'cathedral',
      nodeType: 'altar',
      cleared: currentStage > 2,
      available: currentStage === 2,
      nextIds: ['stage3_crypt'],
    },
    {
      id: 'stage3_port',
      stage: 3,
      row: 0,
      location: 'port',
      nodeType: 'combat',
      cleared: currentStage > 3,
      available: currentStage === 3,
      nextIds: ['stage4_crypt', 'stage4_camp'],
    },
    {
      id: 'stage3_crypt',
      stage: 3,
      row: 1,
      location: 'crypt',
      nodeType: 'curio',
      cleared: currentStage > 3,
      available: currentStage === 3,
      nextIds: ['stage4_crypt', 'stage4_camp', 'stage4_altar'],
    },
    {
      id: 'stage4_crypt',
      stage: 4,
      row: 0,
      location: 'crypt',
      nodeType: 'combat',
      cleared: currentStage > 4,
      available: currentStage === 4,
      nextIds: ['stage5_city'],
    },
    {
      id: 'stage4_camp',
      stage: 4,
      row: 1,
      location: 'hub',
      nodeType: 'camp',
      cleared: currentStage > 4,
      available: currentStage === 4,
      nextIds: ['stage5_city'],
    },
    {
      id: 'stage4_altar',
      stage: 4,
      row: 2,
      location: 'cathedral',
      nodeType: 'altar',
      cleared: currentStage > 4,
      available: currentStage === 4,
      nextIds: ['stage5_city'],
    },
    {
      id: 'stage5_city',
      stage: 5,
      row: 0,
      location: 'city',
      nodeType: 'boss',
      cleared: currentStage > 5,
      available: currentStage >= 5,
      nextIds: ['stage0_hub'],
    },
  ];
  return nodes;
}

export function pickLocationEnemy(location: ArenaStyle, elapsed: number, roll: number): EnemyKind {
  if (elapsed < 16 && location !== 'city') {
    if (location === 'port') return roll < 0.45 ? 'squid' : roll < 0.8 ? 'cultist' : 'gargoyle';
    return roll < 0.48 ? 'cultist' : roll < 0.72 ? 'hound' : roll < 0.88 ? 'flagellant' : 'arachnid';
  }
  if (elapsed >= 24) {
    const chance = location === 'crypt' || location === 'corridors' ? 0.14 : 0.065;
    if (roll < chance) return 'centipede';
    roll = (roll - chance) / (1 - chance);
  }
  switch (location) {
    case 'port':
      if (roll < 0.2) return 'squid';
      if (roll < 0.36) return 'rlyeh';
      if (roll < 0.5) return 'cultist';
      if (roll < 0.62) return 'arachnid';
      if (roll < 0.72) return 'gargoyle';
      if (roll < 0.82) return 'wraith';
      if (roll < 0.9) return 'prophet';
      if (roll < 0.95) return 'brute';
      return 'mimic';
    case 'corridors':
      if (roll < 0.18) return 'cultist';
      if (roll < 0.32) return 'hound';
      if (roll < 0.46) return 'flagellant';
      if (roll < 0.58) return 'wraith';
      if (roll < 0.72) return 'ripper';
      if (roll < 0.84) return 'paladin';
      if (roll < 0.93) return 'prophet';
      return 'mimic';
    case 'crypt':
      if (roll < 0.16) return 'cultist';
      if (roll < 0.28) return 'flagellant';
      if (roll < 0.4) return 'arachnid';
      if (roll < 0.52) return 'gargoyle';
      if (roll < 0.64) return 'wraith';
      if (roll < 0.76) return 'paladin';
      if (roll < 0.86) return 'brute';
      if (roll < 0.94) return 'prophet';
      return 'mimic';
    case 'city':
      if (roll < 0.14) return 'rlyeh';
      if (roll < 0.28) return 'gargoyle';
      if (roll < 0.42) return 'flagellant';
      if (roll < 0.54) return 'paladin';
      if (roll < 0.66) return 'brute';
      if (roll < 0.78) return 'wraith';
      if (roll < 0.89) return 'prophet';
      if (roll < 0.95) return 'squid';
      return 'mimic';
    case 'hub':
    case 'cathedral':
    default:
      if (roll < 0.14) return 'cultist';
      if (roll < 0.26) return 'hound';
      if (roll < 0.38) return 'flagellant';
      if (roll < 0.49) return 'gargoyle';
      if (roll < 0.59) return 'arachnid';
      if (roll < 0.68) return 'wraith';
      if (roll < 0.76) return 'squid';
      if (roll < 0.83) return 'rlyeh';
      if (roll < 0.89) return 'prophet';
      if (roll < 0.94) return 'paladin';
      if (roll < 0.97) return 'brute';
      return 'mimic';
  }
}

export function pickAmuletChoices(owned: AmuletId[], count = 3, random = Math.random): AmuletId[] {
  const pool = ALL_AMULETS.filter((id) => !owned.includes(id));
  const picked: AmuletId[] = [];
  while (picked.length < count && pool.length > 0) {
    picked.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return picked;
}

export function pickRandomHorrorEvent(prev?: HorrorEventId, random = Math.random): HorrorEventId {
  const pool = prev ? ALL_HORROR_EVENTS.filter((id) => id !== prev) : ALL_HORROR_EVENTS;
  return pool[Math.floor(random() * pool.length)];
}

export function buildBlackHoleMesh(): { group: THREE.Group; core: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x050208 })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.08, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0x2e8f7b,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring.rotation.x = Math.PI * 0.42;
  const innerHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.05, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0x8d45bf,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  innerHalo.rotation.y = Math.PI * 0.35;
  group.add(core, ring, innerHalo);
  return { group, core, ring };
}
