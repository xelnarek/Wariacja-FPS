import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Crosshair, Skull } from 'lucide-react';
import { BESTIARY_ORDER, ENEMY_INFO, bestiaryRank, bestiaryNext, type EnemyKind, type SaveData } from '../game/types';
import { COPY } from '../game/i18n';
import './bestiary.css';

// Two 4×2 sheets. Keep the art independent of sorting and filters.
const tiles: Record<EnemyKind, number> = {
  squid: 0, cultist: 1, rlyeh: 2, prophet: 3, hound: 4, ripper: 5, mimic: 6, wraith: 7,
  centipede: 8, brute: 9, arachnid: 10, paladin: 11, flagellant: 12, gargoyle: 13, veilboss: 14, oracleboss: 15,
};
function Portrait({ kind }: { kind: EnemyKind }) {
  const tile = tiles[kind];
  return <span aria-hidden className={'folio-art ' + (tile < 8 ? 'beasts' : 'guardians')}
    style={{ backgroundPosition: ((tile % 4) * 100 / 3) + '% ' + (tile % 8 < 4 ? 0 : 100) + '%' }}/>;
}

type Filter = 'all' | 'ground' | 'air' | 'boss' | 'remaining';
function group(kind: EnemyKind) {
  return ENEMY_INFO[kind].isBoss ? 'boss' : ENEMY_INFO[kind].flying ? 'air' : 'ground';
}

export function Bestiary({save, click}: {save: SaveData; click: () => void}) {
  const pl = save.settings.lang === 'pl';
  const t = COPY[save.settings.lang];
  const [filter, setFilter] = useState<Filter>('all');
  const [kind, select] = useState<EnemyKind>(BESTIARY_ORDER[0]);
  const strip = useRef<HTMLDivElement>(null);
  const remaining = BESTIARY_ORDER.filter(k => !save.bestiaryKills[k]);
  const filters = {
    all: pl ? 'Wszystkie' : 'All',
    ground: pl ? 'Naziemne' : 'Ground',
    air: pl ? 'Latające' : 'Flying',
    boss: pl ? 'Bossowie' : 'Bosses',
    remaining: remaining.length ? (pl ? 'Do pokonania ' : 'Undefeated ') + remaining.length
      : (pl ? 'Komplet ✓' : 'Complete ✓'),
  };
  const entries = (id: Filter) => id === 'all' ? BESTIARY_ORDER : id === 'remaining'
    ? remaining : BESTIARY_ORDER.filter(k => group(k) === id);
  const list = entries(filter);
  const index = list.indexOf(kind);
  const info = t.enemies[kind];
  const kills = save.bestiaryKills[kind] ?? 0;
  const rank = bestiaryRank(kind, kills);
  const next = bestiaryNext(kind, kills);
  const turn = (step: number) => { click(); select(list[(index + step + list.length) % list.length]); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      turn(e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  useEffect(() => {
    const rail = strip.current;
    const active = rail?.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    if (!rail || !active) return;
    if (rail.contains(document.activeElement)) active.focus({preventScroll:true});
    if (rail.scrollWidth > rail.clientWidth) rail.scrollLeft = active.offsetLeft - (rail.clientWidth - active.clientWidth) / 2;
  }, [kind, filter]);
  return <div className="folio">
    <div className="folio-cover">
      <Portrait kind={kind}/>
      <div className="folio-pages">
        <button aria-label={pl ? 'Poprzednia karta' : 'Previous entry'} onClick={() => turn(-1)}><ChevronLeft/></button>
        <span>{String(index+1).padStart(2,'0')} / {list.length}</span>
        <button aria-label={pl ? 'Następna karta' : 'Next entry'} onClick={() => turn(1)}><ChevronRight/></button>
      </div>
    </div>
    <div className="folio-body">
      <div className="folio-filters">
        {(Object.keys(filters) as Filter[]).map(id => <button key={id} disabled={id === 'remaining' && !remaining.length} aria-pressed={id === filter}
          onClick={() => {
            click(); setFilter(id);
            const choices = entries(id);
            if (!choices.includes(kind)) select(choices[0]);
          }}>{filters[id]}</button>)}
      </div>
      <div className="folio-copy" aria-live="polite" aria-atomic="true">
        <small>{info.threat}</small>
        <h3 className="font-display">{info.name}</h3>
        <p>{info.desc}</p>
        <div className="folio-weak"><Crosshair size={17}/><span><b>{t.weakPoint}</b> · {info.weak}</span></div>
        <div className="folio-rank"><Skull size={15}/>{t.killsLabel} {kills}{rank < 3 && ' / ' + next}
          <small>{kills ? t.mastery[rank] : t.undiscovered}</small>
        </div>
        <progress value={Math.min(kills,next)} max={next} aria-label={t.killsLabel}/>
      </div>
      <div className="folio-strip" ref={strip}>
        {list.map(k => <button key={k} aria-label={t.enemies[k].name} title={t.enemies[k].name}
          aria-pressed={kind===k} onClick={() => {click(); select(k);}}>
          <Portrait kind={k}/>{save.bestiaryKills[k]>0 && <i/>}
        </button>)}
      </div>
    </div>
  </div>;
}
