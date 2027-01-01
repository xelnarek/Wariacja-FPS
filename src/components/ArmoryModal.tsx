import { Check, Lock, Sparkles, Swords, X } from 'lucide-react';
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

export function ArmoryModal({
  open,
  save,
  onClose,
  onUpdateArmory,
  onUpdateWeaponMod,
  onUiClick,
}: ArmoryModalProps) {
  if (!open) return null;
  const lang: Lang = save.settings.lang;
  const t = COPY[lang];
  const armory = save.armory;
  const kills = totalBestiaryKills(save);
  const bosses = totalBossKills(save);
  const activeChromaColor = WEAPON_CHROMAS[armory.chroma]?.swatch ?? '#e3a858';

  const click = () => onUiClick?.();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4">
      <div className="flex max-h-[88vh] w-[min(860px,96vw)] flex-col border border-[#c9964e]/60 bg-[#0e0a12] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c9964e]/30 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Swords className="h-4 w-4 text-[#e3a858]" />
            <h2 className="font-display text-lg font-bold tracking-[0.18em] text-[#f5ebd8]">
              {t.armory}
            </h2>
          </div>

          {/* Progress summary badges */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] tabular-nums">
            <span className="border border-[#c9964e]/28 bg-[#15101b] px-2.5 py-1 text-[#d6c8b6]">
              {t.armorySections.totalKills}: <strong className="text-[#f5ebd8]">{kills}</strong>
            </span>
            <span className="border border-[#c9964e]/28 bg-[#15101b] px-2.5 py-1 text-[#d6c8b6]">
              {t.armorySections.bossKills}: <strong className="text-[#6ef6ff]">{bosses}</strong>
            </span>
            <span className="border border-[#c9964e]/28 bg-[#15101b] px-2.5 py-1 text-[#d6c8b6]">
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
        <div className="ember-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4">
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
                      <span className="mt-0.5 text-[9.5px] leading-snug text-[#a99a8a]">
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
                    className="grid gap-2 border border-[#c9964e]/22 bg-[#140f19] p-2.5 sm:grid-cols-[160px_1fr_1fr]"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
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
                          onClick={() => {
                            click();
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
