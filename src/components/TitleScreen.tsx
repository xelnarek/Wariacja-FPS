import { BookMarked, BookOpen, Compass, Flame, HelpCircle, Play, Settings, Shield, Sparkles, Swords, Trophy } from 'lucide-react';
import { BESTIARY_ORDER, type MidRunSave, type SaveData } from '../game/types';
import { COPY } from '../game/i18n';
import { PWAInstallButton } from './PWAInstallButton';
import './title.css';

type Destination = 'altar' | 'armory' | 'lore' | 'bestiary' | 'hall' | 'options' | 'guide';
type Props = {
  save: SaveData;
  resume: MidRunSave | null;
  start: () => void;
  continueRun: () => void;
  train: () => void;
  configure: (tab: 'play' | 'hero' | 'world') => void;
  open: (destination: Destination) => void;
  language: () => void;
};
const library = [
  ['altar', Flame], ['armory', Sparkles], ['lore', BookMarked], ['bestiary', BookOpen],
  ['hall', Trophy], ['options', Settings], ['guide', HelpCircle],
] as const;

export function TitleScreen({save, resume, start, continueRun, train, configure, open, language}: Props) {
  const {lang, reduceMotion} = save.settings;
  const {hero, difficulty, mode} = save.runConfig;
  const t = COPY[lang];
  const known = BESTIARY_ORDER.filter(kind => save.bestiaryKills[kind] > 0).length;
  const pl = lang === 'pl';
  return (
    <main className="bell-title" lang={lang}>
      {!reduceMotion && <div aria-hidden className="bell-ash">
        {Array.from({ length: 19 }, (_, i) => <i key={i} style={{
          left: (i * 37 % 98) + '%', animationDelay: '-' + (i * 0.63) + 's', animationDuration: (6 + i % 7) + 's',
        }} />)}
      </div>}
      <header>
        <span className="flex items-center gap-1.5"><Flame size={15}/>{save.essence.toLocaleString()} {t.essence}</span>
        {location.protocol !== 'file:' && <PWAInstallButton lang={lang} />}
        <button className="bell-lang" onClick={language} aria-label={pl ? 'English' : 'Polski'}>{lang.toUpperCase()}</button>
      </header>
      <section>
        <h1 className="font-display">Ember<br/><span>Abyss</span></h1>
        <div className="bell-sub">{t.subtitle}</div>
        <div className="bell-details">
          {resume ? <>{t.wave} {resume.wave} · {Math.ceil(resume.hp)} HP · {t.arenas[resume.arenaStyle].label}</>
            : <>{t.heroes[hero].name} · {t.modes[mode].label} · {t.difficulties[difficulty]}</>}
        </div>
        <button className="bell-start font-display" onClick={resume ? continueRun : start}>
          <Play size={16} fill="currentColor"/>{resume ? t.resumeRun : t.start}
        </button>
        <div className="bell-paths">
          <button onClick={() => configure('play')}><Swords/>{resume ? (pl ? 'Nowa wyprawa' : 'New run') : (pl ? 'Przygotuj wyprawę' : 'Plan expedition')}</button>
          <button onClick={() => configure('hero')}><Shield/>{pl ? 'Postać i pakt' : 'Hero and pact'}</button>
          <button onClick={() => configure('world')}><Compass/>{pl ? 'Świat i zasady' : 'World and rules'}</button>
          <button onClick={train}><Flame/>{pl ? 'Trening' : 'Training'}</button>
        </div>
      </section>
      <nav aria-label={pl ? 'Menu gry' : 'Game menu'}>
        {library.map(([id, Icon]) => <button key={id} aria-label={t[id]} onClick={() => open(id)}>
          <Icon/>{t[id]}
          {id === 'bestiary' && <span className="bell-count" title={pl ? 'Pokonane gatunki' : 'Species defeated'}>{known}/{BESTIARY_ORDER.length}</span>}
        </button>)}
      </nav>
    </main>
  );
}
