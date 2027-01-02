import type {
  CampEndingResult,
  CampRitualId,
  CurioId,
  CurioOutcomeTone,
  Lang,
  SupplyKind,
  SupplyPack,
} from './types';

export interface ExpeditionEffect {
  hp?: number;
  hpPct?: number; // fraction of maxHp
  maxHp?: number;
  sanity?: number;
  obols?: number;
  ward?: number;
  altarToken?: number;
  dmgMult?: number; // multiplicative e.g. 1.15
  critBonus?: number; // additive e.g. 0.12
  reloadMult?: number; // multiplicative speed e.g. 1.2
  sanityResist?: number; // additive 0..0.5
  deathsDoorResistBonus?: number;
  clearAffliction?: boolean;
  grantVirtue?: boolean;
  clearDeathsDoor?: boolean;
  grantAmulet?: boolean;
  addSupply?: Partial<SupplyPack>;
  ambushRiskDelta?: number;
  nightWatch?: boolean;
  triggerAmbush?: boolean;
}

export interface ExpeditionOutcome {
  title: Record<Lang, string>;
  narrative: Record<Lang, string>;
  tone: CurioOutcomeTone;
  weight: number;
  effect: ExpeditionEffect;
}

export interface CurioDef {
  id: CurioId;
  idealSupply: SupplyKind;
  name: Record<Lang, string>;
  flavor: Record<Lang, string>;
  hint: Record<Lang, string>;
  cleansedOutcomes: ExpeditionOutcome[];
  bareOutcomes: ExpeditionOutcome[];
  wrongSupplyOutcome: ExpeditionOutcome;
}

export interface CampRitualDef {
  id: CampRitualId;
  cost: number;
  obolCost?: number;
  hpCost?: number;
  sanityCost?: number;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  outcomes: ExpeditionOutcome[];
}

export const ALL_SUPPLIES: SupplyKind[] = ['holyWater', 'salt', 'key', 'bandage'];

export const SUPPLY_META: Record<
  SupplyKind,
  { name: Record<Lang, string>; shortDesc: Record<Lang, string>; accent: string }
> = {
  holyWater: {
    name: { pl: 'Woda Święcona', en: 'Holy Water' },
    shortDesc: { pl: 'Oczyszcza ołtarze i klątwy', en: 'Purges altars & curses' },
    accent: '#6ed5ff',
  },
  salt: {
    name: { pl: 'Poświęcona Sól', en: 'Blessed Salt' },
    shortDesc: { pl: 'Wiąże upiory i księgi', en: 'Binds ghosts & grimoires' },
    accent: '#efe7db',
  },
  key: {
    name: { pl: 'Żelazny Klucz', en: 'Skeleton Key' },
    shortDesc: { pl: 'Otwiera skrzynie i relikwie', en: 'Unlocks chests & reliquaries' },
    accent: '#e8b658',
  },
  bandage: {
    name: { pl: 'Jałowy Bandaż', en: 'Field Bandage' },
    shortDesc: { pl: 'Chroni przed ostrzem i krwią', en: 'Guards against blades & bleed' },
    accent: '#e06666',
  },
};

export const DEATHS_DOOR_QUOTES: Array<{ main: Record<Lang, string>; sub: Record<Lang, string> }> = [
  {
    main: {
      pl: 'Na krawędzi między oddechem a popiołem serce wciąż wygrywa ostatni takt.',
      en: 'Upon the precipice between breath and ash, the heart beats one defiant measure.',
    },
    sub: {
      pl: 'Kolejne trafienie może być końcem — ulecz się lub wyceluj w rannego z bliska.',
      en: 'The next blow may claim your soul — heal or aim at a nearby wounded foe.',
    },
  },
  {
    main: {
      pl: 'Wrota stoją uchylone, ale nikt nie kazał ci jeszcze przekraczać progu.',
      en: 'The threshold stands ajar, yet no decree compels you to step across.',
    },
    sub: {
      pl: 'Krew pulsuje w ciemności. Wytrwaj i odbierz życie wrogowi.',
      en: 'Blood thunders in the gloom. Endure and reclaim your vigor from the foe.',
    },
  },
  {
    main: {
      pl: 'Otchłań uśmiechnęła się za wcześnie. Dopóki trzymasz broń, wciąż oddychasz.',
      en: 'The abyss grinned too soon. While your fingers clasp steel, you still breathe.',
    },
    sub: {
      pl: 'Odporność na cios śmierci słabnie z każdym kolejnym uderzeniem.',
      en: 'Deathblow resist erodes with every successive strike you endure.',
    },
  },
  {
    main: {
      pl: 'Dzwon zabrzmiał pękniętym tonem — los zawahał się o uderzenie powieki.',
      en: 'The bronze bell tolled awry — fate hesitated by a heartbeat.',
    },
    sub: {
      pl: 'Szukaj krwi, apteczek lub ogniska, by zamknąć Wrota Śmierci.',
      en: 'Seek blood, healing, or the hearth to seal Death’s Door once more.',
    },
  },
  {
    main: {
      pl: 'Cienie wyciągają ręce, lecz złość bywa cięższa od grobowej ziemi.',
      en: 'Shadows claw at your ribs, yet stubborn wrath outweighs the grave.',
    },
    sub: {
      pl: 'Każde udane wykończenie natychmiast odrywa cię od progu śmierci.',
      en: 'Any Execute immediately pulls you back from the brink.',
    },
  },
];

export const CURIO_POOL: CurioDef[] = [
  {
    id: 'confessional',
    idealSupply: 'holyWater',
    name: { pl: 'Konfesjonał Piętna', en: 'Confessional of Stigma' },
    flavor: {
      pl: 'Drewniana krata spływa czarnym woskiem. Ze środka dobiega cichy szloch, który brzmi jak twój własny głos.',
      en: 'Black tallow drips through the carved lattice. Inside, a low sobbing wears the timbre of your own voice.',
    },
    hint: {
      pl: 'Smuga soli lub święcona woda mogłyby uciszyć pokutnika…',
      en: 'Consecrated water might absolve what lingers inside…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Rozgrzeszenie w popiele', en: 'Absolution in Ash' },
        narrative: {
          pl: 'Gdy woda dotyka kraty, cicha dłoń podaje ci ciepły medalion i znika jak dym ze świecy.',
          en: 'As water strikes the lattice, a pale hand slides forth a warm medallion and dissolves like candle smoke.',
        },
        tone: 'boon',
        weight: 3,
        effect: { sanity: 38, clearAffliction: true, ward: 1, obols: 18 },
      },
      {
        title: { pl: 'Święte natchnienie', en: 'Hallowed Resolve' },
        narrative: {
          pl: 'Zamiast wyznań usłyszałeś dawną modlitwę strażników. Umysł oczyszcza się z mgły obłędu.',
          en: 'Instead of sins, you hear the watchmen’s old litany. Madness lifts like cold fog.',
        },
        tone: 'secret',
        weight: 2,
        effect: { sanity: 50, grantVirtue: true, deathsDoorResistBonus: 0.08 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Cudze grzechy', en: 'Borrowed Sins' },
        narrative: {
          pl: 'Przez kratę ktoś szepcze listę zbrodni, których nie popełniłeś — ale czujesz ich ciężar na barkach.',
          en: 'Through the grille, a whisper recites crimes you never committed — yet your shoulders bow beneath their weight.',
        },
        tone: 'curse',
        weight: 3,
        effect: { sanity: -18, obols: 10 },
      },
      {
        title: { pl: 'Ukryty pierścień spowiednika', en: 'Confessor’s Signet' },
        narrative: {
          pl: 'Pod poduszką klęcznika znalazłeś ciężką garść Oboli i stary klucz kościelny.',
          en: 'Beneath the worn kneeler lies a heavy purse of Obols and an iron vestry key.',
        },
        tone: 'boon',
        weight: 2,
        effect: { obols: 32, addSupply: { key: 1 } },
      },
      {
        title: { pl: 'Zdradziecka krata', en: 'Splintered Grille' },
        narrative: {
          pl: 'Deska ustępuje z hukiem i tnie dłoń, lecz ze skrytki sypie się złoto pielgrzymów.',
          en: 'Rotted timber snaps across your knuckles, yet pilgrims’ gold spills from the false floor.',
        },
        tone: 'mixed',
        weight: 2,
        effect: { hpPct: -0.1, obols: 42 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Nieskuteczny gest', en: 'Empty Gesture' },
      narrative: {
        pl: 'Szept zza kraty milknie na chwilę z rozbawieniem. Przedmiot nie poruszył zaklętej pokuty.',
        en: 'The whisper behind the lattice pauses in dry amusement. That supply means nothing to this penance.',
      },
      tone: 'mixed',
      weight: 1,
      effect: { sanity: -6, obols: 12 },
    },
  },
  {
    id: 'ironMaiden',
    idealSupply: 'bandage',
    name: { pl: 'Żelazna Dziewica', en: 'Iron Maiden' },
    flavor: {
      pl: 'Zardzewiałe drzwiczki są lekko uchylone. Między kolcami połyskuje aksamitny mieszek i skrawek świętego pergaminu.',
      en: 'Rusted doors hang an inch ajar. Between darkened spikes glints a velvet purse and a scrap of sealed vellum.',
    },
    hint: {
      pl: 'Owijając dłonie grubym bandażem, unikniesz tężca i rozcięcia…',
      en: 'Wrapping your hands in a bandage should spare you the barbs…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Czysty łup spod kolców', en: 'Clean Plunder' },
        narrative: {
          pl: 'Owijasz ostrza materiałem i wyjmujesz skarb bez jednej kropli krwi. W środku był nawet amulet.',
          en: 'You pad the jagged spikes and draw out the hoard untouched by blood. A relic gleams beneath.',
        },
        tone: 'secret',
        weight: 2,
        effect: { obols: 48, grantAmulet: true },
      },
      {
        title: { pl: 'Zapasy kata', en: 'Executioner’s Stash' },
        narrative: {
          pl: 'W fałszywym dnie kryje się sakwa z solą, klucz oraz ciężka moneta dawnej straży.',
          en: 'A false bottom yields blessed salt, a skeleton key, and heavy warden coin.',
        },
        tone: 'boon',
        weight: 3,
        effect: { obols: 38, addSupply: { salt: 1, key: 1 }, critBonus: 0.05 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Głodna stal', en: 'Hungry Iron' },
        narrative: {
          pl: 'Zawias zamyka się z suchym trzaskiem! Szarpiesz rękę z kolców, zabierając tylko kilka zakrwawionych Oboli.',
          en: 'The rusted hinge snaps shut! You wrench free from the spikes with only a fistful of slick Obols.',
        },
        tone: 'curse',
        weight: 3,
        effect: { hpPct: -0.18, obols: 20 },
      },
      {
        title: { pl: 'Stara sakiewka', en: 'Dropped Purse' },
        narrative: {
          pl: 'Zaskakująco spokojnie sięgasz głębiej i wyciągasz zapomnianą sakwę strażnika.',
          en: 'Against the odds, your fingers slip clear between the blades and seize a warden’s pouch.',
        },
        tone: 'boon',
        weight: 2,
        effect: { obols: 40, dmgMult: 1.06 },
      },
      {
        title: { pl: 'Zimny dreszcz', en: 'Hollow Echo' },
        narrative: {
          pl: 'Wewnątrz jest pusto, ale po ściankach biegną wydrapane od środka nazwiska.',
          en: 'Nothing lies within save names scratched furiously into the iron from the inside.',
        },
        tone: 'curse',
        weight: 2,
        effect: { sanity: -15 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Stępiony przypadek', en: 'Clumsy Offering' },
      narrative: {
        pl: 'Kolce nie dbają o modlitwę ani klucze — ostrza rysują ci przedramię, gdy cofasz się w pośpiechu.',
        en: 'Rusted teeth care nothing for prayer or iron keys — a barb grazes your wrist as you pull back.',
      },
      tone: 'curse',
      weight: 1,
      effect: { hpPct: -0.09, obols: 14 },
    },
  },
  {
    id: 'sarcophagus',
    idealSupply: 'holyWater',
    name: { pl: 'Ociekający Sarkofag', en: 'Weeping Sarcophagus' },
    flavor: {
      pl: 'Kamienna pokrywa drży od wilgoci. Wokół herbu wyryto słowa: „Nie budź tego, kto opłakuje zaćmienie”.',
      en: 'Its stone lid beads with cold brine. Beneath the crest reads: “Wake not the one who mourns the eclipse.”',
    },
    hint: {
      pl: 'Woda święcona mogłaby uspokoić niespokojne prochy…',
      en: 'Holy water might still the weeping stone…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Błogosławieństwo rodu', en: 'Blessing of the House' },
        narrative: {
          pl: 'Płacz kamienia zamiera. Płyta odsuwa się sama, odsłaniając czyste płótna, pancerz i sakwę złota.',
          en: 'The stone ceases weeping and slides aside, granting clean linens, a ward, and noble coin.',
        },
        tone: 'boon',
        weight: 3,
        effect: { hpPct: 0.25, clearDeathsDoor: true, ward: 1, obols: 34 },
      },
      {
        title: { pl: 'Dar uśpionego paladyna', en: 'Sleeping Paladin’s Boon' },
        narrative: {
          pl: 'Wewnątrz spoczywa proch bez plamy zepsucia. Zyskujesz witalność i hart ducha.',
          en: 'Untainted ashes rest inside, lending vigor to your marrow and iron to your pulse.',
        },
        tone: 'secret',
        weight: 2,
        effect: { maxHp: 18, hp: 28, sanity: 22, deathsDoorResistBonus: 0.06 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Chłód grobowca', en: 'Grave Chill' },
        narrative: {
          pl: 'Z wnętrza bucha gęsta, lodowata para. Uciekasz z kilkoma monetami, ale w kościach zostaje mróz.',
          en: 'Freezing mist surges from the seam. You salvage loose coins while frost settles in your marrow.',
        },
        tone: 'mixed',
        weight: 3,
        effect: { sanity: -14, hpPct: -0.08, obols: 36 },
      },
      {
        title: { pl: 'Grobowe złoto', en: 'Funerary Gold' },
        narrative: {
          pl: 'Na piersi szkieletu leży ciężki kielich i nienaruszony zwój bandaży.',
          en: 'Across the skeleton’s ribs rest a gilded cup and an untouched roll of bandages.',
        },
        tone: 'boon',
        weight: 2,
        effect: { obols: 46, addSupply: { bandage: 1 } },
      },
      {
        title: { pl: 'Pęknięta pieczęć', en: 'Broken Seal' },
        narrative: {
          pl: 'Pokrywa spada ci z impetem na ramię. W ciemności rozlega się wściekły chichot.',
          en: 'The heavy lid slips across your shoulder while something unseen laughs from the dust.',
        },
        tone: 'curse',
        weight: 2,
        effect: { hpPct: -0.15, sanity: -10 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Obrażone prochy', en: 'Disturbed Ashes' },
      narrative: {
        pl: 'Kamień zaczyna pocić się jeszcze szybciej. Zmarli wyraźnie oczekiwali świętego obmycia.',
        en: 'The stone weeps faster in mute offense. The dead asked for ablution, not tinkering.',
      },
      tone: 'curse',
      weight: 1,
      effect: { sanity: -12 },
    },
  },
  {
    id: 'reliquary',
    idealSupply: 'key',
    name: { pl: 'Zapieczętowany Relikwiarz', en: 'Sealed Reliquary' },
    flavor: {
      pl: 'Mosiężna skrzynia opleciona różańcem i rdzawymi ćwiekami. W zamku słychać ciche tykanie.',
      en: 'A brass chest bound in iron rosaries and rusted studs. Something inside ticks like a dying watch.',
    },
    hint: {
      pl: 'Dobry klucz otworzy ją bez uruchamiania pułapki…',
      en: 'A skeleton key should trip the tumbler cleanly…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Skarbiec katedry', en: 'Cathedral Hoard' },
        narrative: {
          pl: 'Zamek ustępuje miękko jak masło. W środku błyszczą relikwie, złoto i znak Czarnego Ołtarza.',
          en: 'The latch yields smoothly. Inside gleam relics, heavy Obols, and a token of the Black Altar.',
        },
        tone: 'secret',
        weight: 2,
        effect: { obols: 62, altarToken: 1, grantAmulet: true },
      },
      {
        title: { pl: 'Kupiecka skrytka', en: 'Merchant’s Cache' },
        narrative: {
          pl: 'W jedwabiu spoczywają zapasy na całą dalszą drogę i sakwa czystego srebra.',
          en: 'Wrapped in faded silk lie expedition supplies and a purse of pure silver coin.',
        },
        tone: 'boon',
        weight: 3,
        effect: { obols: 50, addSupply: { holyWater: 1, salt: 1 }, ward: 1 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Zatruta sprężyna', en: 'Spiteful Spring' },
        narrative: {
          pl: 'Gdy próbujesz wyłamać wieko, igła wyskakuje prosto w palec. Udaje się jednak wyrwać część skarbu.',
          en: 'Prying the clasp triggers a fine needle trap — yet you still wrest free half the treasure.',
        },
        tone: 'mixed',
        weight: 3,
        effect: { hpPct: -0.14, obols: 32 },
      },
      {
        title: { pl: 'Pęknięty zamek', en: 'Rusted Latch' },
        narrative: {
          pl: 'Rdza poddaje się szybciej, niż się spodziewałeś! Garść Oboli wpada w twoje ręce.',
          en: 'Corrosion finishes the thief’s work for you! A gleaming spill of Obols fills your pouch.',
        },
        tone: 'boon',
        weight: 2,
        effect: { obols: 42 },
      },
      {
        title: { pl: 'Wrzask z wnętrza', en: 'Bottled Shriek' },
        narrative: {
          pl: 'Pęknięte naczynie wypuszcza dym pełen przerażających szeptów. Skrzynia jest pusta.',
          en: 'A cracked phial exhales a lungful of shrieking smoke. Nothing else remains inside.',
        },
        tone: 'curse',
        weight: 2,
        effect: { sanity: -20 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Zacięty mechanizm', en: 'Jammed Tumbler' },
      narrative: {
        pl: 'Zamek ani drgnie. Potrzebujesz prawdziwego klucza, nie obrzędów.',
        en: 'The brass lock refuses to budge. It asks for iron teeth, not ritual.',
      },
      tone: 'mixed',
      weight: 1,
      effect: { obols: 10 },
    },
  },
  {
    id: 'grimoire',
    idealSupply: 'salt',
    name: { pl: 'Księga w Łańcuchach', en: 'Chained Grimoire' },
    flavor: {
      pl: 'Stronice przewracają się same, choć w korytarzu nie ma wiatru. Litery pełzają po pergaminie jak czarne mrówki.',
      en: 'Pages turn themselves in dead still air. Ink crawls across the vellum like wet beetles.',
    },
    hint: {
      pl: 'Krąg poświęconej soli utrzyma zakazaną wiedzę na smyczy…',
      en: 'A circle of blessed salt should tether the forbidden ink…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Zakazana precyzja', en: 'Forbidden Precision' },
        narrative: {
          pl: 'Sól zamraża ruchliwe znaki. Bezpiecznie przepisujesz formułę niszczącą pancerz potworów.',
          en: 'Salt freezes the crawling glyphs. You safely copy a killing cadence that splits eldritch armor.',
        },
        tone: 'secret',
        weight: 3,
        effect: { dmgMult: 1.14, critBonus: 0.08, sanity: 10 },
      },
      {
        title: { pl: 'Słowo odnowy', en: 'Word of Unbinding' },
        narrative: {
          pl: 'Zatrzymany wers rozbija klątwę ciążącą nad umysłem i przywraca spokój.',
          en: 'A bound verse shatters the creeping dread in your skull and grants sudden clarity.',
        },
        tone: 'boon',
        weight: 2,
        effect: { sanity: 34, clearAffliction: true, altarToken: 1 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Za głębokie spojrzenie', en: 'Too Deep a Gaze' },
        narrative: {
          pl: 'Zrozumiałeś jedno zdanie za dużo — głowa pęka, ale twoje strzały zyskują mroczną celność.',
          en: 'You read one line too far — your mind reels, yet your aim turns savagely lethal.',
        },
        tone: 'mixed',
        weight: 3,
        effect: { sanity: -22, dmgMult: 1.12, critBonus: 0.06 },
      },
      {
        title: { pl: 'Płonące wersy', en: 'Scorched Pages' },
        narrative: {
          pl: 'Pergamin wybucha fioletowym ogniem, parząc oczy i myśli.',
          en: 'The vellum flares violet, searing both retinas and memory.',
        },
        tone: 'curse',
        weight: 2,
        effect: { sanity: -26, hpPct: -0.06 },
      },
      {
        title: { pl: 'Wklejona mapa', en: 'Pressed Map' },
        narrative: {
          pl: 'Wypada pożółkła kartka z zaznaczonymi skrytkami i kilkoma Obolami.',
          en: 'A yellowed slip flutters out marking hidden stashes beside loose Obols.',
        },
        tone: 'boon',
        weight: 2,
        effect: { obols: 35, addSupply: { holyWater: 1 } },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Rozwścieczony atrament', en: 'Restless Ink' },
      narrative: {
        pl: 'Litery wyśmiewają nieudolną próbę i wślizgują się pod powieki szeptem.',
        en: 'The glyphs mock your clumsy rite and slip behind your eyelids as cold murmurs.',
      },
      tone: 'curse',
      weight: 1,
      effect: { sanity: -15 },
    },
  },
  {
    id: 'bellAltar',
    idealSupply: 'salt',
    name: { pl: 'Ołtarz Pękniętego Dzwonu', en: 'Altar of the Cracked Bell' },
    flavor: {
      pl: 'Mały dzwon z czarnego brązu wisi nad kamienną misą. Jedna rysa drży, jakby wciąż pamiętała ostatnie uderzenie.',
      en: 'A black bronze bell hangs over a stone basin. Its hairline crack still hums with an old toll.',
    },
    hint: {
      pl: 'Sól w misie wygłusza złowrogie echo i oczyszcza brąz…',
      en: 'Salt in the basin should temper the malignant echo…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Czysty ton', en: 'Pure Resonance' },
        narrative: {
          pl: 'Dzwon brzmi ciepło jak świt nad ruinami. Duch się prostuje, a rany przestają palić.',
          en: 'The bell rings clear as dawn over ruins. Your pulse steadies and wounds cease their sting.',
        },
        tone: 'boon',
        weight: 3,
        effect: { sanity: 36, hpPct: 0.22, clearDeathsDoor: true, ward: 1 },
      },
      {
        title: { pl: 'Rezonans gromu', en: 'Thunder Resonance' },
        narrative: {
          pl: 'Metaliczna fala wzmacnia stal i przyśpiesza każdą przeładowaną komorę.',
          en: 'A bright metallic chord tempers your gear and hastens every reload.',
        },
        tone: 'secret',
        weight: 2,
        effect: { reloadMult: 1.2, critBonus: 0.08, obols: 24 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Pęknięty dźwięk', en: 'Cracked Toll' },
        narrative: {
          pl: 'Fałszywa nuta rozdziera uszy, choć po chwili przypływ adrenaliny wyostrza refleks.',
          en: 'A sour note rattles your skull, yet raw adrenaline sharpens every reflex.',
        },
        tone: 'mixed',
        weight: 3,
        effect: { sanity: -14, reloadMult: 1.12 },
      },
      {
        title: { pl: 'Ofiarne Obole', en: 'Votive Obols' },
        narrative: {
          pl: 'Na dnie misy leży garść monet zostawionych przez dawnych dzwonników.',
          en: 'At the basin’s floor gleam coins left by long-vanished bellringers.',
        },
        tone: 'boon',
        weight: 2,
        effect: { obols: 38 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Głuchy brzęk', en: 'Dull Clatter' },
      narrative: {
        pl: 'Spiż nie reaguje na ten dar. Echo wraca z lekkim dreszczem.',
        en: 'The dark bronze stays cold. Only a faint shiver echoes down the hall.',
      },
      tone: 'mixed',
      weight: 1,
      effect: { sanity: -8 },
    },
  },
  {
    id: 'weaponRack',
    idealSupply: 'bandage',
    name: { pl: 'Stojak na Oręż z Popiołu', en: 'Ashen Weapon Rack' },
    flavor: {
      pl: 'Wśród połamanych włóczni leżą osełki, srebrne naboje i ostre jak brzytwa gwoździe.',
      en: 'Among snapped pikes lie oilstones, silver shot, and razor-edged relic spikes.',
    },
    hint: {
      pl: 'Bandaż pozwoli bezpiecznie zebrać srebrne odłamki i ulepszyć uchwyt…',
      en: 'Clean cloth lets you salvage razor shards and re-wrap your grip…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Mistrzowski chwyt', en: 'Masterwork Grip' },
        narrative: {
          pl: 'Owijasz kolbę świeżym płótnem i ostrzysz krawędź. Broń leży w dłoni jak przedłużenie woli.',
          en: 'You bind your grip and hone the edge. The weapon settles into your palm like sheer intent.',
        },
        tone: 'boon',
        weight: 3,
        effect: { dmgMult: 1.12, critBonus: 0.1, reloadMult: 1.1 },
      },
      {
        title: { pl: 'Zestaw srebrnej straży', en: 'Silver Guard Kit' },
        narrative: {
          pl: 'Pod szmatą kryje się idealny klucz, garść monet i odznaka kapitana.',
          en: 'Wrapped beneath oilcloth rest a brass key, heavy coins, and a captain’s ward-seal.',
        },
        tone: 'secret',
        weight: 2,
        effect: { obols: 42, addSupply: { key: 1 }, ward: 1, dmgMult: 1.08 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Skaleczona dłoń', en: 'Nicked Palm' },
        narrative: {
          pl: 'Stare ostrze tnie kciuk, ale udało się znaleźć garść solidnych pocisków.',
          en: 'A rusted burr slices your thumb, though you claim a fierce cache of silver shot.',
        },
        tone: 'mixed',
        weight: 3,
        effect: { hpPct: -0.09, dmgMult: 1.09 },
      },
      {
        title: { pl: 'Zapomniana osełka', en: 'Whetstone Find' },
        narrative: {
          pl: 'Szybkie przetarcie ostrza przywraca mu dawny blask.',
          en: 'Three brisk strokes across stone restore a vicious keen edge.',
        },
        tone: 'boon',
        weight: 2,
        effect: { critBonus: 0.08, obols: 16 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Zbędna ostrożność', en: 'Wasted Care' },
      narrative: {
        pl: 'Stal wymaga szmaty i oleju, nie sakramentu. Zabierasz tylko kilka drobiazgów.',
        en: 'Steel asks for linen and oil, not ceremony. You pocket a few stray coins.',
      },
      tone: 'mixed',
      weight: 1,
      effect: { obols: 15 },
    },
  },
  {
    id: 'ichorWell',
    idealSupply: 'holyWater',
    name: { pl: 'Studnia Czarnego Ichoru', en: 'Well of Black Ichor' },
    flavor: {
      pl: 'Lustro płynu nie odbija pochodni. W głębi porusza się bladoniebieska iskra — jakby zatopiona gwiazda.',
      en: 'Its pitch surface refuses torchlight. Far below pulses a faint cyan spark, like a drowned star.',
    },
    hint: {
      pl: 'Woda święcona oczyści źródło przed dotknięciem…',
      en: 'Holy water might clarify the tainted basin…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Przejrzyste źródło', en: 'Clarified Spring' },
        narrative: {
          pl: 'Czerń rozstępuje się. Łyk czystej wody zmywa zmęczenie i wzmacnia odporność ciała.',
          en: 'Darkness parts cleanly. One cold draught washes away exhaustion and steel- hardens your vigor.',
        },
        tone: 'boon',
        weight: 3,
        effect: { hpPct: 0.35, maxHp: 14, clearDeathsDoor: true, sanity: 22 },
      },
      {
        title: { pl: 'Gwiazda z głębin', en: 'Sunken Starlight' },
        narrative: {
          pl: 'Wyławiasz błyszczący amulet, który wciąż drży dawną mocą.',
          en: 'You draw a pale amulet from the cleared mirror, humming with quiet defiance.',
        },
        tone: 'secret',
        weight: 2,
        effect: { grantAmulet: true, sanity: 18, obols: 20 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Słodka trucizna', en: 'Sweet Venom' },
        narrative: {
          pl: 'Płyn smakuje jak popiół i piorun — pali żołądek, ale napełnia żyły dziką siłą.',
          en: 'The draft tastes of ash and lightning — searing your throat while igniting savage strength.',
        },
        tone: 'mixed',
        weight: 3,
        effect: { hpPct: -0.15, sanity: -10, dmgMult: 1.15 },
      },
      {
        title: { pl: 'Wizja topielców', en: 'Drowned Visions' },
        narrative: {
          pl: 'Twarz w odbiciu nie należy do ciebie i przez długą chwilę mruga powolniej niż ty.',
          en: 'The face beneath the surface isn’t yours, and it blinks a breath later than you do.',
        },
        tone: 'curse',
        weight: 2,
        effect: { sanity: -22 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Mętna reakcja', en: 'Clouded Waters' },
      narrative: {
        pl: 'Ichor syczy nieprzyjaźnie i wypluwa na brzeg kilka zaśniedziałych monet.',
        en: 'The ichor hisses sourly and spits a handful of tarnished coins onto the rim.',
      },
      tone: 'mixed',
      weight: 1,
      effect: { obols: 20, sanity: -6 },
    },
  },
  {
    id: 'scoutPack',
    idealSupply: 'key',
    name: { pl: 'Plecak Poległego Zwiadowcy', en: 'Fallen Scout’s Pack' },
    flavor: {
      pl: 'Skórzane pasy są pocięte pazurami, ale boczna kasetka wciąż jest zamknięta na kłódkę.',
      en: 'Leather straps hang shredded by claws, yet the iron side-case remains locked tight.',
    },
    hint: {
      pl: 'Klucz oszczędzi czasu i uchroni zawartość przed zniszczeniem…',
      en: 'A key saves the lockbox from being smashed open…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Kompletne racje', en: 'Intact Expedition Kit' },
        narrative: {
          pl: 'Zwiadowca wiedział, jak przeżyć: znajdujesz bandaż, sól, wodę i list z ostrzeżeniem.',
          en: 'The scout packed for hell itself: bandages, salt, holy water, and a map note await inside.',
        },
        tone: 'boon',
        weight: 3,
        effect: { obols: 34, addSupply: { bandage: 1, salt: 1, holyWater: 1 }, ambushRiskDelta: -15 },
      },
      {
        title: { pl: 'Dziennik cienia', en: 'Shadow Journal' },
        narrative: {
          pl: 'Zapiski ostrzegają przed zasadzkami następnego Kręgu — zyskujesz czujność i łup.',
          en: 'Torn notes expose the next circle’s ambush lanes, gifting both vigilance and coin.',
        },
        tone: 'secret',
        weight: 2,
        effect: { obols: 44, nightWatch: true, critBonus: 0.06, sanity: 12 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Rozsypane zapasy', en: 'Scattered Rations' },
        narrative: {
          pl: 'Ratujesz bandaże i trochę monet, choć reszta przepadła w błocie.',
          en: 'You salvage a clean bandage and loose coin before the rest collapses into silt.',
        },
        tone: 'boon',
        weight: 3,
        effect: { obols: 24, addSupply: { bandage: 1 } },
      },
      {
        title: { pl: 'Gniazdo pająków', en: 'Nest of Spiders' },
        narrative: {
          pl: 'Z kieszeni wysypują się blade insekty! Cofasz się z odrazą, gubiąc spokój.',
          en: 'Pale skitterers erupt from the seam! You recoil cleanly, though your nerves fray.',
        },
        tone: 'curse',
        weight: 2,
        effect: { sanity: -14, hpPct: -0.06 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Pospieszne przeszukanie', en: 'Hasty Search' },
      narrative: {
        pl: 'Kasetka nie otwiera się po dobroci, ale z zewnątrz wyjmujesz garść drobnych.',
        en: 'The iron case stays shut, leaving only stray coins in the outer folds.',
      },
      tone: 'mixed',
      weight: 1,
      effect: { obols: 16 },
    },
  },
  {
    id: 'brineChest',
    idealSupply: 'key',
    name: { pl: 'Skrzynia z Solanki', en: 'Brine-Caked Strongbox' },
    flavor: {
      pl: 'Drewno obrosło muszlami i zielonkawym śluzem. Na wieczku widać pieczęć dawnych przemytników portu.',
      en: 'Timber crusted in shells and sea-slime. A drowned smuggler’s seal still clings to the clasp.',
    },
    hint: {
      pl: 'Klucz rozłamie solny korek bez hałasu…',
      en: 'A key should break the salt-frozen clasp silently…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Skarb przemytników', en: 'Smuggler’s Bounty' },
        narrative: {
          pl: 'Podwójne dno ugina się od Oboli i rzadkiego talizmanu wyrzuconego przez morze.',
          en: 'A false deck sags with Obols and a sea-worn talisman tossed from forgotten wrecks.',
        },
        tone: 'secret',
        weight: 2,
        effect: { obols: 72, grantAmulet: true },
      },
      {
        title: { pl: 'Morski ładunek', en: 'Harbor Cargo' },
        narrative: {
          pl: 'Solidna sakwa monet, sól morska i żelazna tarcza modlitewna.',
          en: 'Heavy coin, coarse sea-salt, and a ward-blessed plate wait dry inside.',
        },
        tone: 'boon',
        weight: 3,
        effect: { obols: 54, addSupply: { salt: 1 }, ward: 1 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Morskie złoto', en: 'Drowned Coin' },
        narrative: {
          pl: 'Śluz brudzi ręce, lecz zamek puszcza. Zabierasz solidną garść ciężkich Oboli.',
          en: 'Cold brine coats your sleeves, yet the latch gives way to a stout spill of coin.',
        },
        tone: 'boon',
        weight: 2,
        effect: { obols: 40 },
      },
      {
        title: { pl: 'Oddech głębin', en: 'Abyssal Draft' },
        narrative: {
          pl: 'Z wnętrza bucha fetor gnijących alg i pieśń, której nie chcesz pamiętać.',
          en: 'A reek of sunken kelp rushes out along with a low chorus you wish to forget.',
        },
        tone: 'curse',
        weight: 3,
        effect: { sanity: -18, obols: 22 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Śliska pokrywa', en: 'Slippery Lid' },
      narrative: {
        pl: 'Zamek wymaga żelaza, nie rytuału — udaje się jednak zdrapać kilka monet z obręczy.',
        en: 'Salt-sealed brass needs a real key. You pry only a few loose coins from the rim.',
      },
      tone: 'mixed',
      weight: 1,
      effect: { obols: 14 },
    },
  },
  {
    id: 'facelessIdol',
    idealSupply: 'salt',
    name: { pl: 'Posąg Bez Twarzy', en: 'Faceless Idol' },
    flavor: {
      pl: 'Obsydianowa figura patrzy tam, gdzie nie powinno być oczu. U jej stóp leżą dwie wypalone świece.',
      en: 'An obsidian silhouette stares where no eyes were carved. Twin stubs of wax guard its hem.',
    },
    hint: {
      pl: 'Poświęcona sól może rozproszyć urojenia kamienia…',
      en: 'Blessed salt might shatter the idol’s quiet trance…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Skorupa rozbita', en: 'Cracked Illusion' },
        narrative: {
          pl: 'Biały krąg soli gasi zimne szepty. Z pęknięcia wysypuje się znak ołtarza i czysta esencja.',
          en: 'Salt snuffs out the cold murmurs. From a seam tumbles an altar token and bright resolve.',
        },
        tone: 'secret',
        weight: 2,
        effect: { altarToken: 1, sanity: 30, dmgMult: 1.1 },
      },
      {
        title: { pl: 'Jasny wzrok', en: 'Unclouded Sight' },
        narrative: {
          pl: 'Mgła w oczach znika — dostrzegasz słabe punkty potworów z ostrością chirurga.',
          en: 'The haze breaks — you perceive weak spots with a surgeon’s ruthless clarity.',
        },
        tone: 'boon',
        weight: 3,
        effect: { critBonus: 0.12, sanity: 22 },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Szept zza zasłony', en: 'Veiled Whisper' },
        narrative: {
          pl: 'Obiecują ci siłę za skrawek spokoju. Czujesz, jak dłoń zaciska się mocniej na broni.',
          en: 'It trades a sliver of peace for ruthless edge. Your grip tightens fiercely on the trigger.',
        },
        tone: 'mixed',
        weight: 3,
        effect: { sanity: -20, dmgMult: 1.14 },
      },
      {
        title: { pl: 'Puste spojrzenie', en: 'Hollow Stare' },
        narrative: {
          pl: 'Im dłużej patrzysz, tym bardziej gładka wydaje się twarz… i twoje własne dłonie.',
          en: 'The longer you stare, the smoother its face becomes — and your own knuckles begin to blur.',
        },
        tone: 'curse',
        weight: 2,
        effect: { sanity: -24 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Niewzruszony obsydian', en: 'Unmoved Obsidian' },
      narrative: {
        pl: 'Kamień przyjmuje twój gest milczeniem cięższym niż grób.',
        en: 'The stone swallows your gesture in a silence heavier than slate.',
      },
      tone: 'curse',
      weight: 1,
      effect: { sanity: -10 },
    },
  },
  {
    id: 'boneCage',
    idealSupply: 'bandage',
    name: { pl: 'Klatka Śpiewającego Ptaka', en: 'Gilded Bone Cage' },
    flavor: {
      pl: 'W klatce z żeber drży blady kruk o przetrąconym skrzydle. Wydobywa z siebie cichy, ludzki ton.',
      en: 'Inside a rib-iron cage trembles a pale raven with a snapped wing, humming a fragile tune.',
    },
    hint: {
      pl: 'Opatrunek uleczy skrzydło i odwdzięczy się szczęściem…',
      en: 'A clean bandage might mend its wing and earn its favor…',
    },
    cleansedOutcomes: [
      {
        title: { pl: 'Pieśń odważnych', en: 'Song of the Dauntless' },
        narrative: {
          pl: 'Ptak unosi się nad korytarzem i zrzuca przed tobą czarne pióro oraz pełną sakwę.',
          en: 'The bird rises into the vault, letting fall a warm feather and a heavy purse.',
        },
        tone: 'boon',
        weight: 3,
        effect: { sanity: 32, hpPct: 0.2, clearDeathsDoor: true, obols: 30 },
      },
      {
        title: { pl: 'Zwiastun przetrwania', en: 'Omen of Survival' },
        narrative: {
          pl: 'Jego spojrzenie jakby cofało rękę śmierci. Czujesz w sobie nieznany dotąd spokój.',
          en: 'Its steady gaze pushes death a pace further back. A rare calm settles inside your chest.',
        },
        tone: 'secret',
        weight: 2,
        effect: { deathsDoorResistBonus: 0.12, ward: 1, grantVirtue: true },
      },
    ],
    bareOutcomes: [
      {
        title: { pl: 'Dziób i pióra', en: 'Beak and Feather' },
        narrative: {
          pl: 'Przerażony ptak dziobie cię w rękę, ale przez szpary dostajesz się do błyszczących monet.',
          en: 'The panicked bird nips your wrist, yet you slip loose the coins hidden beneath the straw.',
        },
        tone: 'mixed',
        weight: 3,
        effect: { hpPct: -0.08, obols: 28 },
      },
      {
        title: { pl: 'Rozczarowanie ciszą', en: 'Fallen Silence' },
        narrative: {
          pl: 'Kruk przestaje śpiewać. W korytarzu robi się nagle znacznie ciemniej.',
          en: 'The raven falls mute. The torchlit corridor feels two shades darker in an instant.',
        },
        tone: 'curse',
        weight: 2,
        effect: { sanity: -16 },
      },
    ],
    wrongSupplyOutcome: {
      title: { pl: 'Płoszliwe trzepotanie', en: 'Startled Wings' },
      narrative: {
        pl: 'Klatka drży, ale ptak potrzebuje jedynie miękkiego opatrunku.',
        en: 'The cage rattles gently; the creature only needed linen for its wing.',
      },
      tone: 'mixed',
      weight: 1,
      effect: { sanity: -4 },
    },
  },
];

export const CAMP_RITUAL_POOL: CampRitualDef[] = [
  {
    id: 'stitchWounds',
    cost: 3,
    name: { pl: 'Zaszyj rany', en: 'Stitch Wounds' },
    desc: {
      pl: '+40% HP · zamyka Wrota Śmierci · szansa na dodatkowy bandaż',
      en: '+40% HP · seals Death’s Door · chance for an extra bandage',
    },
    outcomes: [
      {
        title: { pl: 'Czysty szew przy ogniu', en: 'Clean Stitches by Firelight' },
        narrative: {
          pl: 'Rozgrzana igła boli jak diabli, ale oddech staje się głęboki i równy. Krew przestaje sączyć się przez pancerz.',
          en: 'The heated needle bites fiercely, yet breath returns deep and steady. Bleeding ceases beneath the plate.',
        },
        tone: 'boon',
        weight: 3,
        effect: { hpPct: 0.4, clearDeathsDoor: true },
      },
      {
        title: { pl: 'Pewna ręka medyka', en: 'Surgeon’s Poise' },
        narrative: {
          pl: 'Opatrunek ułożył się perfekcyjnie — zostało ci jeszcze płótna na dalszą drogę.',
          en: 'Every knot holds fast, leaving clean linen to spare for the corridor ahead.',
        },
        tone: 'secret',
        weight: 1,
        effect: { hpPct: 0.48, clearDeathsDoor: true, addSupply: { bandage: 1 } },
      },
    ],
  },
  {
    id: 'emberPrayer',
    cost: 3,
    name: { pl: 'Modlitwa przy żarze', en: 'Prayer by the Hearth' },
    desc: {
      pl: '+36 Poczytalności · uspokaja cienie · szansa na iskrę Cnoty',
      en: '+36 Sanity · quiets the dark · chance to kindle Virtue',
    },
    outcomes: [
      {
        title: { pl: 'Cicha otucha', en: 'Quiet Solace' },
        narrative: {
          pl: 'Płomień trzaska rytmicznie, jakby ktoś czuwał razem z tobą. Szepty za filarami cichną.',
          en: 'The hearth crackles like an old friend keeping watch. Murmurs behind the pillars recede.',
        },
        tone: 'boon',
        weight: 3,
        effect: { sanity: 36, clearAffliction: true },
      },
      {
        title: { pl: 'Przebłysk jasności', en: 'Spark of Virtue' },
        narrative: {
          pl: 'W żarze widzisz kształt, który każe ci wstać i patrzeć prosto w mrok bez lęku.',
          en: 'In the glowing coals gleams a steady resolve that defies the encroaching void.',
        },
        tone: 'secret',
        weight: 1,
        effect: { sanity: 48, grantVirtue: true, deathsDoorResistBonus: 0.06 },
      },
    ],
  },
  {
    id: 'honeBlade',
    cost: 4,
    name: { pl: 'Ostrzenie oręża', en: 'Hone the Edge' },
    desc: {
      pl: '+16% DMG · +12% szansy na crit · na dalszy etap wyprawy',
      en: '+16% DMG · +12% crit chance · empowers the descent ahead',
    },
    outcomes: [
      {
        title: { pl: 'Zimna stal gotowa', en: 'Cold Steel Ready' },
        narrative: {
          pl: 'Osełka śpiewa o srebrze i żelazie. Każda kula i ostrze czekają na kolejny Krąg.',
          en: 'Oilstone hums along silver and iron. Every round and blade hungers for the next circle.',
        },
        tone: 'boon',
        weight: 3,
        effect: { dmgMult: 1.16, critBonus: 0.12 },
      },
      {
        title: { pl: 'Idealna równowaga', en: 'Unbroken Balance' },
        narrative: {
          pl: 'Wyczyściłeś mechanizm do ostatniej sprężyny — broń ładuje się szybciej i uderza celniej.',
          en: 'You stripped every spring clean — the weapon cycles brisker and bites deeper.',
        },
        tone: 'secret',
        weight: 1,
        effect: { dmgMult: 1.2, critBonus: 0.14, reloadMult: 1.12 },
      },
    ],
  },
  {
    id: 'nightWatch',
    cost: 4,
    name: { pl: 'Nocna warta', en: 'Keep Night Watch' },
    desc: {
      pl: 'Blokuje Zasadzkę w Ciemności · +18% szybkości przeładowania',
      en: 'Prevents Night Ambush · +18% reload speed',
    },
    outcomes: [
      {
        title: { pl: 'Czułe ucho w mroku', en: 'Vigilant Eyes' },
        narrative: {
          pl: 'Przez cały odpoczynek utrzymujesz płomień i słuchasz echa. Żaden cień nie podejdzie bez szelestu.',
          en: 'You keep the flame fed and weigh every echo. No shadow crosses this stone unchallenged.',
        },
        tone: 'boon',
        weight: 1,
        effect: { nightWatch: true, reloadMult: 1.18, ambushRiskDelta: -100 },
      },
    ],
  },
  {
    id: 'ashDivination',
    cost: 3,
    name: { pl: 'Wróżba z popiołu', en: 'Ash Divination' },
    desc: {
      pl: 'Losowe zapasy taktyczne + Obole lub wgląd w tajemnicę',
      en: 'Random tactical supplies + Obols or rare insight',
    },
    outcomes: [
      {
        title: { pl: 'Ślad pielgrzymów', en: 'Pilgrim’s Trail' },
        narrative: {
          pl: 'W ciepłym popiele wyczuwasz ukrytą skrytkę z wodą święconą i solą.',
          en: 'Warm ashes yield a buried satchel of holy water and blessed salt.',
        },
        tone: 'boon',
        weight: 3,
        effect: { addSupply: { holyWater: 1, salt: 1 }, obols: 24 },
      },
      {
        title: { pl: 'Klucz z żaru', en: 'Key from the Coals' },
        narrative: {
          pl: 'Pośród żużlu błyszczy nienaruszony klucz i znak Czarnego Ołtarza.',
          en: 'Between cooling cinders gleams an intact key beside a mark of the Black Altar.',
        },
        tone: 'secret',
        weight: 2,
        effect: { addSupply: { key: 1, bandage: 1 }, altarToken: 1, obols: 20 },
      },
      {
        title: { pl: 'Kwaśny dym', en: 'Bitter Smoke' },
        narrative: {
          pl: 'Popiół zapowiada ciężką noc, ale zostawia ci ostrzeżenie i garść monet.',
          en: 'Soot spells a grim night ahead, yet leaves you wary and slightly richer.',
        },
        tone: 'mixed',
        weight: 2,
        effect: { obols: 38, sanity: -6, ambushRiskDelta: 15 },
      },
    ],
  },
  {
    id: 'meltObols',
    cost: 4,
    obolCost: 35,
    name: { pl: 'Przetopienie Oboli', en: 'Melt Obols' },
    desc: {
      pl: 'Koszt: 35 Oboli · +1 Ochrona (Ward) + losowe wzmocnienie lub amulet',
      en: 'Cost: 35 Obols · +1 Ward + random blessing or amulet',
    },
    outcomes: [
      {
        title: { pl: 'Złota pieczęć', en: 'Golden Ward-Seal' },
        narrative: {
          pl: 'Stopione monety tworzą błyszczącą tarczę, która pochłonie następny cios.',
          en: 'Molten coin cools into a bright ward-seal ready to shatter the next blow.',
        },
        tone: 'boon',
        weight: 3,
        effect: { ward: 2, maxHp: 12, hp: 18 },
      },
      {
        title: { pl: 'Odlew relikwii', en: 'Relic Casting' },
        narrative: {
          pl: 'Z żaru wyłania się nieoczekiwany kształt starego amuletu!',
          en: 'From the cooling crucible emerges the unmistakable silhouette of an ancient amulet!',
        },
        tone: 'secret',
        weight: 2,
        effect: { ward: 1, grantAmulet: true },
      },
    ],
  },
  {
    id: 'shadowPact',
    cost: 2,
    sanityCost: 16,
    name: { pl: 'Pakt z Cieniem', en: 'Whisper to the Dark' },
    desc: {
      pl: 'Koszt: -16 Poczytalności · +28% DMG · podnosi ryzyko zasadzki',
      en: 'Cost: -16 Sanity · +28% DMG · raises ambush risk',
    },
    outcomes: [
      {
        title: { pl: 'Odpowiedź zza filaru', en: 'Answer Beyond the Pillar' },
        narrative: {
          pl: 'Coś chłodnego muska kark, a lufa pokrywa się czarnym szronem. Cios będzie straszliwy.',
          en: 'Something cold grazes your collar as black frost climbs the barrel. Your wrath turns merciless.',
        },
        tone: 'mixed',
        weight: 1,
        effect: { dmgMult: 1.28, critBonus: 0.08, ambushRiskDelta: 20 },
      },
    ],
  },
  {
    id: 'veteranHymn',
    cost: 3,
    name: { pl: 'Pieśń Weterana', en: 'Veteran’s Hymn' },
    desc: {
      pl: 'Usuwa Utrapienie · +24 Poczytalności · +12% odporności na Wrota Śmierci',
      en: 'Cures Affliction · +24 Sanity · +12% Deathblow resist',
    },
    outcomes: [
      {
        title: { pl: 'Głos, który przetrwał', en: 'The Voice That Endured' },
        narrative: {
          pl: 'Nucisz starą pieśń marszową. Strach kurczy się, gdy przypominasz sobie, kto naprawdę tu poluje.',
          en: 'You hum an old marching refrain. Dread shrinks when you remember who hunts whom.',
        },
        tone: 'boon',
        weight: 1,
        effect: { clearAffliction: true, sanity: 24, deathsDoorResistBonus: 0.12 },
      },
    ],
  },
  {
    id: 'rummageAshes',
    cost: 2,
    name: { pl: 'Przeszukanie zgliszczy', en: 'Rummage the Ruins' },
    desc: {
      pl: 'Tanie RNG: Obole, zapasy albo popiół w twarz',
      en: 'Cheap gamble: Obols, supplies, or ash in your eyes',
    },
    outcomes: [
      {
        title: { pl: 'Skrytka pod płytą', en: 'Loose Flagstone Cache' },
        narrative: {
          pl: 'Pod spękanym kamieniem spoczywa sakiewka dawnego strażnika i świeży klucz.',
          en: 'Beneath cracked basalt lies a dead sentry’s purse beside a brass key.',
        },
        tone: 'boon',
        weight: 3,
        effect: { obols: 42, addSupply: { key: 1 } },
      },
      {
        title: { pl: 'Zestaw medyczny', en: 'Forgotten Satchel' },
        narrative: {
          pl: 'Cudem nienaruszone bandaże i buteleczka wody święconej!',
          en: 'Dry bandages and a sealed phial of holy water wait beneath fallen rubble!',
        },
        tone: 'boon',
        weight: 2,
        effect: { addSupply: { bandage: 1, holyWater: 1 }, obols: 16 },
      },
      {
        title: { pl: 'Złowieszczy gruz', en: 'Shifting Rubble' },
        narrative: {
          pl: 'Kamień sypie ci się na barki, a kurz pali gardło. Tylko parę Oboli wynagradza ból.',
          en: 'Soot and stone tumble across your shoulder. Only a stray handful of coin pays the bruise.',
        },
        tone: 'curse',
        weight: 2,
        effect: { hpPct: -0.1, obols: 18 },
      },
    ],
  },
  {
    id: 'bloodBaptism',
    cost: 3,
    hpCost: 16,
    name: { pl: 'Krwawy chrzest', en: 'Blood Baptism' },
    desc: {
      pl: 'Koszt: 16 HP · +24 Max HP · +10% DMG · +1 Ochrona',
      en: 'Cost: 16 HP · +24 Max HP · +10% DMG · +1 Ward',
    },
    outcomes: [
      {
        title: { pl: 'Ciało wykute w żarze', en: 'Tempered in Coal' },
        narrative: {
          pl: 'Krople na gorącym kamieniu syczą jak przysięga. Czujesz, że zniesiesz znacznie więcej.',
          en: 'Blood hisses on hot stone like a sworn oath. Your frame hardens to take far heavier blows.',
        },
        tone: 'mixed',
        weight: 1,
        effect: { maxHp: 24, dmgMult: 1.1, ward: 1 },
      },
    ],
  },
  {
    id: 'resinCenser',
    cost: 2,
    name: { pl: 'Kadzielnica z żywicy', en: 'Resin Censer' },
    desc: {
      pl: '+25% odporności na utratę Poczytalności · +18 Poczytalności',
      en: '+25% Sanity drain resist · +18 Sanity',
    },
    outcomes: [
      {
        title: { pl: 'Gorzki, czysty dym', en: 'Bitter, Clean Incense' },
        narrative: {
          pl: 'Gęsta żywica sosnowa i kadzidło otulają obóz. Koszmary nie przebijają tej zasłony.',
          en: 'Pine resin and iron incense shroud the camp, dulling every creeping nightmare.',
        },
        tone: 'boon',
        weight: 1,
        effect: { sanityResist: 0.25, sanity: 18 },
      },
    ],
  },
  {
    id: 'shortNap',
    cost: 0,
    name: { pl: 'Krótka drzemka', en: 'Restless Nap' },
    desc: {
      pl: '0 pkt · +16% HP · +14 Poczytalności · +25% ryzyka Zasadzki!',
      en: '0 pts · +16% HP · +14 Sanity · +25% Ambush risk!',
    },
    outcomes: [
      {
        title: { pl: 'Płytki sen przy ognisku', en: 'Shallow Sleep' },
        narrative: {
          pl: 'Zamykasz oczy na chwilę i odzyskujesz oddech — lecz żar przygasa niebezpiecznie nisko.',
          en: 'You catch a jagged breath of rest — while the hearth burns dangerously low.',
        },
        tone: 'mixed',
        weight: 1,
        effect: { hpPct: 0.16, sanity: 14, ambushRiskDelta: 25 },
      },
    ],
  },
];

export function pickWeighted<T extends { weight: number }>(list: T[], random = Math.random): T {
  const total = list.reduce((s, it) => s + Math.max(0.01, it.weight), 0);
  let r = random() * total;
  for (const it of list) {
    r -= Math.max(0.01, it.weight);
    if (r <= 0) return it;
  }
  return list[list.length - 1];
}

export function rollCurios(count = 3, random = Math.random): CurioId[] {
  const pool = CURIO_POOL.map((c) => c.id);
  const out: CurioId[] = [];
  while (out.length < count && pool.length > 0) {
    const idx = Math.floor(random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export function rollCampRituals(count = 6, random = Math.random): CampRitualId[] {
  const guaranteed: CampRitualId[] = ['stitchWounds', 'emberPrayer', 'nightWatch'];
  const rest = CAMP_RITUAL_POOL.map((r) => r.id).filter((id) => !guaranteed.includes(id));
  const out = [...guaranteed];
  while (out.length < count && rest.length > 0) {
    const idx = Math.floor(random() * rest.length);
    out.push(rest.splice(idx, 1)[0]);
  }
  return out;
}

export function getCurioDef(id: CurioId): CurioDef {
  return CURIO_POOL.find((c) => c.id === id) ?? CURIO_POOL[0];
}

export function getCampRitualDef(id: CampRitualId): CampRitualDef {
  return CAMP_RITUAL_POOL.find((r) => r.id === id) ?? CAMP_RITUAL_POOL[0];
}

export function formatEffectSummary(effect: ExpeditionEffect, lang: Lang): string {
  const parts: string[] = [];
  if (effect.hp && effect.hp > 0) parts.push(`+${effect.hp} HP`);
  if (effect.hp && effect.hp < 0) parts.push(`${effect.hp} HP`);
  if (effect.hpPct && effect.hpPct > 0) parts.push(`+${Math.round(effect.hpPct * 100)}% HP`);
  if (effect.hpPct && effect.hpPct < 0) parts.push(`${Math.round(effect.hpPct * 100)}% HP`);
  if (effect.maxHp) parts.push(`+${effect.maxHp} MAX HP`);
  if (effect.sanity && effect.sanity > 0) parts.push(`+${effect.sanity} ${lang === 'pl' ? 'Poczyt.' : 'Sanity'}`);
  if (effect.sanity && effect.sanity < 0) parts.push(`${effect.sanity} ${lang === 'pl' ? 'Poczyt.' : 'Sanity'}`);
  if (effect.obols) parts.push(`${effect.obols > 0 ? '+' : ''}${effect.obols} ${lang === 'pl' ? 'Oboli' : 'Obols'}`);
  if (effect.ward) parts.push(`+${effect.ward} ${lang === 'pl' ? 'Ochrona' : 'Ward'}`);
  if (effect.altarToken) parts.push(`+${effect.altarToken} ${lang === 'pl' ? 'Znak Ołtarza' : 'Altar Token'}`);
  if (effect.dmgMult && effect.dmgMult > 1) parts.push(`+${Math.round((effect.dmgMult - 1) * 100)}% DMG`);
  if (effect.critBonus) parts.push(`+${Math.round(effect.critBonus * 100)}% CRIT`);
  if (effect.reloadMult && effect.reloadMult > 1) {
    parts.push(`+${Math.round((effect.reloadMult - 1) * 100)}% ${lang === 'pl' ? 'Przeł.' : 'Reload'}`);
  }
  if (effect.sanityResist) parts.push(`+${Math.round(effect.sanityResist * 100)}% ${lang === 'pl' ? 'Odp. umysłu' : 'Mind Res'}`);
  if (effect.deathsDoorResistBonus) {
    parts.push(`+${Math.round(effect.deathsDoorResistBonus * 100)}% ${lang === 'pl' ? 'Odp. śmierci' : 'DD Res'}`);
  }
  if (effect.clearAffliction) parts.push(lang === 'pl' ? 'Leczy Utrapienie' : 'Cures Affliction');
  if (effect.grantVirtue) parts.push(lang === 'pl' ? 'Przebłysk Cnoty!' : 'Virtue Kindled!');
  if (effect.clearDeathsDoor) parts.push(lang === 'pl' ? 'Zamyka Wrota' : 'Seals Death’s Door');
  if (effect.grantAmulet) parts.push(lang === 'pl' ? 'Nowy Amulet!' : 'New Amulet!');
  if (effect.nightWatch) parts.push(lang === 'pl' ? 'Bez Zasadzki' : 'Ambush Blocked');
  if (effect.addSupply) {
    for (const [k, v] of Object.entries(effect.addSupply)) {
      if (v && v > 0) parts.push(`+${v} ${SUPPLY_META[k as SupplyKind].name[lang]}`);
    }
  }
  if (effect.ambushRiskDelta && effect.ambushRiskDelta > 0) {
    parts.push(`+${effect.ambushRiskDelta}% ${lang === 'pl' ? 'Zasadzka' : 'Ambush'}`);
  }
  return parts.length > 0 ? parts.join(' · ') : lang === 'pl' ? 'Bez zmian' : 'No change';
}

export const REST_OPTIONS = {
  embers: { cost: 0, risk: 0, name: {pl:'Przy żarze',en:'By the embers'},
    effect: {sanity: 5} },
  sleep: { cost: 3, risk: 15, name: {pl:'Głęboki sen',en:'Deep sleep'},
    effect: {hpPct: .25, sanity: 15} },
  vigil: { cost: 2, risk: -20, name: {pl:'Warta przy dzwonie',en:'Bell vigil'},
    effect: {ward: 1} },
} as const;
export type CampRest = keyof typeof REST_OPTIONS;

export function campRisk(watched: boolean, risk: number, sanity: number) {
  return watched ? 0 : Math.max(10, Math.min(85, risk + (sanity < 40 ? 15 : 0)));
}

export function rollCampEnding(
  nightWatchActive: boolean,
  ambushRisk: number,
  sanity: number,
  lang: Lang,
  random = Math.random
): { ending: CampEndingResult; effect: ExpeditionEffect } {
  const effectiveAmbush = campRisk(nightWatchActive, ambushRisk, sanity);
  const roll = random() * 100;

  if (roll < effectiveAmbush) {
    return {
      ending: {
        kind: 'ambush',
        title: lang === 'pl' ? 'ZASADZKA W CIEMNOŚCI!' : 'NIGHT AMBUSH!',
        narrative:
          lang === 'pl'
            ? 'Ognisko gaśnie pod ciężkim podmuchem! Pazury i blade oczy wyłaniają się prosto zza filarów!'
            : 'A foul draft snuffs the hearth! Claws and pale eyes surge directly out of the gloom!',
        detail:
          lang === 'pl'
            ? 'Trzech napastników · −8 poczytalności · +16 oboli'
            : 'Three raiders · −8 sanity · +16 obols',
      },
      effect: { triggerAmbush: true, sanity: -8, obols: 16 },
    };
  }

  if (roll > 82 || (nightWatchActive && roll > 64)) {
    return {
      ending: {
        kind: 'pilgrim',
        title: lang === 'pl' ? 'MILCZĄCY PIELGRZYM' : 'THE SILENT PILGRIM',
        narrative:
          lang === 'pl'
            ? 'Gdy odwracasz wzrok, przy progu ogniska stoi ciepły kubek ziół, woda święcona i garść monet.'
            : 'When you glance back toward the threshold, a warm herb flask, holy water, and heavy coins rest by the stones.',
        detail:
          lang === 'pl'
            ? '+15% HP · +10 poczytalności · +1 Woda Święcona · +28 Oboli'
            : '+15% HP · +10 sanity · +1 Holy Water · +28 Obols',
      },
      effect: { hpPct: 0.15, obols: 28, addSupply: { holyWater: 1 }, sanity: 10 },
    };
  }

  return {
    ending: {
      kind: 'dawn',
      title: lang === 'pl' ? 'SPOKOJNY ŚWIT NAD OTCHŁANIĄ' : 'QUIET DAWN OVER THE ABYSS',
      narrative:
        lang === 'pl'
          ? 'Noc minęła bez krzyku. W żarze zostało jeszcze dość ciepła, by ruszyć dalej z pewną ręką.'
          : 'The dark watch passed unbroken. Enough warmth lingers in your ribs to descend with steady hands.',
      detail: lang === 'pl' ? '+12 Poczytalności · +10% HP' : '+12 Sanity · +10% HP',
    },
    effect: { sanity: 12, hpPct: 0.1 },
  };
}
