import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three/webgpu';
import { Check, Lock, RotateCw, Sparkles, Swords, X } from 'lucide-react';
import {
  FOCUS_META,
  FOCUS_ORDER,
  PROJECTILE_SIGIL_ORDER,
  WEAPON_CHROMA_ORDER,
  WEAPON_CHROMAS,
  WEAPON_SKIN_ORDER,
  WEAPON_SKINS,
  type ArmoryConfig,
  type FocusMode,
  type Lang,
  type ProjectileSigilId,
  type SaveData,
  type WeaponChromaId,
  type WeaponModChoice,
  type WeaponSkinId,
} from '../game/types';
import { weaponStats, EVOLUTION, relicEvolution, secondaryRecipe } from '../game/combat';
import { AMULET_DEFS } from '../game/synergies';
import { COPY } from '../game/i18n';
import { buildWeaponPreviewRig } from '../game/models';
import { buildGothicEnvScene } from '../game/engineRenderer';
import {
  isChromaUnlocked,
  isSigilUnlocked,
  isSkinUnlocked,
  totalBestiaryKills,
  totalBossKills,
} from '../game/storage';

interface ArmoryModalProps {
  open: boolean;
  save: SaveData;
  onClose: () => void;
  onUpdateArmory: (patch: Partial<ArmoryConfig>) => void;
  onUpdateWeaponMod: (mode: FocusMode, mod: WeaponModChoice) => void;
  onUiClick?: () => void;
}

function SigilGlyph({ id, color }: { id: ProjectileSigilId; color: string }) {
  if (id === 'spire') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5">
        <polygon points="12,2 18,20 12,16 6,20" fill={color} />
      </svg>
    );
  }
  if (id === 'orb') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5">
        <circle cx="12" cy="12" r="7" fill={color} />
        <circle cx="12" cy="12" r="9.5" fill="none" stroke={color} strokeWidth="1" opacity="0.5" />
      </svg>
    );
  }
  if (id === 'crown') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5">
        <circle cx="12" cy="12" r="7" fill="none" stroke={color} strokeWidth="2.8" />
        <circle cx="12" cy="12" r="2.2" fill={color} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5">
      <polygon points="12,3 19,12 12,21 5,12" fill={color} />
    </svg>
  );
}

function WeaponPreview3D({
  mode,
  skin,
  chroma,
  lang,
}: {
  mode: FocusMode;
  skin: WeaponSkinId;
  chroma: WeaponChromaId;
  lang: Lang;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<{ group: THREE.Group; update: (t: number) => void; dispose: () => void } | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const dragRef = useRef<{ down: boolean; x: number; yaw: number }>({ down: false, x: 0, yaw: 0.4 });
  const [fallback, setFallback] = useState(false);
  const rigKeyRef = useRef('');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let frameId = 0;
    let renderer: THREE.WebGPURenderer | null = null;
    let inView=true;
    const visibility=new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting??false;},{threshold:0.05});
    visibility.observe(host);
    let sizeObserver:ResizeObserver|null=null;
    let envRt: { dispose: () => void } | null = null;

    const w = Math.max(200, host.clientWidth || 320);
    const h = Math.max(150, host.clientHeight || 190);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0910);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 10);
    camera.position.set(0, 0.14, 1.55);

    const hemi = new THREE.HemisphereLight(0x8a70b0, 0x302226, 1.6);
    const key = new THREE.DirectionalLight(0xffe0b5, 2.2);
    key.position.set(2.5, 3, 2.5);
    const rim = new THREE.DirectionalLight(0x4b9e96, 1.6);
    rim.position.set(-2.5, 1.5, -2.0);
    scene.add(hemi, key, rim);

    const mountRig = () => {
      if (rigRef.current) {
        scene.remove(rigRef.current.group);
        rigRef.current.dispose();
      }
      const nextRig = buildWeaponPreviewRig(mode, skin, chroma);
      rigRef.current = nextRig;
      rigKeyRef.current=mode+'|'+skin+'|'+chroma;
      scene.add(nextRig.group);
    };
    mountRig();

    const init = async () => {
      try {
        renderer = new THREE.WebGPURenderer({ antialias: true, powerPreference: 'low-power' });
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h, false);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        host.appendChild(renderer.domElement);
        await renderer.init();
        if (disposed) {
          renderer.dispose();
          return;
        }
        try {
          const pmrem = new THREE.PMREMGenerator(renderer);
          const envScene = buildGothicEnvScene();
          const rt = pmrem.fromScene(envScene, 0.04);
          scene.environment = rt.texture;
          envRt = rt;
          envScene.traverse((o) => {
            if (o instanceof THREE.Mesh) {
              o.geometry.dispose();
              (o.material as THREE.Material).dispose();
            }
          });
          pmrem.dispose();
        } catch {
          // ignore PMREM fallback
        }
        sizeObserver=new ResizeObserver(()=>{
          if(disposed||!renderer)return;
          const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight);
          camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height,false);
        });
        sizeObserver.observe(host);
        const t0 = performance.now();let lastDraw=0;
        const loop = () => {
          if (disposed || !renderer) return;
          const now=performance.now();
          const interval=dragRef.current.down?1000/60:1000/24;
          if(document.hidden||!inView||now-lastDraw+.5<interval){
            frameId=requestAnimationFrame(loop);return;
          }
          const dt=Math.min(.05,(now-lastDraw)/1000);
          lastDraw=now;
          const t = (now - t0) / 1000;
          if (!dragRef.current.down) {
            dragRef.current.yaw += .48*dt;
          }
          if (rigRef.current) {
            rigRef.current.group.rotation.y = dragRef.current.yaw;
            rigRef.current.update(t);
          }
          try {
            renderer.render(scene, camera);
          } catch {
            setFallback(true);
            return;
          }
          frameId = requestAnimationFrame(loop);
        };
        loop();
      } catch {
        if (!disposed) setFallback(true);
      }
    };
    void init();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      visibility.disconnect();sizeObserver?.disconnect();
      rigKeyRef.current='';sceneRef.current=null;
      if (rigRef.current) {
        scene.remove(rigRef.current.group);
        rigRef.current.dispose();
        rigRef.current = null;
      }
      envRt?.dispose();
      if (renderer) {
        const dom = renderer.domElement;
        try {
          renderer.dispose();
        } catch {
          // ignore
        }
        if (dom.parentNode) dom.parentNode.removeChild(dom);
      }
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene||rigKeyRef.current===mode+'|'+skin+'|'+chroma) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.group);
      rigRef.current.dispose();
    }
    const nextRig = buildWeaponPreviewRig(mode, skin, chroma);
    nextRig.group.rotation.y = dragRef.current.yaw;
    rigRef.current = nextRig;
    rigKeyRef.current=mode+'|'+skin+'|'+chroma;
    scene.add(nextRig.group);
  }, [mode, skin, chroma]);

  const meta = FOCUS_META[mode];
  const chColor = WEAPON_CHROMAS[chroma]?.swatch ?? meta.hex;

  return (
    <div
      ref={hostRef}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current.down = true;
        dragRef.current.x = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.down) return;
        const dx = e.clientX - dragRef.current.x;
        dragRef.current.x = e.clientX;
        dragRef.current.yaw += dx * 0.012;
      }}
      onPointerUp={() => {
        dragRef.current.down = false;
      }}
      onPointerCancel={() => {dragRef.current.down=false;}}
      onLostPointerCapture={() => {dragRef.current.down=false;}}
      style={{touchAction:"pan-y"}}
      className="relative h-44 w-full cursor-grab overflow-hidden border border-[#c9964e]/40 bg-[#0b080f] active:cursor-grabbing sm:h-48"
    >
      {fallback && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2"
          style={{ background: `radial-gradient(circle, ${chColor}28, #0b080f 75%)` }}
        >
          <Swords className="h-10 w-10" style={{ color: chColor }} />
          <span className="font-display text-xs tracking-widest text-[#e6d6bc]">
            {COPY[lang].focusNames[mode]}
          </span>
        </div>
      )}
      <div className="pointer-events-none absolute left-2.5 top-2 flex items-center gap-1.5 text-xs tracking-[0.1em] text-[#d6c8b6]">
        <RotateCw className="h-3.5 w-3.5 text-[#e8a452]" />
        <span>{lang === 'pl' ? 'OBRÓĆ MYSZĄ / PALCEM' : 'DRAG TO ROTATE'}</span>
      </div>
      <div
        className="pointer-events-none absolute bottom-2 left-2.5 font-display text-xs sm:text-sm font-bold tracking-wider"
        style={{ color: chColor }}
      >
        {COPY[lang].focusNames[mode]}
      </div>
    </div>
  );
}

export function ArmoryModal({
  open,
  save,
  onClose,
  onUpdateArmory,
  onUpdateWeaponMod,
  onUiClick,
}: ArmoryModalProps) {
  const [previewMode, setPreviewMode] = useState<FocusMode>('daggers');
  if (!open) return null;
  const lang: Lang = save.settings.lang;
  const t = COPY[lang];
  const armory = save.armory;
  const pl = lang === 'pl';
  const selected = armory.mods[previewMode] ?? 'a';
  const stats = weaponStats(previewMode, selected);
  const recipe = secondaryRecipe(previewMode, false, stats.magSize, 100);
  const cost = recipe.sanityCost ? recipe.sanityCost + (pl ? ' poczytalności' : ' sanity')
    : previewMode === 'daggers' ? (pl ? 'cały bęben' : 'remaining rounds')
    : (previewMode === 'mercurypistol' ? (pl ? 'do ' : 'up to ') : '') + recipe.ammoCost + (pl ? ' amunicji' : ' ammo');
  const relic = EVOLUTION[previewMode];
  const evolution = relicEvolution(previewMode, 2, [relic])!;
  const number = (v: number) => v.toLocaleString(lang, {maximumFractionDigits: 2});
  const fields = [
    [pl ? 'Obrażenia salwy' : 'Volley damage', stats.count + ' × ' + number(stats.damage)],
    [pl ? 'Salwy / s' : 'Volleys / s', number(1 / stats.interval)],
    [pl ? 'Prędkość' : 'Velocity', number(stats.speed) + ' m/s'],
    [pl ? 'Cele na pocisk' : 'Targets per shot', stats.pierce],
    [pl ? 'Magazynek' : 'Magazine', stats.magSize],
    [pl ? 'Przeładowanie' : 'Reload', number(stats.reloadTime) + ' s'],
  ];
  const kills = totalBestiaryKills(save);
  const bosses = totalBossKills(save);
  const activeChromaColor = WEAPON_CHROMAS[armory.chroma]?.swatch ?? '#e3a858';

  const click = () => onUiClick?.();

  return (
    <div data-menu-dialog role="dialog" aria-modal="true" aria-label={t.armory} className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-3 safe-top safe-bottom safe-x sm:p-5">
      <div className="gothic-panel relative flex max-h-[calc(100dvh-24px)] w-[min(940px,96vw)] flex-col">
        {/* Brass corner filigree */}
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c9964e]/35 px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <Swords className="h-5 w-5 text-[#e8b464]" />
            <h2 className="font-display text-xl font-bold tracking-[0.16em] text-[#f8eedb] sm:text-2xl">
              {t.armory}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm tabular-nums">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#d6c8b6]">
              <span>
                {t.armorySections.totalKills}: <strong className="text-[#f8eedb]">{kills}</strong>
              </span>
              <span aria-hidden="true" className="text-[#6e5c4e]">·</span>
              <span>
                {t.armorySections.bossKills}: <strong className="text-[#6ef6ff]">{bosses}</strong>
              </span>
              <span aria-hidden="true" className="text-[#6e5c4e]">·</span>
              <span>
                {t.armorySections.highScore}:{' '}
                <strong className="text-[#ffd268]">{save.bestScore.toLocaleString()}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                click();
                onClose();
              }}
              data-menu-close aria-label={t.close}
              className="gothic-btn flex h-10 w-10 cursor-pointer items-center justify-center text-[#dfd0bc] transition-colors hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="ember-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {/* Live 3D Weapon Turntable */}
          <div className="grid gap-3.5 md:grid-cols-[1.25fr_1fr]">
            <WeaponPreview3D
              mode={previewMode}
              skin={armory.skin}
              chroma={armory.chroma}
              lang={lang}
            />
            <div className="grid grid-cols-2 gap-2 content-start">
              {FOCUS_ORDER.map((m) => {
                const active = previewMode === m;
                return (
                  <button
                    key={m}
                    aria-pressed={active}
                    type="button"
                    onClick={() => {
                      click();
                      setPreviewMode(m);
                    }}
                    className={`min-h-[42px] cursor-pointer border px-3 py-2 text-left text-xs sm:text-[13px] font-semibold transition-colors ${
                      active
                        ? 'gothic-card-active text-[#fff3de]'
                        : 'gothic-inset text-[#cbbca7] hover:border-[#e3a858]/60 hover:text-white'
                    }`}
                  >
                    {t.focusNames[m]}
                  </button>
                );
              })}
            </div>
          </div>

          <section className="gothic-inset space-y-3 p-3 sm:p-4">
            <h3 className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#ffd48c]">
              <Sparkles size={16}/>{t.focusNames[previewMode]} · {t.armorySections.tuning}
              <small className="font-normal text-[#c8b7a3]">{pl ? 'Parametry bazowe z wybraną modyfikacją' : 'Base stats with selected mod'}</small>
            </h3>
            <dl aria-live="polite" className="grid grid-cols-3 gap-px bg-[#a47844]/30 sm:grid-cols-6">
              {fields.map(([title, value]) => <div key={title} className="bg-[#150f0e] px-2 py-2">
                <dt className="text-[11px] text-[#cdbca5]">{title}</dt>
                <dd className="text-sm font-bold tabular-nums text-[#fff1d2] sm:text-base">{value}</dd>
              </div>)}
            </dl>
            <div className="space-y-1 text-[13px] leading-relaxed text-[#e2d4c2]">
              <p><b className="text-[#ffce89]">{pl?'LPM':'LMB'} · </b>{t.weaponModes[previewMode].mode1}</p>
              <p><b className="text-[#ffce89]">{pl?'PPM':'RMB'} · </b>{t.weaponModes[previewMode].mode2} · {cost} · {number(stats.mode2Cooldown)} s</p>
              <p><b className="text-[#ffce89]">AUTO ×12 · </b>{t.dualAltNames[previewMode]} · {pl?'po 12 zabójstwach':'after 12 kills'}</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {(['a','b'] as const).map(choice => {
                const info = t.weaponMods[previewMode][choice];
                const active = selected === choice;
                return <button key={choice} type="button" aria-pressed={active}
                  onClick={() => {click(); onUpdateWeaponMod(previewMode,choice);}}
                  className={`cursor-pointer border px-3 py-2 text-left ${active ? 'gothic-card-active text-[#ffdb97]' : 'gothic-inset text-[#efe1cd] hover:border-amber-400'}`}>
                  <strong className="flex items-center justify-between text-sm">{choice.toUpperCase()} · {info.name}{active && <Check size={16}/>}</strong>
                  <span className="block pt-1 text-xs leading-relaxed text-[#d6c7b4]">{info.desc}</span>
                </button>;
              })}
            </div>
            <div className="border-l-2 border-[#74ad99] pl-3 text-xs leading-relaxed text-[#d7d1c7]">
              <strong className="block text-[#a3ddc9]">{t.tier} 2 + {AMULET_DEFS[relic].name[lang]} → {evolution.label[lang]}</strong>
              {evolution.description[lang]}
            </div>
          </section>

          {/* 1. Gauntlet Skins */}
          <section>
            <div className="mb-2.5 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
              {t.armorySections.skins}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {WEAPON_SKIN_ORDER.map((id: WeaponSkinId) => {
                const skin = WEAPON_SKINS[id];
                const unlocked = isSkinUnlocked(id, save);
                const equipped = armory.skin === id;
                const copy = t.skins[id];
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      click();
                      onUpdateArmory({ skin: id });
                    }}
                    className={`flex min-h-[44px] cursor-pointer flex-col items-start p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      equipped
                        ? 'gothic-card-active'
                        : unlocked
                          ? 'gothic-card hover:border-[#e3a858]'
                          : 'gothic-inset'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-4 w-6 border border-white/25"
                          style={{
                            background: `linear-gradient(135deg, ${skin.swatch} 60%, ${skin.trimSwatch} 100%)`,
                          }}
                        />
                        <span className="text-xs sm:text-sm font-bold text-[#f8eedb]">
                          {copy.name}
                        </span>
                      </div>
                      {equipped ? (
                        <Check className="h-4 w-4 text-[#ffd268]" />
                      ) : !unlocked ? (
                        <Lock className="h-4 w-4 text-[#8a7a6e]" />
                      ) : null}
                    </div>
                    <div className="mt-1.5 text-xs leading-snug text-[#bfb09e]">
                      {equipped ? t.equipped : copy.req}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Chromas & Projectile Sigils */}
          <div className="grid gap-4 lg:grid-cols-2">
            <section>
              <div className="mb-2.5 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                {t.armorySections.chromas}
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {WEAPON_CHROMA_ORDER.map((id: WeaponChromaId) => {
                  const meta = WEAPON_CHROMAS[id];
                  const unlocked = isChromaUnlocked(id, save);
                  const equipped = armory.chroma === id;
                  const copy = t.chromas[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        click();
                        onUpdateArmory({ chroma: id });
                      }}
                      className={`flex min-h-[44px] cursor-pointer flex-col items-start p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        equipped
                          ? 'gothic-card-active'
                          : 'gothic-card hover:border-[#e3a858]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className="h-4 w-4 rounded-full border border-white/30"
                          style={{ backgroundColor: meta.swatch }}
                        />
                        {equipped ? (
                          <Check className="h-3.5 w-3.5 text-[#ffd268]" />
                        ) : !unlocked ? (
                          <Lock className="h-3.5 w-3.5 text-[#8a7a6e]" />
                        ) : null}
                      </div>
                      <span className="mt-2 text-xs sm:text-[13px] font-bold text-[#f8eedb]">
                        {copy.name}
                      </span>
                      <span className="mt-0.5 text-xs leading-snug text-[#bfb09e]">
                        {copy.req}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <div className="mb-2.5 text-xs font-bold tracking-[0.18em] text-[#e6b162]">
                {t.armorySections.sigils}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {PROJECTILE_SIGIL_ORDER.map((id: ProjectileSigilId) => {
                  const unlocked = isSigilUnlocked(id, save);
                  const equipped = armory.sigil === id;
                  const copy = t.sigils[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        click();
                        onUpdateArmory({ sigil: id });
                      }}
                      className={`flex min-h-[44px] cursor-pointer flex-col items-start p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        equipped
                          ? 'gothic-card-active'
                          : 'gothic-card hover:border-[#e3a858]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <SigilGlyph id={id} color={activeChromaColor} />
                        {equipped ? (
                          <Check className="h-4 w-4 text-[#ffd268]" />
                        ) : !unlocked ? (
                          <Lock className="h-4 w-4 text-[#8a7a6e]" />
                        ) : null}
                      </div>
                      <span className="mt-2 text-xs sm:text-sm font-bold text-[#f8eedb]">
                        {copy.name}
                      </span>
                      <span className="mt-0.5 text-xs leading-snug text-[#bfb09e]">
                        {copy.req}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

        </div>
      </div>
    </div>
  );
}
