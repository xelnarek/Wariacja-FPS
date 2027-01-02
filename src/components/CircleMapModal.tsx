import {completionReward} from '../game/arenaEncounters';
import {pactToll} from '../game/director';
import {stageObjective,objectiveLabel,objectiveUnit} from '../game/stageObjectives';
import { Bell, BellOff, ChevronRight, Moon, Sunrise, X } from 'lucide-react';
import type { CircleNode, HudSnapshot, Lang } from '../game/types';
import { COPY } from '../game/i18n';
import world from '../assets/images/world_map_bg_1798808545565.jpg';
import bell from '../assets/images/bell.webp';

interface Props {
  hud: HudSnapshot;
  lang: Lang;
  onSelectNode: (nodeId: string) => void;
  onVow: (vow: 'bind' | 'hush') => void;
  onFinish: () => void;
  onClose: () => void;
}

const kinds: Record<CircleNode['nodeType'], [string,string]> = {
  hub: ['Obóz','Camp'], combat: ['Walka','Combat'], altar: ['Czarny ołtarz','Black altar'],
  relic: ['Relikt','Relic'], secret: ['Kapliczka','Shrine'], curio: ['Osobliwość','Curio'],
  camp: ['Ognisko','Campfire'], boss: ['Strażnik finału','Final guardian'],
};
const action = 'gothic-btn cursor-pointer py-3 px-5 text-sm font-bold tracking-wider hover:brightness-125';
const card = 'group flex flex-1 cursor-pointer flex-col gap-2 border border-[#bf91587a] bg-[#0b0b0bec] px-5 py-4 text-left leading-relaxed transition-colors hover:border-[#edbe76] hover:bg-[#251810] focus-visible:outline-amber-200';

export function CircleMapModal({hud,lang,onSelectNode,onVow,onFinish,onClose}: Props) {
  const {vow, path, finished} = hud.journey;
  const t = COPY[lang];
  const pl = lang === 'pl';
  const next = hud.circleNodes.filter(n => n.available);
  const old = path.map(id => hud.circleNodes.find(n => n.id === id)).filter(n => n !== undefined);
  const heading = !vow ? (pl ? 'Sznur dzwonnika' : 'The bell rope') : finished ?
    (vow === 'bind' ? (pl ? 'Powrót o świcie' : 'Home at dawn') : (pl ? 'Pierwsza cisza' : 'The first silence'))
    : (pl ? 'Szlak przez Kręgi' : 'Through the Circles');
  return (
    <div role="dialog" aria-modal aria-label={heading} className="fixed inset-0 z-30 grid place-items-center bg-black/80 p-3 safe-top safe-x safe-bottom">
      <section className="ember-scroll relative max-h-[92dvh] w-[min(900px,96vw)] overflow-y-auto border border-[#bd935b99] bg-cover bg-center p-5 text-[#e2d4bf] shadow-2xl sm:p-8"
        style={{backgroundImage: 'linear-gradient(90deg, #08080afc 0%, #09080bf2 40%, #0c080957 100%), url(' + (vow && !finished ? world : bell) + ')'}}>
        {!finished && <button className="absolute right-4 top-4 cursor-pointer border border-[#bd935b99] bg-black/75 p-2" aria-label={t.close} onClick={onClose}><X size={18}/></button>}
        <p className="text-xs font-bold tracking-[0.32em] text-[#ebb66b]">{t.subtitle}</p>
        <h2 className="font-display mt-2 mb-4 text-2xl font-bold text-amber-50 sm:text-4xl">{heading}</h2>
        {!vow ? <>
          <p className="max-w-md leading-relaxed">{pl
            ? 'Na mokrym sznurze jest dwanaście węzłów. Każdy wiązała inna matka. Z głębi studni dzieci proszą, żeby dzwonić dalej. Iwo prosi, żebyś pozwolił mu już zasnąć.'
            : 'Twelve knots in the wet rope, each tied by a different mother. Far down the well children beg you to keep ringing. Ivo asks if he may sleep now.'}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {(['bind','hush'] as const).map(key => {
              const bind = key === 'bind';
              const Icon = bind ? Bell : BellOff;
              return <button className={card} key={key} onClick={() => onVow(key)}>
                <span className="flex items-center gap-2 font-bold text-[#ffd893]"><Icon size={18}/>{bind ? (pl ? 'Zawiąż trzynasty węzeł' : 'Tie the thirteenth knot') : (pl ? 'Przetnij sznur' : 'Cut the rope')}</span>
                <span className="text-sm">{t.narratorLines[key]}</span>
                {!finished && <span className="mt-auto text-xs text-[#e7c492]">{pl ? 'Każda kolejna arena' : 'Each new arena'} · {bind ? (pl ? '+20 oboli, −8 poczytalności' : '+20 obols, −8 sanity') : (pl ? '+1 osłona, maks. 3' : '+1 ward, max. 3')}</span>}
                {!finished && <span className="text-xs text-[#b8e3da]">XIII · {bind
                  ? (pl ? 'Widmo uderza mocniej i daje 2 obole za każdy trafiony cel.' : 'The ghost hits harder and earns 2 obols per target.')
                  : (pl ? 'Wróć po światło w ciągu 6 s, by zyskać osłonę i 12 poczytalności.' : 'Reach the light within 6 s for a ward and 12 sanity.')}</span>}
              </button>;
            })}
          </div>
        </> : finished ? <>
          <div className="max-w-md space-y-4 leading-relaxed">
            {vow === 'bind' ? <Sunrise className="text-amber-300"/> : <Moon className="text-teal-200"/>}
            <p className="text-lg text-amber-50">{t.narratorLines[vow === 'bind' ? 'home' : 'rest']}</p>
            <p>{vow === 'bind'
              ? (pl ? 'Matki rozplątują węzły po jednym, aż na sznurze zostaje tylko twój. Gdy wyciągasz rękę, po drugiej stronie ktoś ściska ci dłoń.' : 'The mothers undo their knots one by one. Only yours remains. You reach for it and someone on the other side takes your hand.')
              : (pl ? 'Matka rozpoznaje córkę po głosie. Pozostałe matki czekają przy pustych butach. Pierwszy raz od trzech nocy słychać mewy.' : 'A mother knows her daughter by her voice. The others wait beside empty shoes. For the first time in three nights, you hear the gulls.')}</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className={action} onClick={onFinish}>{pl ? 'Zakończ wyprawę' : 'Finish expedition'}</button>
            <button className={action} onClick={() => onSelectNode('stage0_hub')}>{pl ? 'Wróć do obozu i walcz dalej' : 'Return to camp and keep fighting'}</button>
          </div>
        </> : <>
          <div className="flex flex-wrap items-center gap-1 text-xs text-[#d3b690]">
            {old.map(node => <span key={node.id} className="inline-flex items-center gap-1">{t.arenas[node.location].label}<ChevronRight size={13}/></span>)}
            <span className="text-amber-100">{pl ? 'Etap' : 'Stage'} {hud.circleStage}/5</span>
          </div>
          <p className="mt-4 max-w-md text-sm italic">{t.narratorLines[vow]}</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            {next.map(n => {const target=stageObjective(hud.runMode??'survival',n.location,n.stage,n.nodeType,hud.dailyTrial??'precision');
              const toll=pactToll(hud.pact,n.stage);
              const prize=completionReward(target.kind,n.stage,false);
              const reward=n.nodeType==='relic'?(pl?'Wybierz relikt na wejściu':'Choose a relic on entry'):n.nodeType==='altar'?(pl?'Żeton i dostęp do Czarnego Ołtarza':'Token and Black Altar access'):n.nodeType==='curio'?(pl?'Decyzja przy osobliwości':'Curio decision'):n.nodeType==='camp'?(pl?'Ognisko i zaopatrzenie':'Campfire and supplies'):n.nodeType==='secret'?(pl?'Sekret może zastąpić łowy':'Shrine can replace the hunt'):'';
              return <button key={n.id} className={card} onClick={() => onSelectNode(n.id)}>
              <span className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-widest text-[#ebb66b]">{kinds[n.nodeType][pl ? 0 : 1]}<ChevronRight size={14}/></span>
              <span className="font-display text-lg font-bold text-amber-50">{t.arenas[n.location].label}</span>
              <span className="text-sm">{t.arenas[n.location].lore}</span>
              <span className="border-t border-[#bd935b55] pt-2 text-xs text-[#c4ddcb]">{objectiveLabel(target.kind,lang)}{target.target>0&&` · ${target.target} ${objectiveUnit(target.primary,lang)}`}{target.killTarget>0&&` + ${target.killTarget} ${pl?'pok.':'kills'}`}</span>
              {reward&&<span className="text-xs text-[#d9c7a6]">{reward}</span>}
              {(prize.obols||prize.hp||prize.sanity||prize.ward||prize.tokens||prize.weapon)?<span className="text-xs text-[#c5ddc2]">{pl?'Po wykonaniu celu':'Objective reward'} · {[
                prize.obols?`+${prize.obols} ${pl?'ob.':'obols'}`:null,prize.hp?`+${prize.hp} HP`:null,prize.sanity?`+${prize.sanity} ${pl?'poczyt.':'sanity'}`:null,prize.ward?(pl?'+1 osłona':'+1 ward'):null,prize.tokens?(pl?'+1 żeton':'+1 token'):null,prize.weapon?(pl?'Broń':'Weapon'):null
              ].filter(Boolean).join(' · ')}</span>:null}
              {target.secretAlternative&&<span className="text-xs text-[#c5ddc2]">{pl?'Odkrycie kapliczki: +14 oboli i osłona':'Shrine discovery: +14 obols and a ward'}</span>}
              {n.location!=='hub'&&hud.pact!=='none'&&<span className="text-xs text-[#e5b09a]">{pl?'Cena paktu':'Pact toll'} · {toll.hp>0?`−${toll.hp} HP +${toll.obols} ob.`:toll.sanity>0?`−${toll.sanity} ${pl?'poczyt.':'sanity'} +${toll.altar} ${pl?'żeton':'token'}`:pl?'Zasadzka + broń':'Ambush + weapon'}</span>}
              {n.location !== 'hub' && <span className="mt-auto text-xs text-[#eabf85]">{vow === 'bind' ? (pl ? '+20 oboli, −8 poczytalności' : '+20 obols, −8 sanity') : (pl ? '+1 osłona, maks. 3' : '+1 ward, max. 3')}</span>}
            </button>})}
          </div>
        </>}
      </section>
    </div>
  );
}
