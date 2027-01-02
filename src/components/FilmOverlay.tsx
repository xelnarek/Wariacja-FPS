import { SkipForward } from 'lucide-react';
import type { HudSnapshot, Lang } from '../game/types';
import { COPY } from '../game/i18n';
import { filmVoice } from '../game/cinematic';
import './film.css';

export function FilmOverlay({film, lang, skip, touch, reduced}: {
  film: NonNullable<HudSnapshot['film']>; lang: Lang; skip: () => void; touch: boolean; reduced: boolean;
}) {
  const pl = lang === 'pl';
  const t = COPY[lang];
  const titles = {...t.bossNames, bind: pl ? 'Powrót o świcie' : 'Home at dawn', hush: pl ? 'Pierwsza cisza' : 'The first silence'};
  const chapters = {
    veilboss:pl ? 'I  ·  Strażnik zasłony' : 'I  ·  Keeper of the veil',
    oracleboss:pl ? 'II  ·  Pan głębin' : 'II  ·  Lord of the deep',
    bind:pl ? 'Epilog  ·  Trzynasty węzeł' : 'Epilogue  ·  The thirteenth knot',
    hush:pl ? 'Epilog  ·  Przecięty sznur' : 'Epilogue  ·  The severed rope',
  };
  return <section role="dialog" aria-modal aria-label={titles[film.kind]} className="abyss-film" data-reduced={reduced}>
    <button onClick={skip} autoFocus><SkipForward size={15}/>{pl ? 'Pomiń' : 'Skip'}{!touch && <kbd>{pl?'Spacja':'Space'}</kbd>}</button>
    <div>
      <span>{chapters[film.kind]}</span>
      <h2 className="font-display">{titles[film.kind]}</h2>
      <p>{t.narratorLines[filmVoice[film.kind]]}</p>
    </div>
    <i style={{animationDuration:film.duration+'s'}}/>
  </section>;
}
