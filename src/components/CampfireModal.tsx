import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  FastForward,
  Flame,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  CampRitualId,
  CampState,
  Lang,
} from '../game/types';
import { getCampRitualDef, REST_OPTIONS, campRisk, formatEffectSummary, type CampRest } from '../game/expeditionData';
import campfireArt from '../assets/images/campfire_respite_crypt_1798809614775.jpg';

interface CampfireModalProps {
  state: CampState;
  hp: number;
  maxHp: number;
  sanity: number;
  obols: number;
  lang: Lang;
  reduceMotion: boolean;
  onUseRitual: (id: CampRitualId) => void;
  onFinishCamp: (rest: CampRest) => void;
  onSkip: () => void;
}

export function CampfireModal({
  state,
  hp,
  maxHp,
  sanity,
  obols,
  lang,
  reduceMotion,
  onUseRitual,
  onFinishCamp,
  onSkip,
}: CampfireModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ending = state.endingResult;

  // Live crackling rising campfire sparks & warm drifting embers
  useEffect(() => {
    if (reduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const sparks = Array.from({ length: 42 }, () => ({
      x: window.innerWidth * (0.38 + Math.random() * 0.24),
      y: window.innerHeight * (0.55 + Math.random() * 0.35),
      vx: (Math.random() - 0.5) * 32,
      vy: -32 - Math.random() * 68,
      r: 1.1 + Math.random() * 2.5,
      alpha: 0.4 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const s of sparks) {
        s.x += (s.vx + Math.sin(t * 2.6 + s.phase) * 18) * dt;
        s.y += s.vy * dt;
        if (s.y < -10) {
          s.y = window.innerHeight * (0.72 + Math.random() * 0.24);
          s.x = window.innerWidth * (0.4 + Math.random() * 0.2);
        }
        const flick = 0.65 + 0.35 * Math.sin(t * 7 + s.phase);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, ${155 + Math.floor(flick * 80)}, 68, ${s.alpha * flick})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reduceMotion]);

  const pl = lang === 'pl';
  const effectiveAmbush = campRisk(state.nightWatchActive, state.ambushRisk, sanity);
  const leave = ending ? (pl ? 'Dalej' : 'Continue') : state.usedRituals.length
    ? (pl ? 'Zaśnij przy żarze' : 'Rest by the embers') : (pl ? 'Pomiń obóz' : 'Skip camp');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-[#080607] p-2 safe-top safe-bottom safe-x sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'pl' ? 'Obozowisko przy ognisku' : 'Campfire Respite'}
    >
      {/* Warm gothic campfire crypt painting */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 62%, #3a1f0e 0%, #140b09 58%, #050406 100%)',
        }}
      >
        <img
          src={campfireArt}
          alt={lang === 'pl' ? 'Obozowisko przy ognisku' : 'Campfire Respite'}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-65"
        />
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,5,6,0.78) 0%, rgba(16,9,7,0.34) 48%, rgba(7,4,6,0.9) 100%)',
        }}
      />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      <div className="gothic-panel ember-scroll relative z-10 flex max-h-[92dvh] w-[min(940px,96vw)] flex-col gap-4 overflow-y-auto p-5 sm:p-6">
        {/* Brass corner filigree */}
        <span className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r border-t border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-[#f0c478]/85" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-[#f0c478]/85" />

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#d99446]/35 pb-3.5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-[#ffaf5c]">
              <Flame className="h-4 w-4" />
              <span>
                {lang === 'pl' ? 'Chwila wytchnienia w krypcie' : 'Respite by the Hearth'}
              </span>
            </div>
            <h2 className="font-display mt-0.5 text-2xl font-bold tracking-[0.16em] text-[#f8eedb] sm:text-3xl">
              {lang === 'pl' ? 'Obozowisko' : 'Campfire Respite'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="gothic-btn inline-flex min-h-[42px] cursor-pointer items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold tracking-[0.12em] text-[#eed8b8] transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            <FastForward className="h-4 w-4" />
            <span>{leave} [Esc]</span>
          </button>
        </div>

        {/* Unboxed Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#e2d2be] tabular-nums">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span>
              {lang === 'pl' ? 'Zapał:' : 'Respite:'}{' '}
              <strong className="font-mono-num text-[#ffbe68]">
                {state.respitePoints} / {state.maxRespitePoints}
              </strong>
            </span>
            <span className="text-[#6b594b]">·</span>
            <span>
              HP <strong className="text-[#ffa094]">{Math.round(hp)}/{maxHp}</strong>
            </span>
            <span className="text-[#6b594b]">·</span>
            <span>
              {lang === 'pl' ? 'Poczyt.' : 'Sanity'}{' '}
              <strong className="text-[#d6b2ff]">{Math.round(sanity)}</strong>
            </span>
            <span className="text-[#6b594b]">·</span>
            <span>
              {lang === 'pl' ? 'Obole' : 'Obols'}{' '}
              <strong className="text-[#ffd878]">{obols}</strong>
            </span>
          </div>

          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold">
            {state.nightWatchActive ? (
              <>
                <ShieldCheck className="h-4 w-4 text-[#6ee0b6]" />
                <span className="text-[#8ef0c8]">
                  {lang === 'pl' ? 'Warta aktywna · 0% zasadzki' : 'Watch kept · 0% ambush'}
                </span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-4 w-4 text-[#f08c4a]" />
                <span className="text-[#ffb984]">
                  {lang === 'pl'
                    ? `Ryzyko zasadzki: ${effectiveAmbush}%`
                    : `Ambush risk: ${effectiveAmbush}%`}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Ending Resolution OR Ritual Selection */}
        {ending ? (
          <div
            className={`gothic-card flex flex-col gap-3.5 p-6 text-center ${
              ending.kind === 'ambush'
                ? 'border-[#e04a3d]/75'
                : ending.kind === 'pilgrim'
                  ? 'border-[#f0bd5e]/75'
                  : 'border-[#64c49c]/65'
            }`}
          >
            <div className="mx-auto inline-flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#ffe1a6]">
              <Sparkles className="h-4 w-4" />
              <span>
                {ending.kind === 'ambush'
                  ? lang === 'pl'
                    ? 'Alarm w ciemności'
                    : 'Night Alarm'
                  : ending.kind === 'pilgrim'
                    ? lang === 'pl'
                      ? 'Niespodziewany dar'
                      : 'Unexpected Grace'
                    : lang === 'pl'
                      ? 'Ogień wygasa spokojnie'
                      : 'Calm Embers'}
              </span>
            </div>
            <h3 className="font-display text-2xl font-bold tracking-[0.14em] text-[#f8eedb]">
              {ending.title}
            </h3>
            <p className="mx-auto max-w-xl text-sm sm:text-base leading-relaxed italic text-[#e7d9c8]">
              “{ending.narrative}”
            </p>
            <div className="text-sm sm:text-base font-semibold text-[#ffe3a8]">{ending.detail}</div>
            <div className="mt-2 flex justify-center">
              <button
                type="button"
                onClick={onSkip}
                className="gothic-btn-primary font-display inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-6 py-2.5 text-sm font-bold tracking-[0.15em] text-[#fff6e8] transition-colors"
              >
                <span>
                  {ending.kind === 'ambush'
                    ? lang === 'pl'
                      ? 'Odeprzyj zasadzkę!'
                      : 'Face the Ambush!'
                    : lang === 'pl'
                      ? 'Wróć do walki'
                      : 'Return to Combat'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {state.availableRituals.map((id) => {
                const def = getCampRitualDef(id);
                const used = state.usedRituals.includes(id);
                const notEnoughRespite = state.respitePoints < def.cost;
                const notEnoughObols = def.obolCost !== undefined && obols < def.obolCost;
                const notEnoughHp = def.hpCost !== undefined && hp <= def.hpCost + 1;
                const notEnoughSanity = def.sanityCost !== undefined && sanity < def.sanityCost;
                const disabled =
                  used || notEnoughRespite || notEnoughObols || notEnoughHp || notEnoughSanity;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onUseRitual(id)}
                    className={`flex min-h-[44px] flex-col items-start justify-between gap-2 p-4 text-left transition-colors ${
                      used
                        ? 'gothic-inset cursor-default opacity-45'
                        : disabled
                          ? 'gothic-inset cursor-not-allowed opacity-55'
                          : 'gothic-card cursor-pointer hover:border-[#ffd27c]'
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#ffbe68] tabular-nums">
                        <span className="font-display text-sm sm:text-base tracking-[0.06em] text-[#f8eedb]">
                          {def.name[lang]}
                        </span>
                        <span className="shrink-0 font-mono-num text-xs">
                          {used ? (lang === 'pl' ? 'Użyto' : 'Used') : `${def.cost} ${pl ? 'pkt' : 'pt'}`}
                        </span>
                      </div>
                      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#dbd0be]">
                        {def.desc[lang]}
                        <span className="block font-semibold text-[#f4bc8e]">
                          {def.obolCost && '−' + def.obolCost + (pl ? ' oboli' : ' obols')}
                          {def.hpCost && '−' + def.hpCost + ' HP'}
                          {def.sanityCost && '−' + def.sanityCost + (pl ? ' poczytalności' : ' sanity')}
                        </span>
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <section className="border-t border-[#d99446]/40 pt-3">
              <h3 className="font-display text-lg text-[#ffe0ac]">{pl ? 'Jak spędzisz noc?' : 'How will you spend the night?'}</h3>
              <p className="mb-3 text-xs leading-relaxed text-[#dfd0bc]">
                {pl ? 'Wybór kończy obóz. O świcie obie bronie będą załadowane, a PPM gotowy. Poniżej 40 poczytalności ryzyko rośnie o 15 p.p.'
                  : 'Choose to end camp. Both guns reload and alt fire resets at dawn. Below 40 sanity, ambush risk rises by 15 points.'}
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {(Object.keys(REST_OPTIONS) as CampRest[]).map(id => {
                  const rest = REST_OPTIONS[id];
                  const risk = campRisk(state.nightWatchActive, state.ambushRisk + rest.risk, sanity);
                  const missing = rest.cost - state.respitePoints;
                  return <button key={id} type="button" disabled={missing > 0} onClick={() => onFinishCamp(id)}
                    className="gothic-card flex cursor-pointer flex-col gap-1 px-3 py-3 text-left text-xs text-[#ecd7ba] enabled:hover:border-amber-300 disabled:cursor-default disabled:opacity-60">
                    <strong className="text-sm text-[#ffd079]">{rest.name[lang]} · {rest.cost} {pl?'pkt':'pt'}</strong>
                    <span>{formatEffectSummary(rest.effect, lang)}</span>
                    <span className={risk > 35 ? 'text-[#ff9784]' : 'text-[#91e4c3]'}>{pl?'Zasadzka':'Ambush'} · {risk}%</span>
                    {missing > 0 && <span>{pl?'Brakuje':'Short by'} {missing} {pl?'pkt':'pt'}</span>}
                  </button>;
                })}
              </div>
            </section>
          </>
        )}

        {/* Camp Log */}
        {state.log.length > 0 && (
          <div className="gothic-inset p-3.5">
            <div className="mb-2 text-xs font-bold tracking-[0.18em] text-[#d6ba9a]">
              {lang === 'pl' ? 'Kronika obozu' : 'Campfire Log'}
            </div>
            <div className="flex flex-col gap-2 text-xs sm:text-sm">
              {state.log.map((entry, idx) => (
                <div key={`${entry.ritualId}-${idx}`} className="flex flex-col gap-0.5 border-b border-white/10 pb-2 last:border-b-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-[#ffe2b0]">{entry.title}</strong>
                    <span className="text-xs font-semibold text-[#9be4c6] tabular-nums">
                      {entry.summary}
                    </span>
                  </div>
                  <p className="text-xs italic text-[#d2c1ad]">“{entry.narrative}”</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
