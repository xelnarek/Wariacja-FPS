import {canReachLoot,SHARD_LIFETIME,SHARD_RANGE,WEAPON_PICKUP_RANGE,shardSeconds} from './tacticalLoot';
import {openingPack,partnerFor,completionReward,threatResponse} from './arenaEncounters';
import {stageObjective,objectiveProgress,dailyChallenge,defenseStatus,canReachPortal,portalDirection,frontalShield,roleApproach,isEliteObjective,SEAL_RADIUS} from './stageObjectives';
import {makeHostileCore,hostileCoreFor,type HostileCore} from './hostileCore';
import {SPECIAL_KILLS,recoverLegacySpecialKills,effectiveRunDamage,rangedLead,weakPointHitRadius,crowdControlScale,HOSTILE_SHOT} from './challengeBalance';
import {advanceMelee,inMeleeArc,meleeConcurrency,meleeProfile,nearSpawnCandidates} from './meleeAttack';
import { enemyDetailBudget,selectEnemyDetails,speciesDetailLimit,type EnemyDetailCandidate } from './enemyLodBudget';
import { NarratorPacing } from './narratorPacing';
import { narratorCaptionSeconds } from './narration';
import {loadRlyehAsset,attachRlyehAsset,animateRlyehAsset,updateRlyehDetails,rlyehDetailState} from './rlyehAsset';
import {attachArachnidAsset,loadArachnidAsset,loadArachnidHighTemplate,animateArachnidVisuals,arachnidHighBudget,type ArachnidVisualRig} from './arachnidAsset';
import {poseBoss} from './bossMotion';
import { Cinematic, filmBit, filmVoice, type Film } from './cinematic';
import { EMBER_LIMIT, EmberBatch, EmberParticle } from './emberBatch';
import { BellEcho, echoStage, forgetEcho, recordFootsteps, summonEcho } from './bellEcho';
import {animateEnemyVisuals} from './enemyAnimation';
import {attachHoundAsset,loadHoundAsset,loadHoundHighTemplate,warmHoundAsset,type HoundVisualRig} from './houndAsset';
import {houndHighBudget} from './houndBudget';
import {backgroundDue, TopScores} from './menuBudget';
import {renderBounds,governResolution,shadowMapSize,mobileGraphics,markerHeight} from './renderBudget';
import {loadBruteAsset,attachBruteAsset} from './bruteAsset';
import {loadRipperAsset,attachRipperAsset} from './ripperAsset';
import {loadCultistAsset,attachCultistAsset,type CultistVisualRig} from './cultistAsset';
import {WeaponImpactVisuals} from './weaponImpact';
import {makeSpellCore} from './weaponSculpt';
import { WEAPON_FEEDBACK } from './weaponFeedback';
import { canUpgrade, giftOffers, EXHAUSTED_GIFT_OBOLS } from './gifts';
import { TALENTS, SPECIALIZATIONS, type Specialization, talentMastery,creditNaturalTalent } from './heroTalents';
import { FlightVisuals } from './flight';
import { attachCentipedeAsset, followHead, hitsSpine, type Spine } from './centipede';
import { loadCentipedeAsset } from './centipedeAsset';
import { PortalGate } from './gate';
import { DROP_KILLS, DROP_SECONDS, equip, restoreSlots, type WeaponSlot } from './loadout';
import { releaseTree } from './sceneResources';
import { weaponStats, shotEffects, EVOLUTION, relicEvolution, secondaryRecipe } from './combat';
import { cardinalAttack, chooseThreat, isShooter, pactToll, pressure } from './director';
import { FireBuffer, movementAxes, resolveKey } from './input';
import { FrameTimes, SimulationClock } from './simulation';
import { _colHit, _segHit, getEnemyVerticalBounds, enemyHitCapsule, resolveCircleVsArenaCollider, segmentVsArenaCollider, segmentVsPointDistSq, segmentVsVerticalCapsuleDistSq } from './physics';
import * as THREE from 'three/webgpu';
import {
  ARENA_CONSTANTS,
  DEFAULT_ARMORY_CONFIG,
  DEFAULT_RUN_CONFIG,
  DEFAULT_SKILL_TREE,
  DIFFICULTY_MODS,
  ENEMY_INFO,
  FOCUS_META,
  FOCUS_ORDER,
  HERO_META,
  STYLE_RANK_MULT,
  STYLE_RANK_ORDER,
  WEAPON_CHROMAS,
  type AmuletId,
  type ArenaSize,
  type ArenaStyle,
  type ArmoryConfig,
  type CampLogEntry,
  type CampRitualId,
  type CampState,
  type CircleNode,
  type ControlMode,
  type CurioCorridorState,
  type CurioLogEntry,
  type CursedRelicId,
  type DamagePopup,
  type DeathsDoorCinematicState,
  type DebugTelemetry,
  type EnemyKind,
  type FocusMode,
  type GamePhase,
  type GameSettings,
  type GraphicsQuality,
  type HeroId,
  type HorrorEventId,
  type HudSnapshot,
  type MidRunSave,
  type MindState,
  type NarratorCaption,
  type PerkKind,
  type PostMortemSummary,
  type RadarBlip,
  type RelicKind,
  type RunConfig,
  type ShopState,
  type SkillTreeLevels,
  type StyleRank,
  type SupplyKind,
  type SupplyPack,
  type WeatherKind,
  type WeatherPhase,
} from './types';
import {
  DEATHS_DOOR_QUOTES,
  formatEffectSummary,
  getCampRitualDef,
  getCurioDef,
  pickWeighted,
  rollCampEnding, REST_OPTIONS, type CampRest,
  rollCampRituals,
  rollCurios,
  type ExpeditionEffect,
} from './expeditionData';
import {
  AMULET_MAP,
  computeActiveAmuletSynergies,
  computeActiveSynergies,
  SYNERGY_MAP,
  type SynergyId,
} from './synergies';
import { COPY } from './i18n';
import { ProceduralAudio } from './audio';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import { buildArenaEnvironment, type ArenaSceneRig } from './arenaBuilder';
import {
  buildEnemyModel,
  buildGauntletRig,
  buildHeroShowcaseModel,
  buildRelicModel,
  buildWeaponDropModel,
  type EnemyMeshBundle,
  type GauntletRig,
  type HeroShowcaseBundle,
} from './models';
import { clearMidRunSave, dailySeed, saveMidRunSave, SeededRandom } from './storage';
import {
  attachPostProcessing, type PostProcessingHandles,
  bloomStrengthFor,
  buildGothicEnvScene,
  createConfiguredRenderer,
  shouldForceWebGL,
  updateBloomStrength,
  updatePostProcessingParams,
} from './engineRenderer';
import {
  buildBlackHoleMesh,
  beginJourney,
  buildCircleMapNodes,
  pickAmuletChoices,
  pickLocationEnemy,
  pickRandomHorrorEvent,
  type BlackHoleEntity,
} from './engineHorror';
import {
  groundHeightAt,
  RARITY_COLORS,
  RARITY_HEX,
  rollWeaponDrop,
  type WeaponDropSpec,
} from './worldRules';

const ALL_RELICS: RelicKind[] = ['veil', 'haste', 'gravity', 'bloodfury', 'chrono', 'aegis'];
const ALL_CURSED: CursedRelicId[] = ['bloodChalice', 'madnessEye', 'boneSeal'];

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _tmpColorA = new THREE.Color();
const _tmpColorB = new THREE.Color();
const _tmpColorC = new THREE.Color();
const _tmpHsl = { h: 0, s: 0, l: 0 };
const _whiteHot = new THREE.Color(0xfff4d6);
const _flameHot = new THREE.Color(0xfff0b8);
const _emberDeep = new THREE.Color(0x7c140e);

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  bundle: EnemyMeshBundle;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  hitFlash: number;
  staggerTimer: number;
  staggerDirX: number;
  staggerDirZ: number;
  slowTimer: number;
  burnTimer: number;
  burnDps: number;
  bleedTimer: number;
  bleedDps: number;
  age: number;
  actionTimer: number;
  phaseCycle: number;
  enraged: boolean;
  chargeDir: THREE.Vector3;
  chargeState: number; // 0 idle/exposed, 1 windup, 2 charging
  chargeHit?: boolean; // one contact attempt per locked directional charge
  shielded: boolean;
  orbitAngle: number;
  bobSeed: number;
  markStacks: number;
  mimicRevealed?: boolean;
  eyeState?: boolean[];
  spine?: Spine;
}

interface ProjectileEntity {
  effects: ReturnType<typeof shotEffects>;
  group: THREE.Group;
  core: THREE.Mesh;
  halo: THREE.Sprite;
  pos: THREE.Vector3;
  prevPos: THREE.Vector3;
  trailAnchor: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  fromPlayer: boolean;
  guided: boolean;
  damage: number;
  critBonus: number;
  chillOnHit: boolean;
  radius: number;
  splashRadius: number;
  pierce: number;
  hitIds: Set<number>;
  color: number;
  spin: boolean;
  weaponKind?: FocusMode;
  knockback: number;
  chainArc?: boolean;
}

interface LightningArcEntity {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface SmokeEntity {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
}

interface GemEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  phase: number;
  value: number;
}

interface RelicEntity {
  kind: RelicKind;
  group: THREE.Group;
  pos: THREE.Vector3;
  age: number;
}

interface SparkEntity {
  particle: EmberParticle;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  baseScale: number;
  startColor: THREE.Color;
  endColor: THREE.Color;
  bounces: number;
}

interface FireWispEntity {
  particle: EmberParticle;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
  buoyancy: number;
  rotSpeed: number;
  startColor: THREE.Color;
  endColor: THREE.Color;
}

interface BloodMistEntity {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
  rotSpeed: number;
}

interface ImpactLightSlot {
  light: THREE.PointLight;
  intensity: number;
  maxIntensity: number;
  decay: number;
  baseRange: number;
  startColor: THREE.Color;
  endColor: THREE.Color;
  age: number;
  flickerSeed: number;
}

interface ShockwaveEntity {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface BloodDropEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface BloodDecalEntity {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  baseOpacity: number;
}

interface CritShockwaveEntity {
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  core: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface WeaponDropEntity {
  spec: WeaponDropSpec;
  group: THREE.Group;
  pos: THREE.Vector3;
  age: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onKill: (kind: EnemyKind) => void;
  onRunComplete: (summary: {
    runId: string;
    config: RunConfig;
    time: number;
    kills: number;
    wave: number;
    score: number;
    hero: RunConfig['hero'];
    reason: 'hp' | 'fall' | 'retire';
    madnessRank: number;
  }) => { isNewRecord: boolean; essenceEarned: number };
}

export class EmberEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGPURenderer;
  private releaseTargets?: () => void;
  private postProcessing: THREE.RenderPipeline | null = null;
  private bloomNode: PostProcessingHandles['bloomNode'] = null;
  private rgbShiftNode: PostProcessingHandles['rgbShiftNode'] = null;
  private filmIntensityNode: PostProcessingHandles['filmIntensityNode'] = null;
  private rendererReady = false;
  private rendererFailed = false;
  private environmentTarget: THREE.RenderTarget | null = null;
  private forceWebGL: boolean;
  private postPass: 'idle'|'active'|'direct'|'fallback' = 'idle';
  private backendLabel: DebugTelemetry['backend'] = 'WebGL2';
  private showDebug = false;
  private bloomStrength = 0.34;
  private bloomRadius = 0.4;
  private bloomThreshold = 0.82;
  private isTouchDevice: boolean;
  private readonly mobileGpu = mobileGraphics();
  private viewportHeight = 1;
  private readonly logicalSize = new THREE.Vector2();
  private readonly recentFrames = new FrameTimes();
  private touchLookId: number | null = null;
  private touchLookX = 0;
  private touchLookY = 0;
  private resizeObserver: ResizeObserver | null = null;
  private contextLost = false;
  private dynamicDpr = 1.5;
  private maxDynamicDpr = 1.5;
  private minDynamicDpr = .65;
  private lowFpsAccum = 0;
  private highFpsAccum = 0;
  private slashRibbonTimer = 0;
  private lastBobStepSign = 1;
  private gpBtnPrev: Record<number, boolean> = {};
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private handLight: THREE.PointLight;
  private bossLight: THREE.PointLight;
  private impactLights: ImpactLightSlot[] = [];
  private projLights: THREE.PointLight[] = [];
  private projScoreBuf = new TopScores(3);
  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;
  private flashlightOn = true;
  private tex: ProceduralTextures;
  private arena: ArenaSceneRig;
  private gauntlet: GauntletRig;
  private audio = new ProceduralAudio();
  private isSoftwareGl: boolean;
  private showcaseBoss: EnemyMeshBundle;
  private showcaseHero: HeroShowcaseBundle;
  private showcaseHeroId: HeroId = 'hunter';
  private showcaseShaft: THREE.Mesh;

  // Ambient & weather particle fields
  private emberPoints: THREE.Points;
  private weatherPoints: THREE.Points;
  private weatherMat: THREE.PointsMaterial;

  // Shared geometries
  private spellCores = new Map<FocusMode, THREE.BufferGeometry>();
  private hostileCores = new Map<HostileCore,THREE.BufferGeometry>();
  private projGeo: THREE.OctahedronGeometry;
  private spireGeo: THREE.ConeGeometry;
  private orbGeo: THREE.IcosahedronGeometry;
  private crownGeo: THREE.TorusGeometry;
  private lanceGeo: THREE.ConeGeometry;
  private crescentGeo: THREE.TorusGeometry;
  private bellWaveGeo: THREE.TorusGeometry;
  private boltGeo: THREE.ConeGeometry;
  private gemGeo: THREE.OctahedronGeometry;
  private waveGeo: THREE.PlaneGeometry;
  private flight: FlightVisuals;
  private weaponImpacts: WeaponImpactVisuals;
  private bloodDropGeo: THREE.SphereGeometry;
  private splatterDecalGeo: THREE.PlaneGeometry;
  private critRingGeo: THREE.PlaneGeometry;
  private critCoreGeo: THREE.PlaneGeometry;
  private sparkBatch: EmberBatch;
  private wispBatch: EmberBatch;

  // Game config & state
  titleCovered = true;
  private phase: GamePhase = 'title';
  private film: Cinematic | null = null;
  private seenFilms = 0;
  private pendingIntro: 'veilboss' | 'oracleboss' | null = null;
  private counterFlash = 0;
  private runConfig: RunConfig = { ...DEFAULT_RUN_CONFIG };
  private armory: ArmoryConfig = { ...DEFAULT_ARMORY_CONFIG, mods: { ...DEFAULT_ARMORY_CONFIG.mods } };
  private skillTree: SkillTreeLevels = { ...DEFAULT_SKILL_TREE };
  private arenaRadius: number = ARENA_CONSTANTS.radius;
  private settings: GameSettings;
  private paletteId = 0;
  private bestTime = 0;
  private isNewRecord = false;
  private lastEssenceEarned = 0;
  private deathReason: 'hp' | 'fall' | 'retire' = 'hp';
  private rng = new SeededRandom(Date.now());
  private gate: PortalGate;
  private bellEcho: BellEcho;
  private echoMemory = forgetEcho();
  private currentSeed = 0;
  private runId = '';
  private checkpointAt = 0;
  private random = () => this.rng.next();
  private fireBuffer = new FireBuffer();
  private clock = new SimulationClock();
  private frames = new FrameTimes();
  private lastCamera = new THREE.Vector3();
  private currentCamera = new THREE.Vector3();
  private cameraPrimed = false;
  private weaponPrimed=false;
  private previousWeaponPos=new THREE.Vector3();
  private currentWeaponPos=new THREE.Vector3();
  private previousWeaponRot=new THREE.Quaternion();
  private currentWeaponRot=new THREE.Quaternion();
  private lookLagX=0;
  private lookLagY=0;

  private resetClock() {
    this.frames.reset();
    this.recentFrames.reset();
    this.fpsSamples=this.fpsTimer=this.lowFpsAccum=this.highFpsAccum=0;
    this.clock.reset();
    this.cameraPrimed = false;
    this.weaponPrimed=false;this.lookLagX=this.lookLagY=0;
    this.lastTime = performance.now();
  }

  private simulate = (dt: number) => {
    if (this.phase !== 'playing') return;
    this.lastCamera.copy(this.camera.position);
    this.previousWeaponPos.copy(this.gauntlet.root.position);
    this.previousWeaponRot.copy(this.gauntlet.root.quaternion);
    this.updateGameplay(dt);
    if(!this.weaponPrimed){this.previousWeaponPos.copy(this.gauntlet.root.position);this.previousWeaponRot.copy(this.gauntlet.root.quaternion);}
    this.weaponPrimed=true;
    if (this.phase !== 'playing' || this.elapsed >= this.checkpointAt) {
      this.saveMidRun();
      this.checkpointAt = this.elapsed + 10;
    }
    if (!this.cameraPrimed) this.lastCamera.copy(this.camera.position);
    this.cameraPrimed = true;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.pauseGame();
      if (this.phase !== 'paused') this.saveMidRun();
    }
    this.resetClock();
  };

  // Player state
  private playerPos = new THREE.Vector3(0, 0, 10);
  private playerVel = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDir = new THREE.Vector3();
  private invulnTimer = 0;
  private shake = 0;
  private shakeCrit = 0;
  private shakeSign = 1;
  private critFovKick = 0;
  private hitStopTimer = 0;
  private bobPhase = 0;
  private drawTime = 0;
  private recoil = 0;
  private recoilPitch = 0;
  private recoilRoll = 0;
  private muzzleFlash = 0;

  // Combat / progression state
  private elapsed = 0;
  private wave = 1;
  private kills = 0;
  private score = 0;
  private obols = 0;
  private weaponForgeLevel = 0; // 0..3
  private cursedRelics = 0;
  private transmutedCount = 0;
  private bonusDmgMult = 1.0;
  private bonusCritBonus = 1.0;
  private altarTokens = 0;
  private shopState: ShopState | null = null;
  private pendingShopTimer = 0;
  private trainingMode = false;
  private trainingRespawnTimer = 0;
  private activeSynergies: SynergyId[] = [];
  private synergyIcd: Partial<Record<SynergyId, number>> = {};
  private menuParallaxX = 0;
  private menuParallaxY = 0;
  private menuCamPos = new THREE.Vector3(0, 7.6, 18.7);
  private menuCamLook = new THREE.Vector3(0, 3.8, 0);
  private emberPool: EmberParticle[] = [];
  private bloodMistPool: THREE.Sprite[] = [];
  private bloodDropPool: THREE.Mesh[] = [];
  private bloodDecalPool: THREE.Mesh[] = [];
  private shockwavePool: THREE.Mesh[] = [];
  private critWavePool: Array<{
    group: THREE.Group;
    outerRing: THREE.Mesh;
    innerRing: THREE.Mesh;
    core: THREE.Mesh;
  }> = [];
  private projPool: Array<{ group: THREE.Group; core: THREE.Mesh; halo: THREE.Sprite }> = [];
  private smokePool: THREE.Sprite[] = [];
  private muzzleSpin = 0;
  private impactLightIntensity = 0;
  private dmgWindowEvents: Array<{ t: number; dmg: number }> = [];
  private peakDps = 0;
  private maxCombo = 0;
  private totalDamageDealt = 0;
  private critsLanded = 0;
  private executesPerformed = 0;
  private altCasts = 0;
  private synergyProcs = 0;
  private obolsEarned = 0;
  private bestStyleIdx = 0;
  private lastHitSource: string | null = null;
  private postMortem: PostMortemSummary | null = null;
  private combo = 0;
  private comboTimer = 0;
  private hp = 100;
  private maxHp = 100;
  private ward = 0;
  private sanity = 100;
  private mindState: MindState = 'neutral';
  private inLight = false;
  private styleScore = 0; // 0..600 across 6 ranks (100 per rank)
  private lastStyleTag = '';
  private styleDecayDelay = 0;
  private execTargetId: number | null = null;
  private execRing: THREE.Mesh;
  private veilActive = false;
  private specialization: Specialization | null = null;
  private talentActivations=0;
  private talentUntil = 0;
  private talentReadyAt = 0;

  private activateTalent(hero: RunConfig['hero'], relic = false) {
    if (hero !== this.runConfig.hero || (!relic && this.talentReadyAt > this.elapsed)) return;
    this.talentActivations=creditNaturalTalent(this.talentActivations,!relic);
    this.talentUntil = this.elapsed + talentMastery(hero,this.talentActivations).duration + (this.specialization === 'vigil' ? 2 : 0);
    this.talentReadyAt = this.talentUntil + (this.specialization === 'zeal' ? 1 : 3);
    this.spawnShockwave(this.playerPos, Number.parseInt(HERO_META[hero].accentHex.slice(1),16), 3.4, 0.32);
  }

  private hasteRemaining = 0;
  private gravityRemaining = 0;
  private bloodfuryRemaining = 0;
  private chronoRemaining = 0;
  private level = 1;
  private gems = 0;
  private charges = 0;
  private focusMode: FocusMode = 'daggers';
  private fireCooldown = 0;
  private mode2Cooldown = 0;
  private homingCooldown = 0;
  private quietTimer = 0;
  private shotParity = 0;
  private ammoMap: Record<FocusMode, number> = {
    daggers: FOCUS_META.daggers.magSize,
    lance: FOCUS_META.lance.magSize,
    scythe: FOCUS_META.scythe.magSize,
    emberstar: FOCUS_META.emberstar.magSize,
    stormorb: FOCUS_META.stormorb.magSize,
    halberd: FOCUS_META.halberd.magSize,
    mercurypistol: FOCUS_META.mercurypistol.magSize,
    plaguebell: FOCUS_META.plaguebell.magSize,
  };
  private reloadingTimer = 0;
  private reloadTotal = 1.05;
  private perfectDodgeTimer = 0;
  private flameLightTimer = 0;
  private amulets: AmuletId[] = [];
  private amuletChoices: AmuletId[] = [];
  private circleStage = 0;
  private journey = beginJourney('cathedral');
  private circleNodes: CircleNode[] = buildCircleMapNodes(this.journey.path);
  private portalActive = false;
  private nearPortal = false;
  private secretFound = false;
  private nearSecret = false;
  private secretWallHp = 3;
  private locationIntroBanner: HudSnapshot['locationIntroBanner'] = null;
  private activeEvent: { id: HorrorEventId; remaining: number } | null = null;
  private nextEventAt = 38;
  private ashRiftTimer = 0;
  private blackHoles: BlackHoleEntity[] = [];
  private perks: Partial<Record<PerkKind, number>> = {};
  private giftChoices: PerkKind[] = [];
  private giftReason: 'tier' | 'wave' = 'wave';

  // Randomized world weapon drops, rare Cataclysm shard drops, & Narrator queue
  private weaponDrops: WeaponDropEntity[] = [];
  private weaponDropTimer = DROP_SECONDS;
  private dropKills = 0;
  private eliteDrop = false;
  private slots: WeaponSlot[] = [];
  private get activeWeaponDrop() {
    return this.slots.find(s => s.weapon === this.focusMode)?.spec ?? null;
  }
  private nearWeaponDrop: WeaponDropEntity | null = null;
  private killstreakCount = 0;
  private readonly killstreakTarget = SPECIAL_KILLS;
  private pendingSpecial: FocusMode | null = null;
  private echoWeapon: FocusMode | null = null;
  private echoDelay = 0;
  private executionWindow = 0;
  private cataclysmDrops: Array<{ group: THREE.Group; pos: THREE.Vector3; age: number }> = [];
  private cataclysmDropCooldown = 0;
  private narratorCaption: NarratorCaption | null = null;
  private narratorTimer = 0;
  private narratorCooldown = 0;
  private readonly narratorPacing = new NarratorPacing();
  private nextNarratorId = 1;

  // Darkest Dungeon expedition systems: Death's Door, Curio Corridor & Campfire Respite
  private deathsDoor = false;
  private deathsDoorHits = 0;
  private deathsDoorEntries = 0;
  private deathblowResistBonus = 0;
  private deathsDoorCinematic: DeathsDoorCinematicState | null = null;
  private supplies: SupplyPack = { holyWater: 1, salt: 1, key: 1, bandage: 1 };
  private curioState: CurioCorridorState | null = null;
  private campState: CampState | null = null;
  private campCritBonus = 0;
  private campReloadMult = 1.0;
  private campSanityResist = 0;
  private campAmbushPending = false;
  private lastExpeditionWave = 0;

  // Spawning / pacing
  private nextEnemyId = 1;
  private spawnTimer = 1.0;
  private nextVolley = 0;
  private stageKills = 0;
  private stageGuardians=0;
  private stageSeconds=0;
  private stageHold=0;
  private stagePrecision=0;
  private stageElite=0;
  private sealCenter={x:0,z:0};
  private defenseRing:THREE.Mesh|null=null;
  private defenseProgress:THREE.Mesh|null=null;

  private getPressure() {
    let nearby = 0;
    let boss = false;
    for (const enemy of this.enemies) {
      if (enemy.pos.distanceToSquared(this.playerPos) < 49) nearby++;
      if (ENEMY_INFO[enemy.kind].isBoss) boss = true;
    }
    return pressure(this.wave, this.runConfig.mode, this.hp / this.maxHp, nearby, boss, this.elapsed);
  }
  private relicTimer: number = ARENA_CONSTANTS.relicInterval;
  private nextVeilBossAt = 64;
  private nextOracleBossAt = 102;
  private bossesSpawned = 0;
  private bellPulse = 0;

  // Weather
  private weatherKind: WeatherKind = 'none';
  private weatherPhase: WeatherPhase = 'clear';
  private weatherDeadline = 0;
  private nextWeatherAt = 42;
  private weatherPrev: WeatherKind = 'none';

  // Entities
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private gemsList: GemEntity[] = [];
  private relics: RelicEntity[] = [];
  private sparks: SparkEntity[] = [];
  private fireWisps: FireWispEntity[] = [];
  private bloodMists: BloodMistEntity[] = [];
  private shockwaves: ShockwaveEntity[] = [];
  private bloodDrops: BloodDropEntity[] = [];
  private bloodDecals: BloodDecalEntity[] = [];
  private critWaves: CritShockwaveEntity[] = [];
  private lightningArcs: LightningArcEntity[] = [];
  private smokes: SmokeEntity[] = [];

  // Visual feedback & popups
  private damageFlash = 0;
  private hitFlash = 0;
  private critFlash = 0;
  private headshotFlash = 0;
  private pickupFlash = 0;
  private banner: HudSnapshot['banner'] = null;
  private bannerTimer = 0;
  private popups: Array<DamagePopup & { worldPos: THREE.Vector3; maxLife: number }> = [];
  private nextPopupId = 1;

  // Input
  private keys = new Set<string>();
  private mouseDown = false;
  private pointerLocked = false;
  private dragLooking = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchMove = { x: 0, y: 0 };
  private touchFiring = false;

  // Loop
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private menuCovered = false;
  private cultistRigs=new WeakMap<THREE.Group,CultistVisualRig>();
  private cultistPending=new WeakSet<THREE.Group>();
  private cultistWanted=new Set<number>();
  private cultistRetryAt=0;
  private houndRigs=new WeakMap<THREE.Group,HoundVisualRig>();
  private houndHighTemplate:THREE.Group|null=null;
  private houndHighPending=false;
  private houndHighRetryAt=0;
  private enemyLODAccum=0;
  private incompatibleHigh=new WeakSet<THREE.Group>();
  private arachnidRigs=new WeakMap<THREE.Group,ArachnidVisualRig>();
  private arachnidHighTemplate:THREE.Group|null=null;
  private arachnidHighPending=false;
  private arachnidHighRetryAt=0;

  private lastTickPhase: GamePhase | null = null;
  private lastTickCovered = false;
  private hudAccum = 0;
  private clockTime = 0;
  private fpsSamples = 0;
  private fpsTimer = 0;
  private currentFps = 60;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    initialRunConfig: RunConfig,
    initialArmory: ArmoryConfig,
    initialSkillTree: SkillTreeLevels,
    initialPalette: number,
    bestTime: number,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.settings = { ...initialSettings };
    this.runConfig = { ...initialRunConfig };
    this.armory = { ...initialArmory, mods: { ...initialArmory.mods } };
    this.skillTree = { ...initialSkillTree };
    this.paletteId = initialPalette;
    this.bestTime = bestTime;
    this.arenaRadius = initialRunConfig.arenaSize === 'wide' ? ARENA_CONSTANTS.wideRadius : ARENA_CONSTANTS.radius;

    this.audio.narrator.setVolume(this.settings.voiceVolume);
    this.audio.setVolumes(this.settings.volume, this.settings.sfxVolume, this.settings.muted, this.settings.masterVolume);

    this.forceWebGL = shouldForceWebGL();
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      Boolean(
        window.matchMedia?.('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          navigator.maxTouchPoints > 0
      );

    // Software WebGL guard (only scales cost & loop pacing)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = createConfiguredRenderer(
      w,
      h,
      this.settings.quality,
      this.isSoftwareGl,
      this.forceWebGL, this.mobileGpu, this.settings.renderScale
    );
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.bellEcho = new BellEcho(this.scene);

    this.camera = new THREE.PerspectiveCamera(this.settings.fov, w / h, 0.12, 280);
    this.scene.add(this.camera);

    // Lovecraftian 3-point dark cathedral lighting (readable silhouettes & stone detail)
    this.hemiLight = new THREE.HemisphereLight(0x755c96, 0x2c2038, 2.45);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xebd4b8, 3.2);
    this.keyLight.position.set(16, 30, 12);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      const sMap=shadowMapSize(this.settings.quality,this.mobileGpu,this.isSoftwareGl);
      this.keyLight.shadow.mapSize.set(sMap, sMap);
      this.keyLight.shadow.radius = Math.max(1, sMap / 1536);
      const d = 32;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 85;
      this.keyLight.shadow.bias = -0.00045;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x4bc2aa, 1.55);
    this.rimLight.position.set(-20, 15, -22);
    this.scene.add(this.rimLight);

    this.handLight = new THREE.PointLight(0xd47a28, 0, 14, 1.6);
    this.handLight.position.set(0.32, -0.1, -0.85);
    this.camera.add(this.handLight);

    this.flashlight = new THREE.SpotLight(0xffe8c7, 0, 52, Math.PI * 0.34, 0.78, 1.12);
    this.flashlight.position.set(0.24, -0.3, -0.28);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, -0.06, -14);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    this.bossLight = new THREE.PointLight(0x2e8f7b, 0, 26, 1.8);
    this.bossLight.position.set(0, 5, 0);
    this.scene.add(this.bossLight);

    this.configureEffectLights();

    // Shared geometries
    for(const mode of FOCUS_ORDER) this.spellCores.set(mode,makeSpellCore(WEAPON_FEEDBACK[mode].mark));
    for(const kind of ['eye','venom','cinder'] as const)this.hostileCores.set(kind,makeHostileCore(kind));
    this.projGeo = new THREE.OctahedronGeometry(0.24, 0);
    this.spireGeo = new THREE.ConeGeometry(0.16, 0.84, 6);
    this.spireGeo.rotateX(Math.PI / 2);
    this.orbGeo = new THREE.IcosahedronGeometry(0.26, 1);
    this.crownGeo = new THREE.TorusGeometry(0.26, 0.075, 6, 16);
    this.lanceGeo = new THREE.ConeGeometry(0.15, 1.38, 6);
    this.lanceGeo.rotateX(Math.PI / 2);
    this.crescentGeo = new THREE.TorusGeometry(0.56, 0.085, 6, 16, Math.PI * 0.92);
    this.crescentGeo.rotateX(Math.PI / 2);
    this.crescentGeo.rotateY(-Math.PI * 0.46);
    this.bellWaveGeo = new THREE.TorusGeometry(0.46, 0.085, 6, 18);
    this.boltGeo = new THREE.ConeGeometry(0.13, 1.45, 6);
    this.boltGeo.rotateX(Math.PI / 2);
    this.gemGeo = new THREE.OctahedronGeometry(0.32, 0);
    this.waveGeo = new THREE.PlaneGeometry(2.0, 2.0);
    this.waveGeo.rotateX(-Math.PI / 2);
    this.flight = new FlightVisuals(this.scene);
    this.weaponImpacts=new WeaponImpactVisuals(this.scene);
    this.bloodDropGeo = new THREE.SphereGeometry(0.085, 6, 5);
    this.splatterDecalGeo = new THREE.PlaneGeometry(1, 1);
    this.splatterDecalGeo.rotateX(-Math.PI / 2);
    this.critRingGeo = new THREE.PlaneGeometry(2.0, 2.0);
    this.critCoreGeo = new THREE.PlaneGeometry(1.5, 1.5);

    // Crossed two-plane streak geometry for 3D velocity-aligned gushing sparks (visible from any angle)
    const sg = new THREE.BufferGeometry();
    const hw = 0.22;
    const hh = 0.5;
    sg.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          -hw, -hh, 0,  hw, -hh, 0,  hw, hh, 0,  -hw, hh, 0,
           0, -hh, -hw,  0, -hh, hw,  0, hh, hw,   0, hh, -hw,
        ],
        3
      )
    );
    sg.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        [
          0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1,
          1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0,
        ],
        3
      )
    );
    sg.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        [
          0, 0,  1, 0,  1, 1,  0, 1,
          0, 0,  1, 0,  1, 1,  0, 1,
        ],
        2
      )
    );
    sg.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    this.tex = createProceduralTextures(!this.mobileGpu && !this.isSoftwareGl);
    this.sparkBatch = new EmberBatch(this.scene, this.tex.sparkHot, sg);
    this.wispBatch = new EmberBatch(this.scene, this.tex.flameWisp);
    this.arena = buildArenaEnvironment(this.tex, this.settings.arenaStyle, this.runConfig.arenaSize);
    this.scene.add(this.arena.group);
    this.gate = new PortalGate(this.arena.portalGroup, this.tex, this.settings.quality === 'low');
    this.arena.applyTheme(this.settings.arenaStyle, this.scene, this.keyLight, this.hemiLight, this.rimLight);

    // Title showcase Avatar of the Sunken Eye & Hero Duel Diorama
    this.showcaseBoss = buildEnemyModel('oracleboss', this.tex);
    this.showcaseBoss.group.position.set(0, 5.4, -3.4);
    this.showcaseBoss.shadow.position.set(0, groundHeightAt(0, -3.4, this.arenaRadius, this.settings.arenaStyle) + 0.04, -3.4);
    this.scene.add(this.showcaseBoss.group, this.showcaseBoss.shadow);

    this.showcaseHeroId = initialRunConfig.hero;
    this.showcaseHero = buildHeroShowcaseModel(this.showcaseHeroId, this.tex);
    this.showcaseHero.group.position.set(0, groundHeightAt(0, 4.6, this.arenaRadius, this.settings.arenaStyle), 4.6);
    this.showcaseHero.group.rotation.y = Math.PI;
    this.scene.add(this.showcaseHero.group);

    this.showcaseShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 3.8, 22, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: this.showcaseHero.accentHex,
        transparent: true,
        opacity: 0.065,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.showcaseShaft.position.set(0, 11, 4.6);
    this.scene.add(this.showcaseShaft);

    // First-person horror weapon rig positioned safely outside camera near-plane
    this.gauntlet = buildGauntletRig(
      this.armory.skin,
      this.focusMode,
      this.armory.chroma,
      this.tex.muzzleStar,
      this.tex
    );
    this.gauntlet.slashRibbonMat.map = this.tex.slashRibbon;
    this.gauntlet.slashRibbonMat.needsUpdate = true;
    this.gauntlet.root.position.set(0.34, -0.32, -0.48);
    this.gauntlet.root.scale.setScalar(0.86);
    this.gauntlet.root.visible = false;
    this.camera.add(this.gauntlet.root);

    // Ambient embers (theme-tinted, dense across expanded arenas)
    const emberCount = 340;
    const emberPos = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 2 + Math.random() * 62;
      emberPos[i * 3] = Math.cos(a) * r;
      emberPos[i * 3 + 1] = Math.random() * 24;
      emberPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const eGeo = new THREE.BufferGeometry();
    const emberUv = new Float32Array(emberPos.length / 3 * 2).fill(0.5);
    eGeo.setAttribute('uv', new THREE.BufferAttribute(emberUv, 2));
    eGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    const eMat = new THREE.PointsMaterial({
      map: this.tex.emberSprite,
      color: this.ambientEmberHex(this.settings.arenaStyle),
      size: 0.62,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.emberPoints = new THREE.Points(eGeo, eMat);
    this.emberPoints.frustumCulled = false;
    this.scene.add(this.emberPoints);

    // Weather particle field
    const wCount = 260;
    const weatherPos = new Float32Array(wCount * 3);
    for (let i = 0; i < wCount; i++) {
      weatherPos[i * 3] = (Math.random() - 0.5) * 64;
      weatherPos[i * 3 + 1] = Math.random() * 28;
      weatherPos[i * 3 + 2] = (Math.random() - 0.5) * 64;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(wCount * 2).fill(0.5), 2));
    wGeo.setAttribute('position', new THREE.BufferAttribute(weatherPos, 3));
    this.weatherMat = new THREE.PointsMaterial({
      color: 0xd0d0d8,
      size: 0.26,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(wGeo, this.weatherMat);
    this.weatherPoints.visible = false;
    this.weatherPoints.frustumCulled = false;
    this.scene.add(this.weatherPoints);

    // Diegetic golden execution target ring (shown on closest wounded/executable enemy)
    this.execRing = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.24, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    this.execRing.visible = false;
    this.scene.add(this.execRing);

    this.bindEvents();
    this.lastTime = performance.now();
    this.emitHud();
    void this.initRendererAsync();
    this.scheduleNextFrame();
  }

  private async initRendererAsync(): Promise<void> {
    let initialized = false;
    try {
      await this.renderer.init();
      initialized = true;
    } catch {
      if (!this.forceWebGL && !this.disposed) {
        const oldEl = this.renderer.domElement;
        this.unbindDomEvents(oldEl);
        if (oldEl.parentNode) oldEl.parentNode.removeChild(oldEl);
        try {
          this.renderer.dispose();
        } catch {
          // renderer failed mid-init
        }

        const w = this.container.clientWidth || window.innerWidth;
        const h = Math.max(1, this.container.clientHeight || window.innerHeight);
        this.forceWebGL = true;
        this.renderer = createConfiguredRenderer(w, h, this.settings.quality, this.isSoftwareGl, true, this.mobileGpu, this.settings.renderScale);
        this.container.appendChild(this.renderer.domElement);
        this.bindDomEvents(this.renderer.domElement);
        try {
          await this.renderer.init();
          initialized = true;
        } catch {
          initialized = false;
        }
      }
    }
    if (this.disposed) {
      if (initialized) {
        try {
          this.renderer.dispose();
        } catch {
          // ignore on aborted StrictMode mount
        }
      }
      return;
    }
    if (!initialized) {
      this.rendererFailed = true;
      this.emitHud();
      return;
    }
    const activeRenderer = this.renderer;
    activeRenderer.onDeviceLost = () => {
      if (!this.disposed && this.renderer === activeRenderer) this.recoverDevice();
    };
    this.applyQualityPixelRatio(this.settings.quality);
    const limit = Math.max(1, Math.min(16, this.renderer.getMaxAnisotropy() || 1));
    for (const [name, texture] of Object.entries(this.tex)) {
      if (!(texture instanceof THREE.Texture)) continue;
      if (texture.wrapS === THREE.RepeatWrapping || name === 'runeDisc' || name === 'bloodSplatter') {
        texture.anisotropy = texture.wrapS === THREE.RepeatWrapping ? limit : Math.min(limit, 8);
        texture.needsUpdate = true;
      }
    }
    for(const surface of Object.values(this.tex.armory))for(const t of Object.values(surface)){
      t.anisotropy=limit;t.needsUpdate=true;
    }
    // The game owns scheduling (including throttled menus and GPU fence waits).
    // Advance the node graph once per presented frame, never per simulation step.
    this.renderer.frameAutoUpdate = false;
    this.renderer.info.autoReset = true;
    this.contextLost = false;

    const backend = (this.renderer as unknown as { backend?: { isWebGPUBackend?: boolean } }).backend;
    this.backendLabel = backend?.isWebGPUBackend === true ? 'WebGPU' : 'WebGL2';

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = buildGothicEnvScene();
      const rt = pmrem.fromScene(envScene, 0.04);
      this.environmentTarget = rt;
      this.scene.environment = rt.texture;
      envScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      pmrem.dispose();
    } catch {
      // Safe fallback when PMREM isn't available
    }

    const pp = attachPostProcessing(
      this.renderer,
      this.scene,
      this.camera,
      this.settings.quality,
      this.isSoftwareGl, this.mobileGpu
    );
    this.releaseTargets = pp.releaseTargets;
    this.postProcessing = pp.postProcessing;
    this.bloomNode = pp.bloomNode;
    this.rgbShiftNode = pp.rgbShiftNode;
    this.filmIntensityNode = pp.filmIntensityNode;
    this.bloomStrength = pp.strength;
    this.bloomRadius = pp.radius;
    this.bloomThreshold = pp.threshold;
    this.rendererReady = true;
    window.setTimeout(()=>{if(!this.disposed)void warmHoundAsset().catch(()=>{});},750);
    this.emitHud();
  }

  private ambientEmberHex(style: ArenaStyle): number {
    if (style === 'port') return 0x2e8f7b;
    if (style === 'crypt') return 0xd47a28;
    if (style === 'city') return 0x5c2e82;
    if (style === 'corridors') return 0x8a0f18;
    return 0xd47a28;
  }

  // Resize both light pools on preset changes only, never during a volley.
  private configureEffectLights(): void {
    const count = this.isSoftwareGl || this.mobileGpu || this.settings.quality === 'low'
      ? 1 : this.settings.quality === 'medium' ? 2 : 3;
    while (this.projLights.length > count) this.projLights.pop()!.removeFromParent();
    while (this.impactLights.length > count) this.impactLights.pop()!.light.removeFromParent();
    for (let i = this.impactLights.length; i < count; i++) {
      const light = new THREE.PointLight(0xd47a28, 0, 24, 1.65);
      light.position.set(0, 2, 0);
      this.scene.add(light);
      this.impactLights.push({
        light,
        intensity: 0,
        maxIntensity: 1,
        decay: 22,
        baseRange: 24,
        startColor: new THREE.Color(0xd47a28),
        endColor: new THREE.Color(0x9a1c14),
        age: 0,
        flickerSeed: i * 1.97,
      });
    }
    for (let i = this.projLights.length; i < count; i++) {
      const light = new THREE.PointLight(0xff8c3a, 0, 14, 1.7);
      this.scene.add(light);
      this.projLights.push(light);
    }
  }

  private pulseImpactLight(
    pos: THREE.Vector3,
    color: number,
    intensity: number,
    range = 24,
    decayRate = 20
  ): void {
    // Pick an idle slot, or steal the weakest currently fading light
    let slot = this.impactLights[0];
    if (!slot) return;
    for (let i = 1; i < this.impactLights.length; i++) {
      const cand = this.impactLights[i];
      if (cand.intensity < slot.intensity) {
        slot = cand;
      }
    }
    slot.light.position.set(pos.x, Math.max(0.85, pos.y + 0.55), pos.z);
    slot.startColor.setHex(color);
    // Warm-to-crimson temperature shift on fire/explosion lights (zero GC)
    slot.startColor.getHSL(_tmpHsl);
    if (_tmpHsl.h < 0.16 || _tmpHsl.h > 0.92) {
      slot.endColor.setHex(0x8c120e);
    } else {
      slot.endColor.copy(slot.startColor).multiplyScalar(0.35);
    }
    slot.light.color.copy(slot.startColor);
    slot.baseRange = range;
    slot.light.distance = range;
    slot.intensity = Math.max(slot.intensity * 0.65, intensity);
    slot.maxIntensity = Math.max(slot.intensity, 0.1);
    slot.decay = decayRate;
    slot.age = 0;
    slot.light.intensity = slot.intensity;
    this.impactLightIntensity = Math.max(this.impactLightIntensity, slot.intensity);
  }

  private fxBudgetMult(): number {
    if (this.isSoftwareGl) return .45;
    const preset = {low:.45, medium:.7, high:.9, ultra:1}[this.settings.quality];
    const base = this.mobileGpu ? Math.min(.7, preset) : preset;
    return this.settings.autoDpr ? base * Math.max(.65, this.dynamicDpr / this.maxDynamicDpr) : base;
  }

  private applyQualityPixelRatio(q: GraphicsQuality, preserve = false): void {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const bounds = renderBounds(q, this.mobileGpu, this.isSoftwareGl, w, h,
      window.devicePixelRatio || 1, this.settings.renderScale);
    const old = this.renderer.getSize(this.logicalSize);
    if (preserve && w === old.x && h === old.y && bounds.max === this.maxDynamicDpr && bounds.min === this.minDynamicDpr) return;
    this.viewportHeight = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // Preserve the pixel load across rotation if the governor has already scaled down.
    const loaded = preserve && this.dynamicDpr < this.maxDynamicDpr - .005;
    const retained = this.dynamicDpr * Math.sqrt(old.x * old.y / (w * h));
    this.dynamicDpr = this.settings.autoDpr && loaded
      ? Math.max(bounds.min, Math.min(bounds.max, retained)) : bounds.max;
    this.maxDynamicDpr = bounds.max;
    this.minDynamicDpr = bounds.min;
    this.fpsSamples = this.fpsTimer = this.lowFpsAccum = this.highFpsAccum = 0;
    this.recentFrames.reset();
    if (w !== old.x || h !== old.y || this.dynamicDpr !== this.renderer.getPixelRatio()) {
      this.renderer.setDrawingBufferSize(w, h, this.dynamicDpr);
    }
  }

  private get effectiveTouch(): boolean {
    if (this.settings.controlMode === 'touch') return true;
    if (this.settings.controlMode === 'pc') return false;
    return this.isTouchDevice;
  }

  private isWeaponEvolved(): boolean {
    if (this.level >= 2 && this.amulets.includes(EVOLUTION[this.focusMode])) return true;
    if (this.level < 3) return false;
    return (this.perks.focus ?? 0) >= 1 && (this.perks.quickfire ?? 0) >= 1;
  }

  private scheduleNextFrame(waitForDraw = true): void {
    if (this.disposed) return;
    if (waitForDraw && this.isSoftwareGl && this.rendererReady) {
      if (this.backendLabel === 'WebGPU') {
        // Three r188 removed waitForGPU(). Fence the actual WebGPU queue
        // instead, otherwise software adapters accumulate unbounded work.
        const renderer=this.renderer;
        const queue=(renderer as unknown as {backend?:{device?:{queue?:{onSubmittedWorkDone:()=>Promise<void>}}}}).backend?.device?.queue;
        const failed=()=>{
          if(this.disposed)return;
          if(this.renderer===renderer)this.recoverDevice();
          this.scheduleNextFrame(false);
        };
        if(!queue||typeof queue.onSubmittedWorkDone!=='function'){failed();return;}
        void queue.onSubmittedWorkDone().then(
          () => { if (!this.disposed) this.frameId = requestAnimationFrame(() => this.tick()); },
          failed
        );
      } else {
        this.afterDraw(() => this.tick());
      }
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    try {
      const rawCtx = (this.renderer as unknown as { getContext?: () => unknown }).getContext?.();
      const gl = rawCtx as WebGL2RenderingContext | undefined;
      if (!gl || typeof gl.fenceSync !== 'function') {
        this.frameId = window.setTimeout(cb, 16);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      if (!sync) {
        this.frameId = window.setTimeout(cb, 60);
        return;
      }
      let polls = 0;
      const poll = () => {
        try {
          if (this.disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED && polls < 40) {
            polls++;
            this.frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            this.frameId = window.setTimeout(cb, 60);
          }
        } catch {
          this.frameId = window.setTimeout(cb, 60);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } catch {
      this.frameId = window.setTimeout(cb, 60);
    }
  }

  private releasePost(): void {
    this.releaseTargets?.();
    this.releaseTargets = undefined;
    this.postProcessing?.dispose();
    this.bloomNode?.dispose();
    this.postProcessing = null;
    this.bloomNode = null;
    this.rgbShiftNode = null;
    this.filmIntensityNode = null;
  }

  private releasePasses(): void {
    this.releasePost();
    this.scene.environment = null;
    this.environmentTarget?.dispose();
    this.environmentTarget = null;
  }

  private recoverDevice(): void {
    if (this.contextLost || !this.rendererReady || this.disposed) return;
    this.contextLost = true;
    this.rendererReady = false;
    this.pauseGame();
    this.emitHud();
    const previous = this.renderer;
    this.unbindDomEvents(previous.domElement);
    const { clientWidth, clientHeight } = this.container;
    this.forceWebGL = true;
    this.renderer = createConfiguredRenderer(clientWidth, clientHeight, this.settings.quality, this.isSoftwareGl, true, this.mobileGpu, this.settings.renderScale);
    previous.domElement.replaceWith(this.renderer.domElement);
    this.bindDomEvents(this.renderer.domElement);
    this.releasePasses();
    try { previous.dispose(); } catch { /* Device was already destroyed. */ }
    void this.initRendererAsync();
  }

  private onContextLost = (event: Event): void => {
    event.preventDefault();
    this.recoverDevice();
  };

  private bindDomEvents(el: HTMLCanvasElement): void {
    el.addEventListener('mousedown', this.onMouseDown);
    el.addEventListener('wheel', this.onWheel, { passive: true });
    el.addEventListener('contextmenu', this.onContextMenu);
    el.addEventListener('touchstart', this.onCanvasTouchStart, { passive: true });
    el.addEventListener('touchmove', this.onCanvasTouchMove, { passive: true });
    el.addEventListener('touchend', this.onCanvasTouchEnd, { passive: true });
    el.addEventListener('webglcontextlost', this.onContextLost, false);
  }

  private unbindDomEvents(el: HTMLCanvasElement): void {
    el.removeEventListener('mousedown', this.onMouseDown);
    el.removeEventListener('wheel', this.onWheel);
    el.removeEventListener('contextmenu', this.onContextMenu);
    el.removeEventListener('touchstart', this.onCanvasTouchStart);
    el.removeEventListener('touchmove', this.onCanvasTouchMove);
    el.removeEventListener('touchend', this.onCanvasTouchEnd);
    el.removeEventListener('webglcontextlost', this.onContextLost, false);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
    this.bindDomEvents(this.renderer.domElement);
  }

  private onCanvasTouchStart = (e: TouchEvent): void => {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    const halfX = window.innerWidth * 0.42;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.clientX >= halfX && this.touchLookId === null) {
        this.touchLookId = t.identifier;
        this.touchLookX = t.clientX;
        this.touchLookY = t.clientY;
        break;
      }
    }
  };

  private onCanvasTouchMove = (e: TouchEvent): void => {
    if (this.phase !== 'playing' || this.touchLookId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.touchLookId) {
        const dx = t.clientX - this.touchLookX;
        const dy = t.clientY - this.touchLookY;
        this.touchLookX = t.clientX;
        this.touchLookY = t.clientY;
        this.applyLook(dx * 1.45, dy * 1.45);
        break;
      }
    }
  };

  private onCanvasTouchEnd = (e: TouchEvent): void => {
    if (this.touchLookId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.touchLookId) {
        this.touchLookId = null;
        break;
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    if (Math.abs(e.deltaY) < 4) return;
    this.cycleWeapon(e.deltaY < 0 ? -1 : 1);
  };

  private onResize = (): void => {
    this.applyQualityPixelRatio(this.settings.quality, true);
    if (this.rendererReady && this.menuCovered) this.emitHud();
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.film && e.button === 0 && this.pointerLocked) {
      e.preventDefault();
      this.skipFilm();
      return;
    }
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (!this.effectiveTouch && !this.pointerLocked) this.requestPointerLock();
    if (e.button === 0) {
      this.fireBuffer.press();
      this.mouseDown = true;
      this.dragLooking = !this.pointerLocked;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else if (e.button === 1) {
      e.preventDefault();
    } else if (e.button === 2) {
      this.triggerWeaponMode2();
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseDown = false;
      this.dragLooking = false;
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.phase === 'title') {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      this.menuParallaxX = (e.clientX / w) * 2 - 1;
      this.menuParallaxY = (e.clientY / h) * 2 - 1;
      return;
    }
    if (this.phase !== 'playing') return;
    let dx = 0;
    let dy = 0;
    if (this.pointerLocked) {
      dx = e.movementX;
      dy = e.movementY;
    } else if (this.dragLooking) {
      dx = e.clientX - this.lastPointerX;
      dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else {
      return;
    }
    this.applyLook(dx, dy);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.menuCovered || e.defaultPrevented || e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement || e.repeat) return;
    if (this.film) {
      if (['Space','Escape','Enter'].includes(e.code)) {
        e.preventDefault();
        this.skipFilm();
      }
      return;
    }
    const code = this.phase === 'playing' ? resolveKey(e.code, this.settings.bindings) : e.code;
    if (code === 'F3') {
      e.preventDefault();
      this.showDebug = !this.showDebug;
      this.emitHud();
      return;
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code) && this.phase === 'playing') {
      e.preventDefault();
    }

    if (this.phase === 'gift') {
      const idx = code === 'Digit1' ? 0 : code === 'Digit2' ? 1 : code === 'Digit3' ? 2 : -1;
      if (idx >= 0 && this.giftChoices[idx]) this.selectGift(this.giftChoices[idx]);
      return;
    }

    if (this.phase === 'amulet') {
      const idx = code === 'Digit1' ? 0 : code === 'Digit2' ? 1 : code === 'Digit3' ? 2 : -1;
      if (idx >= 0 && this.amuletChoices[idx]) this.selectAmulet(this.amuletChoices[idx]);
      return;
    }

    if (this.phase === 'shop') {
      if (code === 'Escape' || code === 'KeyP' || code === 'KeyB') {
        this.closeBlackAltar();
      }
      return;
    }

    if (this.phase === 'circlemap') {
      if (code === 'Escape') {
        this.closeCircleMap();
      }
      return;
    }

    if (this.phase === 'deathsdoor') {
      if (code === 'Space' || code === 'Enter' || code === 'Escape') {
        e.preventDefault();
        this.skipDeathsDoorCinematic();
      }
      return;
    }

    if (this.phase === 'curio') {
      if (code === 'Escape') {
        this.skipCurioCorridor();
      }
      return;
    }

    if (this.phase === 'camp') {
      if (code === 'Escape') {
        this.skipCampfire();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      return;
    }

    if (code === 'KeyR' && this.phase === 'gameover') {
      this.startRun(this.runConfig);
      return;
    }

    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.keys.add(code);

    if (code === 'Tab' && this.phase === 'playing') {
      e.preventDefault();
      this.enterPortal();
      return;
    }
    if (code === 'Space') this.jumpBufferTimer = ARENA_CONSTANTS.jumpBuffer;
    else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'ControlLeft') this.triggerDash();
    else if (code === 'KeyE') this.triggerWeaponMode2();
    else if (code === 'KeyR') this.reloadWeapon();
    else if (code === 'KeyL') this.toggleFlashlight();
    else if (code === 'KeyT') this.pickupWeaponDrop();
    else if (code === 'KeyV') this.activateEclipseShard();
    else if (code === 'KeyG') this.enterPortal();
    else if (code === 'KeyB' && this.altarTokens > 0) this.openBlackAltar(true);
    else if (code === 'KeyX') {
      this.settings = { ...this.settings, autoFire: !this.settings.autoFire };
      this.emitHud();
    } else if (/^Digit[1-8]$/.test(code)) {
      const index = Number(code.slice(5)) - 1;
      const mode = this.trainingMode ? FOCUS_ORDER[index] : this.slots[index]?.weapon;
      if (mode) this.selectWeapon(mode);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(resolveKey(e.code, this.settings.bindings));
  };

  // Public API
  setMenuCovered(covered:boolean):void { this.menuCovered=covered; }
  playUiClick(): void {
    this.audio.unlock();
    this.audio.playUiClick();
  }

  requestPointerLock(): void {
    if (this.effectiveTouch) return;
    try {
      const el = this.renderer.domElement;
      if (el.requestPointerLock && document.pointerLockElement !== el) {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        res?.catch?.(() => {});
      }
    } catch {
      // drag look fallback
    }
  }

  private exitPointerLock(): void {
    try {
      if (document.pointerLockElement) document.exitPointerLock?.();
    } catch {
      // ignore
    }
  }

  updateSettings(next: GameSettings, paletteId: number): void {
    if (this.phase !== 'title') next = { ...next, arenaStyle: this.settings.arenaStyle };
    const styleChanged = next.arenaStyle !== this.settings.arenaStyle;
    const fovChanged = next.fov !== this.settings.fov;
    const qualChanged = next.quality !== this.settings.quality;
    const gateDetailChanged = (next.quality === 'low') !== (this.settings.quality === 'low');
    const autoDprChanged = next.autoDpr !== this.settings.autoDpr;
    const scaleChanged=next.renderScale!==this.settings.renderScale;
    const controlChanged=next.controlMode!==this.settings.controlMode;
    this.paletteId = paletteId;
    if (next.muted || next.narratorMuted || next.lang !== this.settings.lang) this.audio.narrator.stop();
    if (next.narratorMuted) this.narratorCaption = null;
    this.settings = { ...next };
    this.audio.narrator.setVolume(next.voiceVolume);
    this.audio.setVolumes(next.volume, next.sfxVolume, next.muted, next.masterVolume);

    if (fovChanged) {
      this.camera.fov = next.fov;
      this.camera.updateProjectionMatrix();
    }
    if (qualChanged || scaleChanged || autoDprChanged) {
      this.applyQualityPixelRatio(next.quality);
    }
    if (qualChanged) {
      this.configureEffectLights();
      if (gateDetailChanged) {
        this.gate.dispose();
        this.gate = new PortalGate(this.arena.portalGroup, this.tex, next.quality === 'low');
      }
      const size=shadowMapSize(next.quality,this.mobileGpu,this.isSoftwareGl);
      this.keyLight.shadow.mapSize.set(size,size);
      this.keyLight.shadow.radius = Math.max(1, size / 1536);
      this.keyLight.shadow.needsUpdate=true;
      if (next.quality === 'low') this.releasePost();
      this.renderer.shadowMap.enabled = !this.isSoftwareGl && next.quality !== 'low';
      this.bloomStrength = updateBloomStrength(this.bloomNode, next.quality, this.mobileGpu);
      if (this.rendererReady && !this.postProcessing && next.quality !== 'low' && !this.isSoftwareGl) {
        const pp = attachPostProcessing(this.renderer, this.scene, this.camera, next.quality, this.isSoftwareGl, this.mobileGpu);
        this.releaseTargets = pp.releaseTargets;
        this.postProcessing = pp.postProcessing;
        this.bloomNode = pp.bloomNode;
        this.rgbShiftNode = pp.rgbShiftNode;
        this.filmIntensityNode = pp.filmIntensityNode;
        this.bloomStrength = pp.strength;
        this.bloomRadius = pp.radius;
        this.bloomThreshold = pp.threshold;
      }
    }
    if (styleChanged) {
      this.arena.rebuildLayout(next.arenaStyle, this.runConfig.arenaSize);
      this.arena.applyTheme(next.arenaStyle, this.scene, this.keyLight, this.hemiLight, this.rimLight);
      (this.emberPoints.material as THREE.PointsMaterial).color.setHex(this.ambientEmberHex(next.arenaStyle));
      this.showcaseBoss.shadow.position.set(0, groundHeightAt(0, -3.4, this.arenaRadius, next.arenaStyle) + 0.04, -3.4);
      this.showcaseHero.group.position.set(0, groundHeightAt(0, 4.6, this.arenaRadius, next.arenaStyle), 4.6);
    }
    if(controlChanged&&this.effectiveTouch)this.exitPointerLock();
    if(controlChanged||qualChanged){this.updateEnemyDetail(0,true);}
    if(controlChanged||qualChanged||scaleChanged||autoDprChanged)this.emitHud();
  }

  updateArmory(next: ArmoryConfig): void {
    this.armory = { ...next, mods: { ...next.mods } };
    this.gauntlet.setFocusVisual(this.focusMode, this.isWeaponEvolved(), next.skin, next.chroma);
    this.emitHud();
  }

  updateSkillTree(next: SkillTreeLevels): void {
    this.skillTree = { ...next };
    this.emitHud();
  }

  setControlMode(mode: ControlMode): void {
    this.settings = { ...this.settings, controlMode: mode };
    if (mode === 'touch') this.exitPointerLock();
    this.emitHud();
  }

  private blockedByCover(origin: THREE.Vector3, target: THREE.Vector3, height: number) {
    for (const col of this.arena.colliders) {
      if (segmentVsArenaCollider(origin.x, origin.y + 1, origin.z,
          target.x, target.y + height, target.z, 0, col)) return true;
    }
    return false;
  }

  private updateBellEcho(dt: number) {
    const walk = this.echoMemory.walk;
    if (!walk) return;
    const previous = echoStage(walk);
    walk.time += dt;
    const stage = echoStage(walk);
    if (stage === 'ended') this.echoMemory.walk = null;
    this.bellEcho.update(this.echoMemory.walk, this.playerPos, this.settings.reduceMotion);
    if (stage === 'pending' || stage === 'ended') return;
    const {position, color} = this.bellEcho;
    if (stage === 'lantern') {
      if (previous !== stage) {
        this.audio.playBell(.23, 329.6);
      }
      if (this.playerPos.distanceToSquared(position) <= 1.8 ** 2 && !this.blockedByCover(position, this.playerPos, 1)) {
        this.echoMemory.walk = null;
        this.bellEcho.root.visible = false;
        this.ward = Math.min(5, this.ward + 1);
        this.sanity = Math.min(100, this.sanity + 12);
        this.spawnShockwave(position, color, 5, .45);
        this.audio.playRelic();
      }
      return;
    }
    const bound = walk.vow === 'bind';
    if (previous !== stage) {
      this.audio.playBell(.38, 82.4);
      this.spawnShockwave(position, color, 4.2, .5);
    }
    // Never call a hit handler from inside the projectile integration loop.
    for (let i=this.projectiles.length-1;i>=0;i--) {
      const shot = this.projectiles[i];
      if (shot.fromPlayer || shot.pos.distanceToSquared(position) > 10 || this.blockedByCover(position, shot.pos, 0)) continue;
      this.spawnSparks(shot.pos, color, 5);
      this.removeProjectile(i);
    }
    for (let i=this.enemies.length-1;i>=0;i--) {
      const e = this.enemies[i];
      if (position.distanceToSquared(e.pos) > (3.4 + e.radius) ** 2 || walk.touched.includes(e.id)) continue;
      const height = ENEMY_INFO[e.kind].flying ? 0 : 1;
      if (this.blockedByCover(position, e.pos, height)) continue;
      walk.touched.push(e.id);
      if (bound) { this.obols += 2; this.obolsEarned += 2; }
      if (!ENEMY_INFO[e.kind].isBoss) e.slowTimer = Math.max(e.slowTimer, 2);
      this.spawnLightningArc(position.clone().setY(1.2), e.pos.clone().addScaledVector(_up,height), color, .18);
      this.damageEnemy(i, (bound ? 9 : 5) * this.bonusDmgMult, false, false);
      if (this.phase !== 'playing') return;
    }
  }

  private resetChain(): void {
    this.pendingSpecial = this.echoWeapon = null;
    this.executionWindow = this.echoDelay = 0;
  }

  // Drain a completed series between simulation passes. A burst can kill several
  // enemies, so never splice the projectile/enemy arrays inside another hit.
  private advanceChain(dt: number): void {
    this.executionWindow = Math.max(0, this.executionWindow - dt);
    if (this.echoWeapon) {
      this.echoDelay -= dt;
      if (this.echoDelay <= 0) {
        const mode = this.echoWeapon;
        this.echoWeapon = null;
        this.releaseCatharsis(mode);
      }
    } else if (this.killstreakCount >= this.killstreakTarget) {
      const mode = this.pendingSpecial ?? this.focusMode;
      this.killstreakCount -= this.killstreakTarget;
      this.pendingSpecial = this.killstreakCount >= this.killstreakTarget ? this.focusMode : null;
      this.echoWeapon = mode;
      this.echoDelay = 0.65;
      summonEcho(this.echoMemory, this.playerPos, this.journey.vow);
      this.executionWindow = 4;
      this.ringBell();
      if (this.specialization === 'echo') this.activateTalent(this.runConfig.hero, true);
      this.releaseWeaponSpecial(mode);
    }

    if (this.phase !== 'playing') return;
    if (this.executionWindow > 0 || this.deathsDoor) {
      this.updateExecuteTarget();
      if (this.execTargetId !== null) {
        this.executionWindow = 0;
        this.executeWounded();
      }
    }
  }

  private releaseCatharsis(mode: FocusMode): void {
    const novaDmgMult = 1 + (this.perks.novaforge ?? 0) * 0.4 + (this.skillTree.emberEdge ?? 0) * 0.08 + this.weaponForgeLevel * 0.2;
    const novaRadius = 15.5 * (this.amulets.includes('voidHeart') ? 1.25 : 1);
    this.shake = Math.max(this.shake, 0.42);
    this.shakeCrit = Math.max(this.shakeCrit, 0.62);
    this.critFovKick = Math.max(this.critFovKick, 3.4);
    this.bellPulse = 1;
    this.sanity = Math.min(100, this.sanity + 18);
    this.hp = Math.min(this.maxHp, this.hp + 10);
    if (this.deathsDoor && this.hp >= Math.max(12, Math.round(this.maxHp * 0.15))) {
      this.exitDeathsDoor();
    }
    this.audio.playExplosion(true);
    this.audio.playBell(0.42, 146.8);

    const activeColor = WEAPON_CHROMAS[this.armory.chroma]?.color ?? FOCUS_META[mode].color;

    this.spawnShockwave(this.playerPos, 0xffd252, novaRadius, 0.6);
    this.spawnShockwave(this.playerPos, activeColor, novaRadius * 0.76, 0.46);
    this.spawnCritShockwave(_vecA.set(this.playerPos.x, this.playerPos.y + 1.3, this.playerPos.z), 5.2, 0.44);
    this.spawnExplosionFX(
      _vecA.set(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z),
      activeColor,
      novaRadius * 0.52,
      1.75,
      0xffc88a
    );
    this.pulseImpactLight(this.playerPos, 0xffd252, 12.5, 32, 14);

    // Clear enemy projectiles inside blast radius
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.fromPlayer && p.pos.distanceTo(this.playerPos) <= novaRadius) {
        this.spawnSparks(p.pos, 0x3ef0ff, 6);
        this.removeProjectile(i);
      }
    }

    // Heavy shockwave blast + stun + pushback
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dist = e.pos.distanceTo(this.playerPos);
      if (dist <= novaRadius + e.radius) {
        const push = e.pos.clone().sub(this.playerPos);
        push.y = 0;
        const len = push.length() || 1;
        push.divideScalar(len);
        if (!ENEMY_INFO[e.kind].isBoss) {
          e.pos.addScaledVector(push, 5.8);
          e.slowTimer = Math.max(e.slowTimer, 3.6);
        }
        e.burnTimer = Math.max(e.burnTimer, 3.5);
        e.burnDps = Math.max(e.burnDps, 2.0 * novaDmgMult);
        this.damageEnemy(i, 9.5 * novaDmgMult, true, false, false, e.pos, push);
      }
    }

    const boltCount = this.tryTriggerSynergy('heartStorm') ? 12 : 8;
    const boltOrigin = this.playerPos.clone().add(new THREE.Vector3(0, 1.35, 0));
    for (let b = 0; b < boltCount; b++) {
      const a = (b / boltCount) * Math.PI * 2 + this.yaw;
      const dir = new THREE.Vector3(Math.cos(a), 0.14, Math.sin(a)).normalize();
      this.spawnProjectile(boltOrigin, dir, 36, 5.6 * novaDmgMult, true, true, 0.34, 2.0, 2, activeColor, 1.35, true, mode, 2.0, true);
    }

    this.addStyle(32, 'nova');
    if (this.tryTriggerSynergy('clockJudgment')) {
      this.chronoRemaining = Math.max(this.chronoRemaining, 3.6);
      this.spawnShockwave(this.playerPos, 0x52ffa0, 12, 0.5);
    }
    this.showBanner(
      this.settings.lang === 'pl' ? 'KATARZYS ZAĆMIENIA' : 'ECLIPSE CATHARSIS',
      `${COPY[this.settings.lang].dualAltNames[mode]} · +18 ${COPY[this.settings.lang].sanity}`,
      'gold',
      1.8
    );
    this.emitHud();
  }

  private ringBell(): void {
    this.bellPulse = 1;
    this.audio.playBell(0.35, 155.6);
    this.spawnShockwave(this.playerPos, 0xffc777, 7, 0.45);
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.fromPlayer && p.pos.distanceToSquared(this.playerPos) < 49) {
        this.activateTalent('maiden');
        this.removeProjectile(i);
      }
    }
    for (const e of this.enemies) {
      if (e.pos.distanceToSquared(this.playerPos) > 49 || ENEMY_INFO[e.kind].isBoss) continue;
      e.staggerTimer = 0.6;
      if (e.chargeState === 1 || meleeProfile(e.kind)&&e.chargeState===2) {
        const intent=meleeProfile(e.kind);
        if(intent)e.actionTimer=Math.max(intent.recovery,e.actionTimer);
        else e.phaseCycle=e.kind==='brute'?4.85:3.75;
        e.chargeState=0;
        if(e.bundle.telegraphRing)e.bundle.telegraphRing.visible=false;
      }
      if (isShooter(e.kind)) e.actionTimer = Math.max(1.35, e.actionTimer);
    }
  }

  private executeWounded(): void {
    if (this.phase !== 'playing' || this.execTargetId === null) return;
    const idx = this.enemies.findIndex((e) => e.id === this.execTargetId);
    if (idx < 0) return;
    const target = this.enemies[idx];
    const targetPos = target.pos.clone();
    const toTarget = targetPos.clone().sub(this.playerPos);
    toTarget.y = 0;
    // Automatic finishers never move the player or redirect the camera.
    toTarget.normalize();
    this.execTargetId = null;
    this.execRing.visible = false;
    this.hitStopTimer = 0.058;
    this.invulnTimer = Math.max(this.invulnTimer, 0.52);
    this.shake = Math.max(this.shake, 0.34);
    this.shakeCrit = Math.max(this.shakeCrit, 0.48);
    this.critFovKick = Math.max(this.critFovKick, 2.8);
    this.critFlash = 1.0;

    this.audio.playExecute();
    this.spawnCritShockwave(targetPos, 3.6, 0.4);
    this.spawnShockwave(targetPos, 0xffd166, 4.4, 0.36);
    this.spawnBloodMist(targetPos, toTarget, 0x8a0f18, 6, 1.55);
    this.spawnSparks(targetPos, 0xffd858, 18, 1.4, toTarget);
    this.pulseImpactLight(targetPos, 0xff8030, 8.5, 22, 18);

    const reliquary = this.amulets.includes('boneReliquary');
    const healAmt = 14 + (this.skillTree.bloodTithe ?? 0) * 2 + (reliquary ? 14 : 0);
    const clarity = reliquary ? 24 : 12;
    this.hp = Math.min(this.maxHp, this.hp + healAmt);
    if (this.deathsDoor) this.exitDeathsDoor();
    this.sanity = Math.min(100, this.sanity + clarity);
    this.obols += Math.round(4 * this.getStyleMult());
    this.obolsEarned += Math.round(4 * this.getStyleMult());
    this.executesPerformed++;
    this.addStyle(28, 'execute');

    if (this.tryTriggerSynergy('clockJudgment')) {
      this.chronoRemaining = Math.max(this.chronoRemaining, 3.0);
    }
    const apotheosis = this.tryTriggerSynergy('abyssApotheosis');
    if (apotheosis || (reliquary && this.amulets.includes('bleedingChalice'))) {
      if (apotheosis) this.dashCooldown = 0;
      this.spawnShockwave(targetPos, 0xff96e0, 6.8, 0.48);
      for (let k = this.enemies.length - 1; k >= 0; k--) {
        const other = this.enemies[k];
        if (other && other.id !== target.id && other.pos.distanceTo(targetPos) <= 6.8 + other.radius) {
          this.damageEnemy(k, 4.5 * this.bonusDmgMult, true, false, false, other.pos);
        }
      }
    }

    const currentIndex = this.enemies.indexOf(target);
    if (currentIndex >= 0) this.damageEnemy(currentIndex, target.hp + 999, true, false, false, targetPos, toTarget);
    this.showBanner(COPY[this.settings.lang].execute, `+${healAmt} HP · +${clarity} ${COPY[this.settings.lang].sanity}`, 'gold', 1.4);
    this.emitHud();
  }

  showUnlockToast(title: string): void {
    if (this.phase === 'playing') {
      this.showBanner(COPY[this.settings.lang].unlockBanner, title, 'gold', 3.0);
      this.audio.playRelic();
    }
  }

  previewArena(style: ArenaStyle, size: ArenaSize): void {
    const needRebuild = style !== this.settings.arenaStyle || size !== this.runConfig.arenaSize;
    this.settings = { ...this.settings, arenaStyle: style };
    this.runConfig = { ...this.runConfig, arenaSize: size };
    this.arenaRadius = size === 'wide' ? ARENA_CONSTANTS.wideRadius : ARENA_CONSTANTS.radius;
    if (needRebuild) {
      this.arena.rebuildLayout(style, size);
    }
    this.arena.applyTheme(style, this.scene, this.keyLight, this.hemiLight, this.rimLight);
    (this.emberPoints.material as THREE.PointsMaterial).color.setHex(this.ambientEmberHex(style));
    this.showcaseBoss.shadow.position.set(0, groundHeightAt(0, -3.4, this.arenaRadius, style) + 0.04, -3.4);
    this.showcaseHero.group.position.set(0, groundHeightAt(0, 4.6, this.arenaRadius, style), 4.6);
  }

  previewHero(heroId: HeroId): void {
    if (this.showcaseHeroId === heroId) return;
    this.showcaseHeroId = heroId;
    this.scene.remove(this.showcaseHero.group);
    this.showcaseHero.dispose();
    this.showcaseHero = buildHeroShowcaseModel(heroId, this.tex);
    this.showcaseHero.group.position.set(0, groundHeightAt(0, 4.6, this.arenaRadius, this.settings.arenaStyle), 4.6);
    this.showcaseHero.group.rotation.y = Math.PI;
    this.showcaseHero.group.visible = this.phase === 'title';
    this.scene.add(this.showcaseHero.group);
    (this.showcaseShaft.material as THREE.MeshBasicMaterial).color.setHex(this.showcaseHero.accentHex);
    if (this.phase === 'title') {
      this.spawnShockwave(this.showcaseHero.group.position, this.showcaseHero.accentHex, 4.2, 0.5);
      this.spawnSparks(
        _vecA.set(this.showcaseHero.group.position.x, 1.8, this.showcaseHero.group.position.z),
        this.showcaseHero.accentHex,
        14
      );
      this.pulseImpactLight(this.showcaseHero.group.position, this.showcaseHero.accentHex, 5.5);
    }
  }

  setBestTime(t: number): void {
    this.bestTime = t;
  }

  setTouchMove(x: number, y: number): void {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  setTouchFire(active: boolean): void {
    this.audio.unlock();
    if (active) this.fireBuffer.press();
    this.touchFiring = active;
  }

  applyLook(dx: number, dy: number): void {
    const sens = 0.0024 * this.settings.sensitivity;
    this.yaw -= dx * sens;
    this.lookLagX=THREE.MathUtils.clamp(this.lookLagX+dx*sens*.32,-.085,.085);
    this.lookLagY=THREE.MathUtils.clamp(this.lookLagY+dy*sens*.24,-.065,.065);
    const yDir = this.settings.invertY ? -1 : 1;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens * yDir, -1.35, 1.35);
  }

  triggerJump(): void {
    if (this.phase === 'playing') this.jumpBufferTimer = ARENA_CONSTANTS.jumpBuffer;
  }

  triggerDash(): void {
    if (this.phase !== 'playing' || this.dashCooldown > 0) return;
    const treeDashMult = 1 - (this.skillTree.windstep ?? 0) * 0.08;
    const cdMult = (1 - Math.min(0.45, (this.perks.strider ?? 0) * 0.14)) * treeDashMult;
    this.dashCooldown = ARENA_CONSTANTS.dashCooldown * cdMult;
    this.dashTimer = ARENA_CONSTANTS.dashDuration;
    this.invulnTimer = Math.max(this.invulnTimer, 0.34);

    const wish = this.computeWishDir();
    if (wish.lengthSq() > 0.01) this.dashDir.copy(wish).normalize();
    else this.dashDir.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));

    this.audio.playDash();
    this.shake = Math.max(this.shake, 0.16);
    this.spawnShockwave(this.playerPos, this.getActiveWeaponColor(), 3.6, 0.34);

    // Perfect Dodge check: incoming bolt or nearby lunging enemy
    const nearThreat = this.projectiles.some(p => {
      if (p.fromPlayer || p.pos.distanceToSquared(this.playerPos) > 25) return false;
      const end = _vecC.copy(p.pos).addScaledVector(p.vel,0.32);
      return segmentVsVerticalCapsuleDistSq(p.pos.x,p.pos.y,p.pos.z,end.x,end.y,end.z,
        this.playerPos.x,this.playerPos.y+0.55,this.playerPos.y+1.42,this.playerPos.z) <= (p.radius+0.62)**2;
    }) || this.enemies.some(e => !isShooter(e.kind) && e.staggerTimer <= 0 &&
      (!meleeProfile(e.kind)||e.chargeState===2||e.chargeState===1&&e.actionTimer<=.32) &&
      (e.kind !== 'brute' || e.chargeState === 1) &&
      (e.kind !== 'ripper' && e.kind!=='centipede' || e.chargeState===1||e.chargeState===2) &&
      (e.kind !== 'veilboss' || e.chargeState === 2) &&
      Math.hypot(e.pos.x-this.playerPos.x,e.pos.z-this.playerPos.z) < e.radius + (e.chargeState ? 3.4 : 1.85));
    if (nearThreat) {
      this.activateTalent('hunter');
      this.perfectDodgeTimer = 1.6;
      this.chronoRemaining = Math.max(this.chronoRemaining, 1.35);
      this.ammoMap[this.focusMode] = FOCUS_META[this.focusMode].magSize;
      this.reloadingTimer = 0;
      this.addStyle(38, 'perfectDodge');
      this.audio.playPerfectDodge();
      this.showBanner(
        COPY[this.settings.lang].perfectDodgeLabel,
        `+38 ${COPY[this.settings.lang].style} · ${COPY[this.settings.lang].reloadingLabel}`,
        'cyan',
        1.5
      );
      this.sayNarrator('perfectDodge', 3, 'cyan');
    }

    // Dash Gem Vacuum Pulse
    const vacuumRange = this.hasSynergy('shadowPactSyn') ? 19 : 9.5;
    if (this.tryTriggerSynergy('shadowPactSyn')) {
      this.mode2Cooldown = Math.max(0, this.mode2Cooldown - 0.4);
    }
    for (const g of this.gemsList) {
      const dist = g.pos.distanceTo(this.playerPos);
      if (dist < vacuumRange && dist > 0.1) {
        _vecA.set(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z).sub(g.pos).normalize();
        g.vel.addScaledVector(_vecA, 22);
        g.pos.addScaledVector(_vecA, Math.min(dist * 0.45, 2.8));
      }
    }
    if (this.tryTriggerSynergy('escapeWave')) {
      this.spawnShockwave(this.playerPos, 0xd47a28, 6.2, 0.42);
      for (const e of this.enemies) {
        if (e.pos.distanceTo(this.playerPos) <= 6.2 + e.radius) {
          e.slowTimer = Math.max(e.slowTimer, 2.2);
          if (!ENEMY_INFO[e.kind].isBoss && !this.trainingMode) {
            _vecA.subVectors(e.pos, this.playerPos).setY(0).normalize();
            e.pos.addScaledVector(_vecA, 3.6);
          }
        }
      }
    }
  }

  toggleFlashlight(): void {
    this.flashlightOn = !this.flashlightOn;
    this.audio.playLanternToggle(this.flashlightOn);
    this.flashlight.intensity = this.phase === 'playing' && this.flashlightOn ? 15.5 : 0;
    this.emitHud();
  }

  pickupWeaponDrop(): void {
    if (this.phase !== 'playing' || !this.nearWeaponDrop) return;
    if (!this.reachableLoot(this.nearWeaponDrop.pos,WEAPON_PICKUP_RANGE)) return;
    this.equipWeaponDrop(this.nearWeaponDrop);
  }

  private equipWeaponDrop(drop: WeaponDropEntity): void {
    const idx = this.weaponDrops.indexOf(drop);
    if (idx === -1) return;
    this.weaponDrops.splice(idx, 1);
    this.scene.remove(drop.group);
    releaseTree(drop.group);
    this.nearWeaponDrop = null;
    this.holsterWeapon();
    this.slots = equip(this.slots, this.focusMode, {weapon: drop.spec.weapon, spec: drop.spec});
    this.drawWeapon(drop.spec.weapon);
    this.ammoMap[this.focusMode] = FOCUS_META[this.focusMode].magSize;
    this.gauntlet.setFocusVisual(this.focusMode, this.isWeaponEvolved(), this.armory.skin, this.armory.chroma);
    this.audio.playWeaponPickup();
    this.pickupFlash = 1.0;
    this.spawnShockwave(this.playerPos, RARITY_COLORS[drop.spec.rarity], 5.6, 0.45);
    const t = COPY[this.settings.lang];
    this.showBanner(
      `${t.rarities[drop.spec.rarity]} · ${t.focusNames[drop.spec.weapon]}`,
      `${t.affixes[drop.spec.affix].name} — ${t.affixes[drop.spec.affix].desc}`,
      drop.spec.rarity === 'ancient' ? 'gold' : drop.spec.rarity === 'cursed' ? 'crimson' : 'cyan',
      2.6
    );
    this.saveMidRun();
    this.emitHud();
  }

  cycleWeapon(direction = 1): void {
    const pool = this.trainingMode ? FOCUS_ORDER : this.slots.map(s => s.weapon);
    if (pool.length < 2) return;
    this.selectWeapon(pool[(pool.indexOf(this.focusMode) + direction + pool.length) % pool.length]);
  }

  private holsterWeapon() {
    const held = this.slots.find(s => s.weapon === this.focusMode);
    if (!held) return;
    held.primaryAt = this.elapsed + Math.max(0,this.fireCooldown);
    held.secondaryAt = this.elapsed + this.mode2Cooldown;
  }

  private drawWeapon(mode: FocusMode) {
    const next = this.slots.find(s => s.weapon === mode);
    this.focusMode = mode;
    this.mode2Cooldown = Math.max(0,(next?.secondaryAt ?? 0) - this.elapsed);
    this.fireCooldown = Math.max(0,(next?.primaryAt ?? 0) - this.elapsed);
    this.drawTime = 0.19;
    this.weaponPrimed=false;
    this.recoil = this.muzzleFlash = this.slashRibbonTimer = 0;
    this.reloadingTimer = 0;
  }

  selectWeapon(mode: FocusMode): void {
    if (this.phase !== 'playing' || mode === this.focusMode) return;
    if (!this.slots.some(s => s.weapon === mode)) {
      if (!this.trainingMode) return;
      this.slots = equip(this.slots, this.focusMode, {weapon: mode, spec: null});
    }
    this.holsterWeapon();
    this.drawWeapon(mode);
    this.gauntlet.setFocusVisual(mode, this.isWeaponEvolved(), this.armory.skin, this.armory.chroma);
    this.emitHud();
  }

  reloadWeapon(): void {
    if (this.phase !== 'playing') return;
    const meta = weaponStats(this.focusMode, this.armory.mods[this.focusMode] ?? 'a');
    if (this.ammoMap[this.focusMode] >= meta.magSize || this.reloadingTimer > 0) return;
    const cogBoost = this.amulets.includes('clockworkCog') ? 0.72 : 1.0;
    const stigma = this.runConfig.hero === 'inquisitor' && this.talentUntil > this.elapsed;
    const reloadSpeed = Math.max(1, this.campReloadMult) * (1 + 0.16 * (this.perks.quickfire ?? 0));
    this.reloadTotal = (meta.reloadTime * cogBoost * (stigma ? talentMastery('inquisitor',this.talentActivations).reload : 1)) / reloadSpeed;
    this.reloadingTimer = this.reloadTotal;
    this.audio.playReload(false);
    this.emitHud();
  }

  triggerWeaponMode2(): void {
    if (this.phase !== 'playing') return;
    if (this.mode2Cooldown > 0) return;
    const mode = this.focusMode;
    const relic = relicEvolution(mode,this.level,this.amulets);
    const recipe = secondaryRecipe(mode,!!relic,this.ammoMap[mode],this.sanity);
    if (!recipe.ready || (mode !== 'stormorb' && this.reloadingTimer > 0)) {
      if(mode !== 'stormorb') this.reloadWeapon();
      return;
    }
    const meta = FOCUS_META[mode];
    const evolved = this.isWeaponEvolved();
    const dropBonus = this.activeWeaponDrop && this.activeWeaponDrop.weapon === mode ? this.activeWeaponDrop.dmgMult : 1.0;
    const cogBoost = this.amulets.includes('clockworkCog') ? 0.82 : 1.0;
    const voidPair = this.amulets.includes('elderSigil') && this.amulets.includes('voidHeart');
    this.mode2Cooldown = meta.mode2Cooldown * cogBoost * recipe.cooldownScale / (voidPair ? 1.35 : 1);

    const baseDir = this.aimDirection();
    const origin = this.eyePosition().addScaledVector(baseDir, 0.74);
    origin.y -= 0.08;
    const muzzleWorld = _vecC;
    this.gauntlet.syncMuzzle(this.focusMode,this.shotParity);
    this.gauntlet.flare.getWorldPosition(muzzleWorld);
    const dmg = meta.damage * effectiveRunDamage(this.bonusDmgMult) * dropBonus * (relic ? relic.damageScale : evolved ? 1.28 : 1.0);
    const color = this.getActiveWeaponColor();

    this.recoil = Math.min(0.36, this.recoil + 0.28);
    this.recoilPitch = Math.min(0.095, this.recoilPitch + 0.055);
    this.recoilRoll += (Math.random() - 0.5) * 0.032;
    this.muzzleFlash = 1;
    this.shake = Math.max(this.shake, 0.28);
    this.critFovKick = Math.max(this.critFovKick, 1.8);
    this.audio.playShot(mode, true, evolved);
    const feedback=WEAPON_FEEDBACK[mode];
    if(feedback.smoke) this.spawnSmokeBurst(muzzleWorld,0x51483c,Math.min(4,feedback.smoke+1),.43);
    this.spawnSparks(muzzleWorld,color,Math.min(10,feedback.sparks+2),.9,baseDir,.38);
    if(feedback.wisps)this.spawnFireWisps(muzzleWorld,color,feedback.wisps,.36,baseDir);
    this.pulseImpactLight(muzzleWorld,color,feedback.impact,12,34);

    if (mode === 'daggers') {
      const shots = recipe.ammoCost;
      this.ammoMap.daggers = 0;
      for (let i = 0; i < shots; i++) {
        const dir = baseDir.clone();
        _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        dir.addScaledVector(_right, (shots === 1 ? 0 : (i / (shots - 1) - 0.5) * (relic ? .055 : .16)));
        dir.y += (this.rng.next() - 0.5) * 0.04;
        dir.normalize();
        this.spawnProjectile(origin, dir, 43, dmg * 0.85, true, false, 0.26, 0, relic ? 4 : 2, 0xf2e4c9, 1.45, false, 'daggers', 1.8);
      }
      this.reloadWeapon();
    } else if (mode === 'lance') {
      this.ammoMap.lance = Math.max(0, this.ammoMap.lance - 2);
      for (let i = 0; i < (relic ? 7 : 12); i++) {
        const dir = baseDir.clone();
        _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        dir.addScaledVector(_right, (this.rng.next() - 0.5) * (relic ? .11 : .36));
        dir.y += (this.rng.next() - 0.5) * (relic ? .065 : .2);
        dir.normalize();
        this.spawnProjectile(origin, dir, relic ? 47 : 33, dmg * 1.15, true, false, 0.28, 0, relic ? 5 : 3, 0xcc1b24, 1.25, true, 'lance', 3.4);
      }
      if (this.ammoMap.lance <= 0) this.reloadWeapon();
    } else if (mode === 'scythe') {
      this.ammoMap.scythe = Math.max(0, this.ammoMap.scythe - 1);
      this.spawnProjectile(origin, baseDir, 40, dmg * 1.9, true, false, 0.38, relic ? 6.4 : 4.4, relic ? 1 : 2, 0xe6a14a, 1.45, true, 'scythe', 2.8);
      if (this.ammoMap.scythe <= 0) this.reloadWeapon();
    } else if (mode === 'emberstar') {
      this.ammoMap.emberstar = Math.max(0, this.ammoMap.emberstar - 6);
      this.flameLightTimer = Math.max(this.flameLightTimer, 3.2);
      const angles = relic ? [-.16,0,.16] : [0];
      for(const angle of angles) this.spawnProjectile(origin,baseDir.clone().applyAxisAngle(_up,angle),20,dmg*5.2/angles.length,true,false,relic ? .38 : .58,relic?3.5:5.4,1,0xff7d30,1.25,false,'emberstar',2.6);
      if (this.ammoMap.emberstar <= 0) this.reloadWeapon();
    } else if (mode === 'halberd') {
      // Halabarda Mode 2: 360-degree crimson whirlwind cleave + heavy stagger
      this.ammoMap.halberd = Math.max(0, this.ammoMap.halberd - 2);
      const cleaveR = relic ? 10 : 8.2;
      const heavy = this.armory.mods.halberd === 'b';
      this.spawnShockwave(this.playerPos, 0xe0323a, cleaveR, 0.48);
      for (let k = this.enemies.length - 1; k >= 0; k--) {
        const foe = this.enemies[k];
        if (foe.pos.distanceTo(this.playerPos) <= cleaveR + foe.radius) {
          foe.slowTimer = Math.max(foe.slowTimer, 2.8);
          foe.bleedTimer = Math.max(foe.bleedTimer, 4.5);
          foe.bleedDps = Math.max(foe.bleedDps, 1.15 * effectiveRunDamage(this.bonusDmgMult));
          const push = foe.pos.clone().sub(this.playerPos).setY(0).normalize();
          this.damageEnemy(k, dmg * 1.15, false, false, false, foe.pos, push, (relic ? 6.1 : 4.2) * (heavy ? 1.5 : 1));
        }
      }
      if (this.ammoMap.halberd <= 0) this.reloadWeapon();
    } else if (mode === 'mercurypistol') {
      // Dwa Pistolety Mode 2: 8-bolt sweeping quicksilver cross-barrage
      const salvo = recipe.ammoCost;
      this.ammoMap.mercurypistol = Math.max(0, this.ammoMap.mercurypistol - salvo);
      _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      for (let i = 0; i < salvo; i++) {
        const dir = baseDir.clone();
        const frac = salvo === 1 ? 0 : (i / (salvo - 1)) - 0.5;
        dir.addScaledVector(_right, frac * (relic ? .11 : .24) + (relic ? (i%2===0 ? .045 : -.045) : 0));
        dir.y += (this.rng.next() - 0.5) * 0.05;
        dir.normalize();
        const sideOrigin = origin.clone().addScaledVector(_right, i % 2 === 0 ? -0.24 : 0.24);
        this.spawnProjectile(sideOrigin, dir, 38, dmg * 1.05, true, false, 0.24, 0, relic ? 3 : 2, 0x88dcf2, 1.35, true, 'mercurypistol', 1.2);
      }
      if (this.ammoMap.mercurypistol <= 0) this.reloadWeapon();
    } else if (mode === 'plaguebell') {
      // Dzwon Zarazy Mode 2: Sacred Dread Toll shockwave + clears enemy bolts
      this.ammoMap.plaguebell = Math.max(0, this.ammoMap.plaguebell - 2);
      this.bellPulse = 1;
      this.audio.playBell(0.36, 130.8);
      const cleanseRadius = relic ? 17 : 13.5;
      const before = this.projectiles.length;
      this.spawnShockwave(this.playerPos, 0x56d184, cleanseRadius, 0.58);
      for (let pIdx = this.projectiles.length - 1; pIdx >= 0; pIdx--) {
        const pr = this.projectiles[pIdx];
        if (!pr.fromPlayer && pr.pos.distanceTo(this.playerPos) <= cleanseRadius) {
          this.activateTalent('maiden');
          this.spawnSparks(pr.pos, 0x56d184, 6);
          this.removeProjectile(pIdx);
        }
      }
      if (before > this.projectiles.length && this.armory.mods.plaguebell === 'b')
        this.sanity = Math.min(100, this.sanity + 5);
      for (let k = this.enemies.length - 1; k >= 0; k--) {
        const foe = this.enemies[k];
        if (foe.pos.distanceTo(this.playerPos) <= 13.5 + foe.radius) {
          foe.slowTimer = Math.max(foe.slowTimer, 4.2);
          foe.burnTimer = Math.max(foe.burnTimer, 4.4);
          foe.burnDps = Math.max(foe.burnDps, 1.12 * effectiveRunDamage(this.bonusDmgMult));
          const push = foe.pos.clone().sub(this.playerPos).setY(0).normalize();
          this.damageEnemy(k, dmg * 1.35, false, false, false, foe.pos, push, 3.2);
        }
      }
      if (this.ammoMap.plaguebell <= 0) this.reloadWeapon();
    } else {
      // Abyss Tome Mode 2: Mini Black Hole Vortex (costs Sanity!)
      this.sanity -= recipe.sanityCost;
      const targetPos = this.eyePosition().addScaledVector(baseDir, 11);
      targetPos.y = Math.max(1.4, Math.min(4.2, targetPos.y));
      const { group, core, ring } = buildBlackHoleMesh();
      group.position.copy(targetPos);
      this.scene.add(group);
      this.blackHoles.push({
        group,
        core,
        ring,
        pos: targetPos,
        life: 0,
        maxLife: (relic ? 4.2 : 3.4) + (this.armory.mods.stormorb === 'b' ? 0 : .8),
        pullRadius: relic ? 12.5 : 9.5 * (this.amulets.includes('voidHeart') ? 1.25 : 1),
        tickTimer: 0.25,
        damage: dmg * 1.08,
      });
      this.spawnShockwave(targetPos, 0x35c9a8, relic ? 8.5 : 5.5, 0.48);
    }
    this.addStyle(18, 'mode2');
    this.emitHud();
  }

  triggerHoming(): void {
    this.triggerWeaponMode2();
  }

  openAmuletSelection(): void {
    const choices = pickAmuletChoices(this.amulets, 3, this.random);
    if (choices.length === 0) return;
    // Keep the first relic fork useful even before a second weapon drops.
    const catalyst = EVOLUTION[this.focusMode];
    if (!this.amulets.length && !choices.includes(catalyst)) choices[0] = catalyst;
    this.amuletChoices = choices;
    this.phase = 'amulet';
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.exitPointerLock();
    this.audio.playBell(0.28, 220);
    this.emitHud();
  }

  selectAmulet(id: AmuletId): void {
    if (this.phase !== 'amulet' || !this.amuletChoices.includes(id)) return;
    if (!this.amulets.includes(id) && this.amulets.length < 10) {
      this.amulets.push(id);
      if (id === 'boneReliquary') {
        this.maxHp += 25;
        this.hp = Math.min(this.maxHp, this.hp + 25);
      } else if (id === 'saltPouch') {
        this.ward = Math.min(5, this.ward + 1);
      } else if (id === 'ironLantern') {
        this.sanity = Math.min(100, this.sanity + 25);
      } else if (id === 'bleedingChalice') {
        this.bonusDmgMult *= 1.18;
      } else if (id === 'abyssalEye') {
        this.bonusCritBonus *= 1.2;

      }
      const amName = AMULET_MAP[id]?.name[this.settings.lang] ?? id;
      const synCount = computeActiveAmuletSynergies(this.amulets).length;
      this.showBanner(amName, synCount > 0 ? `${COPY[this.settings.lang].synergiesLabel}: ${synCount}` : undefined, 'gold', 2.2);
      this.audio.playRelic();
    }
    this.amuletChoices = [];
    this.gauntlet.setFocusVisual(this.focusMode, this.isWeaponEvolved(), this.armory.skin, this.armory.chroma);
    this.checkpointAt = this.elapsed;
    this.resetClock();
    this.phase = 'playing';
    this.lastTime = performance.now();
    this.requestPointerLock();
    this.emitHud();
  }

  private resetStageProgress(){
    this.stageKills=this.stageGuardians=this.stageSeconds=this.stageHold=this.stagePrecision=this.stageElite=0;
  }

  private spawnBiomeOpening(first:boolean){
    const pack=openingPack(this.settings.arenaStyle,this.runConfig.mode,first);
    for(let i=0;i<pack.length;i++){
      let target=first&&i===0?this.playerPos.clone().add(new THREE.Vector3(0,0,-15)):undefined;
      if(target&&this.arena.colliders.some(c=>resolveCircleVsArenaCollider(target!.x,target!.z,0,ENEMY_INFO[pack[i]].height,ENEMY_INFO[pack[i]].radius,c)))target=undefined;
      this.spawnEnemy(pack[i],target,!!target);
    }
  }

  private goalDefinition(){
    const node=this.circleNodes.find(n=>n.id===this.journey.path.at(-1));
    return stageObjective(this.runConfig.mode,this.settings.arenaStyle,node?.stage??1,node?.nodeType,dailyChallenge(this.currentSeed));
  }

  private goalProgress(){
    return objectiveProgress(this.goalDefinition(),{kills:this.stageKills,guardians:this.stageGuardians,
      seconds:this.stageSeconds,hold:this.stageHold,precision:this.stagePrecision,elite:this.stageElite},this.secretFound);
  }

  private placeStageMarkers(){
    // Select a physically reachable gate and approach, not the narrow outer edge.
    const radius=this.settings.arenaStyle==='hub'?Math.min(18,this.arenaRadius*.55):this.arenaRadius*.74;
    const free=(x:number,z:number,r:number)=>!this.arena.colliders.some(c=>resolveCircleVsArenaCollider(x,z,0,2.4,r,c));
    let placed=false;
    for(const ring of [radius,radius*.84,radius*.68]){
      for(let i=0;i<16;i++){
        const angle=Math.PI+i*2.39996323;
        const x=Math.sin(angle)*ring,z=Math.cos(angle)*ring;
        const ax=x*.84,az=z*.84;
        if(free(x,z,2.25)&&free(ax,az,1.1)){
          this.arena.portalGroup.position.set(x,2.15,z);
          this.arena.portalGroup.rotation.y=Math.atan2(-x,-z);
          placed=true;break;
        }
      }
      if(placed)break;
    }
    const candidates=[{x:0,z:0},{x:0,z:9},{x:9,z:0},{x:-9,z:0},{x:0,z:-9},{x:8,z:8}];
    this.sealCenter=candidates.find(p=>free(p.x,p.z,1.2))??{x:0,z:0};
    if(!this.defenseRing){
      const geo=new THREE.RingGeometry(SEAL_RADIUS-.18,SEAL_RADIUS,80).rotateX(-Math.PI/2);
      this.defenseRing=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xc2a36e,transparent:true,opacity:.83,depthWrite:false,side:THREE.DoubleSide}));
      this.defenseRing.name='SiegeRitualSeal';this.scene.add(this.defenseRing);
      const arc=new THREE.RingGeometry(SEAL_RADIUS-.58,SEAL_RADIUS-.34,80,1,-Math.PI/2,Math.PI*2).rotateX(-Math.PI/2);
      this.defenseProgress=new THREE.Mesh(arc,new THREE.MeshBasicMaterial({color:0xb0cc9e,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));
      this.defenseProgress.name='RitualProgress';this.defenseProgress.position.y=.018;
      this.defenseRing.add(this.defenseProgress);
    }
    this.defenseRing.position.set(this.sealCenter.x,.055,this.sealCenter.z);
    const goal=this.goalDefinition();
    this.defenseRing.visible=goal.kind==='defend'&&!this.portalActive&&!this.trainingMode;
    if(this.defenseProgress)this.defenseProgress.geometry.setDrawRange(0,6*Math.floor(80*Math.min(1,this.stageHold/Math.max(1,goal.target))));
    this.arena.setPortalActive(this.portalActive);
    if(this.trainingMode)this.arena.portalGroup.visible=false;
    this.nearPortal=this.portalReachable();
  }

  private portalReachable(){
    if(!this.portalActive)return false;
    const gate=this.arena.portalGroup.position;
    return canReachPortal(this.playerPos,gate,this.blockedByCover(this.playerPos,new THREE.Vector3(gate.x,0,gate.z),1));
  }

  private updateStageObjective(dt:number){
    if(this.trainingMode)return;
    const goal=this.goalDefinition();
    if(!this.portalActive){
      this.stageSeconds+=dt;
      if(goal.kind==='defend'){
        const s=defenseStatus(this.playerPos,this.sealCenter,this.enemies);
        if(s.charging)this.stageHold=Math.min(goal.target,this.stageHold+dt);
        if(this.defenseRing){
          this.defenseRing.visible=true;
          const mat=this.defenseRing.material as THREE.MeshBasicMaterial;
          mat.color.setHex(s.contested?0xa64636:s.charging?0x91bc9a:0xc2a36e);
          if(this.defenseProgress){
            this.defenseProgress.geometry.setDrawRange(0,6*Math.floor(80*this.stageHold/goal.target));
            (this.defenseProgress.material as THREE.MeshBasicMaterial).color.setHex(s.contested?0xc47766:0xb0cc9e);
          }
        }
      }
      const completed=this.settings.arenaStyle==='city'?this.journey.finished:this.goalProgress().complete;
      if(completed){
        this.portalActive=true;this.arena.setPortalActive(true);
        if(this.defenseRing)this.defenseRing.visible=false;
        this.checkpointAt=this.elapsed;
        const node=this.circleNodes.find(n=>n.id===this.journey.path.at(-1));
        const reward=completionReward(goal.kind,node?.stage??1,this.secretFound);
        const before={hp:this.hp,sanity:this.sanity,ward:this.ward,tokens:this.altarTokens};
        this.obols+=reward.obols;this.obolsEarned+=reward.obols;
        this.hp=Math.min(this.maxHp,this.hp+reward.hp);this.sanity=Math.min(100,this.sanity+reward.sanity);
        this.ward=Math.min(5,this.ward+reward.ward);this.altarTokens=Math.min(5,this.altarTokens+reward.tokens);
        if(this.deathsDoor&&this.hp>=Math.max(12,Math.round(this.maxHp*.15)))this.exitDeathsDoor();
        if(reward.weapon){
          const pos=this.arena.portalGroup.position.clone().multiplyScalar(.86);pos.y=0;this.spawnWeaponDrop(pos,true);
        }
        const pl=this.settings.lang==='pl',earned:string[]=[];
        if(reward.obols)earned.push(`+${reward.obols} ${pl?'oboli':'obols'}`);
        if(this.hp>before.hp)earned.push(`+${Math.round(this.hp-before.hp)} HP`);
        if(this.sanity>before.sanity)earned.push(`+${Math.round(this.sanity-before.sanity)} ${pl?'poczyt.':'sanity'}`);
        if(this.ward>before.ward)earned.push(pl?'+1 osłona':'+1 ward');
        if(this.altarTokens>before.tokens)earned.push(pl?'+1 żeton':'+1 token');
        if(reward.weapon)earned.push(pl?'Broń przy bramie':'Weapon at gate');
        this.audio.playBell(.32,164.8);
        this.showBanner(COPY[this.settings.lang].portalReady,earned.length?earned.join(' · '):(pl?'Podejdź do bramy':'Approach the gate'),'cyan',3.0);
        this.sayNarrator('portal',2,'cyan');
      }
    }
    this.nearPortal=this.portalReachable();
  }

  private refreshJourney() {
    this.circleNodes = buildCircleMapNodes(this.journey.path);
    const current = this.circleNodes.find(n => n.id === this.journey.path.at(-1));
    this.circleStage = current ? (current.stage + 1) % 6 : 1;
  }

  chooseVow(vow: 'bind' | 'hush') {
    if (this.phase !== 'circlemap' || this.journey.vow) return;
    this.journey = { ...this.journey, vow };
    if (this.journey.finished) this.beginFilm(vow);
    else this.sayNarrator(vow, 0, 'gold');
    if (this.film) return;
    this.saveMidRun();
    this.emitHud();
  }

  finishJourney() {
    if (this.phase === 'circlemap' && this.journey.finished && this.journey.vow) this.endRun('retire');
  }

  enterPortal(): void {
    if (this.phase !== 'playing' || !this.portalActive) return;
    if(!this.portalReachable()){this.nearPortal=false;this.showBanner(this.settings.lang==='pl'?'PODEJDŹ DO BRAMY':'APPROACH THE GATE',undefined,'cyan',1.8);this.emitHud();return;}
    this.refreshJourney();
    this.phase = 'circlemap';
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.exitPointerLock();
    if (this.journey.finished && this.journey.vow) this.beginFilm(this.journey.vow);
    if (this.film) return;
    this.saveMidRun();
    this.audio.playBell(0.32, 164.8);
    this.emitHud();
  }

  closeCircleMap(): void {
    if (this.phase !== 'circlemap' || this.journey.finished) return;
    this.resetClock();
    this.phase = 'playing';
    this.lastTime = performance.now();
    this.requestPointerLock();
    this.emitHud();
  }

  selectCircleNode(nodeId: string): void {
    if (this.phase !== 'circlemap') return;
    const node = this.circleNodes.find((n) => n.id === nodeId);
    if (!node?.available || node.cleared || !this.journey.vow) return;
    if (node.stage === 0 && !this.journey.finished) return;
    this.resetStageProgress();
    this.clearEntities();
    if (node.stage === 0) this.seenFilms = 0;
    this.journey = node.stage === 0 ? beginJourney('hub')
      : { ...this.journey, path: [...this.journey.path, node.id] };
    this.refreshJourney();
    const loc = node.location;
    this.settings = { ...this.settings, arenaStyle: loc };
    this.arena.rebuildLayout(loc, this.runConfig.arenaSize);
    this.arena.applyTheme(loc, this.scene, this.keyLight, this.hemiLight, this.rimLight);
    this.arena.setPortalActive(false);
    this.arena.setSecretBroken(false);
    this.pendingShopTimer = 0;
    this.portalActive = false;
    this.spawnTimer=.8;this.nextVolley=this.elapsed+.7;
    this.nextVeilBossAt=this.elapsed+64;this.nextOracleBossAt=this.elapsed+102;
    this.activeEvent=null;this.nextEventAt=this.elapsed+36;
    this.secretFound = false;
    this.secretWallHp = 3;
    (this.emberPoints.material as THREE.PointsMaterial).color.setHex(this.ambientEmberHex(loc));

    const spawnZ = Math.min(11, this.arenaRadius * 0.4);
    this.playerPos.set(0, groundHeightAt(0, spawnZ, this.arenaRadius, loc), spawnZ);
    this.playerVel.set(0, 0, 0);
    this.invulnTimer = 1.4;
    this.locationIntroBanner = { locationId: loc, life: 4.0 };
    this.resetClock();
    this.phase = 'playing';
    this.checkpointAt = this.elapsed;

    if (loc === 'hub') {
      this.portalActive = true;
      this.arena.setPortalActive(true);
    } else {
      if (this.journey.vow === 'bind') {
        this.sanity = Math.max(0, this.sanity - 8);
        this.obols += 20;
        this.obolsEarned += 20;
      } else if (this.journey.vow === 'hush') {
        if (this.ward < 3) this.ward++;
      }
      const toll = pactToll(this.runConfig.pact, node.stage);
      this.hp = Math.max(1, this.hp - toll.hp);
      this.sanity = Math.max(0, this.sanity - toll.sanity);
      this.obols += toll.obols;
      this.obolsEarned += toll.obols;
      this.altarTokens = Math.min(5, this.altarTokens + toll.altar);
      if (toll.ambush) {
        this.spawnEnemy('hound');
        this.spawnEnemy('wraith');
        this.spawnWeaponDrop(this.playerPos, true);
      }
    }
    this.placeStageMarkers();
    this.spawnBiomeOpening(false);
    if (node.nodeType === 'hub') {
      this.hp = Math.min(this.maxHp, this.hp + 35);
      this.sanity = Math.min(100, this.sanity + 35);
      if (this.deathsDoor && this.hp >= Math.max(12, Math.round(this.maxHp * 0.15))) {
        this.exitDeathsDoor();
      }
    } else if (node.nodeType === 'altar') {
      this.altarTokens = Math.min(5, this.altarTokens + 1);
      this.openBlackAltar(false);
      this.saveMidRun();
      return;
    } else if (node.nodeType === 'relic') {
      this.openAmuletSelection();
      this.saveMidRun();
      return;
    } else if (node.nodeType === 'curio') {
      this.openCurioCorridor();
      this.saveMidRun();
      return;
    } else if (node.nodeType === 'camp') {
      this.openCampfire();
      return;
    } else if (node.nodeType === 'boss' || loc === 'city') {
      this.spawnEnemy('oracleboss');
      if (!this.pendingIntro) this.sayNarrator('bossOracle', 0, 'cyan');
    }

    this.audio.playBell(0.3, 130.8);
    this.saveMidRun();
    this.requestPointerLock();
    this.emitHud();
  }

  private triggerRandomHorrorEvent(): void {
    const id = pickRandomHorrorEvent(this.activeEvent?.id, this.random);
    this.audio.playEventBell();
    const copy = COPY[this.settings.lang].events[id];
    this.showBanner(copy.name, copy.desc, id === 'blessedBell' ? 'gold' : 'crimson', 3.4);

    if (id === 'bloodMoon') {
      this.activeEvent = { id, remaining: 20 };
    } else if (id === 'bloodAltar') {
      this.activeEvent = { id, remaining: 12 };
      this.altarTokens = Math.min(5, this.altarTokens + 1);
      this.bonusDmgMult *= 1.12;
      this.hp = Math.max(10, Math.round(this.hp * 0.9));
    } else if (id === 'madnessWave') {
      this.activeEvent = { id, remaining: 14 };
      this.sanity = Math.max(5, this.sanity - 14);
      this.spawnEnemy('hound');
      this.spawnEnemy('arachnid');
    } else if (id === 'mimicDescent') {
      this.activeEvent = { id, remaining: 12 };
      this.spawnEnemy('mimic');
    } else if (id === 'blessedBell') {
      this.activeEvent = { id, remaining: 6 };
      this.sanity = Math.min(100, this.sanity + 32);
      this.flameLightTimer = Math.max(this.flameLightTimer, 6.0);
      if (!this.flashlightOn) {
        this.flashlightOn = true;
        this.flashlight.intensity = 15.5;
      }
      for (const e of this.enemies) {
        if (!ENEMY_INFO[e.kind].isBoss) e.slowTimer = Math.max(e.slowTimer, 3.5);
      }
    } else if (id === 'ashIchorRain') {
      this.activeEvent = { id, remaining: 16 };
      this.ashRiftTimer = 1.0;
    }
  }

  private releaseWeaponSpecial(mode: FocusMode): void {
    this.altCasts++;
    const forgeMult = 1 + this.weaponForgeLevel * 0.28 + this.transmutedCount * 0.15;
    const radiusMult = 1 + this.weaponForgeLevel * 0.15;
    const dmgBase = this.bonusDmgMult * forgeMult;
    const t = COPY[this.settings.lang];
    const forward = this.aimDirection();
    const origin = this.eyePosition().addScaledVector(forward, 0.72);
    origin.y -= 0.08;

    this.recoil = Math.max(this.recoil, 0.2);
    this.muzzleFlash = 1;
    this.shake = Math.max(this.shake, 0.28);
    this.shakeCrit = Math.max(this.shakeCrit, 0.34);
    this.critFovKick = Math.max(this.critFovKick, 2.0);
    this.audio.playWeaponSpecial(mode);

    if (mode === 'daggers') {
      // Rozbłysk Pieczęci: detonate all markStacks on enemies
      let detonated = 0;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.markStacks > 0) {
          const stacks = e.markStacks;
          e.markStacks = 0;
          detonated++;
          const d = (2.8 + stacks * 1.95) * dmgBase;
          this.spawnShockwave(e.pos, 0xff6e30, 3.2 * radiusMult, 0.38);
          this.spawnCritShockwave(e.pos, 2.2 * radiusMult, 0.3);
          this.damageEnemy(i, d, stacks >= 2, false, false, e.pos);
        }
      }
      if (detonated === 0) {
        // Radial dagger burst when no marks exist
        for (let i = 0; i < 8; i++) {
          const spread = (i - 3.5) * 0.14;
          const d = forward.clone();
          d.x += Math.cos(this.yaw) * spread;
          d.z -= Math.sin(this.yaw) * spread;
          d.normalize();
          this.spawnProjectile(origin, d, 37, 2.1 * dmgBase, true, false, 0.28, 0, 2, 0xff7b38, 1.25);
        }
      }
    } else if (mode === 'lance') {
      // Łańcuch Wyroku: arc lightning chain across up to 4 + forge targets
      const maxTargets = 4 + this.weaponForgeLevel;
      const ranked = this.enemies
        .map((e, idx) => ({ e, idx, dist: e.pos.distanceTo(this.playerPos) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, maxTargets)
        .sort((a, b) => b.idx - a.idx);
      let prevArcPos = origin.clone();
      for (const item of ranked) {
        const e = this.enemies[item.idx];
        if (!e) continue;
        const stacks = e.markStacks;
        e.markStacks = 0;
        e.slowTimer = Math.max(e.slowTimer, 2.6);
        this.spawnLightningArc(prevArcPos, e.pos, 0xc87cff, 0.24);
        prevArcPos = e.pos.clone();
        this.pulseImpactLight(e.pos, 0xc87cff, 5.2);
        this.spawnShockwave(e.pos, 0xc87cff, 3.5 * radiusMult, 0.4);
        this.spawnSparks(e.pos, 0xd8a8ff, 12);
        this.damageEnemy(item.idx, (6.8 + stacks * 0.9) * dmgBase, true, false, false, e.pos);
      }
    } else if (mode === 'scythe') {
      // Szarpnięcie Kości: pull nearby enemies forward and siphon vitality
      const pullCenter = this.playerPos.clone().addScaledVector(forward.clone().setY(0).normalize(), 3.6);
      let pulled = 0;
      const pullRadius = 13 * radiusMult;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.pos.distanceTo(this.playerPos) <= pullRadius + e.radius) {
          pulled++;
          e.markStacks = Math.min(6, e.markStacks + 2);
          e.slowTimer = Math.max(e.slowTimer, 2.8);
          if (!ENEMY_INFO[e.kind].isBoss) {
            _vecA.subVectors(pullCenter, e.pos).setY(0);
            const d = _vecA.length();
            if (d > 1.2) {
              e.pos.addScaledVector(_vecA.normalize(), Math.min(d * 0.72, 6.2));
            }
          }
          this.spawnShockwave(e.pos, 0x46efff, 2.6 * radiusMult, 0.34);
          this.damageEnemy(i, 5.4 * dmgBase, true, false, false, e.pos);
        }
      }
      if (pulled > 0) {
        this.hp = Math.min(this.maxHp, this.hp + Math.min(18, pulled * 2));
      }
    } else if (mode === 'emberstar') {
      // Zapłon Sadzy: ember blast + inner censer sanctuary light & restores Sanity
      const blastR = 9.5 * radiusMult;
      this.spawnShockwave(this.playerPos, 0xff9c2a, blastR, 0.52);
      this.spawnCritShockwave(this.playerPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 3.8 * radiusMult, 0.38);
      this.flameLightTimer = Math.max(this.flameLightTimer, 4.5);
      this.sanity = Math.min(100, this.sanity + 16);
      this.audio.playLanternToggle(true);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.pos.distanceTo(this.playerPos) <= blastR + e.radius) {
          const stacks = e.markStacks;
          e.markStacks = 0;
          e.slowTimer = Math.max(e.slowTimer, 2.2);
          this.damageEnemy(i, (6.2 + stacks * 1.1) * dmgBase, true, false, false, e.pos);
        }
      }
    } else if (mode === 'halberd') {
      // Sąd Katowski: massive sweeping executioner cleave + bleed
      const cleaveR = 11.5 * radiusMult;
      this.spawnShockwave(this.playerPos, 0xcc1b24, cleaveR, 0.48);
      this.spawnCritShockwave(this.playerPos.clone().add(new THREE.Vector3(0, 1.1, 0)), 4.2 * radiusMult, 0.36);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.pos.distanceTo(this.playerPos) <= cleaveR + e.radius) {
          const stacks = e.markStacks;
          e.markStacks = 0;
          e.bleedTimer = Math.max(e.bleedTimer, 4.5);
          e.bleedDps = Math.max(e.bleedDps, 2.5 * dmgBase);
          this.damageEnemy(i, (7.6 + stacks * 1.2) * dmgBase, true, false, false, e.pos);
        }
      }
    } else if (mode === 'mercurypistol') {
      // Grad Rtęci: 360-degree silver-mercury barrage around the player
      const ringCount = 12 + this.weaponForgeLevel * 2;
      for (let i = 0; i < ringCount; i++) {
        const ang = this.yaw + (i / ringCount) * Math.PI * 2;
        const d = new THREE.Vector3(-Math.sin(ang), 0, -Math.cos(ang));
        this.spawnProjectile(origin, d, 43, 3.1 * dmgBase, true, false, 0.24, 0, 2, 0xa9d5e6, 1.35);
      }
    } else if (mode === 'plaguebell') {
      // Dzwon Zarazy: Plague Requiem — stun, poison burn, + clear enemy bolts
      const bellR = 15.5 * radiusMult;
      this.bellPulse = 1;
      this.audio.playBell(0.38, 110);
      this.spawnShockwave(this.playerPos, 0x4ba870, bellR, 0.56);
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        if (!p.fromPlayer && p.pos.distanceTo(this.playerPos) <= bellR) {
          this.spawnSparks(p.pos, 0x4ba870, 5);
          this.removeProjectile(i);
        }
      }
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.pos.distanceTo(this.playerPos) <= bellR + e.radius) {
          e.slowTimer = Math.max(e.slowTimer, 4.5);
          e.burnTimer = Math.max(e.burnTimer, 5.0);
          e.burnDps = Math.max(e.burnDps, 2.2 * dmgBase);
          this.damageEnemy(i, (6.0 + e.markStacks * 1.1) * dmgBase, true, false, false, e.pos);
          e.markStacks = 0;
        }
      }
    } else if (mode === 'stormorb') {
      // Uderzenie Serca: clear enemy bolts, heavy slow, bell detonation
      const clearR = 16 * radiusMult;
      const hitR = 15 * radiusMult;
      this.bellPulse = 1;
      this.spawnShockwave(this.playerPos, 0x59ffa6, hitR, 0.56);
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        if (!p.fromPlayer && p.pos.distanceTo(this.playerPos) <= clearR) {
          this.spawnSparks(p.pos, 0x59ffa6, 5);
          this.removeProjectile(i);
        }
      }
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.pos.distanceTo(this.playerPos) <= hitR + e.radius) {
          const stacks = e.markStacks;
          e.markStacks = 0;
          e.slowTimer = Math.max(e.slowTimer, 4.2);
          this.damageEnemy(i, (5.8 + stacks * 1.2) * dmgBase, stacks > 0, false, false, e.pos);
        }
      }
    }

    this.addStyle(24, 'dualalt');
    this.showBanner(t.dualAltNames[mode], `AUTO · ${this.killstreakTarget}`, 'cyan', 1.4);
  }

  private createShopOffer(rerollCost = 35): ShopState {
    const pool = [...ALL_RELICS];
    const holyRelic = pool.splice(Math.floor(this.rng.next() * pool.length), 1)[0];
    const minorRelic = pool[Math.floor(this.rng.next() * pool.length)];
    const cursedId = ALL_CURSED[Math.floor(this.rng.next() * ALL_CURSED.length)];
    return {
      holyRelic,
      holyBought: false,
      holyCost: 120,
      minorRelic,
      minorBought: false,
      minorCost: 80,
      cursedId,
      cursedBought: false,
      forgeCost: 95 + this.weaponForgeLevel * 55,
      chaliceUsed: false,
      rerollCost,
      transmuteUsed: false,
    };
  }

  openBlackAltar(consumeToken = false): void {
    if (this.phase !== 'playing') return;
    if (consumeToken) {
      if (this.altarTokens <= 0) return;
      this.altarTokens--;
    }
    this.shopState = this.createShopOffer(35);
    this.phase = 'shop';
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.exitPointerLock();
    this.audio.playBell(0.32, 146.8);
    this.sayNarrator('shop', 2, 'violet');
    this.saveMidRun();
    this.emitHud();
  }

  closeBlackAltar(): void {
    if (this.phase !== 'shop') return;
    this.resetClock();
    this.phase = 'playing';
    this.shopState = null;
    this.lastTime = performance.now();
    this.saveMidRun();
    this.requestPointerLock();
    this.emitHud();
  }

  buyShopHolyRelic(): void {
    if (this.phase !== 'shop' || !this.shopState || this.shopState.holyBought) return;
    if (this.obols < this.shopState.holyCost) return;
    this.obols -= this.shopState.holyCost;
    this.shopState.holyBought = true;
    this.applyRelicEffect(this.shopState.holyRelic);
    this.maxHp += 20;
    this.hp = Math.min(this.maxHp, this.hp + 20);
    this.ward = Math.min(5, this.ward + 1);
    this.sanity = Math.min(100, this.sanity + 25);
    this.audio.playRelic();
    this.saveMidRun();
    this.emitHud();
  }

  buyShopMinorRelic(): void {
    if (this.phase !== 'shop' || !this.shopState || this.shopState.minorBought) return;
    if (this.obols < this.shopState.minorCost) return;
    this.obols -= this.shopState.minorCost;
    this.shopState.minorBought = true;
    this.applyRelicEffect(this.shopState.minorRelic);
    this.audio.playRelic();
    this.saveMidRun();
    this.emitHud();
  }

  buyShopCursedRelic(): void {
    if (this.phase !== 'shop' || !this.shopState || this.shopState.cursedBought) return;
    const id = this.shopState.cursedId;
    this.shopState.cursedBought = true;
    this.cursedRelics++;
    if (id === 'bloodChalice') {
      this.hp = Math.max(1, this.hp - 20);
      this.bonusDmgMult *= 1.35;
    } else if (id === 'madnessEye') {
      this.sanity = Math.max(1, this.sanity - 22);
      this.bonusCritBonus *= 1.3;
    } else if (id === 'boneSeal') {
      this.hp = Math.max(1, this.hp - 15);
      this.ward = Math.min(5, this.ward + 2);
      this.mode2Cooldown = 0;
    }
    this.audio.playBell(0.32, 110);
    this.sayNarrator('cursed', 1, 'violet');
    this.saveMidRun();
    this.emitHud();
  }

  buyShopForge(): void {
    if (this.phase !== 'shop' || !this.shopState) return;
    if (this.weaponForgeLevel >= 3 || this.obols < this.shopState.forgeCost) return;
    this.obols -= this.shopState.forgeCost;
    this.weaponForgeLevel++;
    this.mode2Cooldown = 0;
    this.shopState.forgeCost = 95 + this.weaponForgeLevel * 55;
    this.audio.playExecute();
    this.sayNarrator('forge', 2, 'gold');
    this.saveMidRun();
    this.emitHud();
  }

  buyShopChalice(choice: 'light' | 'ink'): void {
    if (this.phase !== 'shop' || !this.shopState || this.shopState.chaliceUsed) return;
    this.shopState.chaliceUsed = true;
    if (choice === 'light') {
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35));
      this.sanity = Math.min(100, this.sanity + 32);
      this.flameLightTimer = Math.max(this.flameLightTimer, 14);
      this.flashlightOn = true;
      this.audio.playBell(0.3, 196);
    } else {
      this.sanity = Math.max(1, this.sanity - 20);
      this.applyTransmutation();
      this.audio.playBell(0.28, 123.5);
    }
    this.saveMidRun();
    this.emitHud();
  }

  rerollShop(): void {
    if (this.phase !== 'shop' || !this.shopState) return;
    if (this.obols < this.shopState.rerollCost) return;
    this.obols -= this.shopState.rerollCost;
    const nextCost = this.shopState.rerollCost === 35 ? 60 : 95;
    const prevChalice = this.shopState.chaliceUsed;
    const prevTransmute = this.shopState.transmuteUsed;
    this.shopState = this.createShopOffer(nextCost);
    this.shopState.chaliceUsed = prevChalice;
    this.shopState.transmuteUsed = prevTransmute;
    this.audio.playUiClick();
    this.saveMidRun();
    this.emitHud();
  }

  buyShopTransmute(): void {
    if (this.phase !== 'shop' || !this.shopState || this.shopState.transmuteUsed) return;
    if (this.obols < 45 || this.sanity < 15) return;
    this.obols -= 45;
    this.sanity = Math.max(1, this.sanity - 15);
    this.shopState.transmuteUsed = true;
    this.applyTransmutation();
    this.audio.playBell(0.3, 138.6);
    this.saveMidRun();
    this.emitHud();
  }

  private applyTransmutation(): void {
    this.transmutedCount++;
    this.bonusDmgMult *= 1.18;
    this.mode2Cooldown = 0;
    const perk = giftOffers(this.perks, this.runConfig.hero, () => this.rng.next(), 1)[0];
    this.grantGift(perk);
    this.gauntlet.setFocusVisual(this.focusMode, this.isWeaponEvolved(), this.armory.skin, this.armory.chroma);
    this.refreshSynergies(true);
    this.sayNarrator('transmute', 2, 'violet');
  }

  private hasSynergy(id: SynergyId): boolean {
    return this.activeSynergies.includes(id);
  }

  private tryTriggerSynergy(id: SynergyId): boolean {
    if (!this.hasSynergy(id)) return false;
    const def = SYNERGY_MAP[id];
    const cd = this.synergyIcd[id] ?? 0;
    if (cd > 0) return false;
    if (def.procCoefficient < 1 && this.rng.next() > def.procCoefficient) return false;
    if (def.icd > 0) this.synergyIcd[id] = def.icd;
    this.synergyProcs++;
    return true;
  }

  private refreshSynergies(announce = true): void {
    const prev = new Set(this.activeSynergies);
    const next = computeActiveSynergies(this.perks);
    this.activeSynergies = next;
    if (!announce) return;
    for (const id of next) {
      if (!prev.has(id)) {
        const def = SYNERGY_MAP[id];
        const t = COPY[this.settings.lang];
        this.showBanner(t.synergyUnlocked, def.name[this.settings.lang], 'cyan', 2.6);
        this.audio.playRelic();
        this.sayNarrator('synergy', 2, 'cyan');
        break;
      }
    }
  }

  private resetTelemetry(): void {
    this.dmgWindowEvents = [];
    this.peakDps = 0;
    this.maxCombo = 0;
    this.totalDamageDealt = 0;
    this.critsLanded = 0;
    this.executesPerformed = 0;
    this.altCasts = 0;
    this.synergyProcs = 0;
    this.obolsEarned = 0;
    this.bestStyleIdx = 0;
    this.lastHitSource = null;
    this.postMortem = null;
    this.synergyIcd = {};
    this.activeSynergies = computeActiveSynergies(this.perks);
  }

  private spawnTrainingDummies(): void {
    const spots: Array<{ kind: EnemyKind; pos: THREE.Vector3 }> = [
      { kind: 'cultist', pos: new THREE.Vector3(-4.5, 0, -6) },
      { kind: 'ripper', pos: new THREE.Vector3(0, 0, -7.5) },
      { kind: 'rlyeh', pos: new THREE.Vector3(4.5, 0, -6) },
    ];
    for (const s of spots) {
      const exists = this.enemies.some((e) => e.pos.distanceTo(s.pos) < 2.2);
      if (!exists) {
        this.spawnEnemy(s.kind, s.pos);
        const added = this.enemies[this.enemies.length - 1];
        if (added) {
          added.maxHp = Math.max(added.maxHp, 38);
          added.hp = added.maxHp;
        }
      }
    }
  }

  private resetWeaponAmmoAndStage(): void {
    this.resetStageProgress();
    this.drawTime = this.fireCooldown = 0;
    this.specialization = null;
    this.talentReadyAt = this.talentUntil = 0;
    this.talentActivations=0;
    this.ammoMap = {
      daggers: FOCUS_META.daggers.magSize,
      lance: FOCUS_META.lance.magSize,
      scythe: FOCUS_META.scythe.magSize,
      emberstar: FOCUS_META.emberstar.magSize,
      stormorb: FOCUS_META.stormorb.magSize,
      halberd: FOCUS_META.halberd.magSize,
      mercurypistol: FOCUS_META.mercurypistol.magSize,
      plaguebell: FOCUS_META.plaguebell.magSize,
    };
    this.reloadingTimer = 0;
    this.mode2Cooldown = 0;
    this.perfectDodgeTimer = 0;
    this.flameLightTimer = 0;
    this.slots = [{weapon: HERO_META[this.runConfig.hero].startForm, spec: null}];
    this.nearWeaponDrop = null;
    this.dropKills = 0;
    this.eliteDrop = false;
    this.weaponDropTimer = DROP_SECONDS;
    this.resetChain();
    this.killstreakCount = 0;
    this.cataclysmDropCooldown = 0;
    this.portalActive = false;
    this.nearPortal = false;
    this.secretFound = false;
    this.nearSecret = false;
    this.secretWallHp = 3;
    this.arena.setPortalActive(false);
    this.arena.setSecretBroken(false);
    this.activeEvent = null;
    this.nextEventAt = this.elapsed + 36;
  }

  startTraining(config: RunConfig): void {
    if (!this.rendererReady) return;
    this.audio.unlock();
    this.clearEntities();
    this.trainingMode = true;
    this.trainingRespawnTimer = 0;
    this.runConfig = { ...config, madnessRank: 0 };
    this.arenaRadius = ARENA_CONSTANTS.radius;
    this.arena.rebuildLayout(this.settings.arenaStyle, 'classic');
    this.arena.applyTheme(this.settings.arenaStyle, this.scene, this.keyLight, this.hemiLight, this.rimLight);

    this.resetClock();
    this.phase = 'playing';
    this.showcaseBoss.group.visible = false;
    this.showcaseBoss.shadow.visible = false;
    this.showcaseHero.group.visible = false;
    this.showcaseShaft.visible = false;
    this.gauntlet.root.visible = true;
    this.elapsed = 0;
    this.wave = 1;
    this.kills = 0;
    this.score = 0;
    this.obols = 999;
    this.altarTokens = 5;
    this.mode2Cooldown = 0;
    this.killstreakCount = 0;
    this.weaponForgeLevel = 0;
    this.cursedRelics = 0;
    this.transmutedCount = 0;
    this.bonusDmgMult = 1.0;
    this.bonusCritBonus = 1.0;
    this.shopState = null;
    this.pendingShopTimer = 0;
    this.maxHp = 200;
    this.hp = 200;
    this.ward = 2;
    this.sanity = 100;
    this.mindState = 'neutral';
    this.deathsDoor = false;
    this.deathsDoorHits = 0;
    this.deathsDoorEntries = 0;
    this.deathblowResistBonus = 0;
    this.deathsDoorCinematic = null;
    this.supplies = { holyWater: 2, salt: 2, key: 2, bandage: 2 };
    this.curioState = null;
    this.campState = null;
    this.campCritBonus = 0;
    this.campReloadMult = 1.0;
    this.campSanityResist = 0;
    this.campAmbushPending = false;
    this.lastExpeditionWave = 0;
    this.flashlightOn = true;
    this.flashlight.intensity = 15.5;
    this.level = 4;
    this.gems = ARENA_CONSTANTS.tier3Gems;
    this.charges = 24;
    this.perks = { bloodchain: 1, anchor: 1, echo: 1, focus: 1 };
    this.amulets = [];
    this.amuletChoices = [];
    this.journey = beginJourney(this.settings.arenaStyle);
    this.refreshJourney();
    this.giftChoices = [];
    this.focusMode = config.hero ? HERO_META[config.hero].startForm : 'daggers';
    this.resetTelemetry();
    this.resetWeaponAmmoAndStage();
    this.gauntlet.setFocusVisual(this.focusMode, true, this.armory.skin, this.armory.chroma);

    this.playerPos.set(0, groundHeightAt(0, 7.5, this.arenaRadius, this.settings.arenaStyle), 7.5);
    this.playerVel.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.grounded = true;
    this.invulnTimer = 0.5;
    this.showcaseBoss.group.visible = false;
    this.showcaseBoss.shadow.visible = false;
    this.showcaseHero.group.visible = false;
    this.showcaseShaft.visible = false;
    this.gauntlet.root.visible = true;
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.placeStageMarkers();
    this.spawnTrainingDummies();

    const t = COPY[this.settings.lang];
    this.showBanner(t.trainingBanner, t.trainingSub, 'cyan', 3.4);
    this.requestPointerLock();
    this.emitHud();
  }

  startRun(config: RunConfig): void {
    if (!this.rendererReady) return;
    this.audio.unlock();
    this.clearEntities();
    this.trainingMode = false;
    this.seenFilms = 0;
    this.runConfig = { ...config };
    this.arenaRadius = config.arenaSize === 'wide' ? ARENA_CONSTANTS.wideRadius : ARENA_CONSTANTS.radius;
    this.arena.rebuildLayout(this.settings.arenaStyle, config.arenaSize);
    this.arena.applyTheme(this.settings.arenaStyle, this.scene, this.keyLight, this.hemiLight, this.rimLight);

    const seed = config.mode === 'daily' ? dailySeed() : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    this.runId = crypto.randomUUID?.() ?? `${Date.now()}-${seed}`;
    this.shotParity = 0;
    this.nextVolley = 0;
    this.resetStageProgress();
    this.ashRiftTimer = 0;
    this.weatherPrev = 'none';
    this.checkpointAt = 0;
    this.currentSeed = seed;
    this.rng.reseed(seed);
    this.nextEnemyId = 1;

    const hero = HERO_META[config.hero];
    this.resetClock();
    this.phase = 'playing';
    this.showcaseBoss.group.visible = false;
    this.showcaseBoss.shadow.visible = false;
    this.showcaseHero.group.visible = false;
    this.showcaseShaft.visible = false;
    this.gauntlet.root.visible = true;
    this.deathReason = 'hp';
    this.isNewRecord = false;
    this.lastEssenceEarned = 0;
    this.elapsed = (config.startWave - 1) * 24;
    this.wave = config.startWave;
    this.kills = 0;
    this.score = 0;
    this.obols = 0;
    this.weaponForgeLevel = 0;
    this.cursedRelics = 0;
    this.transmutedCount = 0;
    this.bonusDmgMult = 1.0;
    this.bonusCritBonus = 1.0;
    this.altarTokens = 0;
    this.shopState = null;
    this.pendingShopTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.sanity = 100;
    this.mindState = 'neutral';
    this.inLight = true;
    this.flashlightOn = true;
    this.flashlight.intensity = 15.5;
    this.styleScore = 0;
    this.lastStyleTag = '';
    this.styleDecayDelay = 0;
    this.execTargetId = null;
    this.execRing.visible = false;
    this.hitStopTimer = 0;
    this.narratorCaption = null;
    this.narratorTimer = 0;
    this.narratorCooldown = 0;
    this.narratorPacing.newRun();
    this.deathsDoor = false;
    this.deathsDoorHits = 0;
    this.deathsDoorEntries = 0;
    this.deathblowResistBonus = 0;
    this.deathsDoorCinematic = null;
    this.supplies = { holyWater: 1, salt: 1, key: 1, bandage: 1 };
    this.curioState = null;
    this.campState = null;
    this.campCritBonus = 0;
    this.campReloadMult = 1.0;
    this.campSanityResist = 0;
    this.campAmbushPending = false;
    this.lastExpeditionWave = 0;
    this.maxHp = 100 + hero.bonusHp + (this.skillTree.ironVessel ?? 0) * 15;
    this.hp = this.maxHp;
    this.ward = Math.min(3, (hero.startsWithWard ? 1 : 0) + (this.skillTree.wardborn ?? 0));
    this.veilActive = false;
    this.hasteRemaining = 0;
    this.gravityRemaining = 0;
    this.bloodfuryRemaining = 0;
    this.chronoRemaining = 0;
    this.resetChain();
    this.killstreakCount = 0;
    this.level = config.startWave >= 5 ? 3 : config.startWave >= 3 ? 2 : 1;
    this.gems = this.level === 3 ? ARENA_CONSTANTS.tier3Gems : this.level === 2 ? ARENA_CONSTANTS.tier2Gems : 0;
    this.charges = this.level >= 3 ? 6 : 0;
    this.perks = {};
    this.amulets = [];
    this.amuletChoices = [];
    this.journey = beginJourney(this.settings.arenaStyle);
    this.refreshJourney();
    this.giftChoices = [];
    this.resetTelemetry();
    this.resetWeaponAmmoAndStage();
    this.focusMode = hero.startForm;
    this.gauntlet.setFocusVisual(this.focusMode, false, this.armory.skin, this.armory.chroma);

    const startZ = Math.min(12, this.arenaRadius * 0.42);
    this.playerPos.set(0, groundHeightAt(0, startZ, this.arenaRadius, this.settings.arenaStyle), startZ);
    this.playerVel.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.recoil = 0;
    this.recoilPitch = 0;
    this.recoilRoll = 0;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 0.9;
    this.fireCooldown = 0;
    this.homingCooldown = 0;
    this.quietTimer = 0;
    this.damageFlash = 0;
    this.hitFlash = 0;
    this.critFlash = 0;
    this.headshotFlash = 0;
    this.pickupFlash = 0;
    this.shake = 0;
    this.shakeCrit = 0;
    this.critFovKick = 0;
    this.popups = [];

    this.spawnTimer = 0.7;
    this.relicTimer = ARENA_CONSTANTS.relicInterval * 0.6;
    const bossFreq = config.mode === 'bossrush' || config.frequentBosses;
    this.nextVeilBossAt = this.elapsed + (bossFreq ? 16 : 64);
    this.nextOracleBossAt = this.elapsed + (bossFreq ? 52 : 102);
    this.bossesSpawned = 0;

    if (config.weatherPref === 'ashen' || config.weatherPref === 'blood') {
      this.weatherKind = config.weatherPref;
      this.weatherPhase = 'active';
      this.weatherDeadline = this.elapsed + 99999;
    } else {
      this.weatherKind = 'none';
      this.weatherPhase = 'clear';
      this.nextWeatherAt = this.elapsed + 36;
      this.weatherMat.opacity = 0;
    }

    this.showcaseBoss.group.visible = false;
    this.showcaseBoss.shadow.visible = false;
    this.showcaseHero.group.visible = false;
    this.showcaseShaft.visible = false;
    this.gauntlet.root.visible = true;

    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.bellPulse = 1;
    this.audio.playBell(0.26, 130.8);
    this.locationIntroBanner = { locationId: this.settings.arenaStyle, life: 3.8 };

    if (this.settings.arenaStyle === 'hub') {
      this.portalActive = true;
      this.arena.setPortalActive(true);
    } else if (this.settings.arenaStyle === 'city') {
      this.spawnEnemy('oracleboss');
    } else {
      this.spawnBiomeOpening(true);
    }

    this.placeStageMarkers();
    const t = COPY[this.settings.lang];
    this.showBanner(`${t.wavePrefix} ${this.wave}`, `${t.heroes[config.hero].name} · ${t.modes[config.mode].label}`, 'gold', 2.6);
    if (!this.pendingIntro) this.sayNarrator('start', 2, 'gold');
    this.saveMidRun();
    this.requestPointerLock();
    this.emitHud();
  }

  resumeMidRun(saved: MidRunSave): void {
    if (!this.rendererReady) return;
    this.audio.unlock();
    this.clearEntities();
    this.trainingMode = false;
    this.seenFilms = 0;
    this.runConfig = { ...saved.runConfig };
    this.settings = { ...this.settings, arenaStyle: saved.arenaStyle };
    this.arenaRadius = saved.runConfig.arenaSize === 'wide' ? ARENA_CONSTANTS.wideRadius : ARENA_CONSTANTS.radius;
    this.arena.rebuildLayout(saved.arenaStyle, saved.runConfig.arenaSize);
    this.arena.applyTheme(saved.arenaStyle, this.scene, this.keyLight, this.hemiLight, this.rimLight);

    this.runId = saved.runId ?? `legacy-${saved.seed}-${saved.savedAtUtc}`;
    this.checkpointAt = saved.elapsed + 10;
    this.currentSeed = saved.seed;
    this.rng.reseed(saved.seed);

    this.resetClock();
    this.phase = 'playing';
    this.showcaseBoss.group.visible = false;
    this.showcaseBoss.shadow.visible = false;
    this.showcaseHero.group.visible = false;
    this.showcaseShaft.visible = false;
    this.gauntlet.root.visible = true;
    this.deathReason = 'hp';
    this.isNewRecord = false;
    this.lastEssenceEarned = 0;
    this.elapsed = saved.elapsed;
    this.wave = saved.wave;
    this.kills = saved.kills;
    this.score = saved.score;
    this.obols = saved.obols;
    this.weaponForgeLevel = saved.weaponForgeLevel ?? 0;
    this.cursedRelics = saved.cursedRelics ?? 0;
    this.transmutedCount = saved.transmutedCount ?? 0;
    this.bonusDmgMult = saved.bonusDmgMult ?? 1.0;
    this.bonusCritBonus = saved.bonusCritBonus ?? 1.0;
    this.altarTokens = saved.altarTokens ?? 0;
    this.shopState = null;
    this.pendingShopTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxHp = saved.maxHp;
    this.hp = Math.min(saved.maxHp, saved.hp);
    this.ward = saved.ward;
    this.sanity = saved.sanity;
    this.mindState = saved.mindState;
    this.flashlightOn = true;
    this.flashlight.intensity = 15.5;
    this.styleScore = 0;
    this.lastStyleTag = '';
    this.execTargetId = null;
    this.execRing.visible = false;
    this.hitStopTimer = 0;
    this.veilActive = false;
    this.hasteRemaining = 0;
    this.gravityRemaining = 0;
    this.bloodfuryRemaining = 0;
    this.chronoRemaining = 0;
    this.resetChain();
    this.level = saved.level;
    this.gems = saved.gems;
    this.charges = saved.charges;
    this.perks = { ...saved.perks };
    this.amulets = [...(saved.amulets ?? [])];
    this.amuletChoices = [];
    this.journey = beginJourney(saved.arenaStyle, saved.circleStage);
    this.giftChoices = [];
    this.resetTelemetry();
    this.resetWeaponAmmoAndStage();
    this.focusMode = saved.focusMode;
    this.slots = restoreSlots(this.focusMode, HERO_META[this.runConfig.hero].startForm);
    this.bossesSpawned = saved.bossesSpawned;
    this.gauntlet.setFocusVisual(this.focusMode, this.isWeaponEvolved(), this.armory.skin, this.armory.chroma);

    const startZ = Math.min(12, this.arenaRadius * 0.42);
    this.playerPos.set(0, groundHeightAt(0, startZ, this.arenaRadius, saved.arenaStyle), startZ);
    this.playerVel.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.recoil = 0;
    this.recoilPitch = 0;
    this.recoilRoll = 0;
    this.headshotFlash = 0;
    this.grounded = true;
    this.invulnTimer = 1.4;
    this.dashCooldown = 0;
    this.spawnTimer = 1.1;
    this.relicTimer = ARENA_CONSTANTS.relicInterval * 0.7;
    this.nextVeilBossAt = this.elapsed + 36;
    this.nextOracleBossAt = this.elapsed + 72;

    this.showcaseBoss.group.visible = false;
    this.showcaseBoss.shadow.visible = false;
    this.showcaseHero.group.visible = false;
    this.showcaseShaft.visible = false;
    this.gauntlet.root.visible = true;
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.bellPulse = 1;
    this.audio.playBell(0.26, 155.6);

    if (saved.checkpoint) {
      this.restoreCheckpoint(saved.checkpoint);
    } else {
      this.killstreakCount = recoverLegacySpecialKills(saved.novaCharge);
      this.spawnEnemy('cultist');
      this.spawnEnemy('squid');
      if (this.wave >= 3) this.spawnEnemy('ripper');
      this.refreshSynergies(false);
    }
    this.gauntlet.setFocusVisual(this.focusMode, this.isWeaponEvolved(), this.armory.skin, this.armory.chroma);

    this.refreshJourney();
    if (saved.arenaStyle === 'hub' || this.journey.finished) {
      this.portalActive = true;
      this.arena.setPortalActive(true);
    } else if (saved.arenaStyle === 'city' && !this.enemies.some(e => e.kind === 'oracleboss')) {
      this.portalActive = false;
      this.arena.setPortalActive(false);
      this.phase = 'playing';
      this.spawnEnemy('oracleboss');
    }
    this.placeStageMarkers();
    const t = COPY[this.settings.lang];
    this.showBanner(`${t.resumeRun} · ${t.wave} ${this.wave}`, `${t.obols}: ${this.obols}`, 'cyan', 2.4);
    this.sayNarrator('resumed', 2, 'cyan');
    if (this.phase === 'playing') this.requestPointerLock();
    this.emitHud();
  }

  private checkpointState() {
    return {
      seenFilms: this.seenFilms,
      yaw: this.yaw,
      pitch: this.pitch,
      grounded: this.grounded,
      coyoteTimer: this.coyoteTimer,
      jumpBufferTimer: this.jumpBufferTimer,
      dashTimer: this.dashTimer,
      dashCooldown: this.dashCooldown,
      invulnTimer: this.invulnTimer,
      hitStopTimer: this.hitStopTimer,
      bobPhase: this.bobPhase,
      drawTime: this.drawTime,
      recoil: this.recoil,
      recoilPitch: this.recoilPitch,
      recoilRoll: this.recoilRoll,
      shopState: this.shopState,
      pendingShopTimer: this.pendingShopTimer,
      activeSynergies: this.activeSynergies,
      synergyIcd: this.synergyIcd,
      dmgWindowEvents: this.dmgWindowEvents,
      peakDps: this.peakDps,
      maxCombo: this.maxCombo,
      totalDamageDealt: this.totalDamageDealt,
      critsLanded: this.critsLanded,
      executesPerformed: this.executesPerformed,
      altCasts: this.altCasts,
      synergyProcs: this.synergyProcs,
      obolsEarned: this.obolsEarned,
      bestStyleIdx: this.bestStyleIdx,
      lastHitSource: this.lastHitSource,
      combo: this.combo,
      comboTimer: this.comboTimer,
      inLight: this.inLight,
      flashlightOn: this.flashlightOn,
      styleScore: this.styleScore,
      lastStyleTag: this.lastStyleTag,
      styleDecayDelay: this.styleDecayDelay,
      veilActive: this.veilActive,
      specialization: this.specialization,
      talentActivations:this.talentActivations,
      talentUntil:this.talentUntil,
      talentReadyAt:this.talentReadyAt,
      hasteRemaining: this.hasteRemaining,
      gravityRemaining: this.gravityRemaining,
      bloodfuryRemaining: this.bloodfuryRemaining,
      chronoRemaining: this.chronoRemaining,
      fireCooldown: this.fireCooldown,
      mode2Cooldown: this.mode2Cooldown,
      homingCooldown: this.homingCooldown,
      quietTimer: this.quietTimer,
      shotParity: this.shotParity,
      ammoMap: this.ammoMap,
      reloadingTimer: this.reloadingTimer,
      reloadTotal: this.reloadTotal,
      perfectDodgeTimer: this.perfectDodgeTimer,
      flameLightTimer: this.flameLightTimer,
      amuletChoices: this.amuletChoices,
      portalActive: this.portalActive,
      secretFound: this.secretFound,
      secretWallHp: this.secretWallHp,
      activeEvent: this.activeEvent,
      nextEventAt: this.nextEventAt,
      ashRiftTimer: this.ashRiftTimer,
      giftChoices: this.giftChoices,
      giftReason: this.giftReason,
      weaponDropTimer: this.weaponDropTimer,
      dropKills: this.dropKills,
      eliteDrop: this.eliteDrop,
      killstreakCount: this.killstreakCount,
      pendingSpecial: this.pendingSpecial,
      echoWeapon: this.echoWeapon,
      echoDelay: this.echoDelay,
      executionWindow: this.executionWindow,
      cataclysmDropCooldown: this.cataclysmDropCooldown,
      deathsDoor: this.deathsDoor,
      deathsDoorHits: this.deathsDoorHits,
      deathsDoorEntries: this.deathsDoorEntries,
      deathblowResistBonus: this.deathblowResistBonus,
      deathsDoorCinematic: this.deathsDoorCinematic,
      supplies: this.supplies,
      curioState: this.curioState,
      campState: this.campState,
      campCritBonus: this.campCritBonus,
      campReloadMult: this.campReloadMult,
      campSanityResist: this.campSanityResist,
      campAmbushPending: this.campAmbushPending,
      lastExpeditionWave: this.lastExpeditionWave,
      nextEnemyId: this.nextEnemyId,
      spawnTimer: this.spawnTimer,
      nextVolley: this.nextVolley,
      stageKills: this.stageKills,
      stageGuardians:this.stageGuardians,stageSeconds:this.stageSeconds,stageHold:this.stageHold,stagePrecision:this.stagePrecision,stageElite:this.stageElite,
      journey: this.journey,
      relicTimer: this.relicTimer,
      nextVeilBossAt: this.nextVeilBossAt,
      nextOracleBossAt: this.nextOracleBossAt,
      weatherKind: this.weatherKind,
      weatherPhase: this.weatherPhase,
      weatherDeadline: this.weatherDeadline,
      nextWeatherAt: this.nextWeatherAt,
      weatherPrev: this.weatherPrev,
    };
  }

  captureCheckpoint() {
    return {
      state: this.checkpointState(),
      echoMemory: structuredClone(this.echoMemory),
      phase: this.film ? (this.film.ending ? 'circlemap' as const : 'playing' as const) : this.phase,
      playerPos: this.playerPos.toArray(),
      playerVel: this.playerVel.toArray(),
      dashDir: this.dashDir.toArray(),
      weapons: this.slots.map(s => ({...s})),
      secretBroken: this.arena.secretBroken,
      rng: this.rng.snapshot(),
      enemies: this.enemies.map(({bundle, pos, chargeDir, ...e}) => ({
        ...e, pos: pos.toArray(), chargeDir: chargeDir.toArray(),
      })),
      projectiles: this.projectiles.map(({group, core, halo, pos, prevPos, vel, hitIds, trailAnchor, ...p}) => ({
        ...p, pos: pos.toArray(), vel: vel.toArray(), hitIds: [...hitIds],
      })),
      gems: this.gemsList.map(({mesh, pos, vel, ...g}) => ({...g, pos: pos.toArray(), vel: vel.toArray()})),
      relics: this.relics.map(({kind, age, pos}) => ({kind, age, pos: pos.toArray()})),
      drops: this.weaponDrops.map(({spec, age, pos}) => ({spec, age, pos: pos.toArray()})),
      shards: this.cataclysmDrops.map(({age, pos}) => ({age, pos: pos.toArray()})),
      holes: this.blackHoles.map(({group, core, ring, pos, ...h}) => ({...h, pos: pos.toArray()})),
    };
  }

  private restoreCheckpoint(c: NonNullable<MidRunSave['checkpoint']>) {
    const vector = (coords: number[]) => new THREE.Vector3().fromArray(coords);
    this.playerPos.fromArray(c.playerPos);
    this.playerVel.fromArray(c.playerVel);
    this.dashDir.fromArray(c.dashDir);
    this.slots = restoreSlots(this.focusMode, HERO_META[this.runConfig.hero].startForm, c.weapons);
    // Only assign fields from the engine's allowlist, never arbitrary keys from storage.
    const state = this.checkpointState();
    for (const key of Object.keys(state) as Array<keyof typeof state>) {
      if (Object.hasOwn(c.state, key)) Object.assign(state, { [key]: c.state[key] });
    }
    Object.assign(this, state);
    this.echoMemory = c.echoMemory ? structuredClone(c.echoMemory) : forgetEcho();
    this.bellEcho.update(this.echoMemory.walk, this.playerPos, this.settings.reduceMotion);
    this.talentActivations=creditNaturalTalent(Number(c.state.talentActivations??0),false);
    // Legacy grounded checkpoints may store a height from the old uneven disc.
    if(this.grounded) {this.playerPos.y=0;this.playerVel.y=0;}
    this.arena.setSecretBroken(c.secretBroken);
    this.arena.setPortalActive(this.portalActive);
    this.flashlight.intensity = this.flashlightOn ? 15.5 : 0;
    this.camera.position.copy(this.eyePosition());
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    for (const {pos, chargeDir, ...e} of c.enemies) {
      const bundle = buildEnemyModel(e.kind, this.tex, e.id);
      bundle.group.position.fromArray(pos);
      bundle.shadow.position.set(pos[0], groundHeightAt(pos[0], pos[2], this.arenaRadius, this.settings.arenaStyle) + 0.04, pos[2]);
      bundle.parts.orbitEyes?.forEach((eye, i) => { eye.visible = e.eyeState?.[i] ?? true; });
      this.scene.add(bundle.group, bundle.shadow);
      if (bundle.telegraphRing) this.scene.add(bundle.telegraphRing);
      const restoredEnemy = {...e, bundle, pos: vector(pos), chargeDir: vector(chargeDir)};
      this.enemies.push(restoredEnemy);
      if (restoredEnemy.kind === 'centipede') this.activateCentipedeAsset(restoredEnemy);
      else if(restoredEnemy.kind==='brute')this.activateBruteAsset(restoredEnemy);
      else if(restoredEnemy.kind==='hound')this.activateHoundAsset(restoredEnemy);
      else if(restoredEnemy.kind==='ripper')this.activateRipperAsset(restoredEnemy);
      else if(restoredEnemy.kind==='arachnid')this.activateArachnidAsset(restoredEnemy);
      else if(restoredEnemy.kind==='rlyeh')this.activateRlyehAsset(restoredEnemy);
    }
    for (const {pos, vel, hitIds, ...p} of c.projectiles) {
      const speed = vector(vel).length();
      this.spawnProjectile(vector(pos), vector(vel).normalize(), speed, p.damage, p.fromPlayer,
        p.guided, p.radius, p.splashRadius, p.pierce, p.color, p.critBonus, p.chillOnHit,
        p.weaponKind, p.knockback, p.chainArc, true);
      const shot = this.projectiles.at(-1)!;
      shot.vel.fromArray(vel);
      shot.trailAnchor.copy(shot.pos);
      shot.hitIds = new Set(hitIds);
      shot.effects = p.effects ?? shot.effects;
      shot.life = p.life;
      shot.maxLife = p.maxLife;
    }
    for (const g of c.gems) {
      this.spawnGem(vector(g.pos), g.value);
      const gem = this.gemsList.at(-1)!;
      gem.pos.fromArray(g.pos);
      gem.vel.fromArray(g.vel);
      gem.age = g.age;
      gem.phase = g.phase;
    }
    for (const {kind, age, pos} of c.relics) {
      const group = buildRelicModel(kind, this.tex);
      group.position.fromArray(pos);
      this.scene.add(group);
      this.relics.push({kind, age, pos: vector(pos), group});
    }
    for (const {spec, age, pos} of c.drops) {
      const group = buildWeaponDropModel(spec, this.tex, this.gauntlet.weaponForms[spec.weapon]);
      group.position.fromArray(pos);
      group.rotation.y=Math.atan2(this.playerPos.x-pos[0],this.playerPos.z-pos[2]);
      this.scene.add(group);
      this.weaponDrops.push({spec, age, pos: vector(pos), group});
    }
    for (const shard of c.shards) {
      if(shard.age<SHARD_LIFETIME)this.spawnCataclysmDrop(vector(shard.pos),shard.age,true);
    }
    for (const {pos, ...h} of c.holes) {
      const mesh = buildBlackHoleMesh();
      mesh.group.position.fromArray(pos);
      this.scene.add(mesh.group);
      this.blackHoles.push({...h, ...mesh, pos: vector(pos)});
    }
    this.updateEnemyDetail(0,true);
    this.rng.reseed(c.rng);
    if (['gift', 'shop', 'camp', 'curio', 'amulet', 'circlemap', 'deathsdoor'].includes(c.phase)) this.phase = c.phase;
  }

  saveMidRun(): void {
    if (this.trainingMode) return;
    if (!this.runId || this.phase === 'title' || this.phase === 'gameover') return;
    if (this.hp <= 0) return;
    saveMidRunSave({
      schemaVersion: 3,
      runId: this.runId,
      checkpoint: this.captureCheckpoint(),
      savedAtUtc: new Date().toISOString(),
      runConfig: { ...this.runConfig },
      arenaStyle: this.settings.arenaStyle,
      elapsed: this.elapsed,
      wave: this.wave,
      kills: this.kills,
      score: this.score,
      hp: this.hp,
      maxHp: this.maxHp,
      ward: this.ward,
      sanity: this.sanity,
      mindState: this.mindState,
      obols: this.obols,
      level: this.level,
      gems: this.gems,
      charges: this.charges,
      focusMode: this.focusMode,
      perks: { ...this.perks },
      amulets: [...this.amulets],
      circleStage: this.circleStage,
      novaCharge: Math.min(100, this.killstreakCount * 100 / this.killstreakTarget),
      litBraziers: [],
      bossesSpawned: this.bossesSpawned,
      seed: this.currentSeed,
      altCharge: Math.min(100, this.killstreakCount * 100 / this.killstreakTarget),
      weaponForgeLevel: this.weaponForgeLevel,
      cursedRelics: this.cursedRelics,
      transmutedCount: this.transmutedCount,
      bonusDmgMult: this.bonusDmgMult,
      bonusCritBonus: this.bonusCritBonus,
      altarTokens: this.altarTokens,
    });
  }

  pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.saveMidRun();
    this.phase = 'paused';
    this.flashlight.intensity = 0;
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.exitPointerLock();
    this.emitHud();
  }

  resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.resetClock();
    this.phase = 'playing';
    this.flashlight.intensity = this.flashlightOn ? 15.5 : 0;
    this.lastTime = performance.now();
    this.requestPointerLock();
    this.emitHud();
  }

  returnToTitle(): void {
    this.saveMidRun();
    this.clearEntities();
    this.execTargetId = null;
    this.execRing.visible = false;
    this.shopState = null;
    this.phase = 'title';
    this.audio.narrator.stop();
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.showcaseBoss.group.visible = true;
    this.showcaseBoss.shadow.visible = true;
    this.showcaseHero.group.visible = true;
    this.showcaseShaft.visible = true;
    this.gauntlet.root.visible = false;
    this.bossLight.intensity = 0;
    this.handLight.intensity = 0;
    this.flashlight.intensity = 0;
    this.banner = null;
    this.narratorCaption = null;
    this.exitPointerLock();
    this.emitHud();
  }

  retireRun(): void {
    if (this.trainingMode) {
      this.returnToTitle();
      this.trainingMode = false;
      return;
    }
    if (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'gift' || this.phase === 'shop') {
      this.endRun('retire');
    }
  }

  selectGift(perk: PerkKind): void {
    if (this.phase !== 'gift' || !this.giftChoices.includes(perk)) return;
    if (this.level >= 2 && !this.specialization) {
      this.specialization = SPECIALIZATIONS[this.giftChoices.indexOf(perk)].id;
    }
    const upgraded = this.grantGift(perk);
    this.audio.playRelic();
    this.refreshSynergies(true);
    this.gauntlet.setFocusVisual(this.focusMode, this.isWeaponEvolved(), this.armory.skin, this.armory.chroma);
    this.resetClock();
    this.phase = 'playing';
    this.giftChoices = [];
    this.saveMidRun();
    this.lastTime = performance.now();
    const info = COPY[this.settings.lang].perks[perk];
    this.showBanner(upgraded ? info.name : `+${EXHAUSTED_GIFT_OBOLS} ${this.settings.lang === 'pl' ? 'oboli' : 'obols'}`, upgraded ? info.desc : undefined, 'gold', 2.4);
    this.requestPointerLock();
    this.emitHud();
  }

  private grantGift(perk?: PerkKind): boolean {
    if (!perk || !canUpgrade(perk, this.perks)) {
      this.obols += EXHAUSTED_GIFT_OBOLS;
      this.obolsEarned += EXHAUSTED_GIFT_OBOLS;
      return false;
    }
    this.perks[perk] = (this.perks[perk] ?? 0) + 1;
    if (perk === 'ward') this.ward = Math.min(5, this.ward + 1);
    if (perk === 'bastion') {
      this.maxHp += 25;
      this.hp = Math.min(this.maxHp, this.hp + 25);
    }
    return true;
  }

  private openGiftSelection(reason: 'tier' | 'wave'): void {
    const picked = giftOffers(this.perks, this.runConfig.hero, () => this.rng.next());
    if (!picked.length) {
      this.grantGift();
      this.showBanner(`+${EXHAUSTED_GIFT_OBOLS} ${this.settings.lang === 'pl' ? 'oboli' : 'obols'}`, undefined, 'gold', 2.4);
      this.saveMidRun();
      return;
    }
    this.giftChoices = picked;
    this.giftReason = reason;
    this.phase = 'gift';
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.exitPointerLock();
    this.saveMidRun();
    this.emitHud();
  }

  private endRun(reason: 'hp' | 'fall' | 'retire'): void {
    if (this.trainingMode) {
      this.returnToTitle();
      this.trainingMode = false;
      return;
    }
    if (this.phase === 'gameover') return;
    this.phase = 'gameover';
    this.deathReason = reason;
    this.execTargetId = null;
    this.execRing.visible = false;
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.exitPointerLock();
    this.postMortem = {
      peakDps: Math.round(this.peakDps),
      maxCombo: this.maxCombo,
      totalDamageDealt: Math.round(this.totalDamageDealt),
      critsLanded: this.critsLanded,
      executesPerformed: this.executesPerformed,
      altCasts: this.altCasts,
      synergyProcs: this.synergyProcs,
      obolsEarned: this.obolsEarned,
      bestStyleRank: STYLE_RANK_ORDER[this.bestStyleIdx] ?? 'D',
      madnessRank: this.runConfig.madnessRank ?? 0,
      activeSynergies: [...this.activeSynergies],
      lastHitSource: reason === 'hp' ? this.lastHitSource : null,
    };
    if (reason === 'hp' || reason === 'fall') {
      this.audio.playBell(0.36, 98);
      this.sayNarrator('death', 0, 'crimson');
    }
    const result = this.callbacks.onRunComplete({
      runId: this.runId,
      config: this.runConfig,
      time: this.elapsed,
      kills: this.kills,
      wave: this.wave,
      score: Math.round(this.score),
      hero: this.runConfig.hero,
      reason,
      madnessRank: this.runConfig.madnessRank ?? 0,
    });
    clearMidRunSave();
    this.isNewRecord = result.isNewRecord;
    this.lastEssenceEarned = result.essenceEarned;
    if (result.isNewRecord) this.bestTime = this.elapsed;
    this.emitHud();
  }

  private showBanner(text: string, subtext: string | undefined, tone: NonNullable<HudSnapshot['banner']>['tone'], duration: number): void {
    this.banner = { text, subtext, tone };
    this.bannerTimer = duration;
  }

  private clearEntities(): void {
    this.film?.dispose();
    this.film = null;
    this.pendingIntro = null;
    this.counterFlash = 0;
    this.echoMemory = forgetEcho();
    this.bellEcho.root.visible = false;
    for (const e of this.enemies) {
      this.scene.remove(e.bundle.group, e.bundle.shadow);
      if (e.bundle.telegraphRing) this.scene.remove(e.bundle.telegraphRing);
      releaseTree(e.bundle.group);
      releaseTree(e.bundle.shadow);
      if (e.bundle.telegraphRing) releaseTree(e.bundle.telegraphRing);
    }
    this.enemies = [];
    for (const p of this.projectiles) {
      this.scene.remove(p.group);
      p.group.visible = false;
      this.projPool.push({ group: p.group, core: p.core, halo: p.halo });
    }
    this.projectiles = [];
    this.weaponImpacts?.clear();
    for (const arc of this.lightningArcs) {
      this.scene.remove(arc.line);
      arc.line.geometry.dispose();
      (arc.line.material as THREE.Material).dispose();
    }
    this.lightningArcs = [];
    for (const sm of this.smokes) {
      this.scene.remove(sm.sprite);
      sm.sprite.visible = false;
      this.smokePool.push(sm.sprite);
    }
    this.smokes = [];
    for (const g of this.gemsList) {
      this.scene.remove(g.mesh);
      (g.mesh.material as THREE.Material).dispose();
    }
    this.gemsList = [];
    for (const r of this.relics) { this.scene.remove(r.group); releaseTree(r.group); }
    this.relics = [];
    for (const s of this.sparks) this.emberPool.push(s.particle);
    for (const fw of this.fireWisps) this.emberPool.push(fw.particle);
    this.sparks.length = this.fireWisps.length = 0;
    for (const bm of this.bloodMists) {
      this.scene.remove(bm.sprite);
      bm.sprite.visible = false;
      this.bloodMistPool.push(bm.sprite);
    }
    this.bloodMists = [];
    for (const w of this.shockwaves) {
      this.scene.remove(w.mesh);
      w.mesh.visible = false;
      this.shockwavePool.push(w.mesh);
    }
    this.shockwaves = [];
    for (const b of this.bloodDrops) {
      this.scene.remove(b.mesh);
      b.mesh.visible = false;
      this.bloodDropPool.push(b.mesh);
    }
    this.bloodDrops = [];
    for (const d of this.bloodDecals) {
      this.scene.remove(d.mesh);
      d.mesh.visible = false;
      this.bloodDecalPool.push(d.mesh);
    }
    this.bloodDecals = [];
    for (const cw of this.critWaves) {
      this.scene.remove(cw.group);
      cw.group.visible = false;
      this.critWavePool.push({
        group: cw.group,
        outerRing: cw.outerRing,
        innerRing: cw.innerRing,
        core: cw.core,
      });
    }
    this.critWaves = [];
    for (const bh of this.blackHoles) {
      this.scene.remove(bh.group);
      bh.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
    }
    this.blackHoles = [];
    for (const wd of this.weaponDrops) {
      this.scene.remove(wd.group);
      wd.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
    }
    this.weaponDrops = [];
    this.nearWeaponDrop = null;
    for (const cd of this.cataclysmDrops) {
      this.scene.remove(cd.group);
      cd.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
    }
    this.cataclysmDrops = [];
    this.popups = [];
    this.impactLightIntensity = 0;
    for (const slot of this.impactLights) {
      slot.intensity = 0;
      slot.light.intensity = 0;
    }
    for (const pl of this.projLights) {
      pl.intensity = 0;
    }
  }

  private beginFilm(kind: Film): void {
    if (this.film || this.trainingMode || (this.seenFilms & filmBit[kind])) return;
    this.seenFilms |= filmBit[kind];
    this.film = new Cinematic(kind, this.tex, this.scene.environment, this.settings.reduceMotion);
    this.phase = 'cinematic';
    this.keys.clear();
    this.fireBuffer.reset();
    this.touchLookId = null;
    this.dragLooking = this.mouseDown = this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.banner = null;
    this.locationIntroBanner = null;
    this.audio.playBell(.32, kind === 'veilboss' ? 98 : 164.8);
    this.sayNarrator(filmVoice[kind], 0, kind === 'oracleboss' ? 'cyan' : 'gold');
    this.saveMidRun();
    this.emitHud();
  }

  skipFilm(): void {
    const film = this.film;
    if (!film) return;
    this.film = null;
    this.phase = film.ending ? 'circlemap' : 'playing';
    film.dispose();
    this.audio.narrator.stop();
    this.narratorCaption = null;
    this.narratorTimer = 0;
    this.resetClock();
    if (!film.ending) {
      this.invulnTimer = Math.max(.65, this.invulnTimer);
      if (!this.pointerLocked) this.requestPointerLock();
    }
    this.emitHud();
  }

  private tick(): void {
    if (this.disposed) return;
    let rendered=false;
    try {
      const now = performance.now();
      // A covered or paused scene is decorative. Keep CPU/GPU available for menu input.
      if(document.hidden)return;
      if (this.pendingIntro && this.phase === 'playing') {
        const kind = this.pendingIntro;
        this.pendingIntro = null;
        if (this.enemies.some(e => e.kind === kind)) this.beginFilm(kind);
      }
      const changed=this.lastTickPhase!==this.phase||this.lastTickCovered!==this.menuCovered;
      if(!backgroundDue(this.phase,this.menuCovered,now-this.lastTime,changed))return;
      this.lastTickPhase=this.phase;this.lastTickCovered=this.menuCovered;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      if (this.film) {
        if (!this.rendererReady || this.contextLost) return;
        if (!changed) this.film.elapsed += Math.min(.25, Math.max(0,rawDt));
        if (this.film.elapsed >= this.film.duration) { this.skipFilm(); return; }
        try {
          this.renderer.updateFrame(Math.max(0, Math.min(.25, rawDt)));
          this.film.draw(this.renderer, this.camera.aspect);
          rendered = true;
        } catch (error) {
          console.warn('Cinematic unavailable', error);
          this.skipFilm();
        }
        return;
      }
      const dt = Math.max(0, Math.min(rawDt, (this.phase==='playing'||this.phase==='deathsdoor') ? .05 : .125));
      this.clockTime += dt;

      if (this.phase === 'playing' && !changed && this.rendererReady && !this.contextLost) {
        this.frames.record(rawDt * 1000);
        // Cap individual stalls in the governor only, keeping raw FPS and percentiles.
        if (rawDt > 0) {
          this.fpsSamples++;
          this.fpsTimer += rawDt;
          this.recentFrames.record(Math.min(100, rawDt * 1000));
        }
        if (this.fpsTimer >= .5 && this.fpsSamples >= 5) {
          const mean = 1000 * this.fpsTimer / this.fpsSamples;
          this.currentFps = Math.round(1000 / mean);
          if (!this.isSoftwareGl && this.settings.autoDpr) {
            const next = governResolution({ratio:this.dynamicDpr,bad:this.lowFpsAccum,good:this.highFpsAccum},
              {min:this.minDynamicDpr,max:this.maxDynamicDpr},this.recentFrames.average,this.recentFrames.p95);
            this.lowFpsAccum = next.bad;
            this.highFpsAccum = next.good;
            if (Math.abs(next.ratio - this.dynamicDpr) > .005) {
              this.dynamicDpr = next.ratio;
              this.renderer.setPixelRatio(next.ratio);
            }
          }
          this.recentFrames.reset();
          this.fpsSamples = this.fpsTimer = 0;
        }
      }

      let alpha = 1;
      if (this.slashRibbonTimer > 0) this.slashRibbonTimer = Math.max(0, this.slashRibbonTimer - dt);

      if (this.narratorTimer > 0) {
        this.narratorTimer -= dt;
        if (this.narratorTimer <= 0) this.narratorCaption = null;
      }
      if (this.narratorCooldown > 0) this.narratorCooldown -= dt;
      const hiddenTitle = this.phase === 'title' && this.titleCovered;
      if (!hiddenTitle) this.updateAmbientWorld(dt);

      if (this.phase === 'title') {
        if (!hiddenTitle) this.updateTitleShowcase(dt);
      } else if (this.phase === 'playing') {
        alpha = this.clock.advance(rawDt, this.simulate);
      } else if (this.phase === 'deathsdoor' && this.deathsDoorCinematic) {
        this.deathsDoorCinematic.remaining = Math.max(0, this.deathsDoorCinematic.remaining - dt);
        if (this.deathsDoorCinematic.remaining <= 0) {
          this.skipDeathsDoorCinematic();
        }
      }

      const hasBoss = this.enemies.some((e) => ENEMY_INFO[e.kind].isBoss);
      const wInt = this.weatherPhase === 'active' ? 1 : 0;
      this.audio.setAtmosphere(
        this.phase === 'playing',
        hasBoss,
        this.weatherKind,
        wInt,
        dt,
        this.sanity,
        this.maxHp > 0 ? this.hp / this.maxHp : 1,
        this.settings.arenaStyle
      );

      if (this.rendererReady && !this.contextLost && !hiddenTitle) {
        this.currentCamera.copy(this.camera.position);
        this.currentWeaponPos.copy(this.gauntlet.root.position);this.currentWeaponRot.copy(this.gauntlet.root.quaternion);
        if (this.phase === 'playing' && this.cameraPrimed) {
          this.camera.position.lerpVectors(this.lastCamera, this.currentCamera, alpha);
          for (const p of this.projectiles) p.group.position.lerpVectors(p.prevPos, p.pos, alpha);
          if(this.weaponPrimed){this.gauntlet.root.position.lerpVectors(this.previousWeaponPos,this.currentWeaponPos,alpha);this.gauntlet.root.quaternion.slerpQuaternions(this.previousWeaponRot,this.currentWeaponRot,alpha);}
        }
        try {
          this.flight.update(this.projectiles, this.camera, markerHeight(this.viewportHeight, this.mobileGpu), this.settings.reduceMotion,this.isSoftwareGl||this.settings.quality==='low');
          this.weaponImpacts.update(this.elapsed,this.camera,this.settings.reduceMotion);
          this.renderFrame(dt);
          rendered=true;
        } finally {
          this.camera.position.copy(this.currentCamera);
          this.gauntlet.root.position.copy(this.currentWeaponPos);this.gauntlet.root.quaternion.copy(this.currentWeaponRot);
          for (const p of this.projectiles) p.group.position.copy(p.pos);
        }
      }

      // Non-playing screens get explicit updates from the actions changing them.
      // Do not repeatedly rebuild the React tree while the player reads a menu.
      this.hudAccum += dt;
      if ((this.phase==='playing'||this.phase==='deathsdoor'||this.showDebug) && this.hudAccum >= 0.06) {
        this.hudAccum = 0;
        this.emitHud();
      }
    } catch (err) {
      console.error('[EmberEngine] tick error:', err);
    } finally {
      this.scheduleNextFrame(rendered);
    }
  }

  private renderFrame(dt?: number) {
    this.renderer.updateFrame(dt);
    this.sparkBatch.update(this.sparks);
    this.wispBatch.update(this.fireWisps, this.camera);
    if (this.postProcessing && !this.isSoftwareGl && this.settings.quality !== 'low') {
      if (this.settings.reduceMotion) {
        updatePostProcessingParams(
          this.bloomNode,
          this.rgbShiftNode,
          this.filmIntensityNode,
          this.bloomStrength,
          0,
          0,
          0
        );
      } else {
        const isPlaying = this.phase === 'playing';
        const inDd = this.deathsDoor || this.phase === 'deathsdoor';
        const beatPhase = (this.clockTime * 1.15) % 1;
        const heartbeat = inDd
          ? Math.exp(-Math.pow((beatPhase - 0.14) / 0.06, 2)) +
            0.65 * Math.exp(-Math.pow((beatPhase - 0.34) / 0.07, 2))
          : 0;
        const madness = isPlaying ? Math.max(0, 1 - this.sanity / 100) : 0.14;
        const afflictionBoost = isPlaying && this.mindState === 'affliction' ? 0.25 : 0;
        const totalMadness = Math.min(1, madness + afflictionBoost);
        const caAmount = Math.min(
          .0032,
          .00035 +
            totalMadness*.0012 +
            this.damageFlash*.0015 +
            this.critFlash*.0009 +
            heartbeat*.0012
        );
        const caAngle =
          this.damageFlash > 0.1 || inDd ? this.clockTime * 3.8 : this.clockTime * 0.35;
        const bloodMoonBoost = this.activeEvent?.id === 'bloodMoon' ? 0.025 : 0;
        const filmIntensity = Math.min(
          .09,
          .022 + totalMadness*.033 + bloodMoonBoost*.4 + (inDd ? .012 : 0)
        );
        const bloomTarget =
          this.bloomStrength +
          this.critFlash * 0.12 +
          this.damageFlash * 0.06 +
          this.bellPulse * 0.08 +
          heartbeat * 0.1;
        updatePostProcessingParams(
          this.bloomNode,
          this.rgbShiftNode,
          this.filmIntensityNode,
          bloomTarget,
          caAmount,
          caAngle,
          filmIntensity,
          isPlaying ? THREE.MathUtils.smoothstep(totalMadness, .5, 1) : 0,
          this.bellPulse
        );
      }
      try {
        this.postProcessing.render();
        this.postPass='active';
      } catch (err) {
        this.postPass='fallback';
        console.warn('[EmberEngine] postProcessing failed, falling back to direct render:', err);
        this.releasePost();
        this.renderer.render(this.scene, this.camera);
      }
    } else {
      if(this.settings.quality==='low'||this.isSoftwareGl) this.postPass='direct';
      else this.postPass='fallback';
      this.renderer.render(this.scene, this.camera);
    }
  }

  private updateAmbientWorld(dt: number): void {
    this.arena.floorUniforms.uTime.value = this.clockTime;
    if (this.bellPulse > 0) {
      this.bellPulse = Math.max(0, this.bellPulse - dt * 0.72);
      this.arena.floorUniforms.uPulse.value = 1 - this.bellPulse;
    } else {
      this.arena.floorUniforms.uPulse.value = 0;
    }
    for (let i = 0; i < this.arena.giantTentacles.length; i++) {
      const gt = this.arena.giantTentacles[i];
      gt.rotation.z = Math.sin(this.clockTime * 1.15 + i * 1.4) * 0.16;
      gt.rotation.x = Math.cos(this.clockTime * 0.85 + i) * 0.1;
    }
    if (this.arena.trackingEye && !this.settings.reduceMotion) {
      this.arena.trackingEye.lookAt(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);
    }
    if (this.arena.portalGroup.visible) {
      this.gate.update(this.settings.reduceMotion?0:dt, this.portalActive);
      this.arena.portalCore.rotation.z += dt * 1.45;
      const pulse = 1 + Math.sin(this.clockTime * 4) * 0.08;
      this.arena.portalCore.scale.setScalar(pulse);
    }
    if (this.arena.secretShrine.visible) {
      this.arena.secretShrine.rotation.y += dt * 1.25;
    }

    for (const c of this.arena.crows) {
      c.phase += dt * c.speed;
      c.pivot.position.x = Math.cos(c.phase) * c.radius;
      c.pivot.position.z = Math.sin(c.phase) * c.radius;
      c.pivot.position.y = c.baseY + Math.sin(c.phase * 3.4) * 0.65;
      c.pivot.rotation.y = -c.phase + (c.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
      const flap = Math.sin(this.clockTime * 14 + c.phase * 2) * 0.52;
      c.wingL.rotation.z = flap;
      c.wingR.rotation.z = -flap;
    }
    for (const ch of this.arena.chains) {
      const sway = Math.sin(this.clockTime * 1.6 + ch.phase) * 0.08;
      const swayZ = Math.cos(this.clockTime * 1.2 + ch.phase) * 0.05;
      ch.pivot.rotation.x = sway;
      ch.pivot.rotation.z = swayZ;
    }
    for (let i = 0; i < this.arena.swayingBells.length; i++) {
      const b = this.arena.swayingBells[i];
      const swingAmp = 0.06 + this.bellPulse * 0.28;
      b.rotation.z = Math.sin(this.clockTime * (1.25 + this.bellPulse * 1.8) + i) * swingAmp;
      b.rotation.x = Math.cos(this.clockTime * 0.9 + i) * 0.03;
    }
    for (let i = 0; i < this.arena.firePlumes.length; i++) {
      const fp = this.arena.firePlumes[i];
      const t = this.clockTime * 6.8 + fp.phase;
      const flicker = 0.88 + Math.sin(t) * 0.14 + Math.cos(t * 2.3) * 0.08;
      const innerFlick = 0.85 + Math.sin(t * 1.7 + 1.2) * 0.18;
      fp.flameOuter.scale.set(
        0.92 + Math.cos(t * 1.4) * 0.1,
        flicker * 1.08,
        0.92 + Math.sin(t * 1.6) * 0.1
      );
      fp.flameOuter.rotation.y += dt * 1.8;
      fp.flameOuter.rotation.z = Math.sin(t * 0.8) * 0.09;
      fp.flameInner.scale.set(innerFlick, innerFlick * 1.12, innerFlick);
      fp.glowSprite.scale.setScalar(2.45 + flicker * 0.55);
      (fp.glowSprite.material as THREE.SpriteMaterial).opacity = 0.34 + flicker * 0.14;
      if (this.sparks.length < 110 && Math.random() < dt * 3.8) {
        _vecA.set(
          fp.group.position.x + (Math.random() - 0.5) * 0.35,
          fp.group.position.y + 1.85 * fp.baseScale,
          fp.group.position.z + (Math.random() - 0.5) * 0.35
        );
        this.spawnSparks(_vecA, 0xffaa38, 1, 0.55);
      }
      if (this.fireWisps.length < 120 && Math.random() < dt * 5.2) {
        _vecA.set(
          fp.group.position.x + (Math.random() - 0.5) * 0.42,
          fp.group.position.y + 1.65 * fp.baseScale,
          fp.group.position.z + (Math.random() - 0.5) * 0.42
        );
        this.spawnFireWisps(_vecA, 0xff7a22, 1, 0.65 * fp.baseScale);
      }
    }
    for (const m of this.arena.floatingMonoliths) {
      const baseY = m.userData.baseY as number;
      const p = m.userData.phase as number;
      const sp = m.userData.speed as number;
      m.position.y = baseY + Math.sin(this.clockTime * sp + p) * 1.4;
      m.rotation.y += dt * 0.1 * sp;
    }
    for (const astro of this.arena.astrolabes) {
      astro.rotation.y += dt * 0.12;
      astro.children.forEach((c, idx) => {
        c.rotation.z += dt * (0.14 + idx * 0.08) * (idx % 2 === 0 ? 1 : -1);
      });
    }
    this.arena.runeOverlay.rotation.z += dt * 0.016;

    const eAttr = this.emberPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < eAttr.count; i++) {
      let y = eAttr.getY(i) + dt * (1.05 + (i % 4) * 0.35);
      if (y > 24) y = 0.1;
      const x = eAttr.getX(i) + Math.sin(this.clockTime * 0.85 + i) * dt * 0.35;
      eAttr.setXY(i, x, y);
    }
    eAttr.needsUpdate = true;

    // Weather particles
    if (this.weatherPhase === 'active' && this.weatherKind !== 'none') {
      const targetOp = this.weatherKind === 'blood' ? 0.78 : 0.65;
      this.weatherMat.opacity = THREE.MathUtils.lerp(this.weatherMat.opacity, targetOp, dt * 2.0);
      this.weatherMat.color.setHex(this.weatherKind === 'blood' ? 0xe03a2a : 0xd4d4de);
      const wAttr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < wAttr.count; i++) {
        let x = wAttr.getX(i) + dt * (this.weatherKind === 'ashen' ? 5.2 : 1.1);
        let y = wAttr.getY(i) - dt * (this.weatherKind === 'blood' ? 20.0 : 5.4);
        let z = wAttr.getZ(i) + dt * (this.weatherKind === 'ashen' ? 2.6 : 0.6);
        if (y < 0) y = 28;
        if (x > 32) x = -32;
        if (z > 32) z = -32;
        wAttr.setXYZ(i, x, y, z);
      }
      wAttr.needsUpdate = true;
    } else if (this.weatherMat.opacity > 0.01) {
      this.weatherMat.opacity = THREE.MathUtils.lerp(this.weatherMat.opacity, 0, dt * 2.2);
    }

    this.weatherPoints.visible = this.weatherMat.opacity > .01;

    // Dynamic pooled explosion & impact flash lights (temperature shift + flicker)
    let peakImpact = 0;
    for (let i = 0; i < this.impactLights.length; i++) {
      const slot = this.impactLights[i];
      if (slot.intensity > 0.01) {
        slot.age += dt;
        slot.intensity = Math.max(0, slot.intensity - dt * slot.decay);
        const frac = 1 - Math.min(1, slot.intensity / Math.max(0.1, slot.maxIntensity));
        slot.light.color.lerpColors(slot.startColor, slot.endColor, frac);
        const flicker = 0.92 + Math.sin(this.clockTime * 38 + slot.flickerSeed) * 0.08;
        slot.light.intensity = slot.intensity * flicker;
        slot.light.distance = slot.baseRange * (0.7 + 0.3 * (1 - frac));
        if (slot.intensity > peakImpact) peakImpact = slot.intensity;
      } else if (slot.light.intensity !== 0) {
        slot.light.intensity = 0;
      }
    }
    this.impactLightIntensity = peakImpact;

    // Fade projectile light pool gently if there are no active projectiles
    if (this.projectiles.length === 0) {
      for (let i = 0; i < this.projLights.length; i++) {
        const pl = this.projLights[i];
        if (pl.intensity > 0.01) pl.intensity = Math.max(0, pl.intensity - dt * 18);
        else if (pl.intensity !== 0) pl.intensity = 0;
      }
    }

    // Animate 3D velocity-aligned sparks, rising fire wisps & arterial blood mist even during hit-stop
    this.updateSparks(dt);
    this.updateFireWisps(dt);
    this.updateBloodMists(dt);

    // Shockwaves expand and fade (pooled, soft radial ring texture)
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const w = this.shockwaves[i];
      w.life += dt;
      if (w.life >= w.maxLife) {
        this.scene.remove(w.mesh);
        w.mesh.visible = false;
        this.shockwavePool.push(w.mesh);
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = w.life / w.maxLife;
      const eased = 1 - Math.pow(1 - t, 3);
      w.mesh.scale.setScalar(0.38 + eased * w.maxRadius);
      (w.mesh.material as THREE.MeshBasicMaterial).opacity = Math.pow(1 - t, 1.35) * 0.88;
    }

    // Critical hit 3D directional shockwaves (pooled)
    for (let i = this.critWaves.length - 1; i >= 0; i--) {
      const cw = this.critWaves[i];
      cw.life += dt;
      if (cw.life >= cw.maxLife) {
        this.scene.remove(cw.group);
        cw.group.visible = false;
        this.critWavePool.push({
          group: cw.group,
          outerRing: cw.outerRing,
          innerRing: cw.innerRing,
          core: cw.core,
        });
        this.critWaves.splice(i, 1);
        continue;
      }
      const t = cw.life / cw.maxLife;
      const easeOut = 1 - Math.pow(1 - t, 3);
      const easeFast = 1 - Math.pow(1 - Math.min(1, t * 1.45), 2);
      cw.outerRing.scale.setScalar(0.25 + easeOut * cw.maxRadius);
      (cw.outerRing.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.96;
      cw.innerRing.scale.setScalar(0.18 + easeFast * cw.maxRadius * 0.62);
      (cw.innerRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t * 1.25) * 0.9;
      cw.core.scale.setScalar(0.3 + easeFast * cw.maxRadius * 0.36);
      cw.core.rotation.z += dt * 4.5;
      (cw.core.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t * 2.3) * 0.95;
      cw.group.lookAt(this.camera.position);
    }

    // Chain lightning & bloodchain arc beams
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const arc = this.lightningArcs[i];
      arc.life += dt;
      if (arc.life >= arc.maxLife) {
        this.scene.remove(arc.line);
        arc.line.geometry.dispose();
        (arc.line.material as THREE.Material).dispose();
        this.lightningArcs.splice(i, 1);
        continue;
      }
      const t = arc.life / arc.maxLife;
      (arc.line.material as THREE.LineBasicMaterial).opacity = 1 - t;
    }

    // Volumetric smoke & ember dust puffs
    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const sm = this.smokes[i];
      sm.life += dt;
      if (sm.life >= sm.maxLife) {
        this.scene.remove(sm.sprite);
        sm.sprite.visible = false;
        this.smokePool.push(sm.sprite);
        this.smokes.splice(i, 1);
        continue;
      }
      const t = sm.life / sm.maxLife;
      sm.sprite.position.addScaledVector(sm.vel, dt);
      sm.vel.multiplyScalar(Math.max(0, 1 - dt * 2.8));
      const sc = THREE.MathUtils.lerp(sm.startScale, sm.endScale, 1 - Math.pow(1 - t, 2));
      sm.sprite.scale.set(sc, sc, 1);
      (sm.sprite.material as THREE.SpriteMaterial).opacity = sm.baseOpacity * (1 - t);
    }

    // Fade out settled blood splatter decals over time (pooled)
    for (let i = this.bloodDecals.length - 1; i >= 0; i--) {
      const d = this.bloodDecals[i];
      d.life += dt;
      if (d.life >= d.maxLife) {
        this.scene.remove(d.mesh);
        d.mesh.visible = false;
        this.bloodDecalPool.push(d.mesh);
        this.bloodDecals.splice(i, 1);
        continue;
      }
      const fadeStart = d.maxLife * 0.6;
      if (d.life > fadeStart) {
        const ft = (d.life - fadeStart) / (d.maxLife - fadeStart);
        (d.mesh.material as THREE.MeshStandardMaterial).opacity = d.baseOpacity * (1 - ft);
      }
    }
  }

  private updateTitleShowcase(dt: number): void {
    const t = this.clockTime;
    const baseRadius = this.arenaRadius * (0.64 + Math.sin(t * 0.16) * 0.06);
    const angle = Math.sin(t * 0.12) * 0.85 + 0.35 + this.menuParallaxX * 0.35;
    const targetY = 5.15 + Math.sin(t * 0.22) * 0.85 - this.menuParallaxY * 0.75;
    const targetX = Math.sin(angle) * baseRadius;
    const targetZ = Math.cos(angle) * baseRadius + 1.2;
    const smooth = Math.min(1, dt * 3.2);
    this.menuCamPos.x += (targetX - this.menuCamPos.x) * smooth;
    this.menuCamPos.y += (targetY - this.menuCamPos.y) * smooth;
    this.menuCamPos.z += (targetZ - this.menuCamPos.z) * smooth;
    this.camera.position.copy(this.menuCamPos);

    const lookX = Math.sin(t * 0.18) * 0.6 + this.menuParallaxX * 1.1;
    const lookY = 2.65 + Math.sin(t * 0.28) * 0.25 - this.menuParallaxY * 0.45;
    this.menuCamLook.x += (lookX - this.menuCamLook.x) * smooth;
    this.menuCamLook.y += (lookY - this.menuCamLook.y) * smooth;
    this.menuCamLook.z += (0.2 - this.menuCamLook.z) * smooth;
    this.camera.lookAt(this.menuCamLook);

    this.showcaseBoss.group.position.set(0, 5.45 + Math.sin(t * 1.25) * 0.48, -3.4);
    this.showcaseBoss.group.rotation.y = Math.sin(t * 0.42) * 0.35;
    this.bossLight.intensity = 2.8;
    this.bossLight.color.setHex(0x46e6ff);
    this.bossLight.position.copy(this.showcaseBoss.group.position);

    if (this.showcaseBoss.parts.ring) {
      this.showcaseBoss.parts.ring.rotation.z += dt * 0.44;
      this.showcaseBoss.parts.ring.rotation.x = Math.sin(t * 0.6) * 0.26;
    }
    if (this.showcaseBoss.parts.crown) this.showcaseBoss.parts.crown.rotation.z -= dt * 0.65;
    if (this.showcaseBoss.parts.petals) {
      this.showcaseBoss.parts.petals.forEach((p, idx) => {
        p.rotation.x = Math.sin(t * 1.1 + idx) * 0.18;
      });
    }

    // Animate living 3D Hero Showcase statue & orbiting signature weapon
    this.showcaseHero.group.position.y = Math.sin(t * 1.5) * 0.04;
    this.showcaseHero.ring.rotation.z += dt * 0.72;
    this.showcaseHero.ring.rotation.x = Math.PI * 0.48 + Math.sin(t * 0.9) * 0.12;
    this.showcaseHero.weaponPivot.position.y = 1.98 + Math.sin(t * 2.1) * 0.16;
    this.showcaseHero.weaponPivot.rotation.y += dt * 1.15;
    this.showcaseHero.accentLight.intensity = 3.8 + Math.sin(t * 2.4) * 0.65;
    (this.showcaseShaft.material as THREE.MeshBasicMaterial).opacity = 0.065 + Math.sin(t * 1.6) * 0.02;
  }

  private eyePosition(): THREE.Vector3 {
    return this.playerPos.clone().addScaledVector(_up, ARENA_CONSTANTS.eyeHeight);
  }

  private aimDirection(): THREE.Vector3 {
    const pitch = THREE.MathUtils.clamp(this.pitch + this.recoilPitch * (this.settings.reduceMotion ? 0.2 : 1), -1.42, 1.42);
    return new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(this.yaw) * Math.cos(pitch));
  }

  private computeWishDir(): THREE.Vector3 {
    const { forward: moveF, right: moveR } = movementAxes(this.keys, this.touchMove);
    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    _vecA.set(0, 0, 0).addScaledVector(_forward, moveF).addScaledVector(_right, moveR);
    if (_vecA.lengthSq() > 1) _vecA.normalize();
    return _vecA;
  }

  private updateGameplay(dt: number): void {
    if (this.showcaseBoss.group.visible || this.showcaseHero.group.visible || this.showcaseShaft.visible || !this.gauntlet.root.visible) {
      this.showcaseBoss.group.visible = false;
      this.showcaseBoss.shadow.visible = false;
      this.showcaseHero.group.visible = false;
      this.showcaseShaft.visible = false;
      this.gauntlet.root.visible = true;
    }
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }
    this.elapsed += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.styleDecayDelay > 0) {
      this.styleDecayDelay -= dt;
    } else if (this.styleScore > 0) {
      this.styleScore = Math.max(0, this.styleScore - dt * (10 + this.getStyleRankIndex() * 4));
    }
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hasteRemaining > 0) this.hasteRemaining = Math.max(0, this.hasteRemaining - dt);
    if (this.gravityRemaining > 0) this.gravityRemaining = Math.max(0, this.gravityRemaining - dt);
    if (this.bloodfuryRemaining > 0) this.bloodfuryRemaining = Math.max(0, this.bloodfuryRemaining - dt);
    if (this.chronoRemaining > 0) this.chronoRemaining = Math.max(0, this.chronoRemaining - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.mode2Cooldown > 0) this.mode2Cooldown = Math.max(0, this.mode2Cooldown - dt);
    if (this.homingCooldown > 0) this.homingCooldown -= dt;
    if (this.quietTimer > 0) this.quietTimer -= dt;
    if (this.perfectDodgeTimer > 0) this.perfectDodgeTimer = Math.max(0, this.perfectDodgeTimer - dt);
    if (this.flameLightTimer > 0) this.flameLightTimer = Math.max(0, this.flameLightTimer - dt);

    if (this.reloadingTimer > 0) {
      this.reloadingTimer -= dt;
      if (this.reloadingTimer <= 0) {
        this.reloadingTimer = 0;
        this.ammoMap[this.focusMode] = FOCUS_META[this.focusMode].magSize;
        this.audio.playReload(true);
      }
    }

    if (this.locationIntroBanner) {
      this.locationIntroBanner.life -= dt;
      if (this.locationIntroBanner.life <= 0) this.locationIntroBanner = null;
    }

    // Random eldritch horror events
    if (!this.trainingMode && this.settings.arenaStyle !== 'hub') {
      if (this.activeEvent) {
        this.activeEvent.remaining -= dt;
        if (this.activeEvent.id === 'ashIchorRain') {
          this.ashRiftTimer -= dt;
          if (this.ashRiftTimer <= 0) {
            this.ashRiftTimer = 2.6;
            const a = this.rng.range(0, Math.PI * 2);
            const r = this.rng.range(4, this.arenaRadius * 0.72);
            const riftPos = new THREE.Vector3(Math.cos(a) * r, 0.25, Math.sin(a) * r);
            this.spawnShockwave(riftPos, 0x2e8f7b, 3.6, 0.52);
            this.spawnGem(riftPos, 2);
            if (riftPos.distanceTo(this.playerPos) < 3.6) {
              this.damagePlayer(8, COPY[this.settings.lang].events.ashIchorRain.name);
            }
          }
        }
        if (this.activeEvent.remaining <= 0) this.activeEvent = null;
      } else if (!this.portalActive && this.runConfig.mode!=='bossrush' && this.settings.arenaStyle!=='city' && this.elapsed >= this.nextEventAt) {
        this.nextEventAt = this.elapsed + 44 + this.rng.range(0, 18);
        this.triggerRandomHorrorEvent();
      }
    }

    // Mini black hole vortexes (Abyss Tome Mode 2)
    for (let i = this.blackHoles.length - 1; i >= 0; i--) {
      const bh = this.blackHoles[i];
      bh.life += dt;
      bh.ring.rotation.z += dt * 5.2;
      bh.core.scale.setScalar(0.92 + Math.sin(bh.life * 10) * 0.12);
      const pullRadius = bh.pullRadius ?? 9.5; // Legacy checkpoints had no captured radius.
      for (const e of this.enemies) {
        const d = e.pos.distanceTo(bh.pos);
        if (d < pullRadius && d > 0.6 && !ENEMY_INFO[e.kind].isBoss) {
          _vecA.subVectors(bh.pos, e.pos).normalize();
          e.pos.addScaledVector(_vecA, dt * 6.8);
          e.slowTimer = Math.max(e.slowTimer, 0.4);
        }
      }
      bh.tickTimer -= dt;
      if (bh.tickTimer <= 0) {
        bh.tickTimer = 0.35;
        for (let k = this.enemies.length - 1; k >= 0; k--) {
          const e = this.enemies[k];
          if (e.pos.distanceTo(bh.pos) <= pullRadius * 0.72 + e.radius) {
            this.damageEnemy(k, bh.damage * 0.42, false, true, false, e.pos);
          }
        }
      }
      if (bh.life >= bh.maxLife) {
        this.scene.remove(bh.group);
        bh.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            (obj.material as THREE.Material).dispose();
          }
        });
        this.blackHoles.splice(i, 1);
      }
    }

    // The portal is unlocked by the current mode objective after combat.
    if (this.arena.secretBroken && !this.secretFound) {
      const distSec = Math.hypot(
        this.playerPos.x - this.arena.secretShrine.position.x,
        this.playerPos.z - this.arena.secretShrine.position.z
      );
      this.nearSecret = distSec < 3.4;
      if (distSec < 2.2) {
        this.secretFound = true;
        this.nearSecret = false;
        this.hp = Math.min(this.maxHp, this.hp + 25);
        this.sanity = Math.min(100, this.sanity + 25);
        this.obols += 25;
        this.obolsEarned += 25;
        this.audio.playRelic();
        this.sayNarrator('secret', 2, 'gold');
        this.showBanner(COPY[this.settings.lang].secretFoundBanner, '+25 PŻ · +25 Oboli', 'gold', 2.6);
        if (this.amulets.length < 10) {
          this.openAmuletSelection();
          return;
        }
      }
    } else {
      this.nearSecret = false;
    }

    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);
    this.counterFlash = Math.max(0, this.counterFlash - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
    this.critFlash = Math.max(0, this.critFlash - dt * 4.0);
    this.headshotFlash = Math.max(0, this.headshotFlash - dt * 5.0);
    this.pickupFlash = Math.max(0, this.pickupFlash - dt * 3.4);
    this.shake = Math.max(0, this.shake - dt * 2.3);
    this.shakeCrit = Math.max(0, this.shakeCrit - dt * 3.1);
    this.critFovKick = Math.max(0, this.critFovKick - dt * 11);
    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 14, dt);
    this.recoilRoll = THREE.MathUtils.damp(this.recoilRoll, 0, 16, dt);

    // Update floating damage popups projection
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt / pop.maxLife;
      pop.worldPos.y += dt * 1.45;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      _proj.copy(pop.worldPos).project(this.camera);
      if (_proj.z < 1) {
        pop.x = (_proj.x * 0.5 + 0.5) * 100;
        pop.y = (-_proj.y * 0.5 + 0.5) * 100;
      } else {
        pop.x = -50;
        pop.y = -50;
      }
    }

    if (this.runConfig.weatherPref === 'dynamic') {
      this.updateWeather();
    }

    this.updatePlayerMovement(dt);

    const autoTarget = this.settings.autoFire && this.enemies.length > 0;
    const queued = this.fireBuffer.consume(dt, this.fireCooldown <= 0 && this.reloadingTimer <= 0);
    const firing = queued || this.mouseDown || this.touchFiring || autoTarget;
    if (firing && this.fireCooldown <= 0) {
      this.fireWeapon();
    }

    if (this.cataclysmDropCooldown > 0) this.cataclysmDropCooldown = Math.max(0, this.cataclysmDropCooldown - dt);
    this.updateGauntlet(dt, firing);
    this.updateSanityAndLantern(dt);
    this.updateWeaponDrops(dt);
    this.updateCataclysmDrops(dt);
    recordFootsteps(this.echoMemory, dt, this.playerPos);
    this.advanceChain(dt);
    if (this.phase !== 'playing') return;
    this.updateBellEcho(dt);
    if (this.phase !== 'playing') return;
    this.updateSpawnDirector(dt);
    if (this.phase !== 'playing') return;
    this.updateEnemies(dt);
    if (this.phase !== 'playing') return;
    this.updateProjectiles(dt);
    this.updateStageObjective(dt);
    this.updateGems(dt, firing);
    this.updateRelics(dt);
    this.updateBloodDrops(dt);

    // Tick synergy ICDs & live DPS rolling window
    for (const k of Object.keys(this.synergyIcd) as SynergyId[]) {
      const val = (this.synergyIcd[k] ?? 0) - dt;
      if (val <= 0) delete this.synergyIcd[k];
      else this.synergyIcd[k] = val;
    }
    const cutoff = this.elapsed - 3.0;
    while (this.dmgWindowEvents.length > 0 && this.dmgWindowEvents[0].t < cutoff) {
      this.dmgWindowEvents.shift();
    }
    let windowSum = 0;
    for (const ev of this.dmgWindowEvents) windowSum += ev.dmg;
    const currentDps = windowSum / 3.0;
    if (currentDps > this.peakDps) this.peakDps = currentDps;

    if (this.trainingMode) {
      if (this.enemies.length < 3) {
        this.trainingRespawnTimer -= dt;
        if (this.trainingRespawnTimer <= 0) {
          this.spawnTrainingDummies();
          this.trainingRespawnTimer = 0.8;
        }
      }
    }

    const styleIdx = this.getStyleRankIndex();
    if (styleIdx > this.bestStyleIdx) this.bestStyleIdx = styleIdx;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    if (this.pendingShopTimer > 0 && !this.trainingMode) {
      this.pendingShopTimer -= dt;
      if (this.pendingShopTimer <= 0 && this.phase === 'playing') {
        this.openBlackAltar(false);
      }
    }
  }

  private getStyleRankIndex(): number {
    return Math.min(STYLE_RANK_ORDER.length - 1, Math.floor(this.styleScore / 100));
  }

  private getStyleRank(): StyleRank {
    return STYLE_RANK_ORDER[this.getStyleRankIndex()];
  }

  private getStyleMult(): number {
    return STYLE_RANK_MULT[this.getStyleRank()];
  }

  private addStyle(points: number, tag: string): void {
    const prevIdx = this.getStyleRankIndex();
    const mult = tag === this.lastStyleTag ? 0.55 : 1.0;
    this.lastStyleTag = tag;
    this.styleScore = Math.min(699, this.styleScore + points * mult);
    this.styleDecayDelay = 2.6;
    const nextIdx = this.getStyleRankIndex();
    if (nextIdx > prevIdx && nextIdx >= 3) {
      const rank = STYLE_RANK_ORDER[nextIdx];
      this.obols += nextIdx * 3;
      this.obolsEarned += nextIdx * 3;
      this.showBanner(`${COPY[this.settings.lang].style}: ${rank}`, `+${nextIdx * 3} ${COPY[this.settings.lang].obols}`, 'gold', 1.4);
    }
  }

  private sayNarrator(
    key: keyof (typeof COPY)['pl']['narratorLines'],
    priority: number,
    tone: NarratorCaption['tone']
  ): void {
    if (this.settings.narratorMuted) return;
    if (priority >= 3 && this.narratorCooldown > 0) return;
    if (this.narratorCaption && this.narratorTimer > 0 && priority > 0 && priority >= this.narratorCaption.priority) return;
    const line = this.narratorPacing.select(key, this.clockTime);
    if (!line) return;
    const text = COPY[this.settings.lang].narratorLines[line];
    this.narratorCaption = {
      id: this.nextNarratorId++,
      text,
      priority,
      tone,
    };
    this.narratorTimer = narratorCaptionSeconds(this.settings.lang, line, text);
    if (priority >= 3) this.narratorCooldown = 12;
    this.audio.playNarratorCue(tone);
    this.audio.narrate(this.settings.lang, line, text);
  }

  private updateSanityAndLantern(dt: number): void {
    const nearLight = this.flashlightOn || this.flameLightTimer > 0 || this.amulets.includes('ironLantern');
    this.inLight = nearLight;

    if (this.flashlightOn && this.phase === 'playing') {
      const flicker = 0.96 + Math.sin(this.clockTime * 24) * 0.03 + (Math.random() < 0.015 ? -0.12 : 0);
      this.flashlight.intensity = 15.5 * flicker;
    } else {
      this.flashlight.intensity = 0;
    }

    if (this.trainingMode) {
      this.sanity = 100;
      return;
    }

    const prophetNearby = this.enemies.some((e) => e.kind === 'prophet' && e.pos.distanceTo(this.playerPos) < 14);
    if (nearLight && !prophetNearby) {
      this.sanity = Math.min(100, this.sanity + dt * (this.amulets.includes('ironLantern') ? 3.8 : 2.6));
      if (this.mindState === 'affliction' && this.sanity >= 85) {
        this.mindState = 'neutral';
      }
    } else {
      const madnessDrain = 1 + (this.runConfig.madnessRank ?? 0) * 0.07;
      const heroResist = HERO_META[this.runConfig.hero].sanityResist;
      const eyeResist = this.amulets.includes('abyssalEye') ? 0.75 : 1.0;
      const drain =
        ((this.weatherKind === 'blood' && this.weatherPhase === 'active' ? 2.4 : 1.4) +
          (prophetNearby ? 2.4 : 0)) *
        madnessDrain *
        eyeResist /
        Math.max(0.5, heroResist);
      const wardMit = Math.max(0.55, 1 - (this.skillTree.wardborn ?? 0) * 0.12);
      const campMindMit = Math.max(0.45, 1 - this.campSanityResist);
      this.sanity = Math.max(0, this.sanity - dt * drain * wardMit * campMindMit);
    }

    if (this.sanity <= 0) {
      const virtueChance = 0.2 + (this.skillTree.wardborn ?? 0) * 0.05;
      const isVirtue = this.rng.next() < virtueChance;
      if (isVirtue) {
        this.mindState = 'virtue';
        this.sanity = 68;
        this.hp = Math.min(this.maxHp, this.hp + 30);
        this.bellPulse = 1;
        this.audio.playMindShift(true);
        this.spawnShockwave(this.playerPos, 0xffd166, 9, 0.52);
        this.showBanner(COPY[this.settings.lang].mindStates.virtue, '+30 HP · +20% CRIT', 'gold', 3.0);
        this.sayNarrator('virtue', 1, 'gold');
      } else {
        this.mindState = 'affliction';
        this.sanity = 36;
        this.shake = Math.max(this.shake, 0.34);
        this.audio.playMindShift(false);
        this.spawnShockwave(this.playerPos, 0xb938ff, 8, 0.48);
        this.showBanner(COPY[this.settings.lang].mindStates.affliction, '+28% DMG · +25% NOVA', 'crimson', 3.0);
        this.sayNarrator('affliction', 1, 'violet');
      }
    }
  }

  private updateWeaponDrops(dt: number): void {
    let nearest: WeaponDropEntity | null = null;
    let nearestDist = Infinity;
    for (let i = this.weaponDrops.length - 1; i >= 0; i--) {
      const drop = this.weaponDrops[i];
      drop.age += dt;
      drop.pos.y = groundHeightAt(drop.pos.x, drop.pos.z, this.arenaRadius, this.settings.arenaStyle);
      drop.group.position.copy(drop.pos);
      const weaponMesh = drop.group.userData.weaponMesh as THREE.Object3D | undefined;
      if (weaponMesh) {
        // Static physical stand; rotate the whole display only when the drop is placed.
        weaponMesh.position.y = 1.255;
      }
      const d = Math.hypot(this.playerPos.x - drop.pos.x, this.playerPos.z - drop.pos.z);
      if (d < nearestDist && this.reachableLoot(drop.pos,WEAPON_PICKUP_RANGE)) {
        nearestDist = d;
        nearest = drop;
      }
    }
    this.nearWeaponDrop = nearest;
  }

  private dropWeaponReward(pos: THREE.Vector3, elite: boolean) {
    this.weaponDropTimer = DROP_SECONDS;
    this.dropKills = 0;
    this.spawnWeaponDrop(pos, elite || this.eliteDrop);
    this.eliteDrop = false;
    this.checkpointAt = this.elapsed;
    const t = COPY[this.settings.lang];
    const spec = this.weaponDrops.at(-1)!.spec;
    this.showBanner(t.focusNames[spec.weapon], this.settings.lang === 'pl'
      ? 'Broń na ziemi · podejdź, by ją podnieść' : 'Weapon dropped · approach to pick up', 'gold', 2);
  }

  private spawnWeaponDrop(customPos?: THREE.Vector3, isEliteOrBoss = false): void {
    if (this.weaponDrops.length >= 3) {
      const oldest = this.weaponDrops.shift()!;
      this.scene.remove(oldest.group);
      releaseTree(oldest.group);
      if (this.nearWeaponDrop === oldest) this.nearWeaponDrop = null;
    }
    const spec = rollWeaponDrop(
      this.wave,
      isEliteOrBoss,
      this.rng.next(),
      this.rng.next(),
      this.rng.next(),
      [...this.slots.map(s => s.weapon), ...this.weaponDrops.map(d => d.spec.weapon)]
    );
    let pos: THREE.Vector3;
    if (customPos) {
      pos = customPos.clone();
    } else {
      const a = this.rng.range(0, Math.PI * 2);
      const r = this.rng.range(5, this.arenaRadius * 0.72);
      pos = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
    pos.y = groundHeightAt(pos.x, pos.z, this.arenaRadius, this.settings.arenaStyle);
    // A reward must never be embedded in altar/column geometry.
    const start=pos.clone();
    const clear=(p:THREE.Vector3)=>!this.arena.colliders.some(c=>resolveCircleVsArenaCollider(p.x,p.z,0,2.4,.85,c))&&
      !this.weaponDrops.some(w=>w.pos.distanceToSquared(p)<3.2);
    let placed=false;
    for(const centre of [start,this.playerPos,new THREE.Vector3()]){
      for(let i=0;i<33;i++){
        const angle=i*2.39996323,r=i===0?0:1.55+Math.floor(i/4)*1.3;
        pos.set(centre.x+Math.cos(angle)*r,0,centre.z+Math.sin(angle)*r);
        const d=Math.hypot(pos.x,pos.z);if(d>this.arenaRadius-1.6)pos.multiplyScalar((this.arenaRadius-1.6)/d);
        if(clear(pos)){placed=true;break;}
      }
      if(placed)break;
    }
    // The player cannot occupy solid cover; use their location only in the
    // pathological case that all three searches fail.
    if(!placed)pos.set(this.playerPos.x,0,this.playerPos.z);
    const group = buildWeaponDropModel(spec, this.tex, this.gauntlet.weaponForms[spec.weapon]);
    group.position.copy(pos);
    group.rotation.y=Math.atan2(this.playerPos.x-pos.x,this.playerPos.z-pos.z);
    this.scene.add(group);
    this.weaponDrops.push({ spec, group, pos, age: 0 });
    this.audio.playRelic();
  }

  private updateExecuteTarget(): void {
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    let best: EnemyEntity | null = null;
    let bestScore = -Infinity;
    for (const e of this.enemies) {
      const info = ENEMY_INFO[e.kind];
      if (info.isBoss) continue;
      const hpRatio = e.hp / e.maxHp;
      const eligible = hpRatio <= 0.38 || (e.slowTimer > 0 && hpRatio <= 0.52);
      if (!eligible) continue;
      const dx = e.pos.x - this.playerPos.x;
      const dz = e.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 9.5 || dist < 0.01 || this.blockedByCover(this.playerPos, e.pos, info.flying ? 0 : 1)) continue;
      const dot = (dx * fwdX + dz * fwdZ) / dist;
      if (dot < 0.68) continue;
      const score = dot * 10 - dist * 0.45;
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
    if (best) {
      this.execTargetId = best.id;
      this.execRing.visible = true;
      this.execRing.position.copy(best.pos);
      const pulse = 1 + Math.sin(this.clockTime * 11) * 0.14;
      this.execRing.scale.setScalar(pulse * Math.max(0.85, best.radius));
      this.execRing.lookAt(this.camera.position);
    } else {
      this.execTargetId = null;
      this.execRing.visible = false;
    }
  }

  private updateWeather(): void {
    if (this.weatherPhase === 'clear' && this.elapsed >= this.nextWeatherAt) {
      this.weatherKind = this.weatherPrev === 'ashen' ? 'blood' : 'ashen';
      this.weatherPrev = this.weatherKind;
      this.weatherPhase = 'forecast';
      this.weatherDeadline = this.elapsed + 3;
      this.showBanner(
        COPY[this.settings.lang].weatherForecast,
        COPY[this.settings.lang].weather[this.weatherKind],
        this.weatherKind === 'blood' ? 'crimson' : 'cyan',
        2.6
      );
    } else if (this.weatherPhase === 'forecast' && this.elapsed >= this.weatherDeadline) {
      this.weatherPhase = 'active';
      this.weatherDeadline = this.elapsed + 14;
    } else if (this.weatherPhase === 'active' && this.elapsed >= this.weatherDeadline) {
      this.weatherPhase = 'clear';
      this.weatherKind = 'none';
      this.nextWeatherAt = this.elapsed + 44 + this.rng.next() * 24;
    }
  }

  private updatePlayerMovement(dt: number): void {
    const wish = this.computeWishDir();
    const hero = HERO_META[this.runConfig.hero];
    const pactSpeed = this.runConfig.pact === 'shadow' ? 1.25 : 1.0;
    const speedPerk = 1 + (this.perks.strider ?? 0) * 0.12 + (this.skillTree.windstep ?? 0) * 0.05;
    const hasteMult = this.hasteRemaining > 0 ? 1.25 : 1.0;
    const overdriveSpeed = this.combo >= 10 ? 1.1 : 1.0;
    const weatherSlow = this.weatherPhase === 'active' ? (this.weatherKind === 'ashen' ? 0.88 : 0.94) : 1.0;
    const maxSpeed = ARENA_CONSTANTS.groundSpeed * hero.speedMult * pactSpeed * speedPerk * hasteMult * overdriveSpeed * weatherSlow;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.playerVel.x = this.dashDir.x * ARENA_CONSTANTS.dashSpeed;
      this.playerVel.z = this.dashDir.z * ARENA_CONSTANTS.dashSpeed;
    } else {
      if (this.grounded) {
        const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
        if (horizSpeed > 0.001) {
          const nextSpeed = Math.max(0, horizSpeed - horizSpeed * ARENA_CONSTANTS.groundFriction * dt);
          const scale = nextSpeed / horizSpeed;
          this.playerVel.x *= scale;
          this.playerVel.z *= scale;
        }
      }
      const accel = this.grounded ? ARENA_CONSTANTS.groundAccel : ARENA_CONSTANTS.airAccel;
      const wishMag = wish.length();
      const targetSpeed = this.grounded ? maxSpeed * wishMag : Math.min(ARENA_CONSTANTS.airWishSpeed, maxSpeed * wishMag);
      if (wishMag > 0.001) {
        const nx = wish.x / wishMag;
        const nz = wish.z / wishMag;
        const addSpeed = targetSpeed - (this.playerVel.x * nx + this.playerVel.z * nz);
        if (addSpeed > 0) {
          const accelSpeed = Math.min(addSpeed, accel * maxSpeed * dt);
          this.playerVel.x += nx * accelSpeed;
          this.playerVel.z += nz * accelSpeed;
        }
      }
    }

    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.grounded) this.coyoteTimer = ARENA_CONSTANTS.coyoteWindow;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBufferTimer > 0 && (this.grounded || this.coyoteTimer > 0)) {
      this.playerVel.y = ARENA_CONSTANTS.jumpSpeed;
      this.grounded = false;
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.audio.playJump();
    }

    this.playerVel.y -= ARENA_CONSTANTS.gravity * dt;
    this.playerPos.addScaledVector(this.playerVel, dt);

    // Solid fortified parapet wall clamp — player can NEVER fall off the map!
    const playerMaxR = this.arenaRadius - 1.35;
    const rSq = this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z;
    if (rSq > playerMaxR * playerMaxR) {
      const rLen = Math.sqrt(rSq) || 1;
      const nx = this.playerPos.x / rLen;
      const nz = this.playerPos.z / rLen;
      this.playerPos.x = nx * playerMaxR;
      this.playerPos.z = nz * playerMaxR;
      const outVel = this.playerVel.x * nx + this.playerVel.z * nz;
      if (outVel > 0) {
        this.playerVel.x -= nx * outVel;
        this.playerVel.z -= nz * outVel;
      }
    }

    // Resolve smooth cylinder + oriented-box collisions against ruins, corridor walls, sarcophagi, statues, tombstones, altars & trees
    const pRadius = 0.64;
    const cols = this.arena.colliders;
    for (let i = 0; i < cols.length; i++) {
      if (resolveCircleVsArenaCollider(this.playerPos.x, this.playerPos.z, this.playerPos.y, 1.75, pRadius, cols[i])) {
        this.playerPos.x += _colHit.pushX;
        this.playerPos.z += _colHit.pushZ;
        const vn = this.playerVel.x * _colHit.nx + this.playerVel.z * _colHit.nz;
        if (vn < 0) {
          this.playerVel.x -= _colHit.nx * vn;
          this.playerVel.z -= _colHit.nz * vn;
        }
      }
    }

    // Resolve cylindrical separation against all active enemies & bosses so player never clips inside them
    const foes = this.enemies;
    for (let i = 0; i < foes.length; i++) {
      const e = foes[i];
      const info = ENEMY_INFO[e.kind];
      const [ey0, ey1] = getEnemyVerticalBounds(e.kind, e.pos.y, info.height);
      if (this.playerPos.y + 1.85 < ey0 || this.playerPos.y > ey1) continue;
      const edx = this.playerPos.x - e.pos.x;
      const edz = this.playerPos.z - e.pos.z;
      const minD = pRadius + e.radius * (info.isBoss ? 1.04 : 0.94);
      const dSq = edx * edx + edz * edz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.001;
        const nx = edx / d;
        const nz = edz / d;
        this.playerPos.x = e.pos.x + nx * minD;
        this.playerPos.z = e.pos.z + nz * minD;
        const vn = this.playerVel.x * nx + this.playerVel.z * nz;
        if (vn < 0) {
          this.playerVel.x -= nx * vn;
          this.playerVel.z -= nz * vn;
        }
      }
    }

    // Re-verify parapet perimeter after enemy push-out
    const postRSq = this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z;
    if (postRSq > playerMaxR * playerMaxR) {
      const rLen = Math.sqrt(postRSq) || 1;
      this.playerPos.x = (this.playerPos.x / rLen) * playerMaxR;
      this.playerPos.z = (this.playerPos.z / rLen) * playerMaxR;
    }

    const floorY = groundHeightAt(this.playerPos.x, this.playerPos.z, this.arenaRadius, this.settings.arenaStyle);
    if (this.playerPos.y <= floorY && this.playerVel.y <= 0) {
      this.playerPos.y = floorY;
      this.playerVel.y = 0;
      this.grounded = true;
    } else if (this.playerPos.y > floorY + 0.05) {
      this.grounded = false;
    }

    // Snap-tracked shadow frustum follows player so shadows stay crisp across entire 46m/64m arena
    if (this.renderer.shadowMap.enabled && this.keyLight.castShadow) {
      // Snap in the light's image plane. Its offset is (16,30,12), so its
      // horizontal axis is (.6,0,-.8) and the perpendicular is foreshortened.
      const texel = 64 / this.keyLight.shadow.mapSize.x;
      const depthStep = texel * Math.hypot(30, 20) / 30;
      const {x,z} = this.playerPos;
      const across = Math.round((.6*x - .8*z) / texel) * texel;
      const along = Math.round((.8*x + .6*z) / depthStep) * depthStep;
      const sx = .6*across + .8*along;
      const sz = -.8*across + .6*along;
      this.keyLight.target.position.set(sx, 0, sz);
      this.keyLight.position.set(sx + 16, 30, sz + 12);
    }

    if (this.playerPos.y < ARENA_CONSTANTS.voidY) {
      this.playerPos.set(0, 1.5, 7.5);
      this.playerVel.set(0, 2.5, 0);
    }

    const horizSpd = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.grounded && horizSpd > 1.2) {
      this.bobPhase += dt * (8 + horizSpd * 0.24);
      const stepSign = Math.sin(this.bobPhase) >= 0 ? 1 : -1;
      if (stepSign !== this.lastBobStepSign && stepSign < 0) {
        this.audio.playFootstep(this.settings.arenaStyle);
      }
      this.lastBobStepSign = stepSign;
    }
    this.pollGamepad(dt);
    // Walk at a constant camera eye height; footstep timing and weapon sway remain.
    const motionScale = this.settings.reduceMotion ? 0.2 : 1.0;
    const generalShake = this.shake * this.settings.screenShake * motionScale;
    const criticalShake = this.shakeCrit * this.settings.critShake * motionScale;
    const totalShake = generalShake + criticalShake;
    const sx = (Math.random() - 0.5) * totalShake * 0.42;
    const sy = (Math.random() - 0.5) * totalShake * 0.42;
    const szRoll = Math.sin(this.clockTime * 68) * totalShake * 0.042 * this.shakeSign;

    this.camera.position.set(
      this.playerPos.x + sx,
      this.playerPos.y + ARENA_CONSTANTS.eyeHeight + sy,
      this.playerPos.z
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = THREE.MathUtils.clamp(this.pitch + this.recoilPitch * motionScale, -1.42, 1.42);
    this.camera.rotation.z = szRoll + this.recoilRoll * motionScale;

    // Smooth dynamic FOV surge during dash, haste, Overdrive, and critical impact kick
    const fovBonus =
      (this.dashTimer > 0 ? 8 : 0) +
      (this.hasteRemaining > 0 ? 4 : 0) +
      (this.combo >= 10 ? 2 : 0) +
      this.critFovKick * this.settings.critShake * motionScale;
    const targetFov = this.settings.fov + (this.settings.reduceMotion ? fovBonus * 0.3 : fovBonus);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 14, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private getActiveWeaponColor(): number {
    const ch = WEAPON_CHROMAS[this.armory.chroma];
    return ch?.color ?? FOCUS_META[this.focusMode].color;
  }

  private fireWeapon(): void {
    if (this.reloadingTimer > 0) return;
    if (this.ammoMap[this.focusMode] <= 0) {
      this.reloadWeapon();
      return;
    }
    this.ammoMap[this.focusMode] = Math.max(0, this.ammoMap[this.focusMode] - 1);

    const meta = weaponStats(this.focusMode, this.armory.mods[this.focusMode] ?? 'a');
    const evolved = this.isWeaponEvolved();
    const relic = relicEvolution(this.focusMode,this.level,this.amulets);
    const hero = HERO_META[this.runConfig.hero];
    const mod = this.armory.mods[this.focusMode] ?? 'a';
    const pactRate = this.runConfig.pact === 'whisper' ? 1 / 1.3 : 1.0;
    const pactDmg = this.runConfig.pact === 'blood' ? 1.3 : this.runConfig.pact === 'shadow' ? 0.8 : 1.0;
    const quickMult = Math.max(
      0.72,
      Math.pow(0.88, this.perks.quickfire ?? 0) * (this.amulets.includes('clockworkCog') ? 0.88 : 1.0)
    );
    const overdriveRate = this.combo >= 10 ? 0.9 : 1.0;
    const dropRate = (this.activeWeaponDrop && this.activeWeaponDrop.weapon === this.focusMode)
      ? Math.max(0.75, this.activeWeaponDrop.rateMult)
      : 1.0;
    this.fireCooldown = meta.interval * quickMult * pactRate * overdriveRate * dropRate;
    this.quietTimer = 0.22;

    const recoilKick =
      this.focusMode === 'emberstar'
        ? 0.065
        : this.focusMode === 'mercurypistol'
          ? 0.14
          : this.focusMode === 'lance' || this.focusMode === 'halberd'
            ? 0.30
            : this.focusMode === 'scythe' || this.focusMode === 'daggers'
              ? 0.24
              : 0.18;
    const camPitchKick =
      this.focusMode === 'lance'
        ? 0.068
        : this.focusMode === 'halberd'
          ? 0.055
          : this.focusMode === 'scythe'
            ? 0.048
            : this.focusMode === 'daggers'
              ? 0.042
              : this.focusMode === 'plaguebell'
                ? 0.036
                : this.focusMode === 'mercurypistol'
                  ? 0.028
                  : this.focusMode === 'stormorb'
                    ? 0.022
                    : 0.011;
    this.recoil = Math.min(0.38, this.recoil + recoilKick);
    this.recoilRoll += (this.shotParity % 2 === 0 ? 1 : -1) * camPitchKick * 0.42;
    if (this.focusMode !== 'emberstar') {
      this.shake = Math.max(this.shake, this.focusMode === 'lance' || this.focusMode === 'halberd' ? 0.16 : 0.095);
      this.critFovKick = Math.max(this.critFovKick, this.focusMode === 'lance' || this.focusMode === 'halberd' ? 1.55 : 0.8);
    }
    this.muzzleFlash = 1.0;
    this.muzzleSpin = Math.random() * Math.PI * 2;
    this.shotParity++;

    if (this.focusMode === 'emberstar') {
      this.flameLightTimer = Math.max(this.flameLightTimer, 1.8);
    }

    if (this.focusMode === 'halberd') {
      this.slashRibbonTimer = 0.26;
      this.audio.playSlash();
    } else {
      this.audio.playShot(this.focusMode, false, evolved);
    }

    // Subtle touch Aim-Assist cone snapping onto closest visible enemy
    if (this.effectiveTouch && this.settings.aimAssist && this.enemies.length > 0) {
      const camFwd = this.aimDirection();
      const eye = this.eyePosition();
      let bestDot = 0.972;
      let bestDir: THREE.Vector3 | null = null;
      for (const e of this.enemies) {
        const [bottom,top] = getEnemyVerticalBounds(e.kind,e.pos.y,ENEMY_INFO[e.kind].height);
        const target = _vecB.set(e.pos.x, (bottom+top)*0.5, e.pos.z);
        const toE = _vecA.subVectors(target,eye);
        const dist = toE.length();
        if (dist > 34 || dist < 0.8) continue;
        toE.divideScalar(dist);
        const d = camFwd.dot(toE);
        if (d > bestDot) {
          if (this.arena.colliders.some(c => segmentVsArenaCollider(
            eye.x,eye.y,eye.z,target.x,target.y,target.z,0.12,c))) continue;
          bestDot = d;
          bestDir = toE.clone();
        }
      }
      if (bestDir) {
        const targetYaw = Math.atan2(-bestDir.x, -bestDir.z);
        const targetPitch = Math.asin(THREE.MathUtils.clamp(bestDir.y, -0.95, 0.95));
        let dyaw = targetYaw - this.yaw;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        this.yaw += dyaw * 0.28;
        this.pitch = THREE.MathUtils.clamp(THREE.MathUtils.lerp(this.pitch, targetPitch, 0.22), -1.35, 1.35);
      }
    }

    const baseDir = this.aimDirection();
    this.recoilPitch = Math.min(0.11, this.recoilPitch + camPitchKick);
    const origin = this.eyePosition().addScaledVector(baseDir, 0.25);
    origin.y -= 0.05;
    const muzzleWorld = _vecC;
    this.gauntlet.syncMuzzle(this.focusMode,this.shotParity);
    this.gauntlet.flare.getWorldPosition(muzzleWorld);

    const mindDmgMult = this.mindState === 'affliction' ? 1.28 : 1.0;
    const focusDmgMult =
      1 +
      (this.perks.focus ?? 0) * 0.14 +
      (this.skillTree.emberEdge ?? 0) * 0.06 +
      (this.bloodfuryRemaining > 0 ? 0.35 : 0);
    const dropDmg = (this.activeWeaponDrop && this.activeWeaponDrop.weapon === this.focusMode)
      ? this.activeWeaponDrop.dmgMult
      : 1.0;
    const dmg = meta.damage * focusDmgMult * pactDmg * mindDmgMult * effectiveRunDamage(this.bonusDmgMult) * dropDmg * (relic ? 1.10 : evolved ? 1.26 : 1.0);
    const spreadTight = Math.pow(0.75, this.perks.focus ?? 0);
    const extraEcho = (this.perks.echo ?? 0) > 0 && this.shotParity % 2 === 0 ? this.perks.echo! : 0;
    let totalCount = meta.count + extraEcho;
    if (evolved && !relic) {
      if (this.focusMode === 'lance') totalCount += 1;
      else if (this.focusMode === 'scythe') totalCount += 1;
      else if (this.focusMode === 'emberstar') totalCount += 1;
    }

    const fanSpread =
      this.focusMode === 'scythe'
        ? mod === 'a' ? 0.08 : 0.025
        : this.focusMode === 'emberstar'
          ? 0.22
          : this.focusMode === 'lance'
            ? 0.26
            : this.focusMode === 'halberd'
              ? 0.2
              : this.focusMode === 'mercurypistol'
                ? 0.05 * spreadTight
                : this.focusMode === 'plaguebell'
                  ? 0.14
                  : this.focusMode === 'daggers'
                    ? 0.015 * spreadTight
                    : 0.12 * spreadTight;

    const boltColor = this.getActiveWeaponColor();
    const isGuided = this.focusMode === 'stormorb';
    const isChain = this.focusMode === 'stormorb';
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    for (let i = 0; i < totalCount; i++) {
      const dir = baseDir.clone();
      const shotOrigin = origin.clone();

      if (this.focusMode === 'mercurypistol') {
        const side = i % 2 === 0 ? -0.24 : 0.24;
        shotOrigin.addScaledVector(_right, side);
        dir.addScaledVector(_right, (this.rng.next() - 0.5) * fanSpread);
      } else if (totalCount > 1) {
        const t = i / (totalCount - 1) - 0.5;
        dir.addScaledVector(_right, t * fanSpread);
        if (this.focusMode === 'emberstar' || this.focusMode === 'lance' || this.focusMode === 'plaguebell') {
          dir.y += (this.rng.next() - 0.5) * 0.09;
        }
      } else {
        dir.addScaledVector(_right, (this.rng.next() - 0.5) * fanSpread);
        dir.y += (this.rng.next() - 0.5) * fanSpread;
      }
      dir.normalize();

      const { speed, pierce, radius, critBonus, knockback } = meta;
      const splash = meta.splash * hero.aoeMult;
      const chillOnHit =
        this.focusMode === 'mercurypistol' ||
        this.focusMode === 'plaguebell' ||
        this.focusMode === 'lance' ||
        (this.focusMode === 'scythe' && mod === 'b');
      this.spawnProjectile(
        shotOrigin,
        dir,
        speed,
        dmg,
        true,
        isGuided,
        radius,
        splash,
        pierce,
        boltColor,
        critBonus,
        chillOnHit,
        this.focusMode,
        knockback,
        isChain
      );

    }

    if (this.ammoMap[this.focusMode] <= 0) {
      this.reloadWeapon();
    }

    // Weapon-specific muzzle feedback: sparks near the lens stay compact.
    const feedback=WEAPON_FEEDBACK[this.focusMode];
    this.spawnSparks(muzzleWorld,boltColor,Math.min(7,feedback.sparks),.9,baseDir,.35);
    if(feedback.wisps)this.spawnFireWisps(muzzleWorld,boltColor,feedback.wisps,.32,baseDir);
    if(feedback.smoke)this.spawnSmokeBurst(muzzleWorld,0x51483c,feedback.smoke,.35);
    this.pulseImpactLight(muzzleWorld,boltColor,feedback.impact*.8,11,36);

    // Tempest perk: chance to launch an extra seeking lightning bolt
    const tempestRank = this.perks.tempest ?? 0;
    if (tempestRank > 0 && this.rng.next() < Math.min(0.65, tempestRank * 0.12)) {
      this.spawnProjectile(origin, baseDir, 38, dmg * 0.85, true, true, 0.3, 0, 1, 0x46efff, 1.0, false, 'stormorb', 0.8, true);
    }
    // Synergy: echoExecutioner (every 4th volley) & fireTrinity (every 6th volley)
    if (this.shotParity % 4 === 0 && this.tryTriggerSynergy('echoExecutioner')) {
      this.spawnProjectile(origin, baseDir, 44, dmg * 1.15, true, true, 0.28, 0, 1, 0xffd166, 1.5, false, this.focusMode, 1.4, false);
    }
    if (this.shotParity % 6 === 0 && this.tryTriggerSynergy('fireTrinity')) {
      this.spawnProjectile(origin, baseDir, 54, dmg * 1.6, true, false, 0.36, 2.0, 5, 0xffe074, 1.65, false, this.focusMode, 2.4, false);
    }
  }

  private spawnProjectile(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    speed: number,
    damage: number,
    fromPlayer: boolean,
    guided: boolean,
    radius: number,
    splashRadius: number,
    pierce: number,
    color: number,
    critBonus = 1.0,
    chillOnHit = false,
    weaponKind?: FocusMode,
    knockback = 0.8,
    chainArc = false,
    restored = false
  ): void {
    const kind = fromPlayer ? (weaponKind ?? this.focusMode) : undefined;
    if (!fromPlayer && !restored) {
      const dx = origin.x - this.playerPos.x;
      const dz = origin.z - this.playerPos.z;
      this.audio.playIncoming(dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw), Math.hypot(dx, dz));
    }
    let geo: THREE.BufferGeometry = this.projGeo;
    if (!fromPlayer) {
      geo = this.hostileCores.get(hostileCoreFor(color)) ?? this.orbGeo;
    } else if (kind === 'halberd') {
      geo = this.crescentGeo;
    } else if (kind === 'plaguebell') {
      geo = this.bellWaveGeo;
    } else if (kind === 'scythe') {
      geo = this.boltGeo;
    } else if (kind === 'lance') {
      geo = this.lanceGeo;
    } else if (kind === 'emberstar') {
      geo = this.orbGeo;
    } else if (kind === 'mercurypistol') {
      geo = this.spireGeo;
    } else if (kind === 'stormorb') {
      geo = this.projGeo;
    } else {
      if (this.armory.sigil === 'spire') geo = this.spireGeo;
      else if (this.armory.sigil === 'orb') geo = this.orbGeo;
      else if (this.armory.sigil === 'crown') geo = this.crownGeo;
      else geo = this.spireGeo;
    }

    if(fromPlayer&&kind&&(kind!=='daggers'||this.armory.sigil==='shard')) geo=this.spellCores.get(kind) ?? geo;
    if(!geo.hasAttribute('color')){
      const white=new Float32Array(geo.getAttribute('position').count*3);white.fill(1);
      geo.setAttribute('color',new THREE.BufferAttribute(white,3));
    }
    let pooled = this.projPool.pop();
    if (!pooled) {
      const group = new THREE.Group();
      const core = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: 0xffffff,vertexColors:true })
      );
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.tex.emberSprite,
          color,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      group.add(core, halo);
      pooled = { group, core, halo };
    } else {
      pooled.core.geometry = geo;
      pooled.group.visible = true;
    }

    const { group, core, halo } = pooled;
    halo.material.map = fromPlayer ? this.flight.markerFor(kind) : this.flight.hostile;
    halo.material.color.setHex(fromPlayer ? color : 0xff532a);
    halo.material.opacity = 0.95;
    halo.material.toneMapped = false;
    group.scale.setScalar(1);
    group.quaternion.identity();
    const coreColor=(core.material as THREE.MeshBasicMaterial).color;
    coreColor.setHex(color);
    if(!fromPlayer)coreColor.lerp(_whiteHot,.18);
    if(fromPlayer && kind!=='halberd' && kind!=='plaguebell')coreColor.lerp(_whiteHot,.21);
    group.position.copy(origin);
    core.rotation.set(0, 0, 0);
    const spin =
      fromPlayer &&
      kind !== 'daggers' &&
      kind !== 'lance' &&
      kind !== 'scythe' &&
      kind !== 'mercurypistol' &&
      kind !== 'plaguebell';
    const baseScale = Math.max(0.85, radius * 3.8);
    if (kind === 'lance' || kind === 'scythe' || kind === 'mercurypistol' || kind === 'halberd' || kind === 'plaguebell') {
      if (kind === 'halberd') core.scale.set(1.35, 1.35, 1.35);
      else if (kind === 'plaguebell') core.scale.set(0.9, 0.9, 0.9);
      else if (kind === 'scythe') core.scale.set(1.1, 1.1, 1.65);
      else if (kind === 'lance') core.scale.set(0.95, 0.95, 1.45);
      else core.scale.set(0.9, 0.9, 1.25);
      group.lookAt(_vecB.copy(origin).add(dir));
    } else {
      core.scale.setScalar(baseScale * 0.85);
    }
    if (!fromPlayer || kind === 'daggers') group.lookAt(_vecB.copy(origin).add(dir));
    const trailAnchor = origin.clone();
    if (fromPlayer && origin.distanceToSquared(this.camera.position) < 1.5) {
      // Twin relics originate at distinct visible muzzle positions, even within a salvo.
      const lateral=(origin.x-this.playerPos.x)*Math.cos(this.yaw)-(origin.z-this.playerPos.z)*Math.sin(this.yaw);
      const visualParity=kind==='mercurypistol'&&Math.abs(lateral)>.05?(lateral<0?0:1):this.shotParity;
      this.gauntlet.syncMuzzle(kind ?? this.focusMode,visualParity);
      this.gauntlet.flare.getWorldPosition(trailAnchor);
    }
    this.scene.add(group);

    const effects = shotEffects(kind, this.runConfig.hero, this.activeWeaponDrop, this.amulets,
      this.perks, this.skillTree, this.inLight, this.mindState, this.bloodfuryRemaining > 0,
      this.campCritBonus, this.bonusCritBonus, effectiveRunDamage(this.bonusDmgMult), this.hasSynergy('cryoVolley'));
    if (fromPlayer && !restored && this.talentUntil > this.elapsed) {
      const mastery=talentMastery(this.runConfig.hero,this.talentActivations);
      switch (this.runConfig.hero) {
        case 'hunter': effects.critChance = Math.min(1, effects.critChance + mastery.crit); break;
        case 'inquisitor': effects.burn += mastery.burn; break;
        case 'surgeon': effects.bleed += mastery.bleed; pierce++; break;
        case 'maiden': chainArc = true; break;
        case 'penitent': damage *= 1.3; knockback *= mastery.knockback; break;
      }
    }
    this.projectiles.push({
      effects,
      group,
      core,
      halo,
      pos: origin.clone(),
      prevPos: origin.clone(),
      trailAnchor,
      vel: dir.clone().multiplyScalar(speed),
      life: 0,
      maxLife: fromPlayer ? 2.8 : 4.2,
      fromPlayer,
      guided,
      damage,
      critBonus,
      chillOnHit,
      radius,
      splashRadius,
      pierce,
      hitIds: new Set(),
      color,
      spin,
      weaponKind: kind,
      knockback,
      chainArc,
    });
  }

  private spawnLightningArc(
    start: THREE.Vector3,
    end: THREE.Vector3,
    color: number,
    maxLife = 0.22
  ): void {
    if (this.lightningArcs.length > 14) return;
    const segments = 7;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = new THREE.Vector3().lerpVectors(start, end, t);
      if (i > 0 && i < segments) {
        p.x += (Math.random() - 0.5) * 0.85;
        p.y += (Math.random() - 0.5) * 0.85;
        p.z += (Math.random() - 0.5) * 0.85;
      }
      pts.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.lightningArcs.push({ line, life: 0, maxLife });
  }

  private spawnSmokeBurst(
    origin: THREE.Vector3,
    tintHex: number,
    count: number,
    scale = 1.0
  ): void {
    const budget = Math.min(count, Math.max(0, 42 - this.smokes.length));
    for (let i = 0; i < budget; i++) {
      let sprite = this.smokePool.pop();
      if (sprite) {
        const mat = sprite.material as THREE.SpriteMaterial;
        mat.color.setHex(tintHex);
        mat.opacity = 0.42;
        sprite.visible = true;
      } else {
        sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.tex.smokePuff,
            color: tintHex,
            transparent: true,
            opacity: 0.42,
            blending: THREE.NormalBlending,
            depthWrite: false,
          })
        );
      }
      sprite.position.set(
        origin.x + (Math.random() - 0.5) * 0.55 * scale,
        Math.max(0.25, origin.y + (Math.random() - 0.5) * 0.45 * scale),
        origin.z + (Math.random() - 0.5) * 0.55 * scale
      );
      const startScale = (0.45 + Math.random() * 0.35) * scale;
      sprite.scale.set(startScale, startScale, 1);
      this.scene.add(sprite);
      this.smokes.push({
        sprite,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 2.2 * scale,
          1.1 + Math.random() * 1.9,
          (Math.random() - 0.5) * 2.2 * scale
        ),
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        startScale,
        endScale: startScale * (2.3 + Math.random() * 0.7),
        baseOpacity: 0.36 + Math.random() * 0.14,
      });
    }
  }

  private spawnShockwave(origin: THREE.Vector3, color: number, maxRadius: number, maxLife = 0.55): void {
    if (this.shockwaves.length > 16) return;
    let mesh = this.shockwavePool.pop();
    if (mesh) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = 0.88;
      mesh.visible = true;
    } else {
      const mat = new THREE.MeshBasicMaterial({
        color,
        map: this.tex.shockRing,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      mesh = new THREE.Mesh(this.waveGeo, mat);
    }
    mesh.position.set(origin.x, Math.max(0.08, origin.y * 0.15 + 0.08), origin.z);
    mesh.scale.setScalar(0.38);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, life: 0, maxLife, maxRadius });
  }

  private spawnPopup(pos: THREE.Vector3, val: string, crit: boolean, color: string): void {
    if (!this.settings.showDamageNumbers || this.popups.length >= 16) return;
    this.popups.push({
      id: this.nextPopupId++,
      x: 50,
      y: 50,
      val,
      crit,
      life: 1,
      maxLife: crit ? 0.75 : 0.5,
      color,
      worldPos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 1.1, (Math.random() - 0.5) * 0.8)),
    });
  }

  private updateGauntlet(dt: number, firing: boolean): void {
    const feedback=WEAPON_FEEDBACK[this.focusMode];
    this.recoil = Math.max(0, this.recoil - dt * feedback.returnRate);
    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * feedback.decay);

    const idleBreathX = Math.sin(this.clockTime * 1.4) * 0.004;
    const idleBreathY = Math.cos(this.clockTime * 1.8) * 0.005;
    const moving=Math.min(1,Math.hypot(this.playerVel.x,this.playerVel.z)/8);
    this.lookLagX=THREE.MathUtils.damp(this.lookLagX,0,13,dt);
    this.lookLagY=THREE.MathUtils.damp(this.lookLagY,0,13,dt);
    const swayX = Math.sin(this.bobPhase*.5)*.018*moving+idleBreathX+this.lookLagX*.24;
    const swayY = Math.abs(Math.cos(this.bobPhase*.5))*.014*moving+idleBreathY+this.lookLagY*.18;
    const reload = this.reloadingTimer > 0 ? 1 - this.reloadingTimer / this.reloadTotal : 0;
    const loading = Math.sin(Math.PI * reload);
    const tilt = this.settings.reduceMotion ? 0.25 : 1;
    this.drawTime = Math.max(0, this.drawTime - dt);
    const draw = (this.drawTime / 0.19) ** 2;
    const kick = this.recoil * tilt * feedback.kick;
    const root = this.gauntlet.root;
    root.position.set(0.285 + (swayX - loading * 0.062 * feedback.reload) * tilt,
      -0.207 - (swayY + loading * 0.043 * feedback.reload + draw * 0.18) * tilt,
      -0.52 + kick * 0.21 + draw * 0.09 * tilt);
    root.scale.setScalar(this.focusMode === 'daggers' ? 1.02 : 0.9);
    root.rotation.set(kick * 0.52 + (loading * 0.25 - draw * 0.62) * tilt,
      (-loading*.31-draw*.19-this.lookLagX*.75)*tilt,(-swayX*1.2+loading*.46+draw*.24-this.lookLagX*.5)*tilt);
    this.gauntlet.poseWeapon(this.focusMode, reload, this.recoil, this.shotParity, this.elapsed, tilt);

    if (this.slashRibbonTimer > 0) {
      const k = Math.min(1, this.slashRibbonTimer / 0.22);
      this.gauntlet.slashRibbonMat.opacity = Math.sin(k * Math.PI) * 0.92;
      this.gauntlet.slashRibbon.rotation.z = -1.6 + (1 - k) * 3.1;
      const sc = 0.85 + (1 - k) * 0.55;
      this.gauntlet.slashRibbon.scale.setScalar(sc);
    } else if (this.gauntlet.slashRibbonMat.opacity > 0.005) {
      this.gauntlet.slashRibbonMat.opacity = 0;
    }

    const spin = firing ? 6.6 : 1.9;
    this.gauntlet.core.rotation.y += dt * spin;
    this.gauntlet.core.rotation.x += dt * spin * 0.7;
    this.gauntlet.ring.rotation.z += dt * (firing ? 5.6 : 1.6);
    this.gauntlet.ring.rotation.x += dt * 1.1;
    this.gauntlet.ring2.rotation.y -= dt * (firing ? 4.4 : 1.2);

    this.gauntlet.fingers.forEach((f, idx) => {
      f.rotation.x = firing ? 0.34 : Math.sin(this.clockTime * 2.2 + idx * 0.4) * 0.05;
    });

    const fAlpha = Math.pow(this.muzzleFlash, 0.85);
    this.gauntlet.flareMat.opacity = fAlpha * 0.96;
    this.gauntlet.flare.scale.setScalar((0.55 + this.muzzleFlash * 1.05) * feedback.flash);
    this.gauntlet.flare.rotation.z = this.muzzleSpin;

    this.gauntlet.flareCoreMat.opacity = Math.min(1, fAlpha * 1.15);
    this.gauntlet.flareCore.scale.setScalar((0.4 + this.muzzleFlash * 0.85) * feedback.flash);
    this.gauntlet.flareCore.rotation.z = -this.muzzleSpin * 0.6 + Math.PI * 0.25;

    const activeColor = this.getActiveWeaponColor();
    this.handLight.color.setHex(activeColor);
    this.handLight.intensity = this.muzzleFlash * 2.6 + (firing ? .54 : .24) + (this.combo >= 10 ? .20 : 0);
  }

  private updateSpawnDirector(dt: number): void {
    if (this.trainingMode || this.journey.finished || this.settings.arenaStyle === 'hub') return;
    const isCity=this.settings.arenaStyle==='city';
    const ritual=this.runConfig.mode==='bossrush';
    if(this.portalActive){
      // Gate is already earned: no surprise bosses/modal interruptions while
      // navigating to it. A small rear guard prevents endless farming.
      this.spawnTimer-=dt;
      if(this.spawnTimer<=0){this.spawnTimer=5.5;if(this.enemies.length<3&&!this.journey.finished)this.spawnEnemy('cultist');}
      return;
    }
    if(ritual||isCity){
      const hasGuardian=this.enemies.some(e=>ENEMY_INFO[e.kind].isBoss);
      if(!hasGuardian&&this.stageGuardians===0&&this.stageSeconds>=3){
        const kind=isCity?'oracleboss':this.bossesSpawned%2===0?'veilboss':'oracleboss';
        this.spawnEnemy(kind);this.bossesSpawned++;
        this.showBanner(COPY[this.settings.lang].bossIncoming,COPY[this.settings.lang].bossNames[kind],'crimson',3.2);
        this.audio.playBell(.43,110);
        if(!this.pendingIntro)this.sayNarrator(kind==='veilboss'?'bossVeil':'bossOracle',0,'cyan');
      }
      this.spawnTimer-=dt;
      if(this.spawnTimer<=0){
        this.spawnTimer=3.8;
        if(this.enemies.filter(e=>!ENEMY_INFO[e.kind].isBoss).length<4){
          const kind=this.rng.next()<.55?'cultist':'hound';this.spawnEnemy(kind);
        }
      }
      // Guardians have focused pacing; gifts/relics from their actual kills.
      // Keep timed weapon drops available so the starting kit is not forced.
      this.weaponDropTimer-=dt;
      if(this.weaponDropTimer<=0)this.dropWeaponReward(this.playerPos,false);
      return;
    }
    const t = this.elapsed;
    const expectedWave = 1 + Math.floor(t / 24);
    if (expectedWave > this.wave) {
      this.wave = expectedWave;
      this.bellPulse = 1;
      this.audio.playBell(0.22, 174.6);
      if (this.wave === 2) {
        this.altarTokens = Math.min(5, this.altarTokens + 1);
      }
      if (this.amulets.includes('elderSigil')) {
        this.ward = Math.min(5, this.ward + 1);
      }
      // Periodic skippable Darkest Dungeon interludes (Curio Corridor & Campfire Respite)
      if (this.wave >= 3 && this.wave !== this.lastExpeditionWave) {
        if (this.wave === 3 || (this.wave > 5 && (this.wave - 3) % 4 === 0)) {
          this.lastExpeditionWave = this.wave;
          this.openCurioCorridor();
          return;
        }
        if (this.wave === 5 || (this.wave > 5 && (this.wave - 5) % 4 === 0)) {
          this.lastExpeditionWave = this.wave;
          this.openCampfire();
          return;
        }
      }
      if (this.wave % 2 === 0) {
        this.openGiftSelection('wave');
        return;
      }
      if (this.wave >= 3 && this.wave % 2 === 1) {
        if (this.amulets.length < 10) {
          this.openAmuletSelection();
        } else {
          this.openBlackAltar(false);
        }
        return;
      }
      this.showBanner(`${COPY[this.settings.lang].wavePrefix} ${this.wave}`, undefined, 'gold', 2.0);
      this.sayNarrator('wave', 3, 'gold');
    }

    this.relicTimer -= dt;
    if (this.relicTimer <= 0) {
      const relicSpawnMult = Math.max(0.45, 1 - (this.skillTree.relicEcho ?? 0) * 0.15);
      this.relicTimer = ARENA_CONSTANTS.relicInterval * relicSpawnMult;
      if (this.relics.length < 3) this.spawnRelic();
    }

    this.weaponDropTimer -= dt;
    if (this.weaponDropTimer <= 1e-8) {
      const ahead = this.aimDirection().setY(0).normalize().multiplyScalar(2.5);
      const pos = ahead.add(this.playerPos);
      if (pos.length() > this.arenaRadius - 2) pos.copy(this.playerPos);
      this.dropWeaponReward(pos, false);
    }

    const hasBoss = this.enemies.some((e) => ENEMY_INFO[e.kind].isBoss);
    const bossFreq = this.runConfig.mode === 'bossrush' || this.runConfig.frequentBosses;
    if (!hasBoss) {
      if (t >= this.nextVeilBossAt && (this.bossesSpawned % 2 === 0 || t < this.nextOracleBossAt)) {
        this.spawnEnemy('veilboss');
        this.bossesSpawned++;
        this.nextVeilBossAt = t + (bossFreq ? 38 : 74);
        this.bellPulse = 1;
        this.audio.playBell(0.45, 110);
        this.showBanner(COPY[this.settings.lang].bossIncoming, COPY[this.settings.lang].bossNames.veilboss, 'crimson', 3.2);
        if (!this.pendingIntro) this.sayNarrator('bossVeil', 0, 'crimson');
      } else if (t >= this.nextOracleBossAt) {
        this.spawnEnemy('oracleboss');
        this.bossesSpawned++;
        this.nextOracleBossAt = t + (bossFreq ? 44 : 86);
        this.bellPulse = 1;
        this.audio.playBell(0.45, 98);
        this.showBanner(COPY[this.settings.lang].bossIncoming, COPY[this.settings.lang].bossNames.oracleboss, 'cyan', 3.2);
        if (!this.pendingIntro) this.sayNarrator('bossOracle', 0, 'cyan');
      }
    }

    const isSiege = this.runConfig.mode === 'siege';
    const maxEnemies = Math.min(34, (isSiege ? 14 : 9) + this.wave * 2 + (this.difficulty === 'nightmare' ? 4 : 0));
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < maxEnemies) {
      const plan = this.getPressure();
      this.spawnTimer = plan.interval;
      const candidates = this.elapsed < 8 ? [this.pickEnemyKind()] : [this.pickEnemyKind(),this.pickEnemyKind(),this.pickEnemyKind()];
      let kind = chooseThreat(candidates, this.enemies, plan.shooters, this.rng.next());
      const goal=this.goalDefinition();
      if(goal.kind==='elite'&&this.stageSeconds>10&&this.stageElite<goal.target&&!this.enemies.some(e=>isEliteObjective(e.kind))){
        const biome=this.settings.arenaStyle;
        kind=biome==='port'?'rlyeh':biome==='crypt'?'paladin':biome==='corridors'?'ripper':'flagellant';
      }
      this.spawnEnemy(kind);
      const partner=partnerFor(this.settings.arenaStyle,kind);
      if(plan.reinforcements&&this.enemies.length<maxEnemies&&(isSiege||this.wave>=2&&(partner!==undefined||kind==='cultist'))){
        this.spawnEnemy(chooseThreat(partner?[partner]:candidates,this.enemies,plan.shooters,this.rng.next()));
      }
    }
  }

  private get difficulty() {
    return this.runConfig.difficulty;
  }

  private pickEnemyKind(): EnemyKind {
    return pickLocationEnemy(this.settings.arenaStyle, this.elapsed, this.rng.next());
  }

  private spawnEnemy(kind: EnemyKind, customPos?: THREE.Vector3, exact = false): void {
    const info = ENEMY_INFO[kind];
    const diffMod = DIFFICULTY_MODS[this.difficulty];
    // Use the enemy's stable ID as its visual seed; this does not consume RNG.
    const visualSeed = this.nextEnemyId;
    const bundle = buildEnemyModel(kind, this.tex, visualSeed);

    let pos: THREE.Vector3;
    if (customPos) {
      pos = customPos.clone();
      const ang = this.rng.range(0, Math.PI * 2);
      const offset = exact ? 0 : 1.45 + info.radius;
      pos.x += Math.cos(ang) * offset;
      pos.z += Math.sin(ang) * offset;
      if (!info.flying) {
        pos.y = groundHeightAt(pos.x, pos.z, this.arenaRadius, this.settings.arenaStyle);
      }
    } else {
      const minSafe = info.isBoss ? 14 : 10;
      let a = this.rng.range(0, Math.PI * 2);
      const dist = info.isBoss ? this.arenaRadius * 0.72 : this.rng.range(this.arenaRadius * 0.52, this.arenaRadius - 2.2);
      const y =
        kind === 'oracleboss'
          ? 4.9
          : kind === 'veilboss'
            ? 3.2
            : info.flying
              ? this.rng.range(1.6, 3.6)
              : 0;
      pos = new THREE.Vector3(Math.cos(a) * dist, y, Math.sin(a) * dist);
      for (let attempt = 0; attempt < 6; attempt++) {
        if (Math.hypot(pos.x - this.playerPos.x, pos.z - this.playerPos.z) >= minSafe) break;
        a += Math.PI * 0.55;
        pos.x = Math.cos(a) * dist;
        pos.z = Math.sin(a) * dist;
      }
      if (!info.isBoss && !this.trainingMode) {
        // Old center-relative rings stranded slower melee on the far edge. Prefer
        // a safe, clear ring around the player without ever spawning in reach.
        const preferred = (this.elapsed<8?22:16.5)+(this.difficulty==='nightmare'?-2:this.difficulty==='dread'?-1:0);
        const candidates=nearSpawnCandidates(this.playerPos,this.arenaRadius,info.radius,a,preferred,12);
        for(const candidate of candidates){
          const yy=info.flying?pos.y:groundHeightAt(candidate.x,candidate.z,this.arenaRadius,this.settings.arenaStyle);
          const blocked=this.arena.colliders.some(c=>resolveCircleVsArenaCollider(candidate.x,candidate.z,yy,info.height,info.radius*.8,c));
          if(blocked||this.enemies.some(e=>(e.pos.x-candidate.x)**2+(e.pos.z-candidate.z)**2<(e.radius+info.radius+.8)**2))continue;
          pos.set(candidate.x,yy,candidate.z);break;
        }
      }
      if (!info.flying) {
        pos.y = groundHeightAt(pos.x, pos.z, this.arenaRadius, this.settings.arenaStyle);
      }
    }

    const gy = groundHeightAt(pos.x, pos.z, this.arenaRadius, this.settings.arenaStyle);
    bundle.group.position.copy(pos);
    bundle.shadow.position.set(pos.x, gy + 0.04, pos.z);
    this.scene.add(bundle.group, bundle.shadow);
    if (bundle.telegraphRing) {
      bundle.telegraphRing.position.set(pos.x, gy + 0.06, pos.z);
      this.scene.add(bundle.telegraphRing);
    }
    if (!this.trainingMode) {
      this.spawnShockwave(pos, info.isBoss ? 0xd47a28 : 0x8a0f18, info.isBoss ? 6.5 : 2.4, info.isBoss ? 0.55 : 0.35);
      this.spawnSparks(pos, info.isBoss ? 0xd47a28 : 0xcc1b24, info.isBoss ? 14 : 4);
    }

    const mRank = this.runConfig.madnessRank ?? 0;
    const madnessHp = 1 + mRank * 0.06;
    const madnessSpd = 1 + mRank * 0.025;
    const bloodMoonHp = this.activeEvent?.id === 'bloodMoon' ? 1.15 : 1.0;
    const maxHp = Math.max(1, info.hp * diffMod.enemyHp * madnessHp * bloodMoonHp);

    const enemy:EnemyEntity = {
      id: this.nextEnemyId++,
      kind,
      bundle,
      pos,
      hp: maxHp,
      maxHp,
      speed: info.speed * diffMod.enemySpeed * madnessSpd,
      radius: info.radius,
      hitFlash: 0,
      staggerTimer: 0,
      staggerDirX: 0,
      staggerDirZ: 0,
      slowTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      bleedTimer: 0,
      bleedDps: 0,
      age: 0,
      actionTimer: this.rng.range(1.5, 3.8),
      phaseCycle: 0,
      enraged: false,
      chargeDir: new THREE.Vector3(0, 0, -1),
      chargeState: 0,
      chargeHit: false,
      shielded: false,
      orbitAngle: this.rng.range(0, Math.PI * 2),
      bobSeed: this.rng.range(0, Math.PI * 2),
      markStacks: 0,
      mimicRevealed: kind === 'mimic' ? false : undefined,
      spine: kind === 'centipede' ? [] : undefined,
      eyeState: kind === 'oracleboss' ? Array(bundle.parts.orbitEyes?.length ?? 6).fill(true) : undefined,
    };
    this.enemies.push(enemy);
    if (!this.trainingMode && (kind === 'veilboss' || kind === 'oracleboss') && !(this.seenFilms & filmBit[kind])) {
      this.pendingIntro = kind;
    }
    if (kind === 'centipede') this.activateCentipedeAsset(enemy);
    else if(kind==='brute')this.activateBruteAsset(enemy);
    else if(kind==='hound')this.activateHoundAsset(enemy);
    else if(kind==='ripper')this.activateRipperAsset(enemy);
    else if(kind==='arachnid')this.activateArachnidAsset(enemy);
    else if(kind==='rlyeh')this.activateRlyehAsset(enemy);
  }

  private activateCentipedeAsset(enemy: EnemyEntity): void {
    void loadCentipedeAsset().then((model) => {
      if (this.disposed||!this.enemies.includes(enemy)||enemy.kind!=='centipede'||enemy.bundle.group.getObjectByName('AuthoredCentipedeGLB')) return;
      const rig = attachCentipedeAsset(enemy.bundle.group, model, enemy.bundle.weakPoint ?? undefined);
      if (!rig) {
        console.warn('[Wariacja FPS] Centipede GLB is missing required pivots or materials; keeping procedural fallback.');
        return;
      }
      enemy.bundle.bodyMat = rig.bodyMat;
      enemy.bundle.weakMat = rig.weakMat;
      // Keep authoritative weakpoint stable; the visible GLB eye is aligned to it.
      enemy.bundle.parts.spine = rig.update;
      if(rig.mandibles.length===2){enemy.bundle.parts.mandibles=rig.mandibles;enemy.bundle.parts.jaw=undefined;}

      if (enemy.spine) {
        rig.update(enemy.spine, enemy.age);
      }
    }).catch((error: unknown) => {
      console.warn('[Wariacja FPS] Centipede GLB failed to load; keeping procedural fallback.', error);
    });
  }

  private activateBruteAsset(enemy:EnemyEntity):void {
    void loadBruteAsset().then(model=>{
      if(this.disposed||!this.enemies.includes(enemy)||enemy.kind!=='brute'||enemy.bundle.group.getObjectByName('AuthoredBruteGLB')||!enemy.bundle.weakPoint)return;
      const rig=attachBruteAsset(enemy.bundle.group,model,enemy.bundle.weakPoint,enemy.bundle.parts.bell);
      if(!rig)return;
      enemy.bundle.bodyMat=rig.bodyMat;
      enemy.bundle.weakMat=rig.weakMat;
      // Original hit point is retained; visible heart is aligned with it.
      enemy.bundle.parts.bell=rig.club;
    }).catch(error=>console.warn('[Wariacja FPS] Brute GLB failed to load; keeping procedural fallback.',error));
  }

  private activateRipperAsset(enemy:EnemyEntity):void {
    void loadRipperAsset().then(model=>{
      if(this.disposed||!this.enemies.includes(enemy)||enemy.kind!=='ripper'||!enemy.bundle.weakPoint||enemy.bundle.group.getObjectByName('AuthoredRipperGLB'))return;
      const rig=attachRipperAsset(enemy.bundle.group,model,enemy.bundle.weakPoint,this.tex);
      if(!rig)return;
      enemy.bundle.bodyMat=rig.bodyMat;
      enemy.bundle.weakMat=rig.weakMat;
      enemy.bundle.parts.bell=rig.arm;
      enemy.bundle.parts.legs=rig.legs;
    }).catch(error=>console.warn('[Wariacja FPS] Ripper model unavailable; keeping fallback.',error));
  }

  private activateCultistAsset(enemy:EnemyEntity):void {
    const group=enemy.bundle.group;
    if(this.cultistPending.has(group)||performance.now()<this.cultistRetryAt)return;
    this.cultistPending.add(group);
    void loadCultistAsset().then(model=>{
      if(this.disposed||!this.enemies.includes(enemy)||enemy.kind!=='cultist'
        ||!enemy.bundle.weakPoint||!this.cultistWanted.has(enemy.id)||this.cultistRigs.has(group))return;
      const rig=attachCultistAsset(group,model,enemy.bundle.weakPoint);
      if(!rig){
        this.cultistRetryAt=performance.now()+15000;
        console.warn('[Wariacja FPS] Cultist GLB is missing required pivots or materials; keeping procedural fallback.');
        return;
      }
      this.cultistRigs.set(group,rig);
      rig.setDetail(enemy.bundle,true);
    }).catch(error=>{
      this.cultistRetryAt=performance.now()+15000;
      console.warn('[Wariacja FPS] Cultist GLB failed to load; keeping procedural fallback.',error);
    }).finally(()=>this.cultistPending.delete(group));
  }
  private activateRlyehAsset(enemy:EnemyEntity):void {
    void loadRlyehAsset().then(model=>{
      if(this.disposed||!this.enemies.includes(enemy)||enemy.kind!=='rlyeh'||!enemy.bundle.weakPoint||enemy.bundle.group.getObjectByName('AuthoredRlyehGLB'))return;
      const rig=attachRlyehAsset(enemy.bundle.group,model,enemy.bundle.weakPoint);
      if(!rig)return;
      enemy.bundle.bodyMat=rig.bodyMat;
      enemy.bundle.weakMat=rig.weakMat;
      enemy.bundle.parts.tentacles=undefined;
      enemy.bundle.parts.legs=undefined;
    }).catch(error=>console.warn('[Wariacja FPS] Rlyeh model unavailable; keeping fallback.',error));
  }
  private requestArachnidDetail():void {
    if(this.disposed||this.arachnidHighPending||this.arachnidHighTemplate||performance.now()<this.arachnidHighRetryAt||arachnidHighBudget(this.settings.quality,this.mobileGpu,this.isSoftwareGl)===0)return;
    this.arachnidHighPending=true;
    void loadArachnidHighTemplate().then(template=>{if(!this.disposed)this.arachnidHighTemplate=template;}).catch(err=>{this.arachnidHighRetryAt=performance.now()+15000;console.warn('[Wariacja FPS] Arachnid detail unavailable.',err);}).finally(()=>{this.arachnidHighPending=false;});
  }
  private activateArachnidAsset(enemy:EnemyEntity):void {
    void loadArachnidAsset().then(model=>{
      if(this.disposed||!this.enemies.includes(enemy)||enemy.kind!=='arachnid'||this.arachnidRigs.has(enemy.bundle.group)||!enemy.bundle.weakPoint)return;
      const rig=attachArachnidAsset(enemy.bundle.group,model,enemy.bundle.weakPoint);
      if(!rig)return;
      this.arachnidRigs.set(enemy.bundle.group,rig);
      enemy.bundle.bodyMat=rig.bodyMat;enemy.bundle.weakMat=rig.weakMat;enemy.bundle.parts.legs=rig.legs;enemy.bundle.parts.mandibles=rig.mandibles;
    }).catch(err=>console.warn('[Wariacja FPS] Arachnid model unavailable; keeping fallback.',err));
  }
  private requestHoundDetail():void {
    if(this.disposed||this.houndHighPending||this.houndHighTemplate||performance.now()<this.houndHighRetryAt||houndHighBudget(this.settings.quality,this.mobileGpu,this.isSoftwareGl)===0)return;
    this.houndHighPending=true;
    void loadHoundHighTemplate().then(template=>{if(!this.disposed)this.houndHighTemplate=template;}).catch(err=>{this.houndHighRetryAt=performance.now()+15000;console.warn('[Wariacja FPS] Hound detail unavailable; using lightweight authored model.',err);}).finally(()=>{this.houndHighPending=false;});
  }
  private activateHoundAsset(enemy:EnemyEntity):void {
    void loadHoundAsset().then(model=>{
      if(this.disposed||!this.enemies.includes(enemy)||enemy.kind!=='hound'||this.houndRigs.has(enemy.bundle.group)||!enemy.bundle.weakPoint)return;
      const rig=attachHoundAsset(enemy.bundle.group,model,enemy.bundle.weakPoint);
      if(!rig)return;
      this.houndRigs.set(enemy.bundle.group,rig);
      enemy.bundle.bodyMat=rig.bodyMat;enemy.bundle.weakMat=rig.weakMat;
      // Keep old authoritative weakPoint; only visual rig/pivots change.
      enemy.bundle.parts.legs=rig.legs;enemy.bundle.parts.jaw=rig.jaw;
    }).catch(err=>console.warn('[Wariacja FPS] Hound model unavailable; keeping fallback.',err));
  }
  // One budget for all detailed enemies, independent of simulation and RNG.
  // High geometry is fetched only when an authored, nearby rig receives a slot.
  private updateEnemyDetail(dt:number,force=false):void {
    this.enemyLODAccum+=dt;
    if(!force&&this.enemyLODAccum<.15)return;
    this.enemyLODAccum=0;
    const quality=this.settings.quality,touch=this.mobileGpu,software=this.isSoftwareGl;
    const candidates:EnemyDetailCandidate[]=[];
    const now=performance.now();
    for(const e of this.enemies){
      const group=e.bundle.group;
      if(this.incompatibleHigh.has(group))continue;
      let detailed:boolean|undefined;
      const kind=e.kind;
      if(kind==='cultist'){
        detailed=this.cultistRigs.get(group)?.detailed??false;
      }else if(!enemyDetailBudget(quality,touch,software).slots)continue;
      else if(kind==='hound'){
        if(!this.houndHighTemplate&&!this.houndHighPending&&now<this.houndHighRetryAt)continue;
        detailed=this.houndRigs.get(group)?.detailed;
      }else if(kind==='arachnid'){
        if(!this.arachnidHighTemplate&&!this.arachnidHighPending&&now<this.arachnidHighRetryAt)continue;
        detailed=this.arachnidRigs.get(group)?.detailed;
      }else if(kind==='rlyeh'){
        detailed=rlyehDetailState(group);
      }else continue;
      if(detailed!==undefined)candidates.push({id:e.id,kind,detailed,distanceSq:(e.pos.x-this.playerPos.x)**2+(e.pos.z-this.playerPos.z)**2});
    }
    const selected=selectEnemyDetails(candidates,quality,touch,software);
    this.cultistWanted=selected;
    for(const enemy of this.enemies){
      const group=enemy.bundle.group, want=selected.has(enemy.id);
      if(enemy.kind==='cultist'){
        const rig=this.cultistRigs.get(group);
        if(rig)rig.setDetail(enemy.bundle,want);
        else if(want)this.activateCultistAsset(enemy);
      }else if(enemy.kind==='hound'){
        const rig=this.houndRigs.get(group);
        if(!rig)continue;
        if(want&&!this.houndHighTemplate)this.requestHoundDetail();
        const template=this.houndHighTemplate;
        const paired=want&&!!template&&rig.prepareDetail(template);
        if(want&&template&&!paired)this.incompatibleHigh.add(group);
        rig.setDetail(paired);
      }else if(enemy.kind==='arachnid'){
        const rig=this.arachnidRigs.get(group);
        if(!rig)continue;
        if(want&&!this.arachnidHighTemplate)this.requestArachnidDetail();
        const template=this.arachnidHighTemplate;
        const paired=want&&!!template&&rig.prepareDetail(template);
        if(want&&template&&!paired)this.incompatibleHigh.add(group);
        rig.setDetail(paired);
      }
    }
    updateRlyehDetails(this.enemies,this.playerPos,speciesDetailLimit('rlyeh',quality,touch,software),selected);
  }

  private spawnRelic(): void {
    const kinds: RelicKind[] = ['veil', 'haste', 'gravity', 'bloodfury', 'chrono', 'aegis'];
    const kind = kinds[this.rng.int(0, kinds.length)];
    const a = this.rng.range(0, Math.PI * 2);
    const r = this.rng.range(4, this.arenaRadius * 0.65);
    const pos = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    pos.y = groundHeightAt(pos.x, pos.z, this.arenaRadius, this.settings.arenaStyle);
    const group = buildRelicModel(kind, this.tex);
    group.position.copy(pos);
    this.scene.add(group);
    this.relics.push({ kind, group, pos, age: 0 });
    this.audio.playRelic();
    const tone: NonNullable<HudSnapshot['banner']>['tone'] =
      kind === 'veil' || kind === 'chrono'
        ? 'cyan'
        : kind === 'bloodfury'
          ? 'crimson'
          : kind === 'gravity'
            ? 'emerald'
            : 'gold';
    this.showBanner(
      COPY[this.settings.lang].relicSpawn,
      COPY[this.settings.lang].relics[kind],
      tone,
      2.4
    );
  }

  private fireHostileVolley(e:EnemyEntity,kind:keyof typeof HOSTILE_SHOT,origin:THREE.Vector3,color:number){
    const profile=HOSTILE_SHOT[kind], distance=Math.hypot(this.playerPos.x-origin.x,this.playerPos.z-origin.z);
    const lead=rangedLead(distance,profile.speed,this.playerVel.x,this.playerVel.z,profile.lead);
    const target=this.playerPos.clone().add(new THREE.Vector3(lead.x,1.05,lead.z));
    if(this.arena.colliders.some(c=>segmentVsArenaCollider(origin.x,origin.y,origin.z,target.x,target.y,target.z,profile.radius,c)))return;
    const aim=target.sub(origin).normalize();
    const fan=kind==='gargoyle'&&this.wave>=2?[-.125,0,.125]:kind==='arachnid'&&this.wave>=3?[-.085,.085]:[0];
    // Muzzle feedback is visual only; keep projectile profile, fan and attack cadence intact.
    if(kind==='arachnid'){
      this.spawnSparks(origin,0x9bd66b,5,.54);
      this.spawnBloodMist(origin,undefined,0x4b8f3d,1,.48);
    }else if(kind==='gargoyle'){
      this.spawnFireWisps(origin,0xff9a38,3,.48);
      this.spawnSparks(origin,0xffc46a,4,.58);
    }else if(kind==='squid'){
      this.spawnFireWisps(origin,0x7b8fd1,4,.54);
      this.spawnBloodMist(origin,undefined,0x426b78,2,.52);
      this.spawnSparks(origin,0x8bcbd2,5,.50);
    }else{
      this.spawnFireWisps(origin,0x74cfc3,2,.42);
      this.spawnSparks(origin,0x8fe6d9,4,.46);
    }
    this.pulseImpactLight(origin,color,kind==='gargoyle'?3.4:kind==='squid'?2.8:2.2,kind==='gargoyle'?10:kind==='squid'?9:8,24);
    for(const angle of fan)this.spawnProjectile(origin,aim.clone().applyAxisAngle(_up,angle),profile.speed,
      profile.damage*DIFFICULTY_MODS[this.difficulty].enemyDamage*(fan.length>1?.8:1),false,false,profile.radius,0,1,color);
  }

  private updateEnemies(dt: number): void {
    const diffMod = DIFFICULTY_MODS[this.difficulty];
    let bossActiveLight = false;
    let activeMelee=0;
    for(const enemy of this.enemies)if(meleeProfile(enemy.kind)&&enemy.chargeState!==0)activeMelee++;
    const meleeLimit=meleeConcurrency(this.difficulty,this.hp/Math.max(1,this.maxHp));
    let volleyGap=0;
    const defend=this.goalDefinition().kind==='defend'&&!this.portalActive;
    const contest=defend&&!defenseStatus(this.playerPos,this.sealCenter,[]).inside;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const info = ENEMY_INFO[e.kind];
      e.age += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt * 5.5);
      e.staggerTimer = Math.max(0, e.staggerTimer - dt);
      e.slowTimer = Math.max(0, e.slowTimer - dt);
      const melee=meleeProfile(e.kind);
      const previousCharge=e.chargeState;
      if(!melee)e.actionTimer -= dt;
      if (isShooter(e.kind) && e.actionTimer <= 0.7 && e.actionTimer + dt > 0.7) {
        if (this.nextVolley > this.elapsed) e.actionTimer = 0.7 + this.nextVolley - this.elapsed;
        else {volleyGap ||= this.getPressure().volleyGap;this.nextVolley=this.elapsed+volleyGap;}
      }

      e.burnTimer = Math.max(0, e.burnTimer - dt);
      e.bleedTimer = Math.max(0, e.bleedTimer - dt);
      if (e.burnTimer > 0) {
        e.hp -= e.burnDps * dt;
        if (this.fireWisps.length < 150 && Math.random() < dt * 9.5) {
          _vecA.set(
            e.pos.x + (Math.random() - 0.5) * e.radius * 0.9,
            e.pos.y + Math.random() * 1.4,
            e.pos.z + (Math.random() - 0.5) * e.radius * 0.9
          );
          this.spawnFireWisps(_vecA, 0xff7020, 1, 0.55 + Math.random() * 0.25);
        }
        if (this.sparks.length < 150 && Math.random() < dt * 4.5) {
          this.spawnSparks(e.pos, 0xffa634, 1, 0.6);
        }
      }
      if (e.bleedTimer > 0) {
        e.hp -= e.bleedDps * dt;
        if (this.bloodMists.length < 64 && Math.random() < dt * 3.8) {
          _vecA.set(e.pos.x, e.pos.y + 0.85, e.pos.z);
          this.spawnBloodMist(_vecA, undefined, 0x8a0f18, 1, 0.65);
        }
      }
      if (e.hp <= 0) {
        this.damageEnemy(i, 0.01, false, false, false, e.pos);
        continue;
      }

      const chronoMult = this.chronoRemaining > 0 ? 0.55 : 1.0;
      const staggerSlow = e.staggerTimer > 0 ? (info.isBoss ? 0.72 : 0.16) : 1.0;
      const slowFactor = (e.slowTimer > 0 ? 0.62 : 1.0) * chronoMult * staggerSlow;

      e.bundle.bodyMat.emissive.setHex(
        e.hitFlash > 0
          ? 0xff4512
          : e.burnTimer > 0
            ? 0xd45a14
            : e.slowTimer > 0
              ? 0x1a5f88
              : e.enraged
                ? 0x550808
                : 0x000000
      );
      e.bundle.bodyMat.emissiveIntensity =
        e.hitFlash > 0 ? e.hitFlash * 2.4 : e.burnTimer > 0 ? 0.85 : e.slowTimer > 0 ? 0.5 : e.enraged ? 0.7 : 0;

      _vecA.subVectors(this.playerPos, e.pos);
      const horizDist = Math.hypot(_vecA.x, _vecA.z) || 0.001;
      const dx = _vecA.x / horizDist;
      const dz = _vecA.z / horizDist;

      if (info.isBoss && !e.enraged && e.hp / e.maxHp <= 0.35) {
        e.enraged = true;
        e.speed *= 1.28;
        this.bellPulse = 1;
        this.audio.playBell(0.38, 146.8);
        this.audio.playChoirSwell();
        this.showBanner(
          COPY[this.settings.lang].bossFury,
          COPY[this.settings.lang].bossNames[e.kind as 'veilboss' | 'oracleboss'],
          'crimson',
          2.5
        );
      }

      if (info.isBoss) {
        bossActiveLight = true;
        this.bossLight.position.copy(e.pos);
        this.bossLight.color.setHex(e.enraged ? 0xcc1b24 : e.kind === 'oracleboss' ? 0x2e8f7b : 0xd47a28);
        this.bossLight.intensity = 3.2;
      }

      if (this.trainingMode) {
        if (info.flying) {
          e.pos.y = 1.8 + Math.sin(this.elapsed * 1.8 + e.bobSeed) * 0.25;
        } else {
          e.pos.y = 0;
        }
        e.bundle.group.position.copy(e.pos);
        e.bundle.group.lookAt(this.playerPos.x, e.pos.y, this.playerPos.z);
        e.bundle.shadow.position.set(e.pos.x, 0.04, e.pos.z);
        continue;
      }

      let meleeImpact=false;
      let meleeMotion=false;
      if(melee){
        const near=horizDist<=e.radius+melee.initiation
          &&Math.abs(e.pos.y-this.playerPos.y-1)<2.1;
        const eligible=near&&e.actionTimer<=dt&&activeMelee<meleeLimit
          &&(e.kind!=='mimic'||!!e.mimicRevealed)&&(e.kind!=='paladin'||!e.shielded)
          &&!this.blockedByCover(e.pos,this.playerPos,1);
        const intent=advanceMelee({phase:e.chargeState,remaining:e.actionTimer},melee,dt*slowFactor,eligible,e.staggerTimer>0);
        e.chargeState=intent.phase;e.actionTimer=intent.remaining;
        if(intent.began){
          activeMelee++;
          const lead=rangedLead(horizDist,Math.max(9,e.speed*melee.lunge),this.playerVel.x,this.playerVel.z,.45);
          e.chargeDir.set(this.playerPos.x+lead.x-e.pos.x,0,this.playerPos.z+lead.z-e.pos.z).normalize();
          const ox=e.pos.x-this.playerPos.x,oz=e.pos.z-this.playerPos.z;
          this.audio.playIncoming(ox*Math.cos(this.yaw)-oz*Math.sin(this.yaw),Math.hypot(ox,oz),'charge');
        }else if(previousCharge&&intent.phase===0)activeMelee=Math.max(0,activeMelee-1);
        const ring=e.bundle.telegraphRing;
        if(ring){
          ring.visible=e.chargeState===1;
          ring.rotation.y=Math.atan2(e.chargeDir.x,e.chargeDir.z);
          (ring.material as THREE.MeshBasicMaterial).opacity=.38+.51*Math.max(0,Math.min(1,1-e.actionTimer/melee.windup));
        }
        meleeImpact=intent.impact;
        meleeMotion=e.chargeState!==0||meleeImpact;
        if(meleeMotion){
          // Hold a readable windup, then drive exactly along the locked axis.
          if(e.chargeState===2||meleeImpact)e.pos.addScaledVector(e.chargeDir,e.speed*melee.lunge*slowFactor*dt);
          if(e.kind==='hound')e.pos.y=e.chargeState===2?.18:0;
          else if(!info.flying)e.pos.y=groundHeightAt(e.pos.x,e.pos.z,this.arenaRadius,this.settings.arenaStyle);
          if(e.bundle.weakMat&&e.chargeState===1)e.bundle.weakMat.emissiveIntensity=1.3+2.0*Math.max(0,1-e.actionTimer/melee.windup);
          if(e.kind==='paladin'){e.shielded=false;if(e.bundle.parts.shield)e.bundle.parts.shield.position.z=.35;}
        }else if(e.bundle.weakMat&&previousCharge!==0)e.bundle.weakMat.emissiveIntensity=1.3;
      }

      if(meleeMotion) {
        // Attack movement handled above; no live-player steering during a locked strike.
      } else if (e.kind === 'veilboss') {
        e.phaseCycle = (e.phaseCycle + dt * slowFactor) % (e.enraged ? 4.8 : 6);
        const attack = cardinalAttack(e.phaseCycle, e.enraged);
        if(attack.state===2&&previousCharge===1){
          this.spawnBloodMist(e.pos,undefined,0x512d62,3,.62);
          this.spawnFireWisps(e.pos,0x9567c6,7,.82);
          this.spawnShockwave(e.pos,0x8d45bf,3.6,.32);
        }
        if (attack.state === 1) {
          if (e.chargeState !== 1) this.audio.playBell(0.17, 103);
          if (e.chargeState !== 1 || attack.progress < 0.36) e.chargeDir.set(dx,0,dz);
        } else if (attack.state === 2) {
          e.pos.addScaledVector(e.chargeDir,e.speed * attack.rate * slowFactor * dt);
        } else if (e.staggerTimer <= 0) {
          e.pos.x += dx * e.speed * 0.55 * slowFactor * dt;
          e.pos.z += dz * e.speed * 0.55 * slowFactor * dt;
        }
        e.chargeState = attack.state;
        e.pos.y = 3.1 + Math.sin(e.age * 2.2) * 0.35 - (e.staggerTimer > 0 ? 0.75 : 0);
        const ring = e.bundle.telegraphRing;
        if (ring) {
          ring.rotation.y = Math.atan2(e.chargeDir.x,e.chargeDir.z);
          (ring.material as THREE.MeshBasicMaterial).opacity = attack.state === 1 ? 0.36 + attack.progress * 0.55 : 0.15;
        }
        const lane = e.bundle.parts.lane;
        if (lane) {
          lane.visible = attack.state === 1;
          lane.scale.z = attack.length * e.speed;
        }
        if (e.bundle.weakMat) e.bundle.weakMat.emissiveIntensity = attack.state === 1 ? 1.4 + attack.progress * 3 : 1.1;
        if (e.actionTimer <= 0 && this.enemies.length < (this.runConfig.mode==='bossrush'||this.settings.arenaStyle==='city'?5:22)) {
          e.actionTimer = 6.8;
          this.spawnEnemy(this.rng.next() < 0.35 ? 'prophet' : 'cultist', e.pos);
        }
      } else if (e.kind === 'oracleboss') {
        e.phaseCycle = (e.phaseCycle + dt) % 6.5;
        const eyesAlive = e.eyeState ? e.eyeState.some(Boolean) : false;
        e.shielded = eyesAlive && (e.phaseCycle < 1.1 || e.phaseCycle >= 5.7);
        if (e.shielded) e.actionTimer = Math.max(0.85, e.actionTimer);
        const charge = 1 - THREE.MathUtils.clamp(e.actionTimer / 0.7,0,1);
        if (e.bundle.weakMat) e.bundle.weakMat.emissiveIntensity = e.shielded ? 0.32 : 1.25 + 4 * charge;
        e.orbitAngle += dt * 0.38 * slowFactor;
        const targetX = Math.cos(e.orbitAngle) * (this.arenaRadius * 0.44);
        const targetZ = Math.sin(e.orbitAngle) * (this.arenaRadius * 0.44);
        e.pos.x = THREE.MathUtils.lerp(e.pos.x, targetX, dt * 1.15);
        e.pos.z = THREE.MathUtils.lerp(e.pos.z, targetZ, dt * 1.15);
        e.pos.y = 4.9 + Math.sin(e.age * 1.5) * 0.45;
        if (e.bundle.telegraphRing) {
          e.bundle.telegraphRing.position.set(e.pos.x, 0.06, e.pos.z);
          (e.bundle.telegraphRing.material as THREE.MeshBasicMaterial).opacity = e.shielded ? 0.12 : 0.55;
        }
        if (e.actionTimer <= 0 && !e.shielded) {
          e.actionTimer = e.enraged ? 1.4 : 2.1;
          const aim = this.playerPos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(e.pos).normalize();
          this.spawnFireWisps(e.pos,0x55c9bb,7,.78);
          this.spawnBloodMist(e.pos,undefined,0x315e61,3,.72);
          this.spawnShockwave(e.pos,0x2e8f7b,2.25,.24);
          this.pulseImpactLight(e.pos,0x55b9ad,3,11,26);
          this.spawnProjectile(e.pos, aim, 14, 18 * diffMod.enemyDamage, false, false, 0.38, 0, 1, 0x2e8f7b);
          if (e.enraged && eyesAlive) {
            for (const angle of [-0.24,0.24]) {
              this.spawnProjectile(e.pos,aim.clone().applyAxisAngle(_up, angle),12,11 * diffMod.enemyDamage,
                false,false,0.29,0,1,0x2e8f7b);
            }
          }
          if (this.enemies.length < (this.runConfig.mode==='bossrush'||this.settings.arenaStyle==='city'?5:22) && this.rng.next() < 0.38) {
            this.spawnEnemy('hound', new THREE.Vector3(e.pos.x, 0, e.pos.z));
          }
        }
      } else if (e.kind === 'prophet') {
        e.orbitAngle+=dt*.40*slowFactor;
        let ally:EnemyEntity|null=null,best=Infinity;
        for(const other of this.enemies){
          if(other===e||other.kind==='prophet'||other.kind==='squid'||ENEMY_INFO[other.kind].isBoss)continue;
          const d=other.pos.distanceToSquared(this.playerPos);
          if(d>25&&d<best){ally=other;best=d;}
        }
        let gx=this.playerPos.x+Math.cos(e.orbitAngle)*13,gz=this.playerPos.z+Math.sin(e.orbitAngle)*13;
        if(ally){
          const ax=ally.pos.x-this.playerPos.x,az=ally.pos.z-this.playerPos.z,n=Math.hypot(ax,az)||1;
          gx=ally.pos.x+ax/n*3.1;gz=ally.pos.z+az/n*3.1;
        }
        const gdx=gx-e.pos.x,gdz=gz-e.pos.z,gd=Math.hypot(gdx,gdz)||1,step=Math.min(gd,e.speed*1.35*slowFactor*dt);
        e.pos.x+=gdx/gd*step;e.pos.z+=gdz/gd*step;
        e.pos.y = 2.6 + Math.sin(e.age * 2.0 + e.bobSeed) * 0.35;
        if (e.bundle.telegraphRing) {
          e.bundle.telegraphRing.position.set(e.pos.x, 0.06, e.pos.z);
        }
        if (e.bundle.parts.bell) e.bundle.parts.bell.rotation.z = Math.sin(e.age * 5.2) * 0.25;
        if (e.actionTimer > 0 && e.actionTimer <= 0.65 && this.enemies.length < 24) {
          e.bundle.bodyMat.emissive.setHex(0xa855f7);
          e.bundle.bodyMat.emissiveIntensity = (1 - e.actionTimer / 0.65) * 2.2;
          if (Math.random() < dt * 10) this.spawnSparks(e.pos, 0xa855f7, 1, 0.55);
        }
        if (e.actionTimer <= 0 && this.enemies.length < 24) {
          e.actionTimer = 5.8;
          this.spawnShockwave(e.pos, 0x8d45bf, 5.2, 0.55);
          this.spawnFireWisps(e.pos,0xa36bd0,7,.88);
          this.spawnSparks(e.pos,0xd7b8ff,9,.72);
          this.spawnEnemy('cultist', e.pos);
        }
      } else if (e.kind === 'squid') {
        e.orbitAngle += dt * 0.48 * slowFactor;
        const desiredR = Math.min(19,this.arenaRadius*.48);
        const gx=this.playerPos.x+Math.cos(e.orbitAngle)*desiredR-e.pos.x;
        const gz=this.playerPos.z+Math.sin(e.orbitAngle)*desiredR-e.pos.z;
        const gd=Math.hypot(gx,gz)||1;
        const step=Math.min(gd,e.speed*1.35*slowFactor*dt);
        e.pos.x+=gx/gd*step;e.pos.z+=gz/gd*step;
        e.pos.y = 2.5 + Math.sin(e.age * 2.4 + e.bobSeed) * 0.45;
        if (e.actionTimer > 0 && e.actionTimer <= 0.55) {
          const charge = 1 - e.actionTimer / 0.55;
          if (e.bundle.weakMat) e.bundle.weakMat.emissiveIntensity = 1.2 + charge * 3.0;
          if (Math.random() < dt * 9) this.spawnSparks(e.pos, 0x46efff, 1, 0.5);
        }
        if (e.actionTimer <= 0) {
          e.actionTimer = HOSTILE_SHOT.squid.interval;
          if (e.bundle.weakMat) e.bundle.weakMat.emissiveIntensity = 1.2;
          this.fireHostileVolley(e,'squid',e.pos.clone(),0x2e8f7b);
          if (this.enemies.length < 26 && this.rng.next() < 0.45) {
            this.spawnEnemy('cultist', e.pos);
          }
        }
      } else if (e.kind === 'centipede') {
        const previous = e.phaseCycle;
        const t = e.phaseCycle = (previous + dt * slowFactor) % 4.55;
        e.chargeState = t < 2.4 || t >= 3.65 ? 0 : t < 3.1 ? 1 : 2;
        if (t < 2.4) {
          const side = e.id % 2 ? 1 : -1;
          const flank = side * (horizDist < 8 ? 0.95 : 0.38);
          const advance = horizDist < 6 ? 0.14 : 0.9;
          e.pos.x += (dx * advance - dz * flank) * e.speed * slowFactor * dt;
          e.pos.z += (dz * advance + dx * flank) * e.speed * slowFactor * dt;
        } else if (e.chargeState === 1 && previous < 2.4) {
          e.chargeDir.set(dx, 0, dz);
          const ox=e.pos.x-this.playerPos.x, oz=e.pos.z-this.playerPos.z;
          this.audio.playIncoming(ox*Math.cos(this.yaw)-oz*Math.sin(this.yaw),Math.hypot(ox,oz),'charge');
        } else if (e.chargeState === 2) {
          if(previous<3.1&&t>=3.1){
            this.spawnBloodMist(e.pos,e.chargeDir,0x8e2828,3,.78);
            this.spawnSparks(_vecB.copy(e.pos).addScaledVector(e.chargeDir,.75),0xff8a42,11,.88,e.chargeDir);
            this.spawnShockwave(e.pos,0xc45a43,2.7,.24);
          }
          e.pos.addScaledVector(e.chargeDir, 3.35 * e.speed * slowFactor * dt);
        }
        if (e.bundle.telegraphRing) {
          e.bundle.telegraphRing.visible = e.chargeState === 1;
          e.bundle.telegraphRing.scale.setScalar(1);
          e.bundle.telegraphRing.rotation.y = Math.atan2(e.chargeDir.x,e.chargeDir.z);
          (e.bundle.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0.4 + (t-2.4)/0.7*0.45;
          const lane = e.bundle.parts.lane;
          if (lane) {
            lane.visible = e.chargeState === 1;
            lane.scale.z = 0.55 * 3.35 * e.speed;
          }
        }
        if (e.bundle.weakMat) e.bundle.weakMat.emissiveIntensity = e.chargeState === 1 ? 4.2 : 1.4;
      } else if (e.kind === 'hound') {
        e.phaseCycle += dt * slowFactor;
        const lungeBoost = Math.sin(e.age * 4.5 + e.bobSeed) > 0.55 ? 1.65 : 0.92;
        const steer=roleApproach(e.kind,e.id,dx,dz,horizDist,this.playerVel.x,this.playerVel.z);
        const flankX=steer.x*lungeBoost,flankZ=steer.z*lungeBoost;
        e.pos.x += flankX * e.speed * slowFactor * dt;
        e.pos.z += flankZ * e.speed * slowFactor * dt;
        e.pos.y = Math.max(0, Math.sin(e.age * 10 + e.bobSeed) * 0.45);
      } else if (e.kind === 'ripper') {
        const previous=e.phaseCycle;
        let t=(previous+dt*slowFactor)%4.6;
        // Don't waste windups well out of combat range.
        if(previous<2.2&&t>=2.2&&horizDist>16)t=2.1;
        e.phaseCycle=t;
        if(t>=2.2&&t<3.0){
          e.chargeState=1;
          if(previousCharge!==1||t<2.48)e.chargeDir.set(dx,0,dz);
          if(previousCharge!==1){
            const ox=e.pos.x-this.playerPos.x,oz=e.pos.z-this.playerPos.z;
            this.audio.playIncoming(ox*Math.cos(this.yaw)-oz*Math.sin(this.yaw),Math.hypot(ox,oz),'charge');
          }
        }else if(t>=3.0&&t<3.7){
          if(previousCharge!==2){
            this.spawnSparks(_vecB.copy(e.pos).add(new THREE.Vector3(0,.82,0)),0xc3b39a,12,.9,e.chargeDir);
            this.spawnFireWisps(e.pos,0x9d553b,5,.65);
          }
          e.chargeState=2;e.pos.addScaledVector(e.chargeDir,e.speed*3.05*slowFactor*dt);
        }else{
          e.chargeState=0;
          const steer=roleApproach(e.kind,e.id,dx,dz,horizDist,this.playerVel.x,this.playerVel.z);
          e.pos.x+=steer.x*e.speed*.85*slowFactor*dt;e.pos.z+=steer.z*e.speed*.85*slowFactor*dt;
        }
        if(e.bundle.telegraphRing){
          e.bundle.telegraphRing.visible=e.chargeState===1;
          e.bundle.telegraphRing.rotation.y=Math.atan2(e.chargeDir.x,e.chargeDir.z);
          (e.bundle.telegraphRing.material as THREE.MeshBasicMaterial).opacity=.38+.48*Math.max(0,Math.min(1,(t-2.2)/.8));
        }
        if(e.bundle.parts.lane){e.bundle.parts.lane.visible=e.chargeState===1;e.bundle.parts.lane.scale.z=e.speed*3.05*.7;}
      } else if (e.kind === 'mimic') {
        if (!e.mimicRevealed) {
          e.bundle.group.scale.y = 0.72;
          if (horizDist < 7.8) {
            e.mimicRevealed = true;
            e.bundle.group.scale.y = 1.0;
            this.spawnShockwave(e.pos, 0xd47a28, 4.2, 0.38);
            this.spawnBloodMist(e.pos,undefined,0x852628,4,.72);
            this.spawnFireWisps(e.pos,0xd77b3f,4,.66);
            this.spawnSparks(e.pos, 0xcc1b24, 12);
          }
        } else {
          e.bundle.group.scale.y = 1.0;
          e.pos.x += dx * e.speed * 1.15 * slowFactor * dt;
          e.pos.z += dz * e.speed * 1.15 * slowFactor * dt;
        }
      } else if (e.kind === 'wraith') {
        const previousPhase=e.phaseCycle;
        e.phaseCycle=(e.phaseCycle+dt*slowFactor)%3.6;
        if(previousPhase<=2.65&&e.phaseCycle>2.65){
          this.spawnFireWisps(e.pos,0x52cdbf,5,.62);
          this.spawnSmokeBurst(e.pos,0x183a40,3,.58);
          this.spawnShockwave(e.pos,0x2e8f7b,1.8,.22);
        }
        const steer=roleApproach(e.kind,e.id,dx,dz,horizDist,this.playerVel.x,this.playerVel.z);
        const rush=e.phaseCycle>2.65&&horizDist>5?1.32:1;
        e.pos.x+=steer.x*e.speed*rush*slowFactor*dt;e.pos.z+=steer.z*e.speed*rush*slowFactor*dt;
        const gy=groundHeightAt(e.pos.x,e.pos.z,this.arenaRadius,this.settings.arenaStyle);
        e.pos.y=gy+1.8+Math.sin(e.age*3.4+e.bobSeed)*.35;
      } else if (e.kind === 'brute') {
        const previous = e.phaseCycle;
        let t = (previous + dt * slowFactor) % 5.65;
        if (previous < 2.75 && t >= 2.75) {
          if (horizDist > 6.4) t = 2.5;
          else e.enraged = e.hp <= e.maxHp * 0.5;
        }
        e.phaseCycle = t;
        const second = e.enraged && t >= 3.85;
        const start = second ? 3.85 : 2.75;
        const impact = start + 0.85;
        const windup = t >= start && t < impact;
        e.chargeState = windup ? 1 : 0;
        const lift = windup ? (t - start) / 0.85 : 0;
        if (e.bundle.parts.bell) e.bundle.parts.bell.rotation.x = -2.72 * lift;
        if (e.bundle.weakMat) e.bundle.weakMat.emissiveIntensity = 1.2 + 3.2 * lift;
        if (e.bundle.telegraphRing) {
          e.bundle.telegraphRing.visible = windup;
          (e.bundle.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0.3 + lift * 0.6;
        }
        if (previous < impact && t >= impact) {
          this.spawnShockwave(e.pos, 0xcc1b24, 5.2, 0.32);
          this.spawnSmokeBurst(e.pos,0x4b3432,5,.92);
          this.spawnSparks(_vecB.copy(e.pos).add(new THREE.Vector3(0,.24,0)),0xff7936,12,1.05);
          this.shake = Math.max(this.shake, Math.max(0, 0.28 - horizDist * 0.02));
          if (horizDist < 5.2 && this.grounded) {
            this.damagePlayer(info.damage * diffMod.enemyDamage, COPY[this.settings.lang].enemies.brute.name);
          }
        }
        if (e.phaseCycle < 2.75) {
          e.pos.x += dx * e.speed * slowFactor * dt;
          e.pos.z += dz * e.speed * slowFactor * dt;
        }
        e.pos.y = groundHeightAt(e.pos.x, e.pos.z, this.arenaRadius, this.settings.arenaStyle);
      } else if (e.kind === 'arachnid') {
        e.orbitAngle += dt * 2.1 * slowFactor;
        const zig = Math.sin(e.orbitAngle) * 0.45;
        e.pos.x += (dx + -dz * zig) * e.speed * slowFactor * dt;
        e.pos.z += (dz + dx * zig) * e.speed * slowFactor * dt;
        e.pos.y = groundHeightAt(e.pos.x, e.pos.z, this.arenaRadius, this.settings.arenaStyle);
        if (e.actionTimer <= 0) {
          e.actionTimer = HOSTILE_SHOT.arachnid.interval;
          this.fireHostileVolley(e,'arachnid',e.pos.clone().add(new THREE.Vector3(0,.6,0)),0x4ba870);
        }
      } else if (e.kind === 'paladin') {
        e.phaseCycle = (e.phaseCycle + dt * slowFactor) % 5.5;
        e.shielded = e.phaseCycle < 3.2;
        e.pos.x += dx * e.speed * (e.shielded ? 0.72 : 1.25) * slowFactor * dt;
        e.pos.z += dz * e.speed * (e.shielded ? 0.72 : 1.25) * slowFactor * dt;
        e.pos.y = groundHeightAt(e.pos.x, e.pos.z, this.arenaRadius, this.settings.arenaStyle);
        if (e.bundle.parts.shield) {
          e.bundle.parts.shield.position.z = e.shielded ? 0.65 : 0.35;
        }
      } else if (e.kind === 'flagellant') {
        // Frenzied zealot: sprints in zig-zag swinging burning censer flail
        e.orbitAngle += dt * 4.2 * slowFactor;
        const burst = 1.0 + Math.max(0, Math.sin(e.age * 2.1)) * 0.55;
        e.pos.x += (dx - dz * Math.sin(e.orbitAngle) * 0.3) * e.speed * burst * slowFactor * dt;
        e.pos.z += (dz + dx * Math.sin(e.orbitAngle) * 0.3) * e.speed * burst * slowFactor * dt;
        e.pos.y = groundHeightAt(e.pos.x, e.pos.z, this.arenaRadius, this.settings.arenaStyle);
        if (e.bundle.parts.crown) {
          e.bundle.parts.crown.rotation.z += dt * 1.4 * slowFactor;
        }
        if (this.sparks.length < 48 && Math.random() < dt * 4.0) {
          this.spawnSparks(e.pos, 0xff6e24, 1);
        }
      } else if (e.kind === 'gargoyle') {
        // Swooping winged stone horror firing molten ember bolts
        e.orbitAngle += dt * 1.25 * slowFactor;
        const targetR = Math.min(this.arenaRadius * 0.65, 16);
        const goalX = this.playerPos.x + Math.cos(e.orbitAngle) * targetR;
        const goalZ = this.playerPos.z + Math.sin(e.orbitAngle) * targetR;
        const gdx = goalX - e.pos.x;
        const gdz = goalZ - e.pos.z;
        const gd = Math.hypot(gdx, gdz) || 1;
        e.pos.x += (gdx / gd) * e.speed * slowFactor * dt;
        e.pos.z += (gdz / gd) * e.speed * slowFactor * dt;
        e.pos.y = THREE.MathUtils.lerp(
          e.pos.y,
          this.playerPos.y + 3.2 + Math.sin(e.age * 2.8 + e.bobSeed) * 1.25,
          dt * 2.4
        );
        if (e.actionTimer > 0 && e.actionTimer <= 0.6) {
          const charge = 1 - e.actionTimer / 0.6;
          if (e.bundle.weakMat) e.bundle.weakMat.emissiveIntensity = 1.4 + charge * 3.4;
          if (Math.random() < dt * 11) {
            _vecB.set(e.pos.x, e.pos.y + 1.2, e.pos.z);
            this.spawnFireWisps(_vecB, 0xff7a24, 1, 0.42 + charge * 0.28);
          }
        }
        if (e.actionTimer <= 0) {
          e.actionTimer = HOSTILE_SHOT.gargoyle.interval;
          if (e.bundle.weakMat) e.bundle.weakMat.emissiveIntensity = 1.4;
          this.fireHostileVolley(e,'gargoyle',e.pos.clone().add(new THREE.Vector3(0,1.2,0)),0xff7a24);
        }
      } else {
        // Siege assault bodies seize the seal if the defender abandons it.
        const sx=this.sealCenter.x-e.pos.x,sz=this.sealCenter.z-e.pos.z,sd=Math.hypot(sx,sz)||1;
        const occupy=contest&&(e.kind==='cultist'||e.kind==='rlyeh')&&e.id%2===0;
        const step=occupy&&sd<1.6?0:e.speed*slowFactor*dt;
        e.pos.x+=(occupy?sx/sd:dx)*step;e.pos.z+=(occupy?sz/sd:dz)*step;
        if (info.flying) {
          e.pos.y = THREE.MathUtils.lerp(e.pos.y, this.playerPos.y + 1.35 + Math.sin(e.age * 3.2 + e.bobSeed) * 0.35, dt * 2.2);
        } else {
          e.pos.y = groundHeightAt(e.pos.x, e.pos.z, this.arenaRadius, this.settings.arenaStyle);
        }
      }

      // Smooth enemy separation from player camera near-plane so no whiteout clips occur
      _vecA.subVectors(this.playerPos, e.pos);
      const nextDist = Math.hypot(_vecA.x, _vecA.z) || 0.001;
      const minCamDist = e.radius + 1.15;
      if (!info.isBoss && nextDist < minCamDist) {
        const pushBack = minCamDist - nextDist;
        e.pos.x -= (_vecA.x / nextDist) * pushBack;
        e.pos.z -= (_vecA.z / nextDist) * pushBack;
      }

      const rSq = e.pos.x * e.pos.x + e.pos.z * e.pos.z;
      const limit = this.arenaRadius - e.radius;
      if (rSq > limit * limit) {
        const inv = limit / Math.sqrt(rSq);
        e.pos.x *= inv;
        e.pos.z *= inv;
      }

      // Push enemies cleanly around ruins, corridor walls, sarcophagi & statues + tangent obstacle steering
      const cols = this.arena.colliders;
      const mobRadius = e.radius * 0.72;
      for (let ci = 0; ci < cols.length; ci++) {
        const col = cols[ci];
        if (info.flying && (col.height < 4.0 || e.pos.y > col.height - 0.2)) continue;
        if (resolveCircleVsArenaCollider(e.pos.x, e.pos.z, e.pos.y, info.height, mobRadius, col)) {
          e.pos.x += _colHit.pushX;
          e.pos.z += _colHit.pushZ;
          if (!info.flying && e.staggerTimer <= 0) {
            let tx = -_colHit.nz;
            let tz = _colHit.nx;
            if (tx * dx + tz * dz < 0) {
              tx = -tx;
              tz = -tz;
            }
            const slideSpd = e.speed * 0.65 * slowFactor * dt;
            e.pos.x += tx * slideSpd;
            e.pos.z += tz * slideSpd;
          }
        }
      }

      const foeGroundY = groundHeightAt(e.pos.x, e.pos.z, this.arenaRadius, this.settings.arenaStyle);
      if (!info.flying && e.kind !== 'hound') {
        e.pos.y = foeGroundY;
      }
      e.bundle.group.position.copy(e.pos);
      if ((e.kind === 'centipede' || e.kind === 'veilboss' || e.kind==='ripper' || melee) && (e.chargeState||meleeImpact)) {
        e.bundle.group.rotation.set(0, Math.atan2(e.chargeDir.x, e.chargeDir.z), 0);
      } else e.bundle.group.lookAt(this.playerPos.x, e.pos.y, this.playerPos.z);
      if (e.staggerTimer > 0) {
        const stagAmt = Math.min(0.42, e.staggerTimer * 1.15);
        e.bundle.group.rotateX(-stagAmt);
        e.bundle.group.rotateZ(Math.sin(e.staggerTimer * 36) * stagAmt * 0.35);
      }
      e.bundle.shadow.position.set(e.pos.x, foeGroundY + 0.04, e.pos.z);

      if (e.bundle.parts.crown) e.bundle.parts.crown.rotation.y += dt * (e.enraged ? 2.8 : 1.1);
      if (e.bundle.parts.ring) {
        if (e.kind === 'oracleboss') e.bundle.parts.ring.rotation.z = e.age * 0.62;
        else e.bundle.parts.ring.rotation.z += dt * 1.5;
      }
      if(e.kind==='veilboss'||e.kind==='oracleboss'){
        poseBoss(e.bundle.parts,e.kind,{age:e.age,phaseCycle:e.phaseCycle,actionTimer:e.actionTimer,shielded:e.shielded,enraged:e.enraged,staggerTimer:e.staggerTimer,delta:dt});
      }
      const visualFrame={
        age:e.age,bobSeed:e.bobSeed,moveFactor:e.speed/Math.max(.1,info.speed),
        hitFlash:e.hitFlash,staggerTimer:e.staggerTimer,staggerDirX:e.staggerDirX,staggerDirZ:e.staggerDirZ,
        chargeState:e.chargeState,phaseCycle:e.phaseCycle,enraged:e.enraged,
        // Existing lookAt/stagger already handles root motion and authoritative hit points.
        preserveRoot:true
      };
      const arachnidRig=this.arachnidRigs.get(e.bundle.group);
      if(arachnidRig)animateArachnidVisuals(arachnidRig,visualFrame,e.actionTimer);
      else animateEnemyVisuals(e.bundle,e.kind,visualFrame);
      if(e.kind==='rlyeh')animateRlyehAsset(e.bundle.group,visualFrame);

      const dy = Math.abs(e.pos.y - (this.playerPos.y + 1.0));
      const tx=this.playerPos.x-e.pos.x,tz=this.playerPos.z-e.pos.z,hitDist=Math.hypot(tx,tz);
      if(melee){
        if(meleeImpact&&e.staggerTimer<=0){
          this.spawnEnemyMeleeImpactFx(e.kind,e.pos,e.chargeDir,melee.color);
          if(dy<1.85&&inMeleeArc(melee,e.radius,tx,tz,e.chargeDir.x,e.chargeDir.z)
              &&!this.blockedByCover(e.pos,this.playerPos,1)){
            this.damagePlayer(info.damage*diffMod.enemyDamage,COPY[this.settings.lang].enemies[e.kind].name);
          }
        }
      }else{
        const directional=e.kind==='centipede'||e.kind==='veilboss'||e.kind==='ripper';
        if(directional&&e.chargeState===2&&previousCharge!==2)e.chargeHit=false;
        const canStrike=e.staggerTimer<=0&&e.chargeState!==1&&e.kind!=='brute'
          &&(!directional||e.chargeState===2&&!e.chargeHit);
        if(canStrike&&hitDist<e.radius+1.3&&dy<(info.isBoss?3.8:1.75)
            &&!this.blockedByCover(e.pos,this.playerPos,1)){
          if(directional)e.chargeHit=true;
          this.damagePlayer(info.damage*diffMod.enemyDamage,COPY[this.settings.lang].enemies[e.kind].name);
        }
      }
    }

    // Enemy-to-enemy horizontal separation + final sync so mobs never merge into overlapping puppets
    const foeCount = this.enemies.length;
    for (let i = 0; i < foeCount; i++) {
      const a = this.enemies[i];
      const aInfo = ENEMY_INFO[a.kind];
      const [ay0, ay1] = getEnemyVerticalBounds(a.kind, a.pos.y, aInfo.height);
      for (let j = i + 1; j < foeCount; j++) {
        const b = this.enemies[j];
        const bInfo = ENEMY_INFO[b.kind];
        const [by0, by1] = getEnemyVerticalBounds(b.kind, b.pos.y, bInfo.height);
        if (ay1 < by0 || by1 < ay0) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const minD = (a.radius + b.radius) * 0.92;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const nx = d > 0.001 ? dx / d : Math.cos(i * 1.7 + j);
          const nz = d > 0.001 ? dz / d : Math.sin(i * 1.7 + j);
          const overlap = minD - d;
          const aMass = aInfo.isBoss ? 10 : a.radius;
          const bMass = bInfo.isBoss ? 10 : b.radius;
          const invSum = 1 / (aMass + bMass);
          const pushA = overlap * (bMass * invSum);
          const pushB = overlap * (aMass * invSum);
          a.pos.x -= nx * pushA;
          a.pos.z -= nz * pushA;
          b.pos.x += nx * pushB;
          b.pos.z += nz * pushB;
        }
      }
      const rSq = a.pos.x * a.pos.x + a.pos.z * a.pos.z;
      const limit = this.arenaRadius - a.radius;
      if (rSq > limit * limit) {
        const inv = limit / Math.sqrt(rSq);
        a.pos.x *= inv;
        a.pos.z *= inv;
      }
      const gy = groundHeightAt(a.pos.x, a.pos.z, this.arenaRadius, this.settings.arenaStyle);
      a.bundle.group.position.copy(a.pos);
      if (a.spine && a.bundle.parts.spine) {
        followHead(a.spine, a.pos, this.arenaRadius, this.settings.arenaStyle);
        a.bundle.parts.spine(a.spine, a.age);
      }
      a.bundle.shadow.position.set(a.pos.x, gy + 0.04, a.pos.z);
      if (a.bundle.telegraphRing) {
        a.bundle.telegraphRing.position.set(a.pos.x, gy + 0.06, a.pos.z);
      }
    }

    this.updateEnemyDetail(dt);
    if (!bossActiveLight) this.bossLight.intensity = 0;
  }

  private damagePlayer(amount: number, sourceLabel?: string): void {
    if (this.invulnTimer > 0 || this.phase !== 'playing' || this.journey.finished) return;
    if (this.veilActive) {
      this.veilActive = false;
      this.invulnTimer = 1.1;
      this.shake = 0.28;
      this.spawnShockwave(this.playerPos, 0x3ef0ff, 5.2, 0.4);
      this.audio.playRelic();
      return;
    }
    if (this.ward > 0) {
      this.activateTalent('penitent');
      this.ward--;
      this.invulnTimer = 1.0;
      this.shake = 0.25;
      this.spawnShockwave(this.playerPos, 0xe8b86d, 4.6, 0.38);
      if (this.tryTriggerSynergy('emberBastion')) {
        this.spawnShockwave(this.playerPos, 0xffbe40, 8.2, 0.46);
        for (let k = this.enemies.length - 1; k >= 0; k--) {
          const foe = this.enemies[k];
          if (foe.pos.distanceTo(this.playerPos) <= 8.2 + foe.radius) {
            this.damageEnemy(k, 6.0 * this.bonusDmgMult, true, false, false, foe.pos);
          }
        }
      }
      this.audio.playRelic();
      return;
    }
    if (this.trainingMode) {
      this.invulnTimer = 0.45;
      this.damageFlash = 0.35;
      this.hp = Math.max(1, this.hp);
      return;
    }
    const pactDmg = this.runConfig.pact === 'blood' ? 1.25 : 1.0;
    const madnessDmg = 1 + (this.runConfig.madnessRank ?? 0) * 0.05;
    if (sourceLabel) this.lastHitSource = sourceLabel;
    const finalDmg = amount * pactDmg * madnessDmg;
    this.sanity = Math.max(0, this.sanity - 4);
    this.styleScore = Math.max(0, this.styleScore - 180);
    this.invulnTimer = 0.72;
    this.damageFlash = 1.0;
    this.shake = 0.44;
    this.audio.playDamage();

    if (this.deathsDoor) {
      this.hp = 1;
      this.deathsDoorHits++;
      const resistPct = this.getDeathblowResistPct(this.deathsDoorHits - 1);
      if (this.rng.next() * 100 < resistPct) {
        this.hitStopTimer = 0.06;
        this.invulnTimer = 1.15;
        this.bellPulse = 1;
        this.spawnShockwave(this.playerPos, 0xe03a3e, 5.8, 0.42);
        this.audio.playBell(0.32, 110);
        this.showBanner(
          this.settings.lang === 'pl' ? 'ODPARTO CIOS ŚMIERCI!' : 'DEATHBLOW RESISTED!',
          `${this.settings.lang === 'pl' ? 'Odporność' : 'Resist'}: ${resistPct}%`,
          'crimson',
          2.0
        );
        this.emitHud();
        return;
      }
      this.hp = 0;
      this.deathsDoor = false;
      this.endRun('hp');
      return;
    }

    if (this.hp - finalDmg <= 0) {
      this.hp = 1;
      this.deathsDoor = true;
      this.deathsDoorHits = 0;
      this.deathsDoorEntries++;
      const q = DEATHS_DOOR_QUOTES[Math.floor(Math.random() * DEATHS_DOOR_QUOTES.length)];
      this.deathsDoorCinematic = {
        quote: q.main[this.settings.lang],
        subQuote: q.sub[this.settings.lang],
        resistChance: this.getDeathblowResistPct(0),
        timesEntered: this.deathsDoorEntries,
        remaining: 4.8,
        duration: 4.8,
      };
      this.phase = 'deathsdoor';
      this.fireBuffer.reset();
    this.keys.clear();
      this.mouseDown = false;
      this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
      this.exitPointerLock();
      this.audio.playBell(0.42, 82.4);
      this.bellPulse = 1;
      this.emitHud();
      return;
    }

    this.hp = Math.max(0, this.hp - finalDmg);
  }

  private getDeathblowResistPct(priorHits = this.deathsDoorHits): number {
    const virtueBonus = this.mindState === 'virtue' ? 12 : 0;
    const raw =
      67 -
      priorHits * 12 +
      virtueBonus +
      Math.round(this.deathblowResistBonus * 100);
    return Math.max(15, Math.min(92, raw));
  }

  private exitDeathsDoor(): void {
    if (!this.deathsDoor) return;
    this.deathsDoor = false;
    this.deathsDoorHits = 0;
    this.showBanner(
      this.settings.lang === 'pl' ? 'WROTA ŚMIERCI ZAMKNIĘTE' : "DEATH'S DOOR SEALED",
      this.settings.lang === 'pl' ? 'Odzyskałeś oddech w ciemności' : 'You clawed back from the brink',
      'gold',
      2.2
    );
    this.audio.playRelic();
  }

  skipDeathsDoorCinematic(): void {
    if (this.phase !== 'deathsdoor') return;
    this.deathsDoorCinematic = null;
    this.resetClock();
    this.phase = 'playing';
    this.invulnTimer = Math.max(this.invulnTimer, 1.8);
    this.lastTime = performance.now();
    this.requestPointerLock();
    this.emitHud();
  }

  private applyExpeditionEffect(effect: ExpeditionEffect): void {
    if (effect.maxHp) {
      this.maxHp += effect.maxHp;
      this.hp += effect.maxHp;
    }
    if (effect.hp) {
      this.hp = Math.max(1, Math.min(this.maxHp, this.hp + effect.hp));
    }
    if (effect.hpPct) {
      const delta = Math.round(this.maxHp * effect.hpPct);
      this.hp = Math.max(1, Math.min(this.maxHp, this.hp + delta));
    }
    if (effect.clearDeathsDoor || (this.deathsDoor && this.hp >= Math.max(12, Math.round(this.maxHp * 0.15)))) {
      this.exitDeathsDoor();
    }
    if (effect.sanity) {
      this.sanity = Math.max(1, Math.min(100, this.sanity + effect.sanity));
    }
    if (effect.clearAffliction && this.mindState === 'affliction') {
      this.mindState = 'neutral';
    }
    if (effect.grantVirtue) {
      this.mindState = 'virtue';
      this.sanity = Math.max(this.sanity, 78);
    }
    if (effect.obols) {
      this.obols = Math.max(0, this.obols + effect.obols);
      if (effect.obols > 0) this.obolsEarned += effect.obols;
    }
    if (effect.ward) {
      this.ward = Math.min(5, this.ward + effect.ward);
    }
    if (effect.altarToken) {
      this.altarTokens = Math.min(6, this.altarTokens + effect.altarToken);
    }
    if (effect.dmgMult) {
      this.bonusDmgMult *= effect.dmgMult;
    }
    if (effect.critBonus) {
      this.campCritBonus += effect.critBonus;
    }
    if (effect.reloadMult) {
      this.campReloadMult *= effect.reloadMult;
    }
    if (effect.sanityResist) {
      this.campSanityResist = Math.min(0.6, this.campSanityResist + effect.sanityResist);
    }
    if (effect.deathsDoorResistBonus) {
      this.deathblowResistBonus = Math.min(0.25, this.deathblowResistBonus + effect.deathsDoorResistBonus);
    }
    if (effect.addSupply) {
      for (const [k, v] of Object.entries(effect.addSupply)) {
        if (v) {
          const sk = k as SupplyKind;
          this.supplies[sk] = Math.min(9, (this.supplies[sk] ?? 0) + v);
        }
      }
    }
    if (effect.grantAmulet && this.amulets.length < 10) {
      const choices = pickAmuletChoices(this.amulets, 3, this.random);
      if (choices.length > 0) {
        const chosen = choices[0];
        this.amulets.push(chosen);
      }
    }
    if (effect.nightWatch && this.campState) {
      this.campState.nightWatchActive = true;
    }
    if (effect.ambushRiskDelta && this.campState) {
      this.campState.ambushRisk = Math.max(0, Math.min(90, this.campState.ambushRisk + effect.ambushRiskDelta));
    }
    if (effect.triggerAmbush) {
      this.campAmbushPending = true;
    }
  }

  openCurioCorridor(): void {
    this.curioState = {
      curios: rollCurios(3, this.random),
      currentIndex: 0,
      resolved: [],
      lastResult: null,
      supplies: { ...this.supplies },
      completed: false,
    };
    this.phase = 'curio';
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.exitPointerLock();
    this.audio.playBell(0.24, 146.8);
    this.emitHud();
  }

  interactCurio(supply?: SupplyKind): void {
    if (this.phase !== 'curio' || !this.curioState || this.curioState.lastResult || this.curioState.completed) {
      return;
    }
    const id = this.curioState.curios[this.curioState.currentIndex];
    if (!id) return;
    const def = getCurioDef(id);
    const lang = this.settings.lang;
    let outcome;
    let usedSupply: CurioLogEntry['usedSupply'] = 'bare';

    if (supply) {
      if ((this.supplies[supply] ?? 0) <= 0) return;
      this.supplies[supply]--;
      usedSupply = supply;
      if (supply === def.idealSupply) {
        outcome = pickWeighted(def.cleansedOutcomes, this.random);
        this.audio.playRelic();
      } else {
        outcome = def.wrongSupplyOutcome;
        this.audio.playDamage();
      }
    } else {
      outcome = pickWeighted(def.bareOutcomes, this.random);
      if (outcome.tone === 'curse') this.audio.playDamage();
      else this.audio.playRelic();
    }

    this.applyExpeditionEffect(outcome.effect);
    const entry: CurioLogEntry = {
      curioId: id,
      usedSupply,
      title: outcome.title[lang],
      narrative: outcome.narrative[lang],
      summary: formatEffectSummary(outcome.effect, lang),
      tone: outcome.tone,
    };
    this.curioState.lastResult = entry;
    this.curioState.resolved.push(entry);
    this.curioState.supplies = { ...this.supplies };
    this.emitHud();
  }

  leaveCurio(): void {
    if (this.phase !== 'curio' || !this.curioState || this.curioState.completed) return;
    const id = this.curioState.curios[this.curioState.currentIndex];
    if (!id) return;
    const lang = this.settings.lang;
    const entry: CurioLogEntry = {
      curioId: id,
      usedSupply: 'skip',
      title: lang === 'pl' ? 'Ominięto bez dotykania' : 'Passed Unscathed',
      narrative:
        lang === 'pl'
          ? 'Mroczna osobliwość zostaje za tobą w ciszy pochodni.'
          : 'The dark relic recedes undisturbed behind your torchlight.',
      summary: lang === 'pl' ? 'Bez zmian' : 'No change',
      tone: 'mixed',
    };
    this.curioState.resolved.push(entry);
    this.curioState.currentIndex++;
    this.curioState.lastResult = null;
    if (this.curioState.currentIndex >= this.curioState.curios.length) {
      this.curioState.completed = true;
    }
    this.emitHud();
  }

  nextCurio(): void {
    if (this.phase !== 'curio' || !this.curioState) return;
    this.curioState.lastResult = null;
    this.curioState.currentIndex++;
    if (this.curioState.currentIndex >= this.curioState.curios.length) {
      this.curioState.completed = true;
    }
    this.emitHud();
  }

  skipCurioCorridor(): void {
    if (this.phase !== 'curio') return;
    this.curioState = null;
    this.resetClock();
    this.phase = 'playing';
    this.invulnTimer = Math.max(this.invulnTimer, 1.4);
    this.lastTime = performance.now();
    this.requestPointerLock();
    this.emitHud();
  }

  openCampfire(): void {
    this.campState = {
      respitePoints: 12,
      maxRespitePoints: 12,
      availableRituals: rollCampRituals(6, this.random),
      usedRituals: [],
      nightWatchActive: false,
      ambushRisk: 35,
      log: [],
      endingResult: null,
    };
    this.phase = 'camp';
    this.fireBuffer.reset();
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.exitPointerLock();
    this.audio.playBell(0.24, 196);
    this.saveMidRun();
    this.emitHud();
  }

  useCampRitual(id: CampRitualId): void {
    if (this.phase !== 'camp' || !this.campState || this.campState.endingResult) return;
    if (!this.campState.availableRituals.includes(id) || this.campState.usedRituals.includes(id)) return;
    const def = getCampRitualDef(id);
    if (this.campState.respitePoints < def.cost) return;
    if (def.obolCost !== undefined && this.obols < def.obolCost) return;
    if (def.hpCost !== undefined && this.hp <= def.hpCost + 1) return;
    if (def.sanityCost !== undefined && this.sanity < def.sanityCost) return;

    this.campState.respitePoints -= def.cost;
    this.campState.usedRituals.push(id);
    if (def.obolCost) this.obols = Math.max(0, this.obols - def.obolCost);
    if (def.hpCost) this.hp = Math.max(1, this.hp - def.hpCost);
    if (def.sanityCost) this.sanity = Math.max(1, this.sanity - def.sanityCost);

    const outcome = pickWeighted(def.outcomes, this.random);
    this.applyExpeditionEffect(outcome.effect);
    const lang = this.settings.lang;
    const logEntry: CampLogEntry = {
      ritualId: id,
      title: outcome.title[lang],
      narrative: outcome.narrative[lang],
      summary: formatEffectSummary(outcome.effect, lang),
      tone: outcome.tone,
    };
    this.campState.log.push(logEntry);
    this.audio.playRelic();
    this.saveMidRun();
    this.emitHud();
  }

  finishCampfire(rest: CampRest = 'embers'): void {
    if (this.phase !== 'camp' || !this.campState || this.campState.endingResult) return;
    const option = REST_OPTIONS[rest];
    if (!option || this.campState.respitePoints < option.cost) return;
    this.campState.respitePoints -= option.cost;
    // Roll using pre-sleep sanity so the displayed risk matches the actual roll.
    const res = rollCampEnding(
      this.campState.nightWatchActive,
      this.campState.ambushRisk + option.risk,
      this.sanity,
      this.settings.lang,
      this.random
    );
    const lang = this.settings.lang;
    const before = {hp: this.hp, sanity: this.sanity, ward: this.ward, obols: this.obols};
    this.applyExpeditionEffect(option.effect);
    this.applyExpeditionEffect(res.effect);
    for (const mode of FOCUS_ORDER) this.ammoMap[mode] = FOCUS_META[mode].magSize;
    this.reloadingTimer = 0;
    this.mode2Cooldown = 0;
    const delta = formatEffectSummary({
      hp: this.hp - before.hp, sanity: this.sanity - before.sanity,
      ward: this.ward - before.ward, obols: this.obols - before.obols,
      addSupply: res.effect.addSupply,
    }, lang);
    res.ending.detail = [option.name[lang], delta, lang === 'pl' ? 'Broń gotowa' : 'Weapons ready'].filter(Boolean).join(' · ');
    this.campState.endingResult = res.ending;
    if (res.ending.kind === 'ambush') {
      this.audio.playEventBell();
    } else {
      this.audio.playBell(0.28, 220);
    }
    this.saveMidRun();
    this.emitHud();
  }

  skipCampfire(): void {
    if (this.phase !== 'camp') return;
    if (this.campState?.usedRituals.length && !this.campState.endingResult) {
      this.finishCampfire();
      return;
    }
    const shouldAmbush = this.campAmbushPending;
    this.campAmbushPending = false;
    this.campState = null;
    this.resetClock();
    this.phase = 'playing';
    this.invulnTimer = Math.max(this.invulnTimer, 1.4);
    this.lastTime = performance.now();
    if (shouldAmbush) {
      this.showBanner(
        this.settings.lang === 'pl' ? 'ZASADZKA W CIEMNOŚCI!' : 'NIGHT AMBUSH!',
        this.settings.lang === 'pl' ? 'Wrogowie wyszli zza ognia!' : 'Raiders strike from the ashes!',
        'crimson',
        2.8
      );
      this.spawnEnemy('hound');
      this.spawnEnemy('cultist');
      this.spawnEnemy('flagellant');
    }
    this.requestPointerLock();
    this.saveMidRun();
    this.emitHud();
  }

  private isProtectedByProphet(enemy: EnemyEntity): boolean {
    if (enemy.kind === 'prophet') return false;
    for (const other of this.enemies) {
      if (other.kind === 'prophet' && other.pos.distanceToSquared(enemy.pos) < 5.0 * 5.0) return true;
    }
    return false;
  }

  // Compare trajectories at the same instant, before either projectile is integrated.
  private counterBolts(dt: number): void {
    const slow = this.chronoRemaining > 0 ? .5 : 1;
    for (let i = this.projectiles.length - 1; i >= 0; --i) {
      const q = this.projectiles[i];
      if (q.fromPlayer || q.life + dt >= q.maxLife) continue;
      for (const p of this.projectiles) {
        if (!p.fromPlayer || p.guided || p.life + dt >= p.maxLife) continue;
        const x = p.pos.x-q.pos.x, y = p.pos.y-q.pos.y, z = p.pos.z-q.pos.z;
        const r = p.radius + q.radius + .06;
        const dx = (p.vel.x-slow*q.vel.x)*dt;
        if (Math.abs(x) > r + Math.abs(dx)) continue;
        const dy = (p.vel.y-slow*q.vel.y)*dt, dz = (p.vel.z-slow*q.vel.z)*dt;
        if (segmentVsPointDistSq(x,y,z,x+dx,y+dy,z+dz,0,0,0) > r*r) continue;
        if (this.arena.colliders.some(c => segmentVsArenaCollider(p.pos.x,p.pos.y,p.pos.z,
            q.pos.x,q.pos.y,q.pos.z,Math.min(p.radius,q.radius),c))) continue;
        const speed = Math.max(20,p.vel.length());
        p.vel.copy(q.vel).normalize().multiplyScalar(-speed);
        p.guided = true;
        p.damage += q.damage * .5;
        p.color = 0x77ffee;
        p.halo.material.color.setHex(p.color);
        this.spawnSparks(q.pos,p.color,9,.65);
        this.audio.playRicochet(true);
        this.counterFlash = .68;
        this.addStyle(28,'counter');
        this.removeProjectile(i);
        break;
      }
    }
  }

private spawnEnemyMeleeImpactFx(kind:EnemyKind,origin:THREE.Vector3,direction:THREE.Vector3,color:number):void {
    // Per-species melee contact language: each attack reads differently without
    // touching its locked heading, impact frame, damage check or collision arc.
    const forward=direction.lengthSq()>1e-6?direction.clone().normalize():new THREE.Vector3(0,0,1);
    const point=origin.clone().addScaledVector(forward,.78).add(new THREE.Vector3(0,.72,0));
    if(kind==='cultist'){
      this.spawnBloodMist(point,forward,0x842b27,4,.78);
      this.spawnSparks(point,0xffa45d,8,.72,forward);
      this.spawnShockwave(origin,color,2.4,.22);
    }else if(kind==='rlyeh'){
      this.spawnBloodMist(point,forward,0x4b8e82,2,.58);
      this.spawnFireWisps(point,0x9362bd,5,.64);
      this.spawnShockwave(origin,0x8750ab,2.8,.26);
    }else if(kind==='hound'){
      this.spawnBloodMist(point,forward,0x962d2b,4,.84);
      this.spawnSmokeBurst(origin,0x66544a,2,.48);
      this.spawnShockwave(origin,color,2.6,.24);
    }else if(kind==='mimic'){
      this.spawnBloodMist(point,forward,0x8c1f22,3,.72);
      this.spawnSparks(point,0xc99656,8,.68,forward);
      this.spawnShockwave(origin,color,2.5,.23);
    }else if(kind==='wraith'){
      this.spawnFireWisps(point,0x61d4c8,6,.72);
      this.spawnSmokeBurst(origin,0x183a40,3,.62);
      this.spawnShockwave(origin,0x3aa99e,2.7,.25);
    }else if(kind==='paladin'){
      this.spawnSparks(point,0xe8c27a,12,.92,forward);
      this.spawnSmokeBurst(origin,0x61594c,2,.46);
      this.spawnShockwave(origin,0xd19c44,2.8,.25);
    }else if(kind==='flagellant'){
      this.spawnBloodMist(point,forward,0x8a2024,3,.72);
      this.spawnFireWisps(point,0xff7a28,6,.76);
      this.spawnSparks(point,0xffc15c,8,.82,forward);
      this.spawnShockwave(origin,color,3,.27);
    }else{
      this.spawnSparks(point,color,7,.72,forward);
      this.spawnShockwave(origin,color,2.5,.22);
    }
    this.pulseImpactLight(point,color,2.2,8,22);
  }

  private spawnHostileProjectileImpact(origin:THREE.Vector3,color:number):void {
    // Surface impact identity: venom leaves a wet ichor burst, eye-bolts a
    // cold membrane ripple, and cinders shed sparks and ash. Visual only.
    if(color===0x4ba870){
      this.spawnBloodMist(origin,undefined,0x568b3d,3,.72);
      this.spawnSparks(origin,0xa7df68,7,.66);
      this.spawnShockwave(origin,0x4ba870,1.35,.20);
      this.pulseImpactLight(origin,0x7fbf55,2.5,9,24);
    }else if(color===0xff7a24){
      this.spawnExplosionFX(origin,0xff7a24,1.55,.46,0x3e241d);
      this.spawnSparks(origin,0xffbf69,5,.62);
    }else{
      this.spawnBloodMist(origin,undefined,0x3b8f88,3,.66);
      this.spawnFireWisps(origin,0x8edbd0,3,.48);
      this.spawnShockwave(origin,0x2e8f7b,1.2,.18);
      this.pulseImpactLight(origin,0x55b9ad,2.6,10,26);
    }
  }

    private updateProjectiles(dt: number): void {
    if (this.projectiles.length > 1) this.counterBolts(dt);
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.removeProjectile(i);
        continue;
      }

      if (p.guided && this.enemies.length > 0) {
        let best: EnemyEntity | null = null;
        let bestDist = Infinity;
        for (const e of this.enemies) {
          if (p.hitIds.has(e.id)) continue;
          const d = p.pos.distanceToSquared(e.pos);
          if (d < bestDist) {
            bestDist = d;
            best = e;
          }
        }
        if (best) {
          const bInfo = ENEMY_INFO[best.kind];
          const [by0, by1] = getEnemyVerticalBounds(best.kind, best.pos.y, bInfo.height);
          _vecA.set(best.pos.x, (by0 + by1) * 0.5, best.pos.z).sub(p.pos).normalize();
          const speed = p.vel.length();
          p.vel.normalize().lerp(_vecA, Math.min(1, dt * 9.0)).normalize().multiplyScalar(speed);
        }
      }

      const projDt = !p.fromPlayer && this.chronoRemaining > 0 ? dt * 0.5 : dt;
      this.flight.record(p,p.pos,Math.max(0,p.life-dt));
      p.prevPos.copy(p.pos);
      p.pos.addScaledVector(p.vel, projDt);
      p.group.position.copy(p.pos);
      if((!p.fromPlayer||p.guided)&&p.vel.lengthSq()>0) p.group.lookAt(_vecC.copy(p.pos).add(p.vel));
      if(!p.fromPlayer){
        const frequency=p.color===0x4ba870?15.5:p.color===0xff7a24?21:12.5;
        const amplitude=p.color===0x4ba870?.055:p.color===0xff7a24?.075:.06;
        p.core.scale.setScalar(1+amplitude*Math.sin(p.life*frequency));
        p.core.rotation.z+=dt*(p.color===0xff7a24?2.4:p.color===0x4ba870?1.35:.85);
      }
      if (p.weaponKind === 'plaguebell') {
        const expand = 0.9 + Math.min(2.6, p.life * 2.1);
        p.core.scale.setScalar(expand);
      } else if (p.weaponKind === 'halberd') {
        p.core.rotation.z += dt * 4.5;
      } else if (p.spin) {
        p.core.rotation.x += dt * 9;
        p.core.rotation.y += dt * 11;
      }

      const tailTime = !p.fromPlayer ? 0.16 : p.guided ? 0.075 : p.weaponKind === 'lance' ? 0.05 : 0.092;
      p.trailAnchor.lerp(p.prevPos, 1 - Math.exp(-projDt / tailTime));

      // Swept segment-vs-cylinder/oriented-box collision against solid arena cover obstacles (zero frame tunneling)
      let nearest = Infinity;
      for (const col of this.arena.colliders) {
        const a = p.prevPos, b = p.pos;
        if (!segmentVsArenaCollider(a.x,a.y,a.z,b.x,b.y,b.z,p.radius,col)) continue;
        const d2 = (_segHit.x-a.x)**2 + (_segHit.y-a.y)**2 + (_segHit.z-a.z)**2;
        if (d2 >= nearest) continue;
        nearest = d2;
        _vecA.set(_segHit.x,_segHit.y,_segHit.z);
      }
      if (nearest !== Infinity) {
        if (p.splashRadius > 0) this.spawnProjectileBlast(_vecA,p);
        else {
          if(p.fromPlayer && p.weaponKind) this.spawnWeaponSurfaceFX(_vecA,p);
          else if(!p.fromPlayer)this.spawnHostileProjectileImpact(_vecA,p.color);
          else {this.spawnSparks(_vecA, p.color, 9, 1.1);this.spawnFireWisps(_vecA, p.color, 2, 0.42);this.pulseImpactLight(_vecA, p.color, 3.8, 13, 28);}
          if (p.fromPlayer) this.audio.playRicochet(false);
        }
        this.removeProjectile(i);
        continue;
      }

      const projFloorY = groundHeightAt(p.pos.x, p.pos.z, this.arenaRadius, this.settings.arenaStyle);
      if (p.pos.y <= projFloorY + 0.05 && p.pos.x * p.pos.x + p.pos.z * p.pos.z <= this.arenaRadius * this.arenaRadius) {
        if (p.splashRadius > 0) {
          this.spawnProjectileBlast(p.pos,p);
        } else {
          if(p.fromPlayer && p.weaponKind) this.spawnWeaponSurfaceFX(p.pos,p);
          else if(!p.fromPlayer)this.spawnHostileProjectileImpact(p.pos,p.color);
          else {this.spawnSparks(p.pos, p.color, 7, 0.9);this.spawnFireWisps(p.pos, p.color, 2, 0.42);this.pulseImpactLight(p.pos, p.color, 3.6, 12, 30);}
        }
        this.removeProjectile(i);
        continue;
      }

      if (p.fromPlayer) {
        // Destructible secret wall check (swept segment)
        const sw = this.arena.secretWall.position;
        if (
          !this.arena.secretBroken &&
          this.arena.secretWall.visible &&
          segmentVsPointDistSq(
            p.prevPos.x, p.prevPos.y, p.prevPos.z,
            p.pos.x, p.pos.y, p.pos.z,
            sw.x, sw.y, sw.z
          ) <= (2.6 + p.radius) * (2.6 + p.radius)
        ) {
          this.secretWallHp--;
          this.spawnSparks(p.pos, 0xd47a28, 16, 1.25);
          this.spawnFireWisps(p.pos, 0xff8c28, 4, 0.65);
          this.pulseImpactLight(p.pos, 0xff8c28, 6.2, 18, 22);
          this.shake = Math.max(this.shake, 0.16);
          if (this.secretWallHp <= 0) {
            this.arena.setSecretBroken(true);
            this.spawnExplosionFX(this.arena.secretWall.position, 0xd47a28, 5.2, 1.35);
            this.audio.playBell(0.4, 98);
            this.showBanner(COPY[this.settings.lang].secretFoundBanner, undefined, 'gold', 2.6);
          }
          this.removeProjectile(i);
          continue;
        }

        let destroyed = false;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (!e || p.hitIds.has(e.id)) continue;
          const eInfo = ENEMY_INFO[e.kind];

          // Oracle Boss shootable orbiting eyes ring (swept segment vs sphere)
          if (e.kind === 'oracleboss' && e.bundle.parts.orbitEyes && e.eyeState) {
            let hitEye = false;
            const eyeHitR = 0.96 + p.radius;
            for (let ei = 0; ei < e.bundle.parts.orbitEyes.length; ei++) {
              if (!e.eyeState[ei]) continue;
              const eye = e.bundle.parts.orbitEyes[ei];
              eye.getWorldPosition(_vecC);
              if (
                segmentVsPointDistSq(
                  p.prevPos.x, p.prevPos.y, p.prevPos.z,
                  p.pos.x, p.pos.y, p.pos.z,
                  _vecC.x, _vecC.y, _vecC.z
                ) <= eyeHitR * eyeHitR
              ) {
                e.eyeState[ei] = false;
                e.actionTimer = Math.max(1.45,e.actionTimer);
                if (!e.eyeState.some(Boolean)) {
                  e.shielded = false;
                  e.actionTimer = 3;
                  this.showBanner(this.settings.lang === 'pl' ? 'Zasłona pękła' : 'Ward broken',
                    this.settings.lang === 'pl' ? 'Traf w źrenicę' : 'Strike the pupil', 'cyan', 1.8);
                }
                eye.visible = false;
                hitEye = true;
                this.audio.playCritCrunch();
                this.spawnCritShockwave(_vecC, 2.8, 0.35);
                this.addStyle(22, 'eye');
                p.hitIds.add(e.id);
                _vecB.copy(p.vel).normalize();
                this.damageEnemy(j, p.damage * 1.8, true, p.guided, false, _vecC, _vecB, p.knockback, true, p.effects.healOnKill);
                break;
              }
            }
            if (hitEye) {
              p.pierce--;
              if (p.pierce <= 0) {
                this.removeProjectile(i);
                destroyed = true;
                break;
              }
              continue;
            }
          }

          // Swept segment-vs-vertical-capsule hit detection covers feet, torso, and head reliably at any projectile speed
          const capsule=enemyHitCapsule(e.kind,e.pos.y,eInfo.height,e.radius);
          const cy0=capsule.bottom,cy1=capsule.top;
          const bodyHitR=capsule.radius+p.radius;
          if (
            segmentVsVerticalCapsuleDistSq(
              p.prevPos.x, p.prevPos.y, p.prevPos.z,
              p.pos.x, p.pos.y, p.pos.z,
              e.pos.x, cy0, cy1, e.pos.z
            ) <= bodyHitR * bodyHitR ||
            (e.spine && hitsSpine(e.spine, e.pos, p.prevPos, p.pos, p.radius))
          ) {
            p.hitIds.add(e.id);
            if (e.kind === 'mimic') e.mimicRevealed = true;
            let isHeadshot = false;
            let isCrit = false;
            if (e.bundle.weakPoint) {
              e.bundle.weakPoint.getWorldPosition(_vecC);
              const critR = weakPointHitRadius(e.kind,p.radius);
              if (
                segmentVsPointDistSq(
                  p.prevPos.x, p.prevPos.y, p.prevPos.z,
                  p.pos.x, p.pos.y, p.pos.z,
                  _vecC.x, _vecC.y, _vecC.z
                ) <= critR * critR
              ) {
                isHeadshot = true;
                isCrit = true;
              }
            }
            const fx = p.effects;
            if (!isCrit && fx.critChance > 0) isCrit = this.rng.next() < fx.critChance;
            const protectedAura = this.isProtectedByProphet(e) && !isCrit;
            const shielded=e.shielded&&(e.kind!=='paladin'||frontalShield(e.bundle.group.rotation.y,p.vel.x,p.vel.z));
            const shieldMult = (shielded || protectedAura) && !isCrit ? 0.35 : 1.0;
            const critFactor = isCrit ? fx.critScale * p.critBonus * (isHeadshot ? 1.12 : 1) : 1;
            const execRank = fx.executeRank;
            const execMult =
              execRank > 0 && (e.hp / e.maxHp < 0.4 || ENEMY_INFO[e.kind].isBoss) ? 1 + execRank * 0.25 : 1.0;
            const cryoMult = e.slowTimer > 0 && fx.cryoVolley ? 1.22 : 1.0;
            const dmg = p.damage * critFactor * shieldMult * execMult * cryoMult;

            e.markStacks = Math.min(6, e.markStacks + 1);
            if (!p.guided && this.combo >= 8 && this.tryTriggerSynergy('endlessRhythm')) {
              this.mode2Cooldown = Math.max(0, this.mode2Cooldown - 0.24);
            }
            if (fx.slow || p.chillOnHit) {
              e.slowTimer = Math.max(e.slowTimer, p.weaponKind === 'mercurypistol' ? 1.8 : 2.5);
            }
            if (fx.burn > 0) {
              e.burnTimer = Math.max(e.burnTimer, p.weaponKind === 'plaguebell' ? 4 : 3.2);
              e.burnDps = Math.max(e.burnDps, fx.burn);
            }
            if (fx.bleed > 0) {
              e.bleedTimer = Math.max(e.bleedTimer, p.weaponKind === 'halberd' ? 4.2 : 3.8);
              e.bleedDps = Math.max(e.bleedDps, fx.bleed);
            }
            this.hp = Math.min(this.maxHp, this.hp + fx.healOnHit);
            _vecB.copy(p.vel).normalize();
            this.damageEnemy(j, dmg, isCrit, p.guided, protectedAura, p.pos, _vecB, p.knockback, isHeadshot, fx.healOnKill);
            if(p.weaponKind&&p.splashRadius<=0) this.playWeaponHitAccent(p,isCrit);

            if (p.chainArc && this.enemies.length > 1) {
              for (let k = 0; k < this.enemies.length; k++) {
                const ally = this.enemies[k];
                if (!ally || ally.id === e.id) continue;
                if (ally.pos.distanceTo(e.pos) < 6.5) {
                  this.spawnLightningArc(e.pos, ally.pos, p.color, 0.28);
                  this.damageEnemy(k, dmg * 0.45, false, true, false, ally.pos);
                  break;
                }
              }
            }

            if (e.slowTimer > 0 && this.tryTriggerSynergy('bloodFrost')) {
              this.spawnShockwave(e.pos, 0x62f2ff, 3.6, 0.32);
              for (let k = this.enemies.length - 1; k >= 0; k--) {
                const other = this.enemies[k];
                if (!other || other.id === e.id) continue;
                if (other.pos.distanceTo(e.pos) <= 3.6 + other.radius) {
                  this.damageEnemy(k, p.damage * 0.52, false, false, false);
                }
              }
            }

            if (p.splashRadius > 0) {
              this.spawnProjectileBlast(p.pos,p);
              for (let k = this.enemies.length - 1; k >= 0; k--) {
                const other = this.enemies[k];
                if (!other || other.id === e.id) continue;
                if (other.pos.distanceTo(p.pos) <= p.splashRadius + other.radius) {
                  this.damageEnemy(k, p.damage * 0.58, false, p.guided, false);
                }
              }
            }

            if (fx.chain > 0 && this.enemies.length > 1) {
              for (let k = 0; k < this.enemies.length; k++) {
                const ally = this.enemies[k];
                if (!ally || ally.id === e.id) continue;
                if (ally.pos.distanceTo(e.pos) < 5.8) {
                  this.spawnLightningArc(e.pos, ally.pos, 0xff425c, 0.22);
                  if (this.tryTriggerSynergy('bloodChapel')) {
                    this.hp = Math.min(this.maxHp, this.hp + 1);
                    ally.markStacks = Math.min(6, ally.markStacks + 1);
                  }
                  this.damageEnemy(k, dmg * 0.36 * fx.chain, false, p.guided, false);
                  break;
                }
              }
            }

            p.pierce--;
            if (p.pierce <= 0) {
              this.removeProjectile(i);
              destroyed = true;
              break;
            }
          }
        }
        if (destroyed) continue;
      } else {
        const hit = segmentVsVerticalCapsuleDistSq(
          p.prevPos.x, p.prevPos.y, p.prevPos.z, p.pos.x, p.pos.y, p.pos.z,
          this.playerPos.x, this.playerPos.y + 0.55, this.playerPos.y + 1.42, this.playerPos.z
        );
        if (hit <= (p.radius + 0.52) ** 2) {
          this.damagePlayer(p.damage, this.settings.lang === 'pl' ? 'Pocisk otchłani' : 'Void bolt');
          this.spawnSparks(p.pos, p.color, 6);
          this.removeProjectile(i);
        }
      }
    }

    // Assign fixed pre-allocated dynamic PointLight pool to highest-priority nearby projectiles (zero array GC)
    if (this.projLights.length > 0) {
      const scored = this.projScoreBuf;
      scored.clear();
      for (let i = 0; i < this.projectiles.length; i++) {
        const pr = this.projectiles[i];
        const distSq = pr.pos.distanceToSquared(this.playerPos);
        const priority = (pr.splashRadius > 0 ? 120 : 0) + (pr.fromPlayer ? 45 : 65) - distSq * 0.25;
        scored.add(i,priority,this.projLights.length);
      }
      for (let i = 0; i < this.projLights.length; i++) {
        const pl = this.projLights[i];
        const pr = this.projectiles[scored.indices[i]];
        if (pr) {
          pl.position.copy(pr.pos);
          pl.color.setHex(pr.color);
          const flicker = 0.9 + Math.sin(this.clockTime * 36 + i * 2.1) * 0.1;
          pl.intensity = (pr.splashRadius > 0 ? 4.8 : pr.fromPlayer ? 2.6 : 3.2) * flicker;
          pl.distance = pr.splashRadius > 0 ? 18 : 13;
        } else if (pl.intensity !== 0) {
          pl.intensity = 0;
        }
      }
    }
  }

  private enemyBloodColor(kind: EnemyKind): number {
    if (kind === 'squid' || kind === 'prophet' || kind === 'wraith') return 0x2e8f7b;
    if (kind === 'rlyeh' || kind === 'oracleboss') return 0x5c2e82;
    if (kind === 'mimic') return 0xcc1b24;
    if(kind==='arachnid')return 0x59a84b;
    if(kind==='centipede')return 0x9b6940;
    if(kind==='paladin'||kind==='gargoyle')return 0x837d73;
    return 0x8a0f18;
  }

  private damageEnemy(
    index: number,
    dmg: number,
    isCrit: boolean,
    guided: boolean,
    armored = false,
    impactPos?: THREE.Vector3,
    hitDir?: THREE.Vector3,
    knockback = 0,
    isHeadshot = false,
    healOnKill = 0
  ): void {
    const e = this.enemies[index];
    if (!e) return;
    const info = ENEMY_INFO[e.kind];
    const hitPoint = impactPos ?? e.pos;
    const bloodColor = this.enemyBloodColor(e.kind);

    e.hp -= dmg;
    e.hitFlash = 1.0;
    if (knockback > 0 && hitDir && !info.isBoss) {
      const kbPush = knockback * crowdControlScale(e.kind,e.chargeState===2);
      e.pos.x += hitDir.x * kbPush;
      e.pos.z += hitDir.z * kbPush;
    }
    if (isHeadshot) {
      if(!this.trainingMode)this.stagePrecision++;
      this.activateTalent('surgeon');
      this.headshotFlash = 1.0;
      e.staggerTimer = Math.max(e.staggerTimer, info.isBoss ? 0.14 : 0.38);
      if (e.kind === 'veilboss' && e.chargeState === 1) {
        e.chargeState = 0;
        e.phaseCycle = e.phaseCycle >= 2.8 ? 4.21 : 1.91;
        e.staggerTimer = 0.85;
        if (e.bundle.parts.lane) e.bundle.parts.lane.visible = false;
        this.addStyle(28,'counter');
      }
      if (!info.isBoss && e.chargeState === 1) {
        const intent=meleeProfile(e.kind);
        e.chargeState=0;
        if(intent)e.actionTimer=Math.max(intent.recovery,e.actionTimer);
        else e.phaseCycle=e.kind==='brute'?4.85:3.75;
        e.staggerTimer=0.65;
        if(e.bundle.telegraphRing)e.bundle.telegraphRing.visible=false;
      }
      if (isShooter(e.kind) && e.actionTimer <= 0.65) e.actionTimer = info.isBoss ? 1.2 : 2.2;
    } else if (knockback >= 2.6 && e.chargeState!==1 && e.chargeState!==2 && e.staggerTimer<=0) {
      e.staggerTimer = Math.max(e.staggerTimer, info.isBoss ? 0.06 : 0.14);
    }
    if (hitDir) {
      e.staggerDirX = hitDir.x;
      e.staggerDirZ = hitDir.z;
    }
    this.hitFlash = 1.0;
    const shownDmg = Math.max(1, Math.round(dmg * 10));
    this.totalDamageDealt += shownDmg;
    this.dmgWindowEvents.push({ t: this.elapsed, dmg: shownDmg });
    if (isHeadshot) {
      this.audio.playHeadshot();
    } else {
      this.audio.playHit(isCrit, armored);
    }
    if (armored) this.audio.playRicochet(true);
    else if (isCrit) this.audio.playBloodSplash();
    this.spawnSparks(hitPoint, isHeadshot ? 0xfff0a0 : isCrit ? 0xffdf68 : armored ? 0xb490ff : 0xff8a30, isHeadshot ? 18 : isCrit ? 15 : armored ? 10 : 6, isHeadshot ? 1.45 : isCrit ? 1.35 : 0.95, hitDir);
    this.spawnBloodSplatter(hitPoint, hitDir, bloodColor, isHeadshot ? 22 : isCrit ? 18 : armored ? 4 : 9, isHeadshot ? 1.6 : isCrit ? 1.45 : 1.0);
    if (!armored && (isCrit || Math.random() < 0.65)) {
      this.spawnBloodMist(hitPoint, hitDir, bloodColor, isCrit ? 4 : 2, isCrit ? 1.3 : 0.85);
    }

    if (isCrit) {
      this.critsLanded++;
      this.critFlash = 1.0;
      this.hitStopTimer = Math.max(this.hitStopTimer, info.isBoss ? 0.032 : 0.022);
      this.shakeSign = -this.shakeSign;
      this.shakeCrit = Math.max(this.shakeCrit, info.isBoss ? 0.36 : 0.24);
      this.critFovKick = Math.max(this.critFovKick, info.isBoss ? 2.2 : 1.35);
      this.spawnCritShockwave(hitPoint, info.isBoss ? 3.8 : 2.35, 0.34);
      this.pulseImpactLight(hitPoint, 0xffd252, info.isBoss ? 7.5 : 4.8);
      this.addStyle(10, 'crit');
      if ((this.perks.vampirism ?? 0) > 0) {
        this.hp = Math.min(this.maxHp, this.hp + 2 * this.perks.vampirism!);
      }
      if (this.tryTriggerSynergy('vampiricFury')) {
        this.hp = Math.min(this.maxHp, this.hp + 2);
        this.addStyle(8, 'vampsyn');
      }
      if (hitPoint.y < 3.8 || info.isBoss) {
        this.spawnShockwave(hitPoint, 0xffd252, info.isBoss ? 5.2 : 2.9, 0.34);
      }
    }

    this.spawnPopup(
      e.pos,
      `${Math.max(1, Math.round(dmg * 10))}`,
      isCrit,
      isCrit ? '#ffe072' : armored ? '#c4a6ff' : '#f2dfd0'
    );

    if (e.hp <= 0) {
      const pos = e.pos.clone();
      this.scene.remove(e.bundle.group, e.bundle.shadow);
      if (e.bundle.telegraphRing) this.scene.remove(e.bundle.telegraphRing);
      releaseTree(e.bundle.group);
      releaseTree(e.bundle.shadow);
      if (e.bundle.telegraphRing) releaseTree(e.bundle.telegraphRing);
      this.enemies.splice(index, 1);

      this.kills++;
      this.stageKills++;
      if(info.isBoss){this.stageGuardians++;if(this.runConfig.mode==='bossrush')this.wave++;}
      if(isEliteObjective(e.kind))this.stageElite++;
      if (e.burnTimer > 0) this.activateTalent('inquisitor');
      if (this.runConfig.hero === 'maiden' && this.talentUntil > this.elapsed) this.sanity = Math.min(100,this.sanity + talentMastery('maiden',this.talentActivations).sanity);
      if (!this.trainingMode && ++this.dropKills >= DROP_KILLS) this.dropWeaponReward(pos, info.isBoss);
      this.combo++;
      this.comboTimer = 3.2;
      if (info.isBoss && this.perks.ward) this.ward = Math.min(5, this.ward + 1);
      this.killstreakCount++;
      if (this.killstreakCount === this.killstreakTarget) this.pendingSpecial = this.focusMode;
      this.addStyle(info.isBoss ? 65 : 14, guided ? 'homing' : 'primary');

      const hero = HERO_META[this.runConfig.hero];
      if (hero.lifesteal > 0) this.hp = Math.min(this.maxHp, this.hp + hero.lifesteal);
      if (healOnKill > 0) this.hp = Math.min(this.maxHp, this.hp + healOnKill);
      const titheRank = this.skillTree.bloodTithe ?? 0;
      if (titheRank > 0) {
        const every = titheRank === 1 ? 6 : titheRank === 2 ? 5 : 4;
        if (this.kills % every === 0) this.hp = Math.min(this.maxHp, this.hp + 1);
      }
      if (hero.dashResetKills > 0 && this.kills % hero.dashResetKills === 0) this.dashCooldown = 0;
      if ((this.perks.harvest ?? 0) > 0 && this.kills % 8 === 0) this.hp = Math.min(this.maxHp, this.hp + 8);
      if (hero.soulWaveKills > 0 && this.kills % hero.soulWaveKills === 0) {
        this.spawnShockwave(pos, 0x59ffa6, 6.2, 0.52);
        for (let k = this.enemies.length - 1; k >= 0; k--) {
          if (this.enemies[k].pos.distanceTo(pos) < 6.2) {
            this.enemies[k].hp -= 2.5;
          }
        }
      }

      const diffMod = DIFFICULTY_MODS[this.difficulty];
      const mRank = this.runConfig.madnessRank ?? 0;
      const madnessScoreMult = 1 + mRank * 0.12;
      const madnessObolMult = 1 + mRank * 0.1;
      const scoreTreeMult = 1 + (this.skillTree.soulMagnet ?? 0) * 0.1;
      const styleMult = this.getStyleMult();
      this.score +=
        info.score * diffMod.scoreMult * madnessScoreMult * scoreTreeMult * styleMult * (1 + Math.min(2, this.combo * 0.05));
      const gainObols = Math.max(1, Math.round((info.isBoss ? 18 : info.drops) * styleMult * madnessObolMult));
      this.obols += gainObols;
      this.obolsEarned += gainObols;
      if (this.tryTriggerSynergy('novaChain')) {
        this.obols += 1;
        this.obolsEarned += 1;
      }
      if (!this.trainingMode) this.callbacks.onKill(e.kind);
      this.audio.playKill(info.isBoss);
      this.spawnSparks(pos, info.isBoss ? 0xffd066 : 0xff7224, info.isBoss ? 36 : 16, info.isBoss ? 1.65 : 1.15, hitDir);
      this.spawnBloodSplatter(pos, hitDir, bloodColor, info.isBoss ? 48 : 24, info.isBoss ? 1.95 : 1.25);
      this.spawnBloodMist(pos, hitDir, bloodColor, info.isBoss ? 9 : 4, info.isBoss ? 2.1 : 1.25);
      this.spawnBloodDecal(pos, bloodColor, info.isBoss ? 2.8 : 1.25 + Math.random() * 0.6);
      if (hitDir) {
        _vecB.copy(pos).addScaledVector(hitDir, 1.3 + Math.random() * 1.1);
        this.spawnBloodDecal(_vecB, bloodColor, info.isBoss ? 1.9 : 0.85 + Math.random() * 0.45);
      }
      if (info.isBoss) {
        this.spawnExplosionFX(pos, 0xffaa38, 8.5, 2.0, 0xffd088);
        this.pulseImpactLight(pos, 0xffc852, 13.5, 34, 12);
      } else {
        this.spawnFireWisps(pos, 0xff6e24, 3, 0.72);
        this.spawnSmokeBurst(pos, bloodColor, 3, 1.1);
        this.pulseImpactLight(pos, 0xff6222, 5.8, 20, 20);
      }

      // Distinct death signatures, pooled and capped by existing emitters.
      if (!info.isBoss) {
        if (e.kind==='ripper'||e.kind==='brute') {
          this.spawnSparks(pos,0xd7b08d,20,1.35,hitDir);this.spawnShockwave(pos,0xa92b31,3.8,.3);
        } else if (['arachnid','squid','rlyeh','centipede'].includes(e.kind)) {
          const ichor=e.kind==='rlyeh'?0x8d55bd:e.kind==='centipede'?0xc57932:0x55c98d;
          this.spawnFireWisps(pos,ichor,6,.82);this.spawnShockwave(pos,ichor,2.6,.24);
        } else if(e.kind==='wraith') {
          this.spawnFireWisps(pos,0x56d8bd,8,.92);this.spawnSmokeBurst(pos,0x172b32,4,1.25);this.spawnShockwave(pos,0x2e8f7b,3.2,.3);
        } else if(e.kind==='paladin'||e.kind==='gargoyle') {
          this.spawnSparks(pos,0xb5a98e,20,1.15,hitDir);this.spawnSmokeBurst(pos,0x4d4b50,4,1.1);this.spawnShockwave(pos,0x9c8562,3.1,.28);
        } else if(e.kind==='mimic') {
          this.spawnSparks(pos,0xb77a36,18,1.1,hitDir);this.spawnSmokeBurst(pos,0x43332a,4,.9);
        } else if(e.kind==='flagellant') {
          this.spawnFireWisps(pos,0xff6e24,5,.82);this.spawnShockwave(pos,0xff5a1f,2.8,.25);
        } else if(e.kind==='hound'){
          this.spawnSparks(pos,0x9f4338,7,.9,hitDir);this.spawnSmokeBurst(pos,0x39211f,3,.72);
        }
      }

      if (isCrit) {
        this.audio.playCritCrunch();
      }
      if (info.isBoss) {
        this.spawnShockwave(pos, 0xd47a28, 12, 0.65);
      }

      if (guided && (this.perks.capacitor ?? 0) > 0) {
        this.mode2Cooldown = Math.max(0, this.mode2Cooldown - 0.6 * (this.perks.capacitor ?? 0));
      }

      const dropMult = hero.doubleGems ? 2 : 1;
      for (let g = 0; g < info.drops; g++) this.spawnGem(pos, dropMult);
      if (this.kills > 0 && this.kills % 20 === 0) {
        this.altarTokens = Math.min(5, this.altarTokens + 1);
      }

      // Rare second special drop ("Odłamek Zaćmienia"): small %, long 26s cooldown
      if (!info.isBoss && this.cataclysmDropCooldown <= 0 && this.cataclysmDrops.length < 2) {
        const isElite = e.kind === 'brute' || e.kind === 'ripper' || e.kind === 'paladin' || e.kind === 'flagellant';
        const chance = isElite ? 0.08 : 0.04;
        if (this.rng.next() < chance) {
          this.cataclysmDropCooldown = 26;
          this.spawnCataclysmDrop(pos);
        }
      }

      if (info.isBoss) {
        this.hp = Math.min(this.maxHp, this.hp + 30);
        this.sanity = Math.min(100, this.sanity + 22);
        this.obols += 25;
        this.altarTokens = Math.min(5, this.altarTokens + 1);
        const finalBoss = !this.trainingMode && this.settings.arenaStyle === 'city' && e.kind === 'oracleboss';
        if (finalBoss) {
          this.journey = { ...this.journey, finished: true };
          this.invulnTimer = 2;
        }
        this.updateStageObjective(0);
        this.pendingShopTimer = finalBoss ? 0 : 2.2;
        this.shake = Math.max(this.shake, 0.38);
        this.shakeCrit = Math.max(this.shakeCrit, 0.62);
        this.critFovKick = Math.max(this.critFovKick, 3.2);
        this.spawnCritShockwave(pos, 7.2, 0.58);
        this.bellPulse = 1;
        this.checkpointAt = this.elapsed;
        if (!this.trainingMode && this.dropKills > 0){
          if(this.runConfig.mode==='bossrush'){this.spawnWeaponDrop(pos,true);this.eliteDrop=false;}
          else this.eliteDrop=true;
        }
        this.showBanner(
          COPY[this.settings.lang].bossSlain,
          COPY[this.settings.lang].bossNames[e.kind as 'veilboss' | 'oracleboss'],
          'gold',
          3.2
        );
      } else if (e.kind === 'mimic' && this.amulets.length < 10) {
        this.openAmuletSelection();
      }
    }
  }

  private spawnCataclysmDrop(origin: THREE.Vector3,age=0,restoring=false): void {
    const pos = origin.clone();
    if(!restoring||Math.hypot(pos.x,pos.z)>this.arenaRadius-1.6||this.arena.colliders.some(c=>resolveCircleVsArenaCollider(pos.x,pos.z,0,2.4,.75,c))){
      // A flying/edge enemy can die over the void or solid scenery.
      // Search nearby safe floor deterministically, without consuming gameplay RNG.
      const clear=(p:THREE.Vector3)=>!this.arena.colliders.some(c=>resolveCircleVsArenaCollider(p.x,p.z,0,2.4,.75,c));
      let found=false;
      for(const centre of [origin,this.playerPos,new THREE.Vector3()]){
        for(let i=0;i<33;i++){
          const a=i*2.39996323,r=i===0?0:1.55+Math.floor(i/4)*1.3;
          pos.set(centre.x+Math.cos(a)*r,0,centre.z+Math.sin(a)*r);
          const d=Math.hypot(pos.x,pos.z);if(d>this.arenaRadius-1.6)pos.multiplyScalar((this.arenaRadius-1.6)/d);
          if(clear(pos)){found=true;break;}
        }
        if(found)break;
      }
      if(!found)pos.copy(this.playerPos);
    }
    pos.y = groundHeightAt(pos.x, pos.z, this.arenaRadius, this.settings.arenaStyle);
    const group = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.LatheGeometry([new THREE.Vector2(0,-.68),new THREE.Vector2(.29,-.29),new THREE.Vector2(.42,.06),new THREE.Vector2(.30,.39),new THREE.Vector2(0,.70)],7),
      new THREE.MeshStandardMaterial({ color:0x963c37,emissive:0x631c22,emissiveIntensity:.24,roughness:.27,metalness:.35,flatShading:true })
    );
    core.position.y = 1.25;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.06, 6, 18),
      new THREE.MeshStandardMaterial({color:0xb49b73,metalness:.8,roughness:.36})
    );
    ring.position.y = 1.25;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.16, 3.4, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xff8c2b,
        transparent: true,
        opacity: 0.13,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    beam.position.y = 1.7;
    const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(.63,.9,.42,8,2),
      new THREE.MeshStandardMaterial({color:0x332a28,metalness:.2,roughness:.74}));
    pedestal.position.y=.23;
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.61,.065,8,24),
      new THREE.MeshStandardMaterial({color:0x92806c,metalness:.75,roughness:.42}));
    rim.rotation.x=Math.PI/2;rim.position.y=.46;
    group.add(core, ring, beam,pedestal,rim);
    group.position.copy(pos);
    this.scene.add(group);
    this.cataclysmDrops.push({ group, pos, age });
    if(restoring)return;
    this.spawnShockwave(pos, 0xff8c2b, 5.2, 0.45);
    this.audio.playRelic();
    this.showBanner(
      this.settings.lang === 'pl' ? 'WYPADŁ ODŁAMEK ZAĆMIENIA!' : 'ECLIPSE SHARD DROPPED!',
      this.settings.lang === 'pl' ? '30 s na świadome wywołanie Szału Zaćmienia' : '30s to deliberately unleash Eclipse Surge',
      'gold',
      2.6
    );
  }

  private reachableLoot(pos:THREE.Vector3,range:number){
    return canReachLoot(this.playerPos,pos,range,false)&&!this.blockedByCover(this.playerPos,pos,1);
  }

  private nearestShard(){
    if(this.phase!=='playing')return null;
    let nearest:typeof this.cataclysmDrops[number]|null=null,distance=Infinity,ready=false;
    for(const shard of this.cataclysmDrops){
      if(shard.age>=SHARD_LIFETIME)continue;
      const d=Math.hypot(shard.pos.x-this.playerPos.x,shard.pos.z-this.playerPos.z);
      const reachable=this.shardCanActivate(shard);
      if((reachable&&!ready)||(reachable===ready&&d<distance)){nearest=shard;distance=d;ready=reachable;}
    }
    return nearest;
  }

  private shardCanActivate(shard:typeof this.cataclysmDrops[number]){
    return !this.film&&this.grounded&&this.dashTimer<=0&&shard.age<SHARD_LIFETIME&&
      this.reachableLoot(shard.pos,SHARD_RANGE);
  }

  activateEclipseShard():void{
    if(this.phase!=='playing'||this.film)return;
    const shard=this.nearestShard();
    if(!shard||!this.shardCanActivate(shard))return;
    this.removeShard(this.cataclysmDrops.indexOf(shard));
    // The reward is unchanged. Activation now needs an explicit action.
    this.ammoMap[this.focusMode] = FOCUS_META[this.focusMode].magSize;
    this.reloadingTimer = 0;
    this.chronoRemaining = Math.max(this.chronoRemaining, 6.0);
    this.bloodfuryRemaining = Math.max(this.bloodfuryRemaining, 7.0);
    this.hp = Math.min(this.maxHp, this.hp + 15);
    this.sanity = Math.min(100, this.sanity + 14);
    this.shake = Math.max(this.shake, 0.34);
    this.critFovKick = Math.max(this.critFovKick, 2.8);
    this.audio.playExplosion(true);
    this.audio.playBell(0.38, 174.6);
    this.spawnExplosionFX(this.playerPos, 0xff8c2b, 7.5, 1.5, 0xffd088);
    this.spawnShockwave(this.playerPos, 0xffe07d, 14, 0.55);

    const origin = this.playerPos.clone().add(new THREE.Vector3(0, 1.35, 0));
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2 + this.yaw;
      const dir = new THREE.Vector3(Math.cos(a), 0.12, Math.sin(a)).normalize();
      this.spawnProjectile(origin, dir, 36, 5.4 * this.bonusDmgMult, true, true, 0.34, 2.2, 2, 0xffb840, 1.3, true, this.focusMode, 2.4, true);
    }
    this.addStyle(28, 'cataclysm');
    this.showBanner(
      this.settings.lang === 'pl' ? 'SZAŁ ZAĆMIENIA!' : 'ECLIPSE SURGE!',
      this.settings.lang === 'pl' ? 'Furia Krwi 7s · Spowolnienie Czasu 6s' : 'Bloodfury 7s · Time Slow 6s',
      'gold',
      2.2
    );
    this.emitHud();
  }

  private removeShard(index:number){
    const shard=this.cataclysmDrops[index];
    if(!shard)return;
    this.scene.remove(shard.group);
    releaseTree(shard.group);
    this.cataclysmDrops.splice(index,1);
  }

  private updateCataclysmDrops(dt:number):void{
    for(let i=this.cataclysmDrops.length-1;i>=0;i--){
      const cd=this.cataclysmDrops[i];cd.age+=dt;
      if(cd.age>=SHARD_LIFETIME){this.removeShard(i);continue;}
      cd.group.children[0].rotation.y+=dt*2.4;
      cd.group.children[0].position.y=1.25+Math.sin(cd.age*4)*.1;
      cd.group.children[1].rotation.x+=dt*1.6;
      cd.group.children[1].rotation.z-=dt*1.2;
    }
  }

  private removeProjectile(idx: number): void {
    const p = this.projectiles[idx];
    this.scene.remove(p.group);
    p.group.visible = false;
    this.projPool.push({ group: p.group, core: p.core, halo: p.halo });
    this.projectiles.splice(idx, 1);
  }

  private spawnGem(origin: THREE.Vector3, value = 1): void {
    if (this.gemsList.length > 75) return;
    const mat = new THREE.MeshStandardMaterial({
      color: this.level >= 3 ? 0x62f2ff : this.level === 2 ? 0xffb830 : 0xff4522,
      emissive: this.level >= 3 ? 0x168cff : this.level === 2 ? 0xff6e00 : 0xff1e00,
      emissiveIntensity: 2.3,
      roughness: 0.14,
      metalness: 0.4,
    });
    const mesh = new THREE.Mesh(this.gemGeo, mat);
    const pos = origin.clone();
    pos.y = Math.max(0.65, Math.min(2.2, pos.y));
    mesh.position.copy(pos);
    this.scene.add(mesh);

    const a = this.rng.next() * Math.PI * 2;
    const spd = 2.0 + this.rng.next() * 3.4;
    this.gemsList.push({
      mesh,
      pos,
      vel: new THREE.Vector3(Math.cos(a) * spd, 3.8 + this.rng.next() * 2.5, Math.sin(a) * spd),
      age: 0,
      phase: this.rng.next() * Math.PI * 2,
      value,
    });
  }

  private updateGems(dt: number, firing: boolean): void {
    const magnetOn = (!firing && this.quietTimer <= 0) || this.gravityRemaining > 0;
    const pactMag = this.runConfig.pact === 'whisper' ? 0.65 : 1.0;
    const treeMag = 1 + (this.skillTree.soulMagnet ?? 0) * 0.18;
    const resMult = (1 + (this.perks.resonance ?? 0) * 0.35) * pactMag * treeMag;
    const magnetRange = (this.gravityRemaining > 0 ? 28 : 12) * resMult;

    for (let i = this.gemsList.length - 1; i >= 0; i--) {
      const g = this.gemsList[i];
      g.age += dt;
      g.mesh.rotation.y += dt * 3.4;

      const dist = g.pos.distanceTo(this.playerPos);
      if (magnetOn && dist < magnetRange) {
        _vecA.set(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z).sub(g.pos).normalize();
        const pull = (this.gravityRemaining > 0 ? 30 : 21) * resMult;
        g.pos.addScaledVector(_vecA, pull * dt);
      } else {
        g.vel.y -= 16 * dt;
        g.pos.addScaledVector(g.vel, dt);
        if (g.pos.y < 0.45) {
          g.pos.y = 0.45;
          g.vel.y = 0;
          g.vel.x *= 0.85;
          g.vel.z *= 0.85;
        }
      }

      g.mesh.position.set(g.pos.x, g.pos.y + Math.sin(g.age * 4 + g.phase) * 0.1, g.pos.z);

      if (Math.hypot(g.pos.x - this.playerPos.x, g.pos.z - this.playerPos.z) < 1.45 && Math.abs(g.pos.y - (this.playerPos.y + 1.0)) < 2.2) {
        this.scene.remove(g.mesh);
        (g.mesh.material as THREE.Material).dispose();
        const val = g.value;
        this.gemsList.splice(i, 1);
        this.collectGem(val);
      } else if (g.age > 34) {
        this.scene.remove(g.mesh);
        (g.mesh.material as THREE.Material).dispose();
        this.gemsList.splice(i, 1);
      }
    }
  }

  private collectGem(value = 1): void {
    this.gems += value;
    if (this.tryTriggerSynergy('voidHarvest')) {
      this.mode2Cooldown = Math.max(0, this.mode2Cooldown - 0.2 * value);
      this.dashCooldown = Math.max(0, this.dashCooldown - 0.18 * value);
    }
    this.score += 20 * value;
    this.pickupFlash = 1.0;
    this.audio.playGem(this.combo);

    const prevLevel = this.level;
    if (this.level === 1 && this.gems >= ARENA_CONSTANTS.tier2Gems) this.level = 2;
    else if (this.level === 2 && this.gems >= ARENA_CONSTANTS.tier3Gems) {
      this.level = 3;
      this.charges = Math.max(this.charges, 6);
    } else if (this.level === 3) {
      this.charges += value;
      if (this.level === 3 && this.charges >= ARENA_CONSTANTS.tier4Charges) {
        this.level = 4;
        this.charges = 0;
      }
    }

    if (this.level > prevLevel && !this.trainingMode) {
      this.bellPulse = 1;
      this.audio.playTierUp();
      this.showBanner(`${COPY[this.settings.lang].tierUp} ${this.level}`, undefined, 'gold', 2.8);
      this.gauntlet.setFocusVisual(this.focusMode, this.isWeaponEvolved(), this.armory.skin, this.armory.chroma);
      this.openGiftSelection('tier');
    }
  }

  private applyRelicEffect(kind: RelicKind, pos: THREE.Vector3 = this.playerPos): void {
    const durMult = 1 + (this.skillTree.relicEcho ?? 0) * 0.2;
    if (TALENTS[this.runConfig.hero].relics.includes(kind)) this.activateTalent(this.runConfig.hero,true);
    let waveColor = 0xb975ff;
    if (kind === 'veil') {
      if (this.veilActive) this.ward = Math.min(5, this.ward + 1);
      this.veilActive = true;
      waveColor = 0x3ef0ff;
    } else if (kind === 'haste') {
      this.hasteRemaining = Math.min(20 * durMult, this.hasteRemaining + 10 * durMult);
      waveColor = 0xffbf38;
    } else if (kind === 'gravity') {
      this.gravityRemaining = Math.min(24 * durMult, this.gravityRemaining + 12 * durMult);
      waveColor = 0xb975ff;
    } else if (kind === 'bloodfury') {
      this.bloodfuryRemaining = Math.min(20 * durMult, this.bloodfuryRemaining + 10 * durMult);
      waveColor = 0xff3b4d;
    } else if (kind === 'chrono') {
      this.chronoRemaining = Math.min(16 * durMult, this.chronoRemaining + 8 * durMult);
      waveColor = 0x62ffda;
    } else if (kind === 'aegis') {
      this.hp = Math.min(this.maxHp, this.hp + 30);
      this.ward = Math.min(5, this.ward + 2);
      waveColor = 0xffe484;
      for (const e of this.enemies) {
        if (!ENEMY_INFO[e.kind].isBoss && e.pos.distanceTo(this.playerPos) < 11) {
          _vecA.subVectors(e.pos, this.playerPos).setY(0).normalize();
          e.pos.addScaledVector(_vecA, 6.5);
        }
      }
    }
    this.hp = Math.min(this.maxHp, this.hp + 12);
    this.pickupFlash = 1.0;
    this.spawnShockwave(pos, waveColor, kind === 'aegis' ? 10.5 : 6.4, 0.52);
  }

  private updateRelics(dt: number): void {
    for (let i = this.relics.length - 1; i >= 0; i--) {
      const r = this.relics[i];
      r.age += dt;
      const relic = r.group.getObjectByName('reliquary');
      if (relic) {
        const t = this.settings.reduceMotion ? 0 : r.age;
        relic.position.y = 1.55 + Math.sin(t * 2.4) * 0.085;
        relic.rotation.y = Math.sin(t * 1.6) * 0.55;
        relic.children[1].rotation.y = t * 1.2;
        relic.children[2].rotation.x = 1.24 + Math.cos(t * 2) * 0.28;
      }
      if (Math.hypot(r.pos.x - this.playerPos.x, r.pos.z - this.playerPos.z) < 2.0) {
        this.applyRelicEffect(r.kind, r.pos);
        this.audio.playRelic();
        this.showBanner(
          COPY[this.settings.lang].relics[r.kind],
          COPY[this.settings.lang].relicDesc[r.kind],
          r.kind === 'bloodfury' ? 'crimson' : r.kind === 'chrono' || r.kind === 'veil' ? 'cyan' : 'gold',
          2.0
        );
      } else if (r.age <= 32) continue;
      this.scene.remove(r.group);
      releaseTree(r.group);
      this.relics.splice(i, 1);
    }
  }

  private pollGamepad(dt: number): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads();
    const pad = pads && (pads[0] || pads[1] || pads[2] || pads[3]);
    if (!pad || !pad.connected) return;
    const dead = 0.16;
    const lx = Math.abs(pad.axes[0] ?? 0) > dead ? pad.axes[0] : 0;
    const ly = Math.abs(pad.axes[1] ?? 0) > dead ? pad.axes[1] : 0;
    const rx = Math.abs(pad.axes[2] ?? 0) > dead ? pad.axes[2] : 0;
    const ry = Math.abs(pad.axes[3] ?? 0) > dead ? pad.axes[3] : 0;
    if (lx !== 0 || ly !== 0) {
      this.touchMove.x = lx;
      this.touchMove.y = -ly;
    } else if (!this.effectiveTouch) {
      this.touchMove.x = 0;
      this.touchMove.y = 0;
    }
    if (rx !== 0 || ry !== 0) {
      this.applyLook(rx * dt * 620, ry * dt * 480);
    }
    const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
    const justPressed = (idx: number) => {
      const now = pressed(idx);
      const prev = Boolean(this.gpBtnPrev[idx]);
      this.gpBtnPrev[idx] = now;
      return now && !prev;
    };
    const rt = (pad.buttons[7]?.value ?? 0) > 0.35;
    this.touchFiring = rt;
    if (justPressed(6)) this.triggerWeaponMode2();
    if (justPressed(0)) this.triggerJump();
    if (justPressed(1)) this.triggerDash();
    if (justPressed(2)) this.reloadWeapon();
    if (justPressed(3)) this.cycleWeapon();
    if (justPressed(4)) this.activateEclipseShard();
    if (justPressed(9)) this.pauseGame();
  }

  private spawnSparks(
    origin: THREE.Vector3,
    color: number,
    count: number,
    power = 1.0,
    dir?: THREE.Vector3,
    visualScale = 1
  ): void {
    const maxSparks = Math.round(EMBER_LIMIT * this.fxBudgetMult());
    const budget = Math.min(count, Math.max(0, maxSparks - this.sparks.length));
    _tmpColorC.setHex(color);
    _tmpColorA.copy(_tmpColorC).lerp(_whiteHot, 0.52);
    _tmpColorB.copy(_tmpColorC).multiplyScalar(0.55);
    for (let i = 0; i < budget; i++) {
      const startColor = _tmpColorA.clone();
      const endColor = _tmpColorB.clone();
      const particle = this.emberPool.pop() ?? new EmberParticle();
      particle.color.copy(startColor);
      particle.opacity = 0.96;
      particle.quaternion.identity();
      const baseScale = (0.16 + Math.random() * 0.16) * (0.8 + power * 0.25) * visualScale;
      particle.position.copy(origin);
      particle.scale.set(baseScale, baseScale * 2.2, baseScale);

      const a = Math.random() * Math.PI * 2;
      const spd = (3.4 + Math.random() * 7.8) * power;
      let vx = Math.cos(a) * spd;
      let vy = (2.6 + Math.random() * 5.8) * power;
      let vz = Math.sin(a) * spd;
      if (dir) {
        const jet = (4.2 + Math.random() * 6.5) * power;
        vx += dir.x * jet;
        vy += dir.y * jet * 0.65;
        vz += dir.z * jet;
      }

      this.sparks.push({
        particle,
        vel: new THREE.Vector3(vx, vy, vz),
        life: 0,
        maxLife: 0.34 + Math.random() * 0.38,
        baseScale,
        startColor,
        endColor,
        bounces: 0,
      });
    }
  }

  private updateSparks(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.emberPool.push(s.particle);
        this.sparks.splice(i, 1);
        continue;
      }
      s.vel.y -= 17.5 * dt;
      s.particle.position.addScaledVector(s.vel, dt);

      // Physical bounce off the stone/mud floor with tangential friction
      const floorY = groundHeightAt(s.particle.position.x, s.particle.position.z, this.arenaRadius, this.settings.arenaStyle);
      if (s.particle.position.y <= floorY + 0.04) {
        s.particle.position.y = floorY + 0.04;
        if (s.bounces < 2 && Math.abs(s.vel.y) > 1.2) {
          s.vel.y = Math.abs(s.vel.y) * (0.42 + Math.random() * 0.16);
          s.vel.x *= 0.68;
          s.vel.z *= 0.68;
          s.bounces++;
        } else {
          s.vel.y = 0;
          s.vel.x *= 0.55;
          s.vel.z *= 0.55;
        }
      }

      const t = s.life / s.maxLife;
      const frac = 1 - t;
      const spd = s.vel.length();
      if (spd > 0.25) {
        _vecA.copy(s.vel).divideScalar(spd);
        _quat.setFromUnitVectors(_up, _vecA);
        s.particle.quaternion.copy(_quat);
      }
      const stretch = Math.min(4.8, 1.15 + spd * 0.24);
      const thick = s.baseScale * (0.45 + frac * 0.65);
      s.particle.scale.set(thick, s.baseScale * stretch, thick);

      const mat = s.particle;
      mat.color.lerpColors(s.startColor, s.endColor, t);
      mat.opacity = Math.pow(frac, 0.85) * 0.96;
    }
  }

  private spawnFireWisps(
    origin: THREE.Vector3,
    color: number,
    count: number,
    scale = 1.0,
    dir?: THREE.Vector3,
    maxLifeBase = 0.42
  ): void {
    const maxWisps = Math.round(EMBER_LIMIT * this.fxBudgetMult());
    const budget = Math.min(count, Math.max(0, maxWisps - this.fireWisps.length));
    _tmpColorC.setHex(color);
    _tmpColorA.copy(_tmpColorC).lerp(_flameHot, 0.45);
    _tmpColorC.getHSL(_tmpHsl);
    if (_tmpHsl.h < 0.16 || _tmpHsl.h > 0.92) {
      _tmpColorB.copy(_emberDeep);
    } else {
      _tmpColorB.copy(_tmpColorC).multiplyScalar(0.32);
    }
    for (let i = 0; i < budget; i++) {
      const startColor = _tmpColorA.clone();
      const endColor = _tmpColorB.clone();

      const particle = this.emberPool.pop() ?? new EmberParticle();
      particle.color.copy(startColor);
      particle.opacity = 0.72;
      particle.rotation = Math.random() * Math.PI * 2;
      const jitter = 0.25 * scale;
      particle.position.set(
        origin.x + (Math.random() - 0.5) * jitter,
        origin.y + (Math.random() - 0.5) * jitter,
        origin.z + (Math.random() - 0.5) * jitter
      );
      const startScale = (0.48 + Math.random() * 0.28) * scale;
      particle.scale.set(startScale, startScale * 1.15, 1);

      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 1.8) * scale;
      let vx = Math.cos(a) * spd;
      let vy = (1.1 + Math.random() * 2.1) * scale;
      let vz = Math.sin(a) * spd;
      if (dir) {
        vx += dir.x * (2.6 + Math.random() * 2.8);
        vy += dir.y * (1.8 + Math.random() * 1.6);
        vz += dir.z * (2.6 + Math.random() * 2.8);
      }

      this.fireWisps.push({
        particle,
        vel: new THREE.Vector3(vx, vy, vz),
        life: 0,
        maxLife: maxLifeBase + Math.random() * (maxLifeBase * 0.65),
        startScale,
        endScale: startScale * (2.15 + Math.random() * 0.75),
        baseOpacity: 0.64 + Math.random() * 0.24,
        buoyancy: 3.4 + Math.random() * 2.2,
        rotSpeed: (Math.random() - 0.5) * 4.5,
        startColor,
        endColor,
      });
    }
  }

  private updateFireWisps(dt: number): void {
    for (let i = this.fireWisps.length - 1; i >= 0; i--) {
      const fw = this.fireWisps[i];
      fw.life += dt;
      if (fw.life >= fw.maxLife) {
        this.emberPool.push(fw.particle);
        this.fireWisps.splice(i, 1);
        continue;
      }
      const t = fw.life / fw.maxLife;
      fw.vel.y += fw.buoyancy * dt;
      fw.vel.x += Math.sin(this.clockTime * 8 + i) * dt * 0.8;
      fw.vel.z += Math.cos(this.clockTime * 7 + i) * dt * 0.8;
      fw.vel.multiplyScalar(Math.max(0, 1 - dt * 2.4));
      fw.particle.position.addScaledVector(fw.vel, dt);

      const sc = THREE.MathUtils.lerp(fw.startScale, fw.endScale, 1 - Math.pow(1 - t, 2));
      fw.particle.scale.set(sc * (1 - t * 0.18), sc * (1.1 + t * 0.25), 1);

      const mat = fw.particle;
      mat.rotation += fw.rotSpeed * dt;
      mat.color.lerpColors(fw.startColor, fw.endColor, t);
      mat.opacity = fw.baseOpacity * Math.pow(1 - t, 1.35);
    }
  }

  private spawnBloodMist(
    origin: THREE.Vector3,
    hitDir: THREE.Vector3 | undefined,
    color: number,
    count: number,
    scale = 1.0
  ): void {
    const budget = Math.min(count, Math.max(0, Math.round(72 * this.fxBudgetMult()) - this.bloodMists.length));
    for (let i = 0; i < budget; i++) {
      let sprite = this.bloodMistPool.pop();
      if (sprite) {
        const mat = sprite.material as THREE.SpriteMaterial;
        mat.color.setHex(color);
        mat.opacity = 0.62;
        mat.rotation = Math.random() * Math.PI * 2;
        sprite.visible = true;
      } else {
        // Strictly NormalBlending on blood mist (never AdditiveBlending)
        sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.tex.bloodMist,
            color,
            transparent: true,
            opacity: 0.62,
            blending: THREE.NormalBlending,
            depthWrite: false,
            rotation: Math.random() * Math.PI * 2,
          })
        );
      }
      sprite.position.set(
        origin.x + (Math.random() - 0.5) * 0.35 * scale,
        Math.max(0.25, origin.y + (Math.random() - 0.5) * 0.35 * scale),
        origin.z + (Math.random() - 0.5) * 0.35 * scale
      );
      const startScale = (0.55 + Math.random() * 0.35) * scale;
      sprite.scale.set(startScale, startScale, 1);

      const a = Math.random() * Math.PI * 2;
      const spd = (0.9 + Math.random() * 2.2) * scale;
      let vx = Math.cos(a) * spd;
      let vy = (0.6 + Math.random() * 1.4) * scale;
      let vz = Math.sin(a) * spd;
      if (hitDir) {
        vx += hitDir.x * (2.6 + Math.random() * 2.4) * scale;
        vy += hitDir.y * 1.2 * scale;
        vz += hitDir.z * (2.6 + Math.random() * 2.4) * scale;
      }

      this.scene.add(sprite);
      this.bloodMists.push({
        sprite,
        vel: new THREE.Vector3(vx, vy, vz),
        life: 0,
        maxLife: 0.48 + Math.random() * 0.36,
        startScale,
        endScale: startScale * (2.35 + Math.random() * 0.75),
        baseOpacity: 0.56 + Math.random() * 0.2,
        rotSpeed: (Math.random() - 0.5) * 2.2,
      });
    }
  }

  private updateBloodMists(dt: number): void {
    for (let i = this.bloodMists.length - 1; i >= 0; i--) {
      const bm = this.bloodMists[i];
      bm.life += dt;
      if (bm.life >= bm.maxLife) {
        this.scene.remove(bm.sprite);
        bm.sprite.visible = false;
        this.bloodMistPool.push(bm.sprite);
        this.bloodMists.splice(i, 1);
        continue;
      }
      const t = bm.life / bm.maxLife;
      bm.vel.y -= 2.2 * dt;
      bm.vel.multiplyScalar(Math.max(0, 1 - dt * 3.1));
      bm.sprite.position.addScaledVector(bm.vel, dt);
      const sc = THREE.MathUtils.lerp(bm.startScale, bm.endScale, 1 - Math.pow(1 - t, 2));
      bm.sprite.scale.set(sc, sc, 1);
      const mat = bm.sprite.material as THREE.SpriteMaterial;
      mat.rotation += bm.rotSpeed * dt;
      mat.opacity = bm.baseOpacity * Math.pow(1 - t, 1.45);
    }
  }

  private lastWeaponFxAt = -1;
  private playWeaponHitAccent(p:ProjectileEntity,critical=false) {
    if(!p.weaponKind || (this.elapsed>=this.lastWeaponFxAt && this.elapsed-this.lastWeaponFxAt<.07))return;
    this.lastWeaponFxAt=this.elapsed;const q=WEAPON_FEEDBACK[p.weaponKind];
    this.weaponImpacts.emit(p.weaponKind,p.pos,p.vel,p.color,this.elapsed,critical);
    this.pulseImpactLight(p.pos,p.color,q.impact*.65,8,24);
    if(q.wisps>1)this.spawnFireWisps(p.pos,p.color,Math.min(2,q.wisps),.36);
    else if(q.ring>0)this.spawnShockwave(p.pos,p.color,q.ring*.65,.22);
  }
  private spawnProjectileBlast(pos:THREE.Vector3,p:ProjectileEntity) {
    if(!p.fromPlayer||!p.weaponKind) {this.spawnExplosionFX(pos,p.color,p.splashRadius,1.05);return;}
    const q=WEAPON_FEEDBACK[p.weaponKind];
    this.weaponImpacts.emit(p.weaponKind,pos,p.vel,p.color,this.elapsed);
    // Match the visible radius to the existing damage radius; never modify it.
    this.spawnShockwave(pos,p.color,p.splashRadius,p.weaponKind==='plaguebell'?.54:.38);
    this.spawnFireWisps(pos,p.color,Math.max(2,q.wisps*2),.75);
    this.spawnSparks(pos,p.color,Math.max(8,q.sparks),1.25,undefined,.62);
    if(q.smoke)this.spawnSmokeBurst(pos,p.weaponKind==='plaguebell'?0x39463d:0x51483c,q.smoke,.9);
    this.pulseImpactLight(pos,p.color,q.impact*1.35,20+p.splashRadius,16);
  }
  private spawnWeaponSurfaceFX(pos:THREE.Vector3,p:ProjectileEntity) {
    if(!p.weaponKind)return;
    const q=WEAPON_FEEDBACK[p.weaponKind];
    this.weaponImpacts.emit(p.weaponKind,pos,p.vel,p.color,this.elapsed);
    this.spawnSparks(pos,p.color,q.sparks,1.05,_vecB.copy(p.vel).normalize(),.65);
    if(q.wisps)this.spawnFireWisps(pos,p.color,q.wisps,.45);
    if(q.smoke)this.spawnSmokeBurst(pos,0x51483c,q.smoke,.56);
    if(q.ring)this.spawnShockwave(pos,p.color,q.ring,.27);
    this.pulseImpactLight(pos,p.color,q.impact,12,30);
  }

  private spawnExplosionFX(
    origin: THREE.Vector3,
    color: number,
    radius: number,
    power = 1.0,
    smokeTint = 0x2a201e
  ): void {
    this.spawnShockwave(origin, color, radius, 0.38 + Math.min(0.28, power * 0.12));
    this.spawnFireWisps(origin, color, Math.round(7 * power), 0.78 * power, undefined, 0.38);
    this.spawnFireWisps(origin, 0xfff0b0, Math.max(2, Math.round(3 * power)), 0.5 * power, undefined, 0.22);
    this.spawnSparks(origin, color, Math.round(16 * power), 1.25 * power);
    this.spawnSmokeBurst(origin, smokeTint, Math.round(5 * power), 1.15 * power);
    this.pulseImpactLight(origin, color, Math.min(14, 6.2 * power), 20 + radius * 1.4, 16);
  }

  private spawnBloodSplatter(
    origin: THREE.Vector3,
    hitDir: THREE.Vector3 | undefined,
    color: number,
    count: number,
    power = 1.0
  ): void {
    const budget = Math.min(count, Math.max(0, Math.round(240 * this.fxBudgetMult()) - this.bloodDrops.length));
    for (let i = 0; i < budget; i++) {
      const size = (0.75 + Math.random() * 1.05) * (0.85 + power * 0.22);
      const darkShade = i % 3 === 0 ? 0x4b050a : color;
      let mesh = this.bloodDropPool.pop();
      if (mesh) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(darkShade);
        mat.emissive.setHex(darkShade);
        mat.emissiveIntensity = i % 4 === 0 ? 0.45 : 0.14;
        mat.opacity = 0.96;
        mesh.visible = true;
      } else {
        const mat = new THREE.MeshStandardMaterial({
          color: darkShade,
          emissive: darkShade,
          emissiveIntensity: i % 4 === 0 ? 0.4 : 0.12,
          roughness: 0.2,
          metalness: 0.06,
          transparent: true,
          opacity: 0.95,
          blending: THREE.NormalBlending,
          depthWrite: false,
        });
        mesh = new THREE.Mesh(this.bloodDropGeo, mat);
      }
      mesh.position.copy(origin);
      mesh.scale.setScalar(size);

      // Spray cone away from incoming hit direction + chaotic burst
      const angle = Math.random() * Math.PI * 2;
      const spread = (1.8 + Math.random() * 5.8) * power;
      let vx = Math.cos(angle) * spread;
      let vy = (2.2 + Math.random() * 6.0) * power;
      let vz = Math.sin(angle) * spread;
      if (hitDir) {
        const push = (3.2 + Math.random() * 5.0) * power;
        vx += hitDir.x * push;
        vy += hitDir.y * push * 0.5;
        vz += hitDir.z * push;
      }

      this.scene.add(mesh);
      this.bloodDrops.push({
        mesh,
        vel: new THREE.Vector3(vx, vy, vz),
        life: 0,
        maxLife: 0.7 + Math.random() * 0.65,
        color: darkShade,
        size,
      });
    }
  }

  private spawnBloodDecal(origin: THREE.Vector3, color: number, radius: number): void {
    const rSq = origin.x * origin.x + origin.z * origin.z;
    const maxR = this.arenaRadius - 0.6;
    if (rSq > maxR * maxR) return;

    if (this.bloodDecals.length >= 96) {
      const oldest = this.bloodDecals.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        oldest.mesh.visible = false;
        this.bloodDecalPool.push(oldest.mesh);
      }
    }

    const baseOpacity = 0.78 + Math.random() * 0.18;
    let mesh = this.bloodDecalPool.pop();
    if (mesh) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color.setHex(color);
      mat.opacity = baseOpacity;
      mesh.visible = true;
    } else {
      const mat = new THREE.MeshStandardMaterial({
        color,
        map: this.tex.bloodSplatter,
        transparent: true,
        opacity: baseOpacity,
        roughness: 0.18,
        metalness: 0.05,
        blending: THREE.NormalBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      mesh = new THREE.Mesh(this.splatterDecalGeo, mat);
    }
    const decGroundY = groundHeightAt(origin.x, origin.z, this.arenaRadius, this.settings.arenaStyle);
    mesh.position.set(origin.x, decGroundY + 0.024 + (this.bloodDecals.length % 10) * 0.002, origin.z);
    mesh.rotation.y = Math.random() * Math.PI * 2;
    mesh.scale.setScalar(radius * 1.25);
    this.scene.add(mesh);
    this.bloodDecals.push({
      mesh,
      life: 0,
      maxLife: 16 + Math.random() * 6,
      baseOpacity,
    });
  }

  private updateBloodDrops(dt: number): void {
    for (let i = this.bloodDrops.length - 1; i >= 0; i--) {
      const b = this.bloodDrops[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.scene.remove(b.mesh);
        b.mesh.visible = false;
        this.bloodDropPool.push(b.mesh);
        this.bloodDrops.splice(i, 1);
        continue;
      }
      b.vel.y -= 18.5 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);

      // Elongate droplet along flight direction for kinetic splatter read
      const spd = b.vel.length();
      if (spd > 0.4) {
        _vecA.copy(b.vel).divideScalar(spd);
        _quat.setFromUnitVectors(_up, _vecA);
        b.mesh.quaternion.copy(_quat);
        const stretch = Math.min(3.6, 0.95 + spd * 0.18);
        b.mesh.scale.set(b.size * 0.68, b.size * stretch, b.size * 0.68);
      }

      const dropGroundY = groundHeightAt(b.mesh.position.x, b.mesh.position.z, this.arenaRadius, this.settings.arenaStyle);
      if (b.mesh.position.y <= dropGroundY + 0.03) {
        if (Math.random() < 0.56) {
          this.spawnBloodDecal(b.mesh.position, b.color, 0.48 + b.size * 0.55);
        }
        this.scene.remove(b.mesh);
        b.mesh.visible = false;
        this.bloodDropPool.push(b.mesh);
        this.bloodDrops.splice(i, 1);
        continue;
      }
      (b.mesh.material as THREE.MeshStandardMaterial).opacity = Math.min(1, (1 - b.life / b.maxLife) * 1.6);
    }
  }

  private spawnCritShockwave(origin: THREE.Vector3, maxRadius: number, maxLife = 0.34): void {
    if (this.critWaves.length > 10) {
      const oldest = this.critWaves.shift();
      if (oldest) {
        this.scene.remove(oldest.group);
        oldest.group.visible = false;
        this.critWavePool.push({
          group: oldest.group,
          outerRing: oldest.outerRing,
          innerRing: oldest.innerRing,
          core: oldest.core,
        });
      }
    }

    let pooled = this.critWavePool.pop();
    if (!pooled) {
      const group = new THREE.Group();
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xffd858,
        map: this.tex.shockRing,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xff4828,
        map: this.tex.shockRing,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xfff8dc,
        map: this.tex.muzzleStar,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const outerRing = new THREE.Mesh(this.critRingGeo, outerMat);
      const innerRing = new THREE.Mesh(this.critRingGeo, innerMat);
      innerRing.position.z = 0.02;
      const core = new THREE.Mesh(this.critCoreGeo, coreMat);
      core.position.z = 0.04;
      group.add(outerRing, innerRing, core);
      pooled = { group, outerRing, innerRing, core };
    } else {
      (pooled.outerRing.material as THREE.MeshBasicMaterial).opacity = 0.96;
      (pooled.innerRing.material as THREE.MeshBasicMaterial).opacity = 0.9;
      (pooled.core.material as THREE.MeshBasicMaterial).opacity = 0.95;
      pooled.outerRing.scale.setScalar(0.25);
      pooled.innerRing.scale.setScalar(0.18);
      pooled.core.scale.setScalar(0.3);
      pooled.core.rotation.z = Math.random() * Math.PI * 2;
      pooled.group.visible = true;
    }

    pooled.group.position.copy(origin);
    pooled.group.lookAt(this.camera.position);
    this.scene.add(pooled.group);
    this.critWaves.push({
      group: pooled.group,
      outerRing: pooled.outerRing,
      innerRing: pooled.innerRing,
      core: pooled.core,
      life: 0,
      maxLife,
      maxRadius,
    });
  }

  private lootMarks(): NonNullable<HudSnapshot['lootMarks']> {
    if(this.phase!=='playing')return [];
    this.camera.updateMatrixWorld();
    const marks:NonNullable<HudSnapshot['lootMarks']>=[];
    for(const drop of this.weaponDrops){
      if(drop===this.nearWeaponDrop)continue;
      const d=drop.pos.distanceTo(this.playerPos);
      if(d>32)continue;
      const y=drop.pos.y+2.55,eye=this.camera.position;
      if(this.arena.colliders.some(c=>segmentVsArenaCollider(eye.x,eye.y,eye.z,drop.pos.x,drop.pos.y+1.4,drop.pos.z,0,c)))continue;
      _proj.set(drop.pos.x,y,drop.pos.z).project(this.camera);
      if(_proj.z<0||_proj.z>1||Math.abs(_proj.x)>.84||Math.abs(_proj.y)>.80)continue;
      marks.push({weapon:drop.spec.weapon,x:50+50*_proj.x,y:50-50*_proj.y,distance:Math.round(d)});
    }
    return marks;
  }

  private attackWarning(): NonNullable<HudSnapshot['attackWarning']>|null {
    if(this.phase!=='playing'||this.trainingMode)return null;
    let chosen:NonNullable<HudSnapshot['attackWarning']>|null=null,best=Infinity;
    for(const enemy of this.enemies){
      const response=threatResponse(enemy.kind,enemy.chargeState,enemy.actionTimer,enemy.shielded);
      if(!response||enemy.staggerTimer>0)continue;
      const dx=this.playerPos.x-enemy.pos.x,dz=this.playerPos.z-enemy.pos.z,d=Math.hypot(dx,dz);
      if(d>(response==='cover'?24:response==='side'?17:8)||this.blockedByCover(enemy.pos,this.playerPos,1))continue;
      if(response==='side'&&enemy.chargeDir.x*dx+enemy.chargeDir.z*dz<d*.15)continue;
      // Urgent close attacks beat distant windups, stable ID ties.
      const priority=d+(response==='cover'?5:0)+enemy.id*.00001;
      if(priority<best){best=priority;chosen={kind:enemy.kind,response,direction:portalDirection(this.yaw,this.playerPos,enemy.pos).direction,distance:Math.round(d)};}
    }
    return chosen;
  }

  private healthMarks(): HudSnapshot['healthMarks'] {
    if (this.phase !== 'playing' || !this.settings.showEnemyHealth) return [];
    this.camera.updateMatrixWorld();
    const marks: HudSnapshot['healthMarks'] = [];
    const eye = this.camera.position;
    for (const e of this.enemies) {
      const info = ENEMY_INFO[e.kind];
      if (info.isBoss || e.hp <= 0 || (e.kind === 'mimic' && !e.mimicRevealed)) continue;
      const d2 = e.pos.distanceToSquared(eye);
      if (d2 > 38*38) continue;
      const [bottom,top] = getEnemyVerticalBounds(e.kind,e.pos.y,info.height);
      const mid = (bottom+top)*.5;
      _proj.set(e.pos.x,mid,e.pos.z).project(this.camera);
      if (_proj.z < 0 || _proj.z > 1 || Math.abs(_proj.x) > .94) continue;
      const focus = Math.hypot(_proj.x * this.camera.aspect, _proj.y) < .24;
      if (!focus && e.hp >= e.maxHp && d2 > 14*14) continue;
      _proj.set(e.pos.x,top+.18,e.pos.z).project(this.camera);
      if (_proj.y > .84 || _proj.y < -.65) continue;
      if (this.arena.colliders.some(c=>segmentVsArenaCollider(eye.x,eye.y,eye.z,e.pos.x,mid,e.pos.z,0,c))) continue;
      marks.push({id:e.id, x:50+50*_proj.x, y:50-50*_proj.y, fraction:Math.min(1,e.hp/e.maxHp),
        shield:e.shielded || this.isProtectedByProphet(e), focus});
    }
    marks.sort((a,b)=>Number(b.focus)-Number(a.focus) || a.fraction-b.fraction);
    const visible: typeof marks = [];
    for (const mark of marks) {
      if (visible.some(m=>Math.abs(mark.x-m.x)*this.camera.aspect < 9 && Math.abs(mark.y-m.y) < 3)) continue;
      visible.push(mark);
      if (visible.length === (this.effectiveTouch ? 5 : 8)) break;
    }
    return visible;
  }

  private emitHud(): void {
    const t = COPY[this.settings.lang];
    let boss: HudSnapshot['activeBoss'] = null;
    for (const e of this.enemies) {
      if (ENEMY_INFO[e.kind].isBoss) {
        const eyes = e.eyeState?.filter(Boolean).length ?? 0;
        let phaseLabel = e.kind === 'oracleboss' && eyes ? t.bossPhases.exposed :
          (this.settings.lang === 'pl' ? 'CELUJ W OKO' : 'AIM FOR THE EYE');
        let windingUp = false;
        if (e.kind === 'veilboss') {
          if (e.chargeState === 1) {
            phaseLabel = t.bossPhases.chargeTell;
            windingUp = true;
          } else if (e.chargeState === 2) phaseLabel = t.bossPhases.charge;
        } else {
          if (e.shielded) phaseLabel = t.bossPhases.shielded;
          else if (e.actionTimer < 0.7) {
            phaseLabel = t.bossPhases.boltTell;
            windingUp = true;
          }
        }
        boss = {
          kind: e.kind,
          hp: Math.max(0, e.hp),
          maxHp: e.maxHp,
          enraged: e.enraged,
          phaseLabel,
          windingUp,
          windupProgress: windingUp ? (e.kind === 'veilboss' ? cardinalAttack(e.phaseCycle,e.enraged).progress
            : THREE.MathUtils.clamp(1 - e.actionTimer / 0.7,0,1)) : 0,
          eyes,
        };
        break;
      }
    }

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const threatDirs: number[] = [];
    const radarBlips: RadarBlip[] = [];
    const radarRange = this.arenaRadius * 0.95;

    let nearestEnemyDist = 999;
    for (const e of this.enemies) {
      const dx = e.pos.x - this.playerPos.x;
      const dz = e.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist < nearestEnemyDist) nearestEnemyDist = dist;
      const dotF = dx * fwdX + dz * fwdZ;
      const dotR = dx * rightX + dz * rightZ;

      if (threatDirs.length < 4 && dist <= 14 && dotF / dist <= 0.6) {
        threatDirs.push(Math.atan2(dotR / dist, dotF / dist));
      }
      if (radarBlips.length < 36) {
        const nx = Math.max(-0.96, Math.min(0.96, dotR / radarRange));
        const ny = Math.max(-0.96, Math.min(0.96, dotF / radarRange));
        radarBlips.push({
          x: nx,
          y: ny,
          type: ENEMY_INFO[e.kind].isBoss ? 'boss' : e.kind === 'prophet' ? 'priest' : 'enemy',
        });
      }
    }
    for (const r of this.relics) {
      const dx = r.pos.x - this.playerPos.x;
      const dz = r.pos.z - this.playerPos.z;
      radarBlips.push({
        x: Math.max(-0.96, Math.min(0.96, (dx * rightX + dz * rightZ) / radarRange)),
        y: Math.max(-0.96, Math.min(0.96, (dx * fwdX + dz * fwdZ) / radarRange)),
        type: 'relic',
      });
    }
    for(const shard of this.cataclysmDrops){
      const dx=shard.pos.x-this.playerPos.x,dz=shard.pos.z-this.playerPos.z;
      radarBlips.push({x:Math.max(-.96,Math.min(.96,(dx*rightX+dz*rightZ)/radarRange)),
        y:Math.max(-.96,Math.min(.96,(dx*fwdX+dz*fwdZ)/radarRange)),type:'shard'});
    }
    for (const wd of this.weaponDrops) {
      const dx = wd.pos.x - this.playerPos.x;
      const dz = wd.pos.z - this.playerPos.z;
      radarBlips.push({
        x: Math.max(-0.96, Math.min(0.96, (dx * rightX + dz * rightZ) / radarRange)),
        y: Math.max(-0.96, Math.min(0.96, (dx * fwdX + dz * fwdZ) / radarRange)),
        type: 'weaponDrop',
      });
    }
    if(!this.trainingMode&&this.goalDefinition().kind==='defend'&&!this.portalActive){
      const dx=this.sealCenter.x-this.playerPos.x,dz=this.sealCenter.z-this.playerPos.z;
      radarBlips.push({x:Math.max(-.96,Math.min(.96,(dx*rightX+dz*rightZ)/radarRange)),
        y:Math.max(-.96,Math.min(.96,(dx*fwdX+dz*fwdZ)/radarRange)),type:'seal'});
    }
    if (!this.trainingMode) {
      const dx = this.arena.portalGroup.position.x - this.playerPos.x;
      const dz = this.arena.portalGroup.position.z - this.playerPos.z;
      radarBlips.push({
        x: Math.max(-0.96, Math.min(0.96, (dx * rightX + dz * rightZ) / radarRange)),
        y: Math.max(-0.96, Math.min(0.96, (dx * fwdX + dz * fwdZ) / radarRange)),
        type: 'portal',
      });
    }
    if (this.arena.secretBroken && !this.secretFound) {
      const dx = this.arena.secretShrine.position.x - this.playerPos.x;
      const dz = this.arena.secretShrine.position.z - this.playerPos.z;
      radarBlips.push({
        x: Math.max(-0.96, Math.min(0.96, (dx * rightX + dz * rightZ) / radarRange)),
        y: Math.max(-0.96, Math.min(0.96, (dx * fwdX + dz * fwdZ) / radarRange)),
        type: 'secret',
      });
    }

    let nextTierTarget: number = ARENA_CONSTANTS.tier2Gems;
    let nextTierProgress = 0;
    if (this.level === 1) {
      nextTierTarget = ARENA_CONSTANTS.tier2Gems;
      nextTierProgress = Math.min(1, this.gems / ARENA_CONSTANTS.tier2Gems);
    } else if (this.level === 2) {
      nextTierTarget = ARENA_CONSTANTS.tier3Gems;
      nextTierProgress = Math.min(1, (this.gems - ARENA_CONSTANTS.tier2Gems) / (ARENA_CONSTANTS.tier3Gems - ARENA_CONSTANTS.tier2Gems));
    } else if (this.level === 3) {
      nextTierTarget = ARENA_CONSTANTS.tier4Charges;
      nextTierProgress = Math.min(1, this.charges / ARENA_CONSTANTS.tier4Charges);
    } else {
      nextTierTarget = ARENA_CONSTANTS.tier4Charges;
      nextTierProgress = 1;
    }

    const rFromCenter = Math.hypot(this.playerPos.x, this.playerPos.z);
    const activeLights =
      5 +
      (this.bossLight.intensity > 0 ? 1 : 0) +
      this.impactLights.filter((s) => s.intensity > 0.05).length +
      this.projLights.filter((p) => p.intensity > 0.05).length;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      film: this.film ? {kind:this.film.kind,duration:this.film.duration} : null,
      healthMarks: this.healthMarks(),
      lootMarks: this.lootMarks(),
      counterFlash: this.counterFlash,
      elapsed: this.elapsed,
      wave: this.wave,
      kills: this.kills,
      score: Math.round(this.score),
      combo: this.combo,
      comboTimer: this.comboTimer,
      overdrive: this.combo >= 10,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      ward: this.ward,
      veilActive: this.veilActive,
      hasteRemaining: this.hasteRemaining,
      gravityRemaining: this.gravityRemaining,
      bloodfuryRemaining: this.bloodfuryRemaining,
      chronoRemaining: this.chronoRemaining,
      novaCharge: Math.max(0, Math.min(1, this.killstreakCount / this.killstreakTarget)),
      novaReady: this.killstreakCount >= this.killstreakTarget,
      killstreak: Math.min(this.killstreakTarget, this.killstreakCount),
      killstreakTarget: this.killstreakTarget,
      killstreakReady: !!this.echoWeapon || this.killstreakCount >= this.killstreakTarget,
      level: this.level,
      gems: this.gems,
      nextTierTarget,
      nextTierProgress,
      charges: this.charges,
      homingEnabled: this.level >= 3,
      focusMode: this.focusMode,
      evolved: this.isWeaponEvolved(),
      weaponMod: this.armory.mods[this.focusMode] ?? 'a',
      weaponAmmo: this.ammoMap[this.focusMode],
      weaponMagSize: FOCUS_META[this.focusMode].magSize,
      reloading: this.reloadingTimer > 0,
      reloadProgress:
        this.reloadingTimer > 0
          ? Math.max(0, Math.min(1, 1 - this.reloadingTimer / Math.max(0.1, this.reloadTotal)))
          : 1,
      mode2Ready: (!secondaryRecipe(this.focusMode,!!relicEvolution(this.focusMode,this.level,this.amulets),this.ammoMap[this.focusMode],this.sanity).ready || (this.reloadingTimer > 0 && this.focusMode !== 'stormorb')) ? 0 :
        Math.max(0, 1 - this.mode2Cooldown / (FOCUS_META[this.focusMode].mode2Cooldown *
          (this.amulets.includes('clockworkCog') ? 0.82 : 1) *
          secondaryRecipe(this.focusMode,!!relicEvolution(this.focusMode,this.level,this.amulets),this.ammoMap[this.focusMode],this.sanity).cooldownScale)),
      dashReady: Math.max(0, Math.min(1, 1 - this.dashCooldown / ARENA_CONSTANTS.dashCooldown)),
      perfectDodgeTimer: this.perfectDodgeTimer,
      edgeWarning: false,
      damageFlash: this.damageFlash,
      hitFlash: this.hitFlash,
      critFlash: this.critFlash,
      headshotFlash: this.headshotFlash,
      pickupFlash: this.pickupFlash,
      enemyCount: this.enemies.length,
      attackWarning:this.attackWarning(),
      centipedeWarning: this.enemies.some(e => e.kind === 'centipede' && e.chargeState === 1 && e.pos.distanceToSquared(this.playerPos) < 400),
      activeBoss: boss,
      weather: {
        kind: this.weatherKind,
        phase: this.weatherPhase,
        remaining: Math.max(0, this.weatherDeadline - this.elapsed),
      },
      perks: { ...this.perks },
      giftChoices: [...this.giftChoices],
      giftReason: this.giftReason,
      amulets: [...this.amulets],
      amuletChoices: [...this.amuletChoices],
      locationId: this.settings.arenaStyle,
      locationIntroBanner: this.locationIntroBanner ? { ...this.locationIntroBanner } : null,
      circleStage: this.circleStage,
      circleNodes: [...this.circleNodes],
      journey: this.journey,
      bellTrace: this.echoMemory.walk && this.bellEcho.root.visible ? {
        lantern: echoStage(this.echoMemory.walk) === 'lantern',
        seconds: Math.max(0, Math.ceil((this.echoMemory.walk.time < 4 ? 4 : 10) - this.echoMemory.walk.time)),
        hits: this.echoMemory.walk.touched.length,
        bearing: this.yaw + Math.atan2(this.bellEcho.position.x - this.playerPos.x, this.playerPos.z - this.bellEcho.position.z),
        range: Math.round(this.bellEcho.position.distanceTo(this.playerPos)),
      } : null,
      gateRemaining: Math.ceil(Math.max(0,this.goalProgress().target-this.goalProgress().value)),
      stageObjective:{...this.goalProgress(),...((this.goalDefinition().kind==='defend')?defenseStatus(this.playerPos,this.sealCenter,this.enemies):{})},
      portalGuide:portalDirection(this.yaw,this.playerPos,this.arena.portalGroup.position),
      sealGuide:portalDirection(this.yaw,this.playerPos,this.sealCenter),
      runMode:this.runConfig.mode,dailyTrial:dailyChallenge(this.currentSeed),
      portalActive: this.portalActive,
      nearPortal: this.portalReachable(),
      secretFound: this.secretFound,
      nearSecret: this.nearSecret,
      activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
      pointerLocked: this.pointerLocked,
      isTouchDevice: this.isTouchDevice,
      controlMode: this.settings.controlMode,
      effectiveTouch: this.effectiveTouch,
      rendererReady: this.rendererReady,
      rendererFailed: this.rendererFailed,
      showDebug: this.showDebug,
      debugInfo: {
        backend: this.backendLabel,
        postPass: this.postPass,
        renderRatio:this.dynamicDpr,renderCeiling:this.maxDynamicDpr,
        shadowResolution:this.renderer.shadowMap.enabled?this.keyLight.shadow.mapSize.x:0,
        software: this.isSoftwareGl,
        p95: this.frames.p95,
        p99: this.frames.p99,
        draws: this.renderer.info.render.drawCalls,
        width: this.renderer.domElement.width,
        height: this.renderer.domElement.height,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        gpuMiB: this.renderer.info.memory.total / 1048576,
        textureMiB: this.renderer.info.memory.texturesSize / 1048576,
        bloomScale: this.bloomNode?.getResolutionScale() ?? 0,
        threeVersion: THREE.REVISION,
        lights: activeLights,
        exposure: this.renderer.toneMappingExposure,
        bloomStrength: this.bloomStrength,
        bloomThreshold: this.bloomThreshold,
        bloomRadius: this.bloomRadius,
        nearestEnemyDist: Math.round(nearestEnemyDist * 10) / 10,
        locationId: this.settings.arenaStyle,
        isTouch: this.effectiveTouch,
      },
      banner: this.banner,
      threatDirs,
      radarBlips,
      popups: this.popups.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        val: p.val,
        crit: p.crit,
        life: p.life,
        color: p.color,
      })),
      deathReason: this.deathReason,
      bestTime: this.bestTime,
      isNewRecord: this.isNewRecord,
      autoFire: this.settings.autoFire,
      arenaRadius: this.arenaRadius,
      hero: this.runConfig.hero,
      pact: this.runConfig.pact,
      fps: this.currentFps,
      lastEssenceEarned: this.lastEssenceEarned,
      sanity: Math.round(this.sanity),
      mindState: this.mindState,
      inLight: this.inLight,
      litBraziersCount: 0,
      obols: this.obols,
      styleRank: this.getStyleRank(),
      styleProgress: (this.styleScore % 100) / 100,
      canExecute: this.execTargetId !== null,
      executeTargetName: (() => {
        if (this.execTargetId === null) return null;
        const found = this.enemies.find((e) => e.id === this.execTargetId);
        return found ? COPY[this.settings.lang].enemies[found.kind].name : null;
      })(),
      narrator: this.narratorCaption,
      altCharge: Math.max(0, Math.min(1, this.killstreakCount / this.killstreakTarget)),
      altReady: this.killstreakCount >= this.killstreakTarget,
      weaponForgeLevel: this.weaponForgeLevel,
      cursedRelics: this.cursedRelics,
      transmutedCount: this.transmutedCount,
      altarTokens: this.altarTokens,
      shopState: this.shopState ? { ...this.shopState } : null,
      markedCount: this.enemies.reduce((acc, e) => acc + (e.markStacks > 0 ? 1 : 0), 0),
      activeSynergies: [...this.activeSynergies],
      trainingMode: this.trainingMode,
      specialization: this.specialization,
      talentRank:talentMastery(this.runConfig.hero,this.talentActivations).rank,
      talentProgress:this.talentActivations,
      talentNext:talentMastery(this.runConfig.hero,this.talentActivations).next,
      talentSeconds: Math.max(0, Math.ceil(this.talentUntil - this.elapsed)),
      talentCooldown: Math.max(0, Math.ceil(this.talentReadyAt - this.elapsed)),
      reserveAmmo: this.slots.map(s => this.ammoMap[s.weapon]),
      pickedWeapons: this.slots.map(s => s.weapon),
      dropKills: this.dropKills,
      dropSeconds: Math.ceil(this.weaponDropTimer),
      trainingDps: Math.round(
        this.dmgWindowEvents.reduce((sum, ev) => sum + ev.dmg, 0) / 3.0
      ),
      madnessRank: this.runConfig.madnessRank ?? 0,
      postMortem: this.postMortem,
      flashlightOn: this.flashlightOn,
      activeWeaponDrop: this.activeWeaponDrop
        ? {
            weapon: this.activeWeaponDrop.weapon,
            rarity: this.activeWeaponDrop.rarity,
            affix: this.activeWeaponDrop.affix,
          }
        : null,
      eclipseShard: (()=>{const shard=this.nearestShard();if(!shard)return null;
        return {...portalDirection(this.yaw,this.playerPos,shard.pos),seconds:shardSeconds(shard.age),
          ready:this.shardCanActivate(shard),key:(this.settings.bindings?.KeyV??'KeyV').replace('Key','')};
      })(),
      nearWeaponDrop: this.nearWeaponDrop
        ? {
            weapon: this.nearWeaponDrop.spec.weapon,
            rarity: this.nearWeaponDrop.spec.rarity,
            affix: this.nearWeaponDrop.spec.affix,
          }
        : null,
      deathsDoor: this.deathsDoor,
      deathblowResist: this.getDeathblowResistPct(),
      deathsDoorHits: this.deathsDoorHits,
      deathsDoorCinematic: this.deathsDoorCinematic ? { ...this.deathsDoorCinematic } : null,
      supplies: { ...this.supplies },
      curioState: this.curioState
        ? {
            ...this.curioState,
            curios: [...this.curioState.curios],
            resolved: [...this.curioState.resolved],
            supplies: { ...this.supplies },
          }
        : null,
      campState: this.campState
        ? {
            ...this.campState,
            availableRituals: [...this.campState.availableRituals],
            usedRituals: [...this.campState.usedRituals],
            log: [...this.campState.log],
          }
        : null,
      campBuffs: {
        dmgMult: this.bonusDmgMult,
        critBonus: this.campCritBonus,
        reloadMult: this.campReloadMult,
        sanityResist: this.campSanityResist,
        ambushPending: this.campAmbushPending,
      },
    });
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    const el = this.renderer.domElement;
    this.unbindDomEvents(el);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.clearEntities();
    this.emberPool.length = 0;
    for (const s of this.bloodMistPool) (s.material as THREE.Material).dispose();
    this.bloodMistPool = [];
    for (const m of this.bloodDropPool) (m.material as THREE.Material).dispose();
    this.bloodDropPool = [];
    for (const m of this.bloodDecalPool) (m.material as THREE.Material).dispose();
    this.bloodDecalPool = [];
    for (const m of this.shockwavePool) (m.material as THREE.Material).dispose();
    this.shockwavePool = [];
    for (const cw of this.critWavePool) {
      (cw.outerRing.material as THREE.Material).dispose();
      (cw.innerRing.material as THREE.Material).dispose();
      (cw.core.material as THREE.Material).dispose();
    }
    this.critWavePool = [];
    for (const pr of this.projPool) {
      (pr.core.material as THREE.Material).dispose();
      (pr.halo.material as THREE.Material).dispose();
    }
    this.projPool = [];
    for (const sm of this.smokePool) (sm.material as THREE.Material).dispose();
    this.smokePool = [];
    this.scene.remove(this.showcaseHero.group, this.showcaseShaft);
    this.showcaseHero.dispose();
    this.showcaseShaft.geometry.dispose();
    (this.showcaseShaft.material as THREE.Material).dispose();
    this.scene.remove(this.execRing);
    this.execRing.geometry.dispose();
    (this.execRing.material as THREE.Material).dispose();
    this.bellEcho.dispose();
    this.gate.dispose();
    releaseTree(this.scene);
    this.tex.dispose();
    for(const g of this.spellCores.values()) g.dispose();
    this.spellCores.clear();
    for(const g of this.hostileCores.values())g.dispose();this.hostileCores.clear();
    this.projGeo.dispose();
    this.spireGeo.dispose();
    this.orbGeo.dispose();
    this.crownGeo.dispose();
    this.lanceGeo.dispose();
    this.crescentGeo.dispose();
    this.bellWaveGeo.dispose();
    this.boltGeo.dispose();
    this.gemGeo.dispose();
    this.waveGeo.dispose();
    this.flight.dispose();
    this.bloodDropGeo.dispose();
    this.splatterDecalGeo.dispose();
    this.critRingGeo.dispose();
    this.critCoreGeo.dispose();
    this.audio.narrator.stop();
    this.audio.dispose();
    this.releasePasses();
    if (this.rendererReady) {
      this.rendererReady = false;
      try {
        this.renderer.dispose();
      } catch {
        // safe disposal
      }
    }
    if (el.parentNode) el.parentNode.removeChild(el);
  }
}
