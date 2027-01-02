import {threatText} from '../game/arenaEncounters';
import {objectiveLabel,objectiveUnit,directionLabel} from '../game/stageObjectives';
import { relicEvolution, secondaryRecipe } from '../game/combat';
import { TALENTS,masteryDetail } from '../game/heroTalents';
import { DROP_KILLS } from '../game/loadout';
import {
  Brain,
  Clock,
  Coins,
  Compass,
  Flame,
  Pause,
  Repeat,
  RotateCw,
  Shield,
  Skull,
  Sparkles,
  Store,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  FOCUS_META,
  FOCUS_ORDER,
  HERO_META,
  type HudSnapshot,
  type Lang,
  type RadarBlip,
} from '../game/types';
import { COPY } from '../game/i18n';
import { AMULET_DEFS, SYNERGY_MAP, computeActiveAmuletSynergies } from '../game/synergies';
import { RARITY_HEX } from '../game/worldRules';

const ROMAN_MADNESS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

interface HudOverlayProps {
  hud: HudSnapshot;
  lang: Lang;
  muted: boolean;
  showRadar: boolean;
  showDamageNumbers: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onSelectWeapon: (mode: HudSnapshot['focusMode']) => void;
  onCycleWeapon?: () => void;
  onTriggerMode2: () => void;
  onReload: () => void;
  onOpenAltar: () => void;
  onEnterPortal: () => void;
  onToggleLantern?: () => void;
  onPickupWeaponDrop?: () => void;
  onActivateShard?: () => void;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function renderBlip(blip: RadarBlip, idx: number) {
  const cx = 50 + blip.x * 42;
  const cy = 50 - blip.y * 42;
  if (blip.type === 'boss') {
    return (
      <polygon
        key={idx}
        points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`}
        fill="#ffd166"
        stroke="#2a1506"
        strokeWidth="1"
      />
    );
  }
  if(blip.type==='shard')return <g key={idx}><polygon points={`${cx},${cy-5} ${cx+4},${cy} ${cx},${cy+5} ${cx-4},${cy}`} fill="#9c5035" stroke="#e6dac3" strokeWidth="1.4"/></g>;
  if(blip.type==='seal')return <g key={idx}><circle cx={cx} cy={cy} r={5} fill="none" stroke="#dac69d" strokeWidth="1.3"/><circle cx={cx} cy={cy} r={2.2} fill="#dac69d"/></g>;
  if (blip.type === 'portal') {
    return (
      <g key={idx}>
        <circle cx={cx} cy={cy} r={5} fill="none" stroke="#2e8f7b" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r={2.4} fill="#72ffe2" />
      </g>
    );
  }
  if (blip.type === 'secret') {
    return (
      <polygon
        key={idx}
        points={`${cx},${cy - 4.2} ${cx + 1.4},${cy - 1.4} ${cx + 4.2},${cy} ${cx + 1.4},${cy + 1.4} ${cx},${cy + 4.2} ${cx - 1.4},${cy + 1.4} ${cx - 4.2},${cy} ${cx - 1.4},${cy - 1.4}`}
        fill="#ffd166"
      />
    );
  }
  if (blip.type === 'relic') {
    return (
      <polygon
        key={idx}
        points={`${cx},${cy - 4} ${cx + 4},${cy} ${cx},${cy + 4} ${cx - 4},${cy}`}
        fill="#46efff"
      />
    );
  }
  if (blip.type === 'priest') {
    return (
      <g key={idx}>
        <circle cx={cx} cy={cy} r={4.5} fill="none" stroke="#c87cff" strokeWidth="1.2" />
        <circle cx={cx} cy={cy} r={2} fill="#e0a8ff" />
      </g>
    );
  }
  if (blip.type === 'weaponDrop') {
    return (
      <polygon
        key={idx}
        points={`${cx},${cy - 4} ${cx + 3.8},${cy} ${cx},${cy + 4} ${cx - 3.8},${cy}`}
        fill="none"
        stroke="#e0d4bc"
        strokeWidth="0.8"
      />
    );
  }
  if (blip.type === 'gem') {
    return <circle key={idx} cx={cx} cy={cy} r={1.6} fill="#ffb84d" opacity={0.78} />;
  }
  return <circle key={idx} cx={cx} cy={cy} r={2.6} fill="#ff4c32" />;
}

export function HudOverlay({
  hud,
  lang,
  muted,
  showRadar,
  showDamageNumbers,
  onPause,
  onToggleMute,
  onSelectWeapon,
  onCycleWeapon,
  onTriggerMode2,
  onReload,
  onOpenAltar,
  onEnterPortal,
  onToggleLantern,
  onPickupWeaponDrop,
  onActivateShard,
}: HudOverlayProps) {
  const t = COPY[lang];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const boss = hud.activeBoss;
  const fMeta = FOCUS_META[hud.focusMode];
  const heroMeta = HERO_META[hud.hero];
  const activeEvolution = relicEvolution(hud.focusMode,hud.level,hud.amulets);
  const alternate = secondaryRecipe(hud.focusMode,!!activeEvolution,hud.weaponAmmo,hud.sanity);
  const alternateLabel = activeEvolution?.label[lang] ?? t.weaponModes[hud.focusMode].mode2;
  const alternateCost = alternate.sanityCost ? `${alternate.sanityCost} ${lang==='pl'?'POCZYT.':'SANITY'}` : `${alternate.ammoCost} ${lang==='pl'?'AM.':'AMMO'}`;
  const weaponLabel = hud.evolved ? t.evolvedNames[hud.focusMode] : t.focusNames[hud.focusMode];
  const lowAmmo = !hud.reloading && hud.weaponAmmo * 4 <= hud.weaponMagSize;
  const ammoColor = hud.reloading ? '#ffd166' : lowAmmo ? '#ff9468' : fMeta.hex;
  const ammoLabel = hud.weaponAmmo === 0
    ? (lang === 'pl' ? 'PUSTO' : 'EMPTY')
    : `${lowAmmo ? '! ' : ''}${hud.weaponAmmo}/${hud.weaponMagSize}`;
  const progress = hud.level >= 4 ? 'MAX' : (hud.level === 3 ? hud.charges : hud.gems) + '/' + hud.nextTierTarget;
  const currentSlot = hud.pickedWeapons.indexOf(hud.focusMode) + 1;
  const reserveIndex = hud.pickedWeapons.findIndex(mode => mode !== hud.focusMode);
  const reserve = hud.pickedWeapons[reserveIndex];
  const dropProgress = `${hud.dropKills}/${DROP_KILLS} · ${hud.dropSeconds}s`;
  const amuletSynergies = computeActiveAmuletSynergies(hud.amulets);
  const synergizedAmulets = new Set(amuletSynergies.flat());
  const isHighStyle =
    hud.styleRank === 'S' || hud.styleRank === 'SS' || hud.styleRank === 'SSS';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Damage & pickup edge vignettes */}
      {hud.damageFlash > 0.01 && (
        <div
          className="fixed inset-0"
          style={{
            boxShadow: `inset 0 0 110px rgba(204, 27, 36, ${hud.damageFlash * 0.72})`,
          }}
        />
      )}
      {hud.pickupFlash > 0.01 && (
        <div
          className="fixed inset-0"
          style={{
            boxShadow: `inset 0 0 65px rgba(212, 122, 40, ${hud.pickupFlash * 0.34})`,
          }}
        />
      )}
      {hud.critFlash > 0.05 && (
        <div
          className="fixed inset-0"
          style={{
            boxShadow: `inset 0 0 90px rgba(255, 206, 84, ${hud.critFlash * 0.28})`,
          }}
        />
      )}
      {hud.bloodfuryRemaining > 0 && (
        <div
          className="fixed inset-0"
          style={{ boxShadow: 'inset 0 0 78px rgba(204, 27, 36, 0.28)' }}
        />
      )}
      {hud.chronoRemaining > 0 && (
        <div
          className="fixed inset-0"
          style={{ boxShadow: 'inset 0 0 78px rgba(46, 143, 123, 0.28)' }}
        />
      )}
      {hud.mindState === 'affliction' && (
        <div
          className="fixed inset-0"
          style={{ boxShadow: 'inset 0 0 96px rgba(141, 69, 191, 0.36)' }}
        />
      )}
      {hud.mindState === 'virtue' && (
        <div
          className="fixed inset-0"
          style={{ boxShadow: 'inset 0 0 72px rgba(255, 214, 102, 0.2)' }}
        />
      )}
      {hud.deathsDoor && (
        <div
          className="fixed inset-0 animate-pulse"
          style={{
            boxShadow: 'inset 0 0 130px rgba(208, 24, 34, 0.62)',
            animationDuration: '1.1s',
          }}
        />
      )}

        {hud.attackWarning&&<div className="pointer-events-none fixed left-1/2 w-max max-w-[86vw] -translate-x-1/2 border border-[#d28356]/90 bg-[#1b1310]/95 px-3 py-1 text-center text-xs font-bold tracking-wider text-[#f3d9b8]" style={{bottom:'max(5rem,15dvh)'}}>
          <span>{t.enemies[hud.attackWarning.kind].name} · {directionLabel(hud.attackWarning.direction,lang)} · {hud.attackWarning.distance} m</span><br/><span className="text-[#ffc28c]">{threatText(hud.attackWarning.response,lang)}</span>
        </div>}
      {hud.lootMarks?.map((mark,i)=><div key={i} aria-hidden className="pointer-events-none absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
        style={{left:`${mark.x}%`,top:`${mark.y}%`}}>
        <div className="flex items-center gap-1 border border-[#beb19b]/70 bg-[#151312]/90 px-2 py-1 text-[10px] font-semibold text-[#e1d7c3]">
          <span className="text-[#beb19b]">◇</span>{t.focusNames[mark.weapon]} <span className="text-[#a99c86]">{mark.distance} m</span>
        </div><span className="h-2 w-px bg-[#beb19b]/80" />
      </div>)}
      {hud.healthMarks.map(m => <div key={m.id} aria-hidden className="absolute -translate-x-1/2 -translate-y-full"
        style={{left:m.x+'%',top:m.y+'%',width:m.focus?'clamp(48px,8dvh,88px)':'clamp(29px,5dvh,56px)',opacity:m.focus?1:.86}}>
        {m.focus && <div className="text-center text-[10px] font-bold text-amber-50 tabular-nums [text-shadow:0_1px_3px_black,0_0_3px_black]">{Math.ceil(m.fraction*100)}%</div>}
        <div className="border border-black bg-[#180e11] shadow-md" style={{height:m.focus?6:5}}>
          <div className="h-full transition-[width] duration-100" style={{width:m.fraction*100+'%',background:m.shield?'#7fdced':m.fraction<.25?'#ffcd68':'#ff6451'}}/>
        </div>
        {m.shield && <Shield size={12} className="absolute -left-3.5 -bottom-1 text-cyan-200"/>}
      </div>)}
      {hud.counterFlash > 0 && <div className="fixed inset-x-0 top-[56%] text-center text-xs font-bold tracking-widest text-[#9df6ed] [text-shadow:0_2px_5px_black]" style={{opacity:Math.min(1,hud.counterFlash*4)}}>
        {lang === 'pl' ? 'ODBICIE' : 'REFLECTED'}
      </div>}
      {/* Floating damage numbers */}
      {showDamageNumbers &&
        hud.popups.map((p) => (
          <div
            key={p.id}
            className="font-display pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 select-none font-bold tabular-nums"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              opacity: Math.max(0, Math.min(1, p.life * 1.4)),
              color: p.crit ? '#ffe074' : p.color,
              fontSize: p.crit ? '18px' : '13px',
              textShadow: p.crit
                ? '0 2px 10px rgba(0,0,0,0.95), 0 0 12px rgba(255,190,60,0.55)'
                : '0 2px 6px rgba(0,0,0,0.92)',
              transform: `translate(-50%, -50%) scale(${p.crit ? 1.05 + (1 - p.life) * 0.15 : 1})`,
            }}
          >
            {p.val}
          </div>
        ))}

      {hud.edgeWarning && (
        <div className="fixed inset-x-0 top-24 flex justify-center">
          <div className="border border-[#d94b2b]/80 bg-[#1a0a09]/92 px-4 py-1 text-xs font-semibold tracking-[0.22em] text-[#ff9370]">
            {t.edgeWarning}
          </div>
        </div>
      )}

      {/* F3 Telemetry Debug Overlay */}
      {hud.showDebug && (
        <div className="fixed left-3 top-28 z-30 border border-[#2e8f7b]/70 bg-[#08060c]/92 px-3 py-2 font-mono text-[10px] leading-relaxed text-[#a6f5e0] shadow-xl sm:left-4">
          <div className="font-bold tracking-wider text-[#ffd166]">
            [F3] RENDERER TELEMETRY
          </div>
          <div>
            Backend:{' '}
            <strong className={hud.debugInfo.backend === 'WebGPU' ? 'text-[#52ffa0]' : 'text-[#ffb454]'}>
              {hud.debugInfo.backend}
            </strong>{' '}
            · three r{hud.debugInfo.threeVersion} · {hud.debugInfo.software ? 'SW' : 'HW/unknown'}
          </div>
          <div>
            FPS: {hud.fps} · Lights: {hud.debugInfo.lights} · Loc: {hud.debugInfo.locationId}
          </div>
          <div>
            {hud.debugInfo.width}×{hud.debugInfo.height} · Draws {hud.debugInfo.draws} · Geo {hud.debugInfo.geometries} · Tex {hud.debugInfo.textures}
          </div>
          <div>Three.js ≈ {hud.debugInfo.gpuMiB.toFixed(1)} MiB · {lang==='pl'?'Tekstury':'Textures'} {hud.debugInfo.textureMiB.toFixed(1)} MiB</div>
          <div>p95 {hud.debugInfo.p95.toFixed(1)} ms · p99 {hud.debugInfo.p99.toFixed(1)} ms</div>
          <div>DPR {hud.debugInfo.renderRatio.toFixed(2)}/{hud.debugInfo.renderCeiling.toFixed(2)} · Shadow {hud.debugInfo.shadowResolution || 'OFF'}</div>
          <div className={hud.debugInfo.postPass==='fallback'?'text-[#ff9367]':''}>Post FX · {hud.debugInfo.postPass} · Bloom ×{hud.debugInfo.bloomScale}</div>
          <div>
            ACES Exposure: {hud.debugInfo.exposure.toFixed(2)} · Bloom: str{' '}
            {hud.debugInfo.bloomStrength.toFixed(2)} / thr {hud.debugInfo.bloomThreshold.toFixed(2)} / rad{' '}
            {hud.debugInfo.bloomRadius.toFixed(2)}
          </div>
          <div>
            Nearest Enemy:{' '}
            {hud.debugInfo.nearestEnemyDist < 900
              ? `${hud.debugInfo.nearestEnemyDist.toFixed(1)}u`
              : '—'}{' '}
            · Touch: {hud.effectiveTouch ? 'YES' : 'NO'} ({hud.controlMode})
          </div>
          <div className="text-[9px] text-[#8eb8ae]">Toggle WebGL2: ?forceWebGL=true</div>
        </div>
      )}

      {/* Top-left compact run counters */}
      <div className={(boss?'boss-engaged ':'')+"fixed left-3 top-3 flex max-w-[540px] [@media(max-height:540px)]:origin-top-left [@media(max-height:540px)]:scale-[0.78] flex-col gap-2 sm:left-4 sm:top-4"}>
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {!hud.trainingMode && hud.locationId !== 'hub' && (
            <div className="gothic-hud-bar order-last px-2 py-1 text-xs tabular-nums text-[#f3c578]">
              {lang === 'pl' ? 'Zrzut' : 'Drop'} · {dropProgress}
              {!hud.portalActive&&hud.stageObjective&&<div className="mt-1 flex flex-col gap-0.5 text-[#e2d4b8]">
                <b>{objectiveLabel(hud.stageObjective.kind,lang)}</b>
                <span>{Math.floor(hud.stageObjective.value)}/{hud.stageObjective.target} {objectiveUnit(hud.stageObjective.primary,lang)}
                  {hud.stageObjective.killTarget>0&&` · ${hud.stageObjective.kills}/${hud.stageObjective.killTarget} ${lang==='pl'?'pok.':'kills'}`}</span>
                {hud.stageObjective.kind==='secret'&&<span>{lang==='pl'?'lub znajdź ukrytą kapliczkę':'or find the hidden shrine'}</span>}
                {hud.stageObjective.kind==='defend'&&<span className={hud.stageObjective.contested?'text-[#f8a18e]':'text-[#a8d7b6]'}>
                  {hud.stageObjective.contested?(lang==='pl'?'PIECZĘĆ ZAJĘTA':'SEAL CONTESTED'):hud.stageObjective.inside?(lang==='pl'?'RYTUAŁ TRWA':'RITUAL CHARGING'):(lang==='pl'?'WRÓĆ DO PIECZĘCI':'RETURN TO SEAL')}
                  {!hud.stageObjective.inside&&hud.sealGuide&&` · ${hud.sealGuide.distance}m ${directionLabel(hud.sealGuide.direction,lang)}`}</span>}
              </div>}
              {hud.portalGuide&&<div className="mt-1 text-[#a2ddd0]">{hud.portalActive?(lang==='pl'?'OTWARTA BRAMA':'GATE OPEN'):(lang==='pl'?'BRAMA ZAMKNIĘTA':'GATE SEALED')} · {hud.portalGuide.distance}m {directionLabel(hud.portalGuide.direction,lang)}</div>}
            </div>
          )}
          <div className="gothic-hud-bar px-3.5 py-2 sm:px-4">
            <div className="font-display text-lg font-bold tracking-wider text-[#faf0de] tabular-nums sm:text-xl">
              {formatTime(hud.elapsed)}
            </div>
            <div className="text-[11px] font-bold tracking-[0.14em] text-[#e6b162]">
              {t.wave} {hud.wave} · {t.arenas[hud.locationId].label}
            </div>
          </div>
          <div className="gothic-hud-bar px-3 py-2 text-xs sm:text-[13px] tabular-nums">
            <div className="flex items-center gap-2 text-[#f3eadc]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#bfb09e]">
                {t.kills}
              </span>
              <span className="font-bold">{hud.kills}</span>
            </div>
            <div className="flex items-center gap-2 text-[#f0c578]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#bfb09e]">
                {t.score}
              </span>
              <span className="font-bold">{hud.score}</span>
            </div>
          </div>
          {hud.combo >= 3 && (
            <div
              className="gothic-hud-bar px-3.5 py-2 text-center"
              style={{
                borderColor: hud.overdrive ? '#ffd166' : 'rgba(212,122,40,0.75)',
                backgroundColor: hud.overdrive ? 'rgba(42,22,8,0.94)' : 'rgba(27,11,8,0.92)',
              }}
            >
              <div
                className="font-display text-lg font-bold tabular-nums"
                style={{ color: hud.overdrive ? '#ffe074' : '#ff9d57' }}
              >
                {hud.combo}x
              </div>
              <div className="text-[10px] font-bold tracking-[0.14em] text-[#f5d0a8]">
                {hud.overdrive ? t.overdrive : t.combo}
              </div>
              <div className="mt-1 h-1 w-full bg-[#2e1612]">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.comboTimer / 3.2) * 100))}%`,
                    backgroundColor: hud.overdrive ? '#ffd166' : '#d47a28',
                  }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em]">
          <span
            className="border bg-[#0c0910]/82 px-2 py-0.5 text-[#efe7db]"
            style={{ borderColor: `${heroMeta.accentHex}70` }}
          >
            <span
              className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
              style={{ backgroundColor: heroMeta.accentHex }}
            />
            {hud.talentSeconds > 0
              ? <span className="text-[#ffe099]">{TALENTS[hud.hero].name[lang]} · {hud.talentSeconds}s</span>
              : <>{t.heroes[hud.hero].name}{hud.talentCooldown > 0 && <span className="text-stone-400"> · {hud.talentCooldown}s</span>}</>}
            <span className="ml-1 text-[#aeb6a1]" title={TALENTS[hud.hero].effect[lang]+' · '+masteryDetail(hud.hero,hud.talentProgress,lang)}>{hud.talentRank>=2?'III MAX':(['I','II'][hud.talentRank]??'I')+' · '+hud.talentProgress+'/'+hud.talentNext}</span>
          </span>
          {hud.pact !== 'none' && (
            <span className="border border-[#d64b33]/55 bg-[#1c0c0a]/88 px-2 py-0.5 text-[#ff9e85]">
              {t.pacts[hud.pact].name}
            </span>
          )}
          <span className="inline-flex items-center gap-1 border border-[#ffd166]/45 bg-[#1b140b]/88 px-2 py-0.5 text-[#ffe196] tabular-nums">
            <Coins className="h-3 w-3 text-[#ffd166]" /> {hud.obols}
          </span>
          <span className="inline-flex items-center gap-1 border border-[#2e8f7b]/55 bg-[#0a1d19]/88 px-2 py-0.5 text-[#8ef7de] tabular-nums">
            <Sparkles className="h-3 w-3 text-[#2e8f7b]" /> {t.amuletsLabel} {hud.amulets.length}/10
          </span>
          {hud.altarTokens > 0 && (
            <button
              type="button"
              onClick={onOpenAltar}
              className="pointer-events-auto inline-flex cursor-pointer items-center gap-1 border border-[#b975ff]/75 bg-[#1d102b]/92 px-2 py-0.5 text-[#e6c4ff] transition-colors hover:bg-[#2f1a45] tabular-nums"
              title={`${t.blackAltar} (B)`}
            >
              <Store className="h-3 w-3 text-[#d096ff]" />{' '}
              {hud.effectiveTouch ? `${t.altar} ×${hud.altarTokens}` : `[B] ${t.altar} ×${hud.altarTokens}`}
            </button>
          )}
          {hud.cursedRelics > 0 && (
            <span className="inline-flex items-center gap-1 border border-[#e04232]/55 bg-[#220c10]/88 px-1.5 py-0.5 text-[#ff9f94] tabular-nums">
              <Skull className="h-2.5 w-2.5" /> {hud.cursedRelics}
            </span>
          )}
          {hud.madnessRank > 0 && (
            <span className="inline-flex items-center gap-1 border border-[#e04232]/70 bg-[#260c12]/90 px-2 py-0.5 text-[#ff9c94] tabular-nums">
              {t.madnessLabel} {ROMAN_MADNESS[hud.madnessRank] ?? hud.madnessRank}
            </span>
          )}
          {hud.activeEvent && (
            <span className="inline-flex items-center gap-1 border border-[#cc1b24]/75 bg-[#260b10]/92 px-2 py-0.5 text-[#ffb4b8] tabular-nums">
              <Flame className="h-3 w-3 text-[#ff5640]" />
              {t.events[hud.activeEvent.id].name} · {Math.ceil(hud.activeEvent.remaining)}s
            </span>
          )}
          {hud.perfectDodgeTimer > 0 && (
            <span className="border border-[#46efff]/75 bg-[#08242c]/92 px-2 py-0.5 text-[#8cf8ff]">
              {t.perfectDodgeLabel}
            </span>
          )}
          {hud.trainingMode && (
            <span className="inline-flex items-center gap-1.5 border border-[#46efff]/70 bg-[#0d242c]/92 px-2 py-0.5 text-[#a4f6ff] tabular-nums">
              {t.trainingBtn} · {t.trainingDps}: {hud.trainingDps}
            </span>
          )}
          {hud.activeSynergies.length > 0 && (
            <span
              className="inline-flex items-center gap-1 border border-[#52ffa0]/55 bg-[#092018]/90 px-2 py-0.5 text-[#8cffc4]"
              title={hud.activeSynergies.map((id) => SYNERGY_MAP[id].name[lang]).join(' · ')}
            >
              <Sparkles className="h-3 w-3 text-[#52ffa0]" />
              {SYNERGY_MAP[hud.activeSynergies[0]].name[lang]}
              {hud.activeSynergies.length > 1 ? ` +${hud.activeSynergies.length - 1}` : ''}
            </span>
          )}
          <span
            className="inline-flex items-center gap-1 border bg-[#0c0910]/88 px-2 py-0.5 tabular-nums"
            style={{
              borderColor:
                hud.mindState === 'virtue'
                  ? 'rgba(255,209,102,0.75)'
                  : hud.mindState === 'affliction'
                    ? 'rgba(185,56,255,0.75)'
                    : hud.inLight
                      ? 'rgba(255,184,76,0.55)'
                      : 'rgba(140,120,160,0.4)',
              color:
                hud.mindState === 'virtue'
                  ? '#ffe48f'
                  : hud.mindState === 'affliction'
                    ? '#e29eff'
                    : hud.inLight
                      ? '#ffd588'
                      : '#cfc3dc',
            }}
          >
            {hud.inLight ? <Sun className="h-3 w-3 text-[#ffd166]" /> : <Brain className="h-3 w-3" />}
            {hud.sanity}
            <span className="hidden sm:inline">
              · {hud.mindState !== 'neutral' ? t.mindStates[hud.mindState] : hud.inLight ? t.inLight : t.inDark}
            </span>
          </span>
          <button
            type="button"
            onClick={onToggleLantern}
            aria-label={t.flashlightLabel}
            title={`${t.flashlightLabel} (L)`}
            className={`pointer-events-auto inline-flex cursor-pointer items-center gap-1 border px-2.5 py-0.5 text-[11px] font-bold tracking-[0.1em] transition-colors ${
              hud.flashlightOn
                ? 'border-[#ffd166] bg-[#2d1c08]/95 text-[#ffe594] shadow-[0_0_10px_rgba(255,209,102,0.35)]'
                : 'border-[#c9964e]/40 bg-[#0c0910]/90 text-[#a8988a] hover:border-[#c9964e]/75 hover:text-[#e6d6bc]'
            }`}
          >
            <Sun className={`h-3.5 w-3.5 ${hud.flashlightOn ? 'text-[#ffd166]' : 'text-[#a8988a]'}`} />
            <span>{t.flashlightLabel}</span>
          </button>
          <span
            className="font-display inline-flex items-center gap-1.5 border bg-[#0c0910]/90 px-2.5 py-0.5 tabular-nums"
            style={{
              borderColor: isHighStyle
                ? '#ffd166'
                : hud.styleRank === 'A'
                  ? '#d47a28'
                  : 'rgba(201,150,78,0.4)',
              color: isHighStyle ? '#ffe074' : hud.styleRank === 'A' ? '#ffae66' : '#ebe0ce',
            }}
          >
            {t.style} {hud.styleRank}
            <span className="inline-block h-1.5 w-9 bg-[#251b2c]">
              <span
                className="block h-full"
                style={{
                  width: `${Math.round(hud.styleProgress * 100)}%`,
                  backgroundColor: isHighStyle ? '#ffd166' : '#d47a28',
                }}
              />
            </span>
          </span>
        </div>
      </div>

      {/* Top-right compact controls + tactical radar */}
      <div className="fixed right-3 top-3 flex flex-col items-end gap-2 sm:right-4 sm:top-4 sm:gap-2.5">
        <div className="pointer-events-auto flex items-center gap-2">
          {hud.weather.phase !== 'clear' && hud.weather.kind !== 'none' && (
            <div className="gothic-hud-bar pointer-events-none px-3 py-1.5 text-[11px] font-bold tracking-[0.14em] text-[#efe2ce]">
              {t.weather[hud.weather.kind]}
            </div>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
            className="gothic-btn flex h-10 w-10 cursor-pointer items-center justify-center text-[#efe0c8] transition-colors hover:text-white"
            title="Audio"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label={t.paused}
            className="gothic-btn flex h-10 w-10 cursor-pointer items-center justify-center text-[#efe0c8] transition-colors hover:text-white"
            title={t.paused}
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>

        {showRadar && (
          <div className="relative h-20 w-20 rounded-full border border-[#c9964e]/55 bg-[#09070c]/90 shadow-[0_8px_24px_rgba(0,0,0,0.72)] sm:h-28 sm:w-28">
            <svg viewBox="0 0 100 100" className="h-full w-full">
              <defs>
                <clipPath id="radarClip">
                  <circle cx="50" cy="50" r="46" />
                </clipPath>
              </defs>
              <g clipPath="url(#radarClip)">
                <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(217,75,43,0.34)" strokeWidth="1" strokeDasharray="3 3" />
                <circle cx="50" cy="50" r="24" fill="none" stroke="rgba(201,150,78,0.16)" strokeWidth="0.8" />
                <line x1="50" y1="4" x2="50" y2="96" stroke="rgba(201,150,78,0.1)" strokeWidth="0.7" />
                <line x1="4" y1="50" x2="96" y2="50" stroke="rgba(201,150,78,0.1)" strokeWidth="0.7" />
                <path d="M50,50 L24,8 A48,48 0 0,1 76,8 Z" fill="rgba(227,168,88,0.09)" />
                {hud.radarBlips.map(renderBlip)}
                <polygon points="50,45 53.5,53 50,51 46.5,53" fill="#f5ebd8" />
              </g>
            </svg>
          </div>
        )}
      {hud.eclipseShard&&!hud.effectiveTouch&&<div className="w-max max-w-[46vw] border border-[#a88360] bg-[#17110f]/95 px-3 py-1.5 text-center text-xs text-[#e6dac3]">
        <div className="font-bold">{lang==='pl'?'ODŁAMEK ZAĆMIENIA':'ECLIPSE SHARD'} · {hud.eclipseShard.seconds}s</div>
        {hud.eclipseShard.ready?<><span className="block text-[10px]">{lang==='pl'?'Furia 7s · Chrono 6s · +15 PŻ':'Fury 7s · Chrono 6s · +15 HP'}</span>
          {!hud.effectiveTouch?<button type="button" onClick={onActivateShard} className="pointer-events-auto min-h-8 font-bold text-[#e7b784]">[{hud.eclipseShard.key}] {lang==='pl'?'Wywołaj Szał':'Unleash Surge'}</button>:
          <span className="block">{lang==='pl'?'Użyj przycisku Szał':'Use Surge button'}</span>}</>:<span>{hud.eclipseShard.distance}m · {directionLabel(hud.eclipseShard.direction,lang)}</span>}
      </div>}

      </div>

      {hud.effectiveTouch&&hud.eclipseShard&&!hud.eclipseShard.ready&&<div className="pointer-events-none fixed left-1/2 top-[15%] max-w-[43vw] -translate-x-1/2 border border-[#a88360] bg-[#17110f]/95 px-2 py-1 text-center text-[10px] text-[#e6dac3]">
        {lang==='pl'?'ODŁAMEK':'SHARD'} · {hud.eclipseShard.seconds}s · {hud.eclipseShard.distance}m {directionLabel(hud.eclipseShard.direction,lang)}
      </div>}

      {/* Boss bar top-center */}
      {boss && (
        <div className="fixed inset-x-0 mx-auto w-[min(460px,48vw)] top-[max(0.4rem,env(safe-area-inset-top))]">
          <div className="gothic-hud-bar px-4 py-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-1 text-[10px] sm:text-xs font-bold tracking-[0.06em]">
              <span className="font-display text-[#faf0de]">
                {t.bossNames[boss.kind as 'veilboss' | 'oracleboss']}
              </span>
              <span className={boss.windingUp || boss.enraged ? 'text-[#ff7854]' : 'text-[#89d6e8]'}>
                {boss.phaseLabel}{boss.eyes > 0 && ' · ' + boss.eyes + '/6'}
              </span>
            </div>
            {boss.windingUp && <div className="mb-1 h-1 bg-[#3a1c17]">
              <div className="h-full bg-[#ffb45c]" style={{width: boss.windupProgress*100+'%'}} />
            </div>}
            <div className="relative h-3.5 w-full bg-[#241920]">
              <span className="absolute inset-y-0 left-[35%] w-px bg-amber-100/80" />
              <span className="absolute inset-0 text-center text-[10px] font-bold leading-[14px] text-white tabular-nums [text-shadow:0_1px_3px_black,0_0_3px_black]">
                {Math.ceil(boss.hp)} / {Math.ceil(boss.maxHp)} HP
              </span>
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%`,
                  background: boss.enraged
                    ? '#cc1b24'
                    : boss.kind === 'oracleboss'
                      ? '#2e8f7b'
                      : '#d47a28',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Location Lore Intro Toast */}
      {hud.locationIntroBanner && hud.banner?.tone !== 'crimson' && !boss && (
        <div className="pointer-events-none fixed inset-x-0 top-36 min-[1560px]:top-20 [@media(max-height:540px)]:top-[27%] z-20 flex justify-center px-4">
          <div className="gothic-hud-bar max-w-lg px-5 py-2.5 text-center">
            <div className="font-display text-sm sm:text-base font-bold tracking-[0.2em] text-[#faf0de]">
              {t.arenas[hud.locationIntroBanner.locationId].label}
            </div>
            <div className="mt-1 text-xs italic text-[#d8cab6] [@media(max-height:540px)]:hidden">
              “{t.arenas[hud.locationIntroBanner.locationId].lore}”
            </div>
          </div>
        </div>
      )}

      {/* Event banner */}
      {hud.banner && (!hud.locationIntroBanner || hud.banner.tone === 'crimson') && (
        <div className="fixed inset-x-0 top-32 flex flex-col items-center xl:top-24">
          <div
            className="border-y px-6 py-2 text-center shadow-lg"
            style={{
              backgroundColor: 'rgba(10, 7, 12, 0.92)',
              borderColor:
                hud.banner.tone === 'crimson'
                  ? 'rgba(204, 27, 36, 0.8)'
                  : hud.banner.tone === 'cyan'
                    ? 'rgba(46, 143, 123, 0.8)'
                    : hud.banner.tone === 'emerald'
                      ? 'rgba(46, 143, 123, 0.8)'
                      : 'rgba(212, 122, 40, 0.8)',
            }}
          >
            <div className="font-display text-sm sm:text-base font-bold tracking-[0.2em] text-[#faf0de]">
              {hud.banner.text}
            </div>
            {hud.banner.subtext && (
              <div className="mt-0.5 text-xs tracking-[0.14em] text-[#d6c8b6]">
                {hud.banner.subtext}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Center Reticle + hitmarker + Portal / Secret prompts */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        {hud.bellTrace && !hud.attackWarning && !(hud.attackWarning===undefined&&hud.centipedeWarning) && (
          <div className="pointer-events-none absolute bottom-12 left-1/2 flex w-max -translate-x-1/2 items-center gap-2 border-y border-current/40 bg-black/70 px-3 py-1 text-[11px] font-bold tracking-wider tabular-nums"
            style={{color:hud.journey.vow==='bind' ? '#ffd893' : '#9df2e3'}}>
            <span className="font-display text-sm">XIII</span>
            <span>{hud.bellTrace.lantern ? (lang==='pl'?'WRÓĆ PO ŚWIATŁO':'CLAIM THE LIGHT') :
              (lang==='pl'?'ŚLAD IWA':'IVO’S TRAIL') + ' · ' + hud.bellTrace.hits}</span>
            {hud.bellTrace.range > 1 && <><span style={{transform:'rotate('+hud.bellTrace.bearing+'rad)'}}>↑</span>{hud.bellTrace.range} m</>}
            <span>{hud.bellTrace.seconds} s</span>
          </div>
        )}
        {hud.attackWarning===undefined && hud.centipedeWarning && <div className="pointer-events-none absolute bottom-12 left-1/2 w-max max-w-[80vw] -translate-x-1/2 border border-[#ff6935]/80 bg-[#160c0a]/95 px-3 py-1 text-center text-xs font-bold tracking-wider text-[#ffbc87]">{lang === 'pl' ? 'SZARŻA · UNIK W BOK' : 'CHARGE · DODGE SIDEWAYS'}</div>}
        {hud.threatDirs.map((ang, idx) => (
          <div
            key={idx}
            className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2"
            style={{ transform: `translate(-50%, -50%) rotate(${ang}rad)` }}
          >
            <div className="mx-auto h-1.5 w-4 rounded-b-full bg-[#ff4b2b]/85" />
          </div>
        ))}

        {hud.critFlash > 0.04 && (
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{
              borderColor: `rgba(255, 222, 102, ${Math.min(1, hud.critFlash)})`,
              boxShadow: `0 0 18px rgba(255, 118, 42, ${hud.critFlash * 0.75})`,
              transform: `translate(-50%, -50%) scale(${0.55 + (1 - hud.critFlash) * 2.1})`,
            }}
          />
        )}

        {hud.headshotFlash > 0.04 && (
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2"
            style={{
              borderColor: `rgba(255, 92, 68, ${Math.min(1, hud.headshotFlash)})`,
              boxShadow: `0 0 22px rgba(255, 56, 38, ${hud.headshotFlash * 0.85}), inset 0 0 10px rgba(255, 232, 198, ${hud.headshotFlash * 0.45})`,
              transform: `translate(-50%, -50%) rotate(45deg) scale(${0.8 + (1 - hud.headshotFlash) * 1.45})`,
            }}
          />
        )}

        <div
          className="h-3 w-3 rotate-45 border transition-transform duration-75"
          style={{
            borderColor:
              hud.headshotFlash > 0.15
                ? '#ff5240'
                : hud.critFlash > 0.15
                  ? '#ffdf68'
                  : hud.hitFlash > 0.15
                    ? '#ff6430'
                    : hud.evolved
                      ? '#ffd66b'
                      : fMeta.hex,
            transform: `scale(${1 + hud.hitFlash * 0.45 + hud.critFlash * 0.35 + hud.headshotFlash * 0.4})`,
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            backgroundColor:
              hud.headshotFlash > 0.15
                ? '#ff6c5c'
                : hud.critFlash > 0.15
                  ? '#ffdf68'
                  : '#efe7db',
          }}
        />

        {hud.portalActive && !hud.nearPortal && hud.portalGuide && hud.locationId==='hub'&&<div className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 border border-[#8b9b81] bg-[#121712]/95 px-3 py-1 text-xs text-[#d3e2cf]">{lang==='pl'?'BRAMA':'GATE'} · {hud.portalGuide.distance}m {directionLabel(hud.portalGuide.direction,lang)}</div>}
        {hud.nearPortal && (
          <button
            type="button"
            onClick={onEnterPortal}
            aria-label={t.portalPrompt}
            className="pointer-events-auto absolute left-1/2 top-16 flex -translate-x-1/2 cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#2e8f7b]/90 bg-[#08221d]/95 px-3.5 py-1.5 text-xs font-bold tracking-[0.12em] text-[#8ef7de] shadow-lg hover:bg-[#0e342d]"
          >
            <Compass className="h-3.5 w-3.5 text-[#2e8f7b]" />
            <span>{t.portalPrompt}</span>
          </button>
        )}

        {hud.nearSecret && !hud.secretFound && (
          <div className="pointer-events-none absolute left-1/2 top-24 -translate-x-1/2 whitespace-nowrap border border-[#d47a28]/75 bg-[#1a0f08]/94 px-3 py-1 text-xs font-semibold tracking-[0.12em] text-[#ffd498]">
            {t.secretPrompt}
          </div>
        )}

        {hud.nearWeaponDrop && (
          <button
            type="button"
            onClick={onPickupWeaponDrop}
            className="pointer-events-auto absolute left-1/2 top-28 flex w-max max-w-[92vw] -translate-x-1/2 cursor-pointer items-center gap-1.5 whitespace-normal border px-3.5 py-1.5 text-xs font-bold tracking-[0.12em] shadow-xl transition-all hover:scale-105"
            style={{
              borderColor: '#b2a38c',
              backgroundColor: 'rgba(14, 10, 18, 0.96)',
              color: '#e1d7c3',
              boxShadow: '0 4px 12px #080708aa',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {!hud.effectiveTouch ? '[T] ' : ''}
              {hud.pickedWeapons.length === 2
                ? (lang === 'pl' ? 'Wymień' : 'Replace')
                : (lang === 'pl' ? 'Podnieś' : 'Take')}
              {hud.pickedWeapons.length === 2 && (
                <span className="text-stone-200"> {currentSlot}/2 · {weaponLabel} ({hud.weaponAmmo}/{hud.weaponMagSize})</span>
              )}
              <span className="block">
                {hud.pickedWeapons.length === 2 && '→ '}
                {t.rarities[hud.nearWeaponDrop.rarity]} {t.focusNames[hud.nearWeaponDrop.weapon]} ({t.affixes[hud.nearWeaponDrop.affix].name})
              </span>
            </span>
          </button>
        )}
      </div>

      {/* Narrator safe-area subtitle caption */}
      {hud.narrator && (
        <div className="fixed inset-x-0 bottom-28 flex justify-center px-4 sm:bottom-28 [@media(max-height:540px)]:bottom-[22%]">
          <div
            className="max-w-xl border-x-2 bg-[#09070d]/88 px-4 py-1.5 text-center text-xs italic tracking-wide text-[#efe6d8] sm:text-sm"
            style={{
              borderColor:
                hud.narrator.tone === 'violet'
                  ? '#8d45bf'
                  : hud.narrator.tone === 'crimson'
                    ? '#cc1b24'
                    : hud.narrator.tone === 'cyan'
                      ? '#2e8f7b'
                      : '#d47a28',
            }}
          >
            “{hud.narrator.text}”
          </div>
        </div>
      )}

      {/* Desktop Pointer lock subtle hint (NEVER shown on touch devices!) */}
      {!hud.pointerLocked && !hud.effectiveTouch && hud.phase === 'playing' && (
        <div className="fixed inset-x-0 bottom-28 flex justify-center sm:bottom-[156px]">
          <div className="border border-[#c9964e]/35 bg-[#0b080e]/88 px-3 py-1 text-[11px] tracking-[0.1em] text-[#d9ccb8]">
            {t.clickToLock}
          </div>
        </div>
      )}

      {/* Bottom HUD bar: slim touch layout vs full desktop layout */}
      {hud.effectiveTouch ? (
        <div
          className="fixed inset-x-0 mx-auto flex w-[min(390px,94vw)] flex-col gap-1.5"
          style={{ bottom: 'max(0.45rem, env(safe-area-inset-bottom))' }}
        >
          {(hud.bloodfuryRemaining > 0 ||
            hud.chronoRemaining > 0 ||
            hud.hasteRemaining > 0 ||
            hud.gravityRemaining > 0 ||
            hud.evolved) && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold tracking-[0.08em]">
              {hud.evolved && (
                <span className="border border-[#ffd166]/70 bg-[#261b08]/94 px-2 py-0.5 text-[#ffe18c]">
                  {t.evolved}
                </span>
              )}
              {hud.bloodfuryRemaining > 0 && (
                <span className="flex items-center gap-1 border border-[#cc1b24]/65 bg-[#260b0b]/94 px-2 py-0.5 text-[#ff9888] tabular-nums">
                  <Flame className="h-3 w-3" /> {Math.ceil(hud.bloodfuryRemaining)}s
                </span>
              )}
              {hud.chronoRemaining > 0 && (
                <span className="flex items-center gap-1 border border-[#2e8f7b]/65 bg-[#072020]/94 px-2 py-0.5 text-[#84fff4] tabular-nums">
                  <Clock className="h-3 w-3" /> {Math.ceil(hud.chronoRemaining)}s
                </span>
              )}
              {hud.hasteRemaining > 0 && (
                <span className="flex items-center gap-1 border border-[#ffbf38]/60 bg-[#201607]/94 px-2 py-0.5 text-[#ffd570] tabular-nums">
                  <Wind className="h-3 w-3" /> {Math.ceil(hud.hasteRemaining)}s
                </span>
              )}
              {hud.gravityRemaining > 0 && (
                <span className="flex items-center gap-1 border border-[#8d45bf]/60 bg-[#190c24]/94 px-2 py-0.5 text-[#d7adff] tabular-nums">
                  <Sparkles className="h-3 w-3" /> {Math.ceil(hud.gravityRemaining)}s
                </span>
              )}
            </div>
          )}

          <div className="gothic-hud-bar pointer-events-auto flex flex-col gap-1.5 px-3 py-2">
            {/* Compact HP + Killstreak charge row */}
            <div className="flex items-center gap-2.5">
              <div className="flex-1">
                <div className="mb-0.5 flex items-center justify-between text-[11px] font-bold tracking-[0.1em] tabular-nums">
                  <span className={hud.deathsDoor ? 'text-[#ff6a5f]' : 'text-[#f0b4a2]'}>
                    {hud.deathsDoor
                      ? lang === 'pl'
                        ? `WROTA (${hud.deathblowResist}%)`
                        : `DOOR (${hud.deathblowResist}%)`
                      : 'HP'}
                  </span>
                  <span className={hud.deathsDoor ? 'text-[#ffb4a8]' : 'text-[#faf0de]'}>
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className={`h-2 w-full ${hud.deathsDoor ? 'bg-[#3d0a0e]' : 'bg-[#241214]'}`}>
                  <div
                    className={`h-full transition-all duration-100 ${hud.deathsDoor ? 'animate-pulse' : ''}`}
                    style={{
                      width: `${hud.deathsDoor ? 100 : hpPct}%`,
                      background: hud.deathsDoor ? '#e62e36' : hpPct < 30 ? '#ff3422' : '#cc1b24',
                    }}
                  />
                </div>
              </div>

              <div role="meter" aria-valuenow={hud.killstreak} aria-valuemin={0} aria-valuemax={hud.killstreakTarget}
                className="flex min-h-[34px] shrink-0 items-center gap-1 border px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] tabular-nums transition-colors"
                style={{
                  borderColor: hud.killstreakReady ? '#ffd166' : 'rgba(201,150,78,0.4)',
                  backgroundColor: hud.killstreakReady ? 'rgba(54,22,10,0.95)' : 'rgba(14,11,18,0.92)',
                  color: hud.killstreakReady ? '#ffe48f' : '#e0d0ba',
                }}
                aria-label={t.nova}
              >
                <Flame className={`h-3.5 w-3.5 ${hud.killstreakReady ? 'text-[#ffae42]' : 'text-[#9e8e80]'}`} />
                <span>
                  AUTO · {hud.killstreak}/{hud.killstreakTarget}
                </span>
              </div>
            </div>

            {/* Tappable Weapon & Ammo badge (cycles weapons) + Reload button */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCycleWeapon}
                className="gothic-inset flex min-h-[38px] min-w-0 flex-1 items-center gap-2 px-2.5 py-1 text-left active:scale-[0.99]"
                aria-label={lang === 'pl' ? 'Zmień broń' : 'Switch weapon'}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: hud.evolved ? '#ffd66b' : fMeta.hex }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 text-[11px] font-bold tracking-[0.06em] tabular-nums">
                    <span
                      className="truncate"
                      style={{ color: hud.evolved ? '#ffd66b' : fMeta.hex }}
                    >
                      {currentSlot}/{hud.pickedWeapons.length} · {weaponLabel} · {progress}
                    </span>
                    <span className="shrink-0" style={{ color: lowAmmo ? ammoColor : '#f5e7cf' }}>
                      {hud.reloading
                        ? `${Math.round(hud.reloadProgress * 100)}%`
                        : ammoLabel}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full bg-[#1a1622]">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${
                          hud.reloading
                            ? hud.reloadProgress * 100
                            : Math.max(
                                0,
                                Math.min(100, (hud.weaponAmmo / Math.max(1, hud.weaponMagSize)) * 100)
                              )
                        }%`,
                        background: ammoColor,
                      }}
                    />
                  </div>
                  {reserve && !hud.trainingMode && (
                    <div className="mt-0.5 flex justify-between gap-1 text-[10px] leading-3 text-stone-300">
                      <span className="truncate">↔ {t.focusNames[reserve]}</span>
                      <span className={`shrink-0 tabular-nums ${hud.reserveAmmo[reserveIndex] === 0 ? 'text-orange-300' : ''}`}>
                        {hud.reserveAmmo[reserveIndex]}/{FOCUS_META[reserve].magSize}
                      </span>
                    </div>
                  )}
                </div>
                <Repeat className="h-4 w-4 shrink-0 text-[#e0aa5c]" />
              </button>

              <button
                type="button"
                onClick={onReload}
                aria-label={lang === 'pl' ? 'Przeładuj' : 'Reload'}
                className="gothic-btn flex h-10 w-10 shrink-0 items-center justify-center text-[#efe0c8] active:scale-95"
              >
                <RotateCw
                  className={`h-4 w-4 ${hud.reloading ? 'animate-spin text-[#ffd166]' : ''}`}
                />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="fixed inset-x-0 mx-auto flex w-[min(920px,96vw)] flex-col gap-1.5"
          style={{ bottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
        >
          {/* Amulets & Relic status row */}
          {(hud.amulets.length > 0 ||
            hud.activeWeaponDrop ||
            hud.veilActive ||
            hud.ward > 0 ||
            hud.hasteRemaining > 0 ||
            hud.gravityRemaining > 0 ||
            hud.bloodfuryRemaining > 0 ||
            hud.chronoRemaining > 0 ||
            hud.autoFire ||
            hud.evolved) && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-semibold tracking-[0.08em]">
              {hud.activeWeaponDrop && (
                <span
                  className="inline-flex items-center gap-1 border bg-[#0f0b16]/94 px-2.5 py-0.5 text-[11px] font-bold tracking-[0.08em]"
                  style={{
                    borderColor: RARITY_HEX[hud.activeWeaponDrop.rarity],
                    color: RARITY_HEX[hud.activeWeaponDrop.rarity],
                    boxShadow: `0 0 8px ${RARITY_HEX[hud.activeWeaponDrop.rarity]}33`,
                  }}
                  title={`${t.rarities[hud.activeWeaponDrop.rarity]} · ${t.affixes[hud.activeWeaponDrop.affix].name}: ${t.affixes[hud.activeWeaponDrop.affix].desc}`}
                >
                  <Sparkles className="h-3 w-3" />
                  {t.rarities[hud.activeWeaponDrop.rarity].toUpperCase()}:{' '}
                  {t.affixes[hud.activeWeaponDrop.affix].name}
                </span>
              )}
              {hud.amulets.map((amId) => {
                const def = AMULET_DEFS[amId];
                const isSyn = synergizedAmulets.has(amId);
                return (
                  <span
                    key={amId}
                    title={`${def.name[lang]} — ${def.desc[lang]}${isSyn ? ` (${def.synergyDesc[lang]})` : ''}`}
                    className="border bg-[#0d0a14]/92 px-2 py-0.5 text-[#f4e8d4]"
                    style={{
                      borderColor: isSyn ? '#ffd166' : `${def.accentHex}88`,
                      boxShadow: isSyn ? `0 0 8px ${def.accentHex}66` : 'none',
                    }}
                  >
                    {def.name[lang]}
                  </span>
                );
              })}
              {hud.evolved && (
                <span className="border border-[#ffd166]/70 bg-[#261b08]/92 px-2 py-0.5 text-[#ffe18c]">
                  {t.evolved}
                </span>
              )}
              {hud.veilActive && (
                <span className="flex items-center gap-1 border border-[#2e8f7b]/70 bg-[#081a20]/92 px-2 py-0.5 text-[#7cf6e0]">
                  <Shield className="h-3 w-3" /> {t.relics.veil}
                </span>
              )}
              {hud.ward > 0 && (
                <span className="flex items-center gap-1 border border-[#d47a28]/60 bg-[#1c130a]/92 px-2 py-0.5 text-[#f0c784]">
                  <Shield className="h-3 w-3" /> {t.perks.ward.name}
                  {hud.ward > 1 ? ` x${hud.ward}` : ''}
                </span>
              )}
              {hud.hasteRemaining > 0 && (
                <span className="flex items-center gap-1 border border-[#ffbf38]/60 bg-[#201607]/92 px-2 py-0.5 text-[#ffd570] tabular-nums">
                  <Wind className="h-3 w-3" /> {t.relics.haste} {Math.ceil(hud.hasteRemaining)}s
                </span>
              )}
              {hud.gravityRemaining > 0 && (
                <span className="flex items-center gap-1 border border-[#8d45bf]/60 bg-[#190c24]/92 px-2 py-0.5 text-[#d7adff] tabular-nums">
                  <Sparkles className="h-3 w-3" /> {t.relics.gravity} {Math.ceil(hud.gravityRemaining)}s
                </span>
              )}
              {hud.bloodfuryRemaining > 0 && (
                <span className="flex items-center gap-1 border border-[#cc1b24]/65 bg-[#260b0b]/92 px-2 py-0.5 text-[#ff9888] tabular-nums">
                  <Flame className="h-3 w-3" /> {t.relics.bloodfury} {Math.ceil(hud.bloodfuryRemaining)}s
                </span>
              )}
              {hud.chronoRemaining > 0 && (
                <span className="flex items-center gap-1 border border-[#2e8f7b]/65 bg-[#072020]/92 px-2 py-0.5 text-[#84fff4] tabular-nums">
                  <Clock className="h-3 w-3" /> {t.relics.chrono} {Math.ceil(hud.chronoRemaining)}s
                </span>
              )}
              {hud.autoFire && (
                <span className="border border-[#52ffa0]/55 bg-[#091f14]/92 px-2 py-0.5 text-[#7effb8]">
                  {t.auto}
                </span>
              )}
              {(hud.supplies.holyWater > 0 ||
                hud.supplies.salt > 0 ||
                hud.supplies.key > 0 ||
                hud.supplies.bandage > 0) && (
                <span className="text-[11px] tracking-[0.06em] text-[#d6c7b2] tabular-nums">
                  {lang === 'pl' ? 'Zapasy:' : 'Supplies:'}{' '}
                  {hud.supplies.holyWater > 0 && `W${hud.supplies.holyWater} `}
                  {hud.supplies.salt > 0 && `S${hud.supplies.salt} `}
                  {hud.supplies.key > 0 && `K${hud.supplies.key} `}
                  {hud.supplies.bandage > 0 && `B${hud.supplies.bandage}`}
                </span>
              )}
              {(hud.campBuffs.critBonus > 0 || hud.campBuffs.reloadMult > 1.01) && (
                <span className="text-[11px] tracking-[0.06em] text-[#ffd894] tabular-nums">
                  {hud.campBuffs.critBonus > 0 && `+${Math.round(hud.campBuffs.critBonus * 100)}% CRIT `}
                  {hud.campBuffs.reloadMult > 1.01 &&
                    `+${Math.round((hud.campBuffs.reloadMult - 1) * 100)}% ${lang === 'pl' ? 'Przeł.' : 'Reload'}`}
                </span>
              )}
            </div>
          )}

          <div className="gothic-hud-bar grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.3fr)] items-center gap-2 px-2 py-2 lg:gap-4 lg:px-4 lg:py-2.5">
            {/* Health & Dash */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs font-bold tracking-[0.12em] tabular-nums">
                <span className={hud.deathsDoor ? 'text-[#ff6a5f]' : 'text-[#f0b4a2]'}>
                  {hud.deathsDoor
                    ? lang === 'pl'
                      ? `WROTA ŚMIERCI (${hud.deathblowResist}%)`
                      : `DEATH'S DOOR (${hud.deathblowResist}%)`
                    : 'HP'}
                </span>
                <span className={hud.deathsDoor ? 'text-[#ffb4a8]' : 'text-[#faf0de]'}>
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className={`h-2.5 w-full ${hud.deathsDoor ? 'bg-[#3d0a0e]' : 'bg-[#241214]'}`}>
                <div
                  className={`h-full transition-all duration-100 ${hud.deathsDoor ? 'animate-pulse' : ''}`}
                  style={{
                    width: `${hud.deathsDoor ? 100 : hpPct}%`,
                    background: hud.deathsDoor
                      ? 'linear-gradient(90deg, #6f0c14 0%, #e62e36 50%, #ff826c 100%)'
                      : hpPct < 30
                        ? '#ff3422'
                        : '#cc1b24',
                  }}
                />
              </div>
              <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.1em] text-[#bfb09e]">
                <span>{t.dash}</span>
                <div className="h-1.5 flex-1 bg-[#1e1a24]">
                  <div
                    className="h-full bg-[#d47a28]"
                    style={{ width: `${hud.dashReady * 100}%` }}
                  />
                </div>
                <span className={hud.dashReady >= 0.99 ? 'font-bold text-[#f0cb84]' : ''}>
                  {hud.dashReady >= 0.99 ? 'Shift' : '…'}
                </span>
              </div>
            </div>

            {/* Equipped slots and combat actions */}
            <div className="pointer-events-auto flex items-center justify-center gap-1">
              {(hud.trainingMode ? FOCUS_ORDER : hud.pickedWeapons).map((mode, idx) => {
                const meta = FOCUS_META[mode];
                const active = hud.focusMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSelectWeapon(mode)}
                    aria-label={`${t.focusNames[mode]} (${idx + 1})`}
                    title={`${t.focusNames[mode]} (${idx + 1})`}
                    className={`flex h-10 ${hud.trainingMode ? 'w-6' : 'w-16 lg:w-20'} cursor-pointer flex-col items-center justify-center border text-xs font-bold transition-colors`}
                    style={{
                      borderColor: active
                        ? hud.evolved
                          ? '#ffd166'
                          : meta.hex
                        : 'rgba(201, 150, 78, 0.34)',
                      backgroundColor: active ? 'rgba(38, 25, 34, 0.98)' : 'rgba(12, 9, 16, 0.85)',
                      color: active ? (hud.evolved ? '#ffe082' : meta.hex) : '#d8cab8',
                    }}
                  >
                    <span className="tabular-nums">
                      {idx + 1}{!hud.trainingMode && <span className="ml-1.5 text-[10px] text-stone-300">{hud.reserveAmmo[idx]}/{meta.magSize}</span>}
                    </span>
                    {!hud.trainingMode && <span className="max-w-20 truncate px-1 text-[10px]">{t.focusNames[mode]}</span>}
                  </button>
                );
              })}

              {!hud.trainingMode && hud.pickedWeapons.length === 1 && (
                <span className="grid h-10 w-16 place-content-center border border-dashed border-stone-600 text-center text-xs text-stone-400 lg:w-20">
                  2 · {lang === 'pl' ? 'wolne' : 'empty'}
                </span>
              )}
              {/* Mode 2 (RMB) */}
              <button
                type="button"
                disabled={hud.mode2Ready < 0.99}
                onClick={onTriggerMode2}
                aria-label={`${alternateLabel} (PPM)`}
                title={`${alternateLabel} · ${alternateCost} (RMB)`}
                className="relative ml-0.5 flex h-9 min-w-[46px] cursor-pointer flex-col items-center justify-center overflow-hidden border px-1.5 text-[10px] font-bold tracking-[0.06em] transition-colors disabled:cursor-not-allowed"
                style={{
                  borderColor: hud.mode2Ready >= 0.99 ? '#d47a28' : 'rgba(201,150,78,0.32)',
                  backgroundColor: hud.mode2Ready >= 0.99 ? '#26140b' : '#0c0910',
                  color: hud.mode2Ready >= 0.99 ? '#ffd9a8' : '#a8988a',
                }}
              >
                <span className="leading-none">PPM</span>
                <span className="mt-0.5 text-[10px] tabular-nums leading-none">
                  {!alternate.ready ? alternateCost : hud.mode2Ready >= 0.99 ? 'M2' : `${Math.floor(hud.mode2Ready * 100)}%`}
                </span>
                <span
                  className="absolute inset-x-0 bottom-0 h-0.5"
                  style={{
                    width: `${Math.round(hud.mode2Ready * 100)}%`,
                    backgroundColor: '#d47a28',
                  }}
                />
              </button>

              {/* Reload [R] */}
              <button
                type="button"
                onClick={onReload}
                aria-label="Przeładuj broń (R)"
                title="Reload (R)"
                className="gothic-btn flex h-9 w-9 cursor-pointer items-center justify-center text-[#efe0c8]"
              >
                <RotateCw
                  className={`h-4 w-4 ${hud.reloading ? 'animate-spin text-[#ffd166]' : ''}`}
                />
              </button>

              {/* Automatic chain progress */}
              <div role="meter" aria-valuenow={hud.killstreak} aria-valuemin={0} aria-valuemax={hud.killstreakTarget}
                aria-label={t.nova}
                title={`${t.dualAltNames[hud.focusMode]} · AUTO — ${hud.killstreak}/${hud.killstreakTarget}`}
                className="relative flex h-9 min-w-[50px] flex-col items-center justify-center overflow-hidden border px-1.5 text-[10px] font-bold tracking-[0.08em] transition-colors"
                style={{
                  borderColor: hud.killstreakReady ? '#ffd166' : 'rgba(201, 150, 78, 0.36)',
                  backgroundColor: hud.killstreakReady
                    ? 'rgba(54, 22, 10, 0.96)'
                    : 'rgba(12, 9, 16, 0.88)',
                  color: hud.killstreakReady ? '#ffe48f' : '#bfb09e',
                }}
              >
                <span className="relative z-10 flex items-center gap-0.5 leading-none">
                  <Flame className={`h-3 w-3 ${hud.killstreakReady ? 'text-[#ffae42]' : ''}`} />
                  AUTO
                </span>
                <span className="relative z-10 mt-0.5 text-[10px] tabular-nums leading-none">
                  {hud.killstreakReady ? '✦' : `${hud.killstreak}/${hud.killstreakTarget}`}
                </span>
                <span
                  className="absolute inset-x-0 bottom-0 h-0.5"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.killstreak / Math.max(1, hud.killstreakTarget)) * 100))}%`,
                    backgroundColor: hud.killstreakReady ? '#ffd166' : '#d47a28',
                  }}
                />
              </div>
            </div>

            {/* Weapon Ammo / Tier / Mode description */}
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs font-bold tracking-[0.08em] tabular-nums">
                <span className="truncate" style={{ color: hud.evolved ? '#ffd66b' : fMeta.hex }}>
                  {t.tier} {hud.level} · {weaponLabel}
                </span>
                <span className="shrink-0" style={{ color: lowAmmo ? ammoColor : '#f5e7cf' }}>
                  {hud.reloading
                    ? `${t.reloadingLabel}...`
                    : ammoLabel}
                </span>
              </div>
              <div className="h-2.5 w-full bg-[#1a1622]">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${
                      hud.reloading
                        ? hud.reloadProgress * 100
                        : Math.max(0, Math.min(100, (hud.weaponAmmo / Math.max(1, hud.weaponMagSize)) * 100))
                    }%`,
                    background: ammoColor,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.06em] text-[#bfb09e]">
                <span className="truncate pr-2" title={activeEvolution?.description[lang]}>{activeEvolution ? alternateLabel : t.weaponModes[hud.focusMode].mode1}</span>
                <span className="flex shrink-0 items-center gap-1 font-semibold tabular-nums text-[#72f6ff]">
                  <Zap className="h-3 w-3" /> {progress}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
