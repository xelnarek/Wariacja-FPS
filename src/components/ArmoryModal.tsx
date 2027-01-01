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

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let frameId = 0;
    let renderer: THREE.WebGPURenderer | null = null;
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
        const t0 = performance.now();
        const loop = () => {
          if (disposed || !renderer) return;
          const t = (performance.now() - t0) / 1000;
          if (!dragRef.current.down) {
            dragRef.current.yaw += 0.008;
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
    if (!scene) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.group);
      rigRef.current.dispose();
    }
    const nextRig = buildWeaponPreviewRig(mode, skin, chroma);
    nextRig.group.rotation.y = dragRef.current.yaw;
    rigRef.current = nextRig;
    scene.add(nextRig.group);
  }, [mode, skin, chroma]);

  const meta = FOCUS_META[mode];
  const chColor = WEAPON_CHROMAS[chroma]?.swatch ?? meta.hex;

  return (
    <div
      ref={hostRef}
      onPointerDown={(e) => {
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
      onPointerLeave={() => {
        dragRef.current.down = false;
      }}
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
      <div className="pointer-events-none absolute left-2 top-1.5 flex items-center gap-1.5 text-[10px] tracking-[0.12em] text-[#cbbca7]">
        <RotateCw className="h-3 w-3 text-[#e07c2e]" />
        <span>{lang === 'pl' ? 'OBRÓĆ MYSZĄ / PALCEM' : 'DRAG TO ROTATE'}</span>
      </div>
      <div
        className="pointer-events-none absolute bottom-1.5 left-2 font-display text-[11px] font-bold tracking-wider"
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
  const kills = totalBestiaryKills(save);
  const bosses = totalBossKills(save);
  const activeChromaColor = WEAPON_CHROMAS[armory.chroma]?.swatch ?? '#e3a858';

  const click = () => onUiClick?.();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 safe-top safe-bottom safe-x">
      <div className="flex max-h-[90dvh] w-[min(920px,96vw)] flex-col border border-[#c9964e]/60 bg-[#0e0a12] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c9964e]/30 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Swords className="h-4 w-4 text-[#e3a858]" />
            <h2 className="font-display text-lg font-bold tracking-[0.18em] text-[#f5ebd8]">
              {t.armory}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
            <span className="border border-[#c9964e]/28 bg-[#15101b] px-2 py-0.5 text-[#d6c8b6]">
              {t.armorySections.totalKills}: <strong className="text-[#f5ebd8]">{kills}</strong>
            </span>
            <span className="border border-[#c9964e]/28 bg-[#15101b] px-2 py-0.5 text-[#d6c8b6]">
              {t.armorySections.bossKills}: <strong className="text-[#6ef6ff]">{bosses}</strong>
            </span>
            <span className="border border-[#c9964e]/28 bg-[#15101b] px-2 py-0.5 text-[#d6c8b6]">
              {t.armorySections.highScore}:{' '}
              <strong className="text-[#ffd268]">{save.bestScore.toLocaleString()}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                click();
                onClose();
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#c9964e]/35 text-[#cbbca7] transition-colors hover:border-[#e3a858] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="ember-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3">
          {/* Live 3D Weapon Turntable */}
          <div className="grid gap-3 md:grid-cols-[1.25fr_1fr]">
            <WeaponPreview3D
              mode={previewMode}
              skin={armory.skin}
              chroma={armory.chroma}
              lang={lang}
            />
            <div className="grid grid-cols-2 gap-1.5 content-start">
              {FOCUS_ORDER.map((m) => {
                const active = previewMode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      click();
                      setPreviewMode(m);
                    }}
                    className={`cursor-pointer border px-2 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-[#e07c2e] bg-[#2a1a12] text-[#ffe9be]'
                        : 'border-[#c9964e]/22 bg-[#140f19] text-[#cbbca7] hover:border-[#c9964e]/55 hover:text-white'
                    }`}
                  >
                    {t.focusNames[m]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. Gauntlet Skins */}
          <section>
            <div className="mb-2 text-[11px] font-semibold tracking-[0.18em] text-[#c9964e]">
              {t.armorySections.skins}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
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
                    className={`flex cursor-pointer flex-col items-start border p-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      equipped
                        ? 'border-[#f0b464] bg-[#281b12]'
                        : unlocked
                          ? 'border-[#c9964e]/25 bg-[#15101b] hover:border-[#c9964e]/60'
                          : 'border-[#c9964e]/15 bg-[#100c14]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-4 w-6 border border-white/25"
                          style={{
                            background: `linear-gradient(135deg, ${skin.swatch} 60%, ${skin.trimSwatch} 100%)`,
                          }}
                        />
                        <span className="text-xs font-bold text-[#f3e5cd]">{copy.name}</span>
                      </div>
                      {equipped ? (
                        <Check className="h-3.5 w-3.5 text-[#ffd268]" />
                      ) : !unlocked ? (
                        <Lock className="h-3.5 w-3.5 text-[#8a7a6e]" />
                      ) : null}
                    </div>
                    <div className="mt-1.5 text-[10px] leading-snug text-[#a99a8a]">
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
              <div className="mb-2 text-[11px] font-semibold tracking-[0.18em] text-[#c9964e]">
                {t.armorySections.chromas}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                      className={`flex cursor-pointer flex-col items-start border p-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        equipped
                          ? 'border-[#f0b464] bg-[#281b12]'
                          : 'border-[#c9964e]/25 bg-[#15101b] hover:border-[#c9964e]/60'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/30"
                          style={{ backgroundColor: meta.swatch }}
                        />
                        {equipped ? (
                          <Check className="h-3 w-3 text-[#ffd268]" />
                        ) : !unlocked ? (
                          <Lock className="h-3 w-3 text-[#8a7a6e]" />
                        ) : null}
                      </div>
                      <span className="mt-1.5 text-[11px] font-bold text-[#f3e5cd]">
                        {copy.name}
                      </span>
                      <span className="mt-0.5 text-[10px] leading-snug text-[#a99a8a]">
                        {copy.req}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <div className="mb-2 text-[11px] font-semibold tracking-[0.18em] text-[#c9964e]">
                {t.armorySections.sigils}
              </div>
              <div className="grid grid-cols-2 gap-2">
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
                      className={`flex cursor-pointer flex-col items-start border p-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        equipped
                          ? 'border-[#f0b464] bg-[#281b12]'
                          : 'border-[#c9964e]/25 bg-[#15101b] hover:border-[#c9964e]/60'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <SigilGlyph id={id} color={activeChromaColor} />
                        {equipped ? (
                          <Check className="h-3.5 w-3.5 text-[#ffd268]" />
                        ) : !unlocked ? (
                          <Lock className="h-3.5 w-3.5 text-[#8a7a6e]" />
                        ) : null}
                      </div>
                      <span className="mt-1.5 text-xs font-bold text-[#f3e5cd]">{copy.name}</span>
                      <span className="mt-0.5 text-[10px] leading-snug text-[#a99a8a]">
                        {copy.req}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 3. Per-Weapon Tuning Loadout */}
          <section>
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] text-[#c9964e]">
              <Sparkles className="h-3.5 w-3.5" />
              {t.armorySections.tuning}
            </div>
            <div className="space-y-2">
              {FOCUS_ORDER.map((mode) => {
                const meta = FOCUS_META[mode];
                const selected = armory.mods[mode] ?? 'a';
                const modA = t.weaponMods[mode].a;
                const modB = t.weaponMods[mode].b;
                return (
                  <div
                    key={mode}
                    onClick={() => setPreviewMode(mode)}
                    className="grid gap-2 border border-[#c9964e]/22 bg-[#140f19] p-2.5 sm:grid-cols-[170px_1fr_1fr]"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: meta.hex }}
                      />
                      <span
                        className="font-display text-xs font-bold tracking-wider"
                        style={{ color: meta.hex }}
                      >
                        {t.focusNames[mode]}
                      </span>
                    </div>
                    {(['a', 'b'] as WeaponModChoice[]).map((choice) => {
                      const info = choice === 'a' ? modA : modB;
                      const active = selected === choice;
                      return (
                        <button
                          key={choice}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            click();
                            setPreviewMode(mode);
                            onUpdateWeaponMod(mode, choice);
                          }}
                          className={`flex cursor-pointer flex-col items-start border px-3 py-1.5 text-left transition-colors ${
                            active
                              ? 'border-[#e3a858] bg-[#261a14] text-[#f5e7ce]'
                              : 'border-[#c9964e]/18 bg-[#100c15] text-[#a99a8a] hover:text-white'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between text-[11px] font-bold">
                            <span>{info.name}</span>
                            {active && <Check className="h-3 w-3 text-[#ffd268]" />}
                          </div>
                          <span className="mt-0.5 text-[10px] leading-snug text-[#b9ab9a]">
                            {info.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
