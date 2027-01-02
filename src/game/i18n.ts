import type { WeaponAffix, WeaponRarity } from './worldRules';
import type {
  ArenaSize,
  ArenaStyle,
  Difficulty,
  EnemyKind,
  FocusMode,
  GameMode,
  GraphicsQuality,
  HeroId,
  HorrorEventId,
  Lang,
  PactKind,
  PerkKind,
  ProjectileSigilId,
  RelicKind,
  WeaponChromaId,
  WeaponModChoice,
  WeaponSkinId,
  WeatherKind,
  WeatherPreference,
} from './types';

interface CopyDict {
  subtitle: string;
  start: string;
  resume: string;
  restart: string;
  retire: string;
  best: string;
  bestScore: string;
  mode: string;
  difficulty: string;
  arena: string;
  arenaSizeLabel: string;
  heroLabel: string;
  pactLabel: string;
  weatherLabel: string;
  startWaveLabel: string;
  frequentBosses: string;
  bestiary: string;
  armory: string;
  altar: string;
  lore: string;
  chronicleTabPrologue: string;
  chronicleTabChapters: string;
  chronicleTabBestiary: string;
  prologueTitle: string;
  prologueSubtitle: string;
  prologueBody: string[];
  essence: string;
  essenceEarned: string;
  respec: string;
  rankLabel: string;
  requiresPrev: string;
  nova: string;
  hall: string;
  options: string;
  guide: string;
  close: string;
  back: string;
  menuBtn: string;
  paused: string;
  fallen: string;
  newRecord: string;
  deathHp: string;
  deathFall: string;
  deathRetire: string;
  wave: string;
  time: string;
  kills: string;
  score: string;
  combo: string;
  overdrive: string;
  tier: string;
  gems: string;
  charges: string;
  homing: string;
  dash: string;
  ready: string;
  auto: string;
  evolved: string;
  edgeWarning: string;
  chooseGift: string;
  giftTierSub: string;
  giftWaveSub: string;
  chooseAmulet: string;
  amuletSub: string;
  amuletsLabel: string;
  circleMapTitle: string;
  circleMapSub: string;
  portalReady: string;
  portalPrompt: string;
  secretFoundBanner: string;
  secretPrompt: string;
  perfectDodgeLabel: string;
  reloadingLabel: string;
  clickToLock: string;
  bossIncoming: string;
  bossSlain: string;
  bossFury: string;
  relicSpawn: string;
  tierUp: string;
  wavePrefix: string;
  weatherForecast: string;
  unlockBanner: string;
  noRecords: string;
  killsLabel: string;
  volume: string;
  sfxVolume: string;
  sensitivity: string;
  fov: string;
  screenShake: string;
  critShake: string;
  combatFeedback: string;
  quality: string;
  autoDpr: string;
  invertY: string;
  reduceMotion: string;
  autoFire: string;
  showRadar: string;
  showDamageNumbers: string;
  palette: string;
  lockedAt: string;
  equipped: string;
  locked: string;
  unlockFor: string;
  language: string;
  resetScores: string;
  on: string;
  off: string;
  weakPoint: string;
  mastery: [string, string, string, string];
  undiscovered: string;
  tabs: { play: string; hero: string; world: string };
  armorySections: {
    skins: string;
    chromas: string;
    sigils: string;
    tuning: string;
    totalKills: string;
    highScore: string;
    bossKills: string;
  };
  skins: Record<WeaponSkinId, { name: string; req: string }>;
  chromas: Record<WeaponChromaId, { name: string; req: string }>;
  sigils: Record<ProjectileSigilId, { name: string; req: string }>;
  weaponModes: Record<FocusMode, { mode1: string; mode2: string }>;
  weaponMods: Record<FocusMode, Record<WeaponModChoice, { name: string; desc: string }>>;
  modes: Record<GameMode, { label: string; desc: string }>;
  difficulties: Record<Difficulty, string>;
  arenas: Record<ArenaStyle, { label: string; desc: string; lore: string }>;
  arenaSizes: Record<ArenaSize, string>;
  weatherPrefs: Record<WeatherPreference, string>;
  qualities: Record<GraphicsQuality, string>;
  heroes: Record<
    HeroId,
    {
      name: string;
      title: string;
      quote: string;
      desc: string;
      lore: string;
      passive: string;
      skill: string;
    }
  >;
  pacts: Record<PactKind, { name: string; desc: string }>;
  focusNames: Record<FocusMode, string>;
  evolvedNames: Record<FocusMode, string>;
  relics: Record<RelicKind, string>;
  relicDesc: Record<RelicKind, string>;
  weather: Record<WeatherKind, string>;
  events: Record<HorrorEventId, { name: string; desc: string }>;
  bossNames: Record<'veilboss' | 'oracleboss', string>;
  bossPhases: Record<string, string>;
  perks: Record<PerkKind, { name: string; desc: string }>;
  skillBranches: Record<'wrath' | 'vitality' | 'arcana', { name: string; desc: string }>;
  skillNodes: Record<
    'emberEdge' | 'cruelFocus' | 'executioner' | 'ironVessel' | 'bloodTithe' | 'wardborn' | 'windstep' | 'soulMagnet' | 'relicEcho',
    { name: string; desc: string; stat: string }
  >;
  loreChapters: Record<
    'fall' | 'firstSeal' | 'pacts' | 'veilGuardian' | 'oracleDeep' | 'sunkenCity' | 'whisperLibrary' | 'bloodRain',
    { title: string; subtitle: string; req: string; body: string }
  >;
  enemies: Record<EnemyKind, { name: string; threat: string; weak: string; desc: string }>;
  controls: Array<[string, string]>;
  sanity: string;
  inLight: string;
  inDark: string;
  mindStates: Record<'neutral' | 'virtue' | 'affliction', string>;
  obols: string;
  style: string;
  execute: string;
  resumeRun: string;
  narratorLabel: string;
  brazierLit: string;
  brazierBlast: string;
  narratorLines: {
    afterimage: string;
    undertow: string;
    lantern: string;
    city: string;
    rest: string;
    home: string;
    hush: string;
    bind: string;
    start: string;
    virtue: string;
    affliction: string;
    execute: string;
    nova: string;
    brazierLit: string;
    brazierBlast: string;
    bossVeil: string;
    bossOracle: string;
    wave: string;
    death: string;
    death2: string;
    death3: string;
    wave2: string;
    resumed: string;
    shop: string;
    cursed: string;
    forge: string;
    transmute: string;
    dualAlt: string;
    synergy: string;
    portal: string;
    secret: string;
    perfectDodge: string;
  };
  trainingBtn: string;
  trainingBanner: string;
  trainingSub: string;
  trainingDps: string;
  madnessLabel: string;
  madnessDesc: string;
  synergiesLabel: string;
  synergyUnlocked: string;
  postMortemTitle: string;
  pmPeakDps: string;
  pmMaxCombo: string;
  pmTotalDmg: string;
  pmCrits: string;
  pmExecutes: string;
  pmAltCasts: string;
  pmSynergyProcs: string;
  pmKiller: string;
  pmBestStyle: string;
  blackAltar: string;
  blackAltarSub: string;
  altFire: string;
  altForge: string;
  cursedLabel: string;
  holyLabel: string;
  minorLabel: string;
  chaliceLight: string;
  chaliceLightDesc: string;
  chaliceInk: string;
  chaliceInkDesc: string;
  rerollOffer: string;
  transmuteBtn: string;
  transmuteDesc: string;
  forgeBtn: string;
  forgeMax: string;
  purchased: string;
  leaveAltar: string;
  cursedRelics: Record<'bloodChalice' | 'madnessEye' | 'boneSeal', { name: string; cost: string; effect: string }>;
  dualAltNames: Record<FocusMode, string>;
  rarities: Record<WeaponRarity, string>;
  affixes: Record<WeaponAffix, { name: string; desc: string }>;
  weaponDropBanner: string;
  weaponDropPrompt: string;
  flashlightLabel: string;
}

export const COPY: Record<Lang, CopyDict> = {
  pl: {
    subtitle: 'OSTATNI DZWON',
    start: 'ZEJDŹ W OTCHŁAŃ',
    resume: 'WZNÓW',
    restart: 'ZAGRAJ PONOWNIE',
    retire: 'ROZLICZ PRÓBĘ',
    best: 'REKORD CZASU',
    bestScore: 'REKORD PKT',
    mode: 'TRYB',
    difficulty: 'POZIOM',
    arena: 'KRĄG OTCHŁANI',
    arenaSizeLabel: 'SKALA ARENY',
    heroLabel: 'ŁOWCA / KLASA',
    pactLabel: 'PAKT OTCHŁANI',
    weatherLabel: 'POGODA',
    startWaveLabel: 'FALA STARTOWA',
    frequentBosses: 'Częstsi bossowie',
    bestiary: 'BESTIARIUSZ',
    armory: 'ZBROJOWNIA',
    altar: 'OŁTARZ',
    lore: 'KRONIKA',
    chronicleTabPrologue: 'PROLOG I CEL',
    chronicleTabChapters: 'KSIĘGI LORE',
    chronicleTabBestiary: 'BESTIARIUSZ',
    prologueTitle: 'LIST Z PORTU',
    prologueSubtitle: 'Znaleziony w bucie dziecka',
    prologueBody: [
      'Trzy noce temu pochowaliśmy Iwa. Włożyłam mu do dłoni sznur, żeby mógł wezwać pomoc, gdybyśmy się pomylili. Nad ranem sznur był mokry od morskiej wody.',
      'Dzwon bije teraz pod ziemią. Po każdym uderzeniu ktoś z portu wychodzi boso z domu i idzie w morze. Dziś na progu znalazłam buty mojej córki.',
      'Idź śladem dzwonnika przez bramy Kręgów. W Mieście Pradawnych znajdź Oko, które pożyczyło jego głos. Jeśli usłyszysz imię dziecka, nie odpowiadaj.',
    ],
    essence: 'ESENCJA',
    essenceEarned: 'ZDOBYTA ESENCJA',
    respec: 'ZRESETUJ DRZEWKO',
    rankLabel: 'RANGA',
    requiresPrev: 'Wymaga poprzedniej pieczęci',
    nova: 'KATARZYS',
    hall: 'SALA PAMIĘCI',
    options: 'USTAWIENIA',
    guide: 'PRZEWODNIK',
    close: 'ZAMKNIJ',
    back: 'POWRÓT',
    menuBtn: 'MENU',
    paused: 'PAUZA',
    fallen: 'POCHŁONIĘTY PRZEZ OTCHŁAŃ',
    newRecord: 'NOWY REKORD',
    deathHp: 'Zabrakło sił życiowych',
    deathFall: 'Upadek poza krawędź dysku',
    deathRetire: 'Próba zakończona dobrowolnie',
    wave: 'FALA',
    time: 'CZAS',
    kills: 'ZABÓJSTWA',
    score: 'WYNIK',
    combo: 'SERIA',
    overdrive: 'FURIA OTCHŁANI',
    tier: 'POZ.',
    gems: 'KLEJNOTY',
    charges: 'ŁADUNKI',
    homing: 'NAPROWADZANIE',
    dash: 'UNIK',
    ready: 'GOTOWE',
    auto: 'AUTO',
    evolved: 'EWOLUCJA',
    edgeWarning: 'KRAWĘDŹ OTCHŁANI',
    chooseGift: 'WYBIERZ DAR OTCHŁANI',
    giftTierSub: 'Awans mocy otwiera nową pieczęć',
    giftWaveSub: 'Nagroda za przetrwanie fali',
    chooseAmulet: 'WYBIERZ PRADAWNY AMULET',
    amuletSub: 'Starożytna relikwia dołącza do twojej kolekcji (0–10)',
    amuletsLabel: 'AMULETY',
    circleMapTitle: 'MAPA KRĘGÓW OTCHŁANI',
    circleMapSub: 'Wybierz następny krąg za portalem i zaplanuj trasę do Miasta Pradawnych',
    portalReady: 'PORTAL OTCHŁANI OTWARTY',
    portalPrompt: '[G] Wejdź w Portal Kręgów',
    secretFoundBanner: 'ODKRYTO SEKRETNĄ KAPLICZKĘ',
    secretPrompt: 'Pęknięta ściana drży pod ostrzałem — zniszcz ją',
    perfectDodgeLabel: 'PERFEKCYJNY UNIK',
    reloadingLabel: 'PRZEŁADOWANIE',
    clickToLock: 'Kliknij ekran, aby zablokować kursor',
    bossIncoming: 'NADCHODZI STRAŻNIK',
    bossSlain: 'STRAŻNIK POKONANY',
    bossFury: 'FURIA BOSSA',
    relicSpawn: 'POJAWIŁ SIĘ RELIKT',
    tierUp: 'AWANS MOCY',
    wavePrefix: 'FALA',
    weatherForecast: 'ZBLIŻA SIĘ ZJAWISKO',
    unlockBanner: 'ODBLOKOWANO W ZBROJOWNI',
    noRecords: 'Brak zapisanych prób dla tego wariantu.',
    killsLabel: 'Pokonanych',
    volume: 'Muzyka i atmosfera',
    sfxVolume: 'Efekty dźwiękowe',
    sensitivity: 'Czułość myszy',
    fov: 'Pole widzenia (FOV)',
    screenShake: 'Intensywność wstrząsów',
    critShake: 'Wstrząsy trafień krytycznych',
    combatFeedback: 'Wrażenia z walki',
    quality: 'Jakość grafiki',
    autoDpr: 'Automatyczne skalowanie',
    invertY: 'Odwróć oś Y',
    reduceMotion: 'Ogranicz wstrząsy',
    autoFire: 'Auto-ogień',
    showRadar: 'Radar taktyczny',
    showDamageNumbers: 'Liczby obrażeń',
    palette: 'Skórka broni',
    lockedAt: 'Odblokuj:',
    equipped: 'AKTYWNE',
    locked: 'ZABLOKOWANE',
    unlockFor: 'ODBLOKUJ ZA',
    language: 'Język',
    resetScores: 'Wyczyść zapis',
    on: 'WŁ',
    off: 'WYŁ',
    weakPoint: 'Słaby punkt',
    mastery: ['OBSERWATOR', 'BADACZ', 'ŁOWCA', 'ARCHIWISTA'],
    undiscovered: 'NIEODKRYTY',
    tabs: { play: 'TRYB GRY', hero: 'POSTAĆ I PAKT', world: 'ŚWIAT I ZASADY' },
    armorySections: {
      skins: 'STOP I PATYNA BRONI',
      chromas: 'BARWA RUN I POCISKÓW',
      sigils: 'KSZTAŁT POCISKÓW',
      tuning: 'MODYFIKACJE',
      totalKills: 'Zabójstwa bestiariusza',
      highScore: 'Najwyższy wynik',
      bossKills: 'Pokonani bossowie',
    },
    skins: {
      bronze: { name: 'Patynowany Brąz', req: 'Domyślna skórka startowa' },
      obsidian: { name: 'Oksydowany Obsydian', req: '20 Kultystów lub rekord 30s' },
      bone: { name: 'Kość Wyroczni', req: '40 zabójstw łącznie lub 3 500 pkt' },
      emerald: { name: 'Zieleń Otchłani', req: '12 Kałamarnic lub rekord 60s' },
      crimson: { name: 'Krwawy Ichor', req: '10 Rozdzieraczy lub 10 000 pkt' },
      amethyst: { name: 'Ametyst Proroka', req: '10 Proroków lub rekord 120s' },
      celestial: { name: 'Patyna R’lyeh', req: 'Pokonaj 1 dowolnego Bossa' },
      abyssgold: { name: 'Bursztyn Pradawnych', req: '25 000 pkt ORAZ 120 zabójstw' },
    },
    chromas: {
      native: { name: 'Żywioł Własny', req: 'Dostępna od początku' },
      ember: { name: 'Krew Zaćmienia', req: '30 zabójstw w bestiariuszu' },
      void: { name: 'Zgniły Fiolet', req: '75 zabójstw w bestiariuszu' },
      astral: { name: 'Fosfor Otchłani', req: 'Rekord 6 000 punktów' },
      solar: { name: 'Bursztyn Rytuału', req: 'Rekord 15 000 punktów' },
      spectral: { name: 'Widmowy Jadeit', req: '150 zabójstw w bestiariuszu' },
    },
    sigils: {
      shard: { name: 'Srebrny Grot', req: 'Domyślny kształt' },
      spire: { name: 'Iglica Pustki', req: '35 zabójstw w bestiariuszu' },
      orb: { name: 'Kula Żaru', req: 'Rekord 5 000 punktów' },
      crown: { name: 'Korona Runiczna', req: 'Pokonaj dowolnego Bossa' },
    },
    weaponModes: {
      daggers: { mode1: 'Srebrna kula do trafień krytycznych', mode2: 'Wachlarz z pozostałych kul' },
      lance: { mode1: 'Śrut spowalnia i odpycha', mode2: 'Salwa 12 odłamków' },
      scythe: { mode1: 'Bełt wywołuje krwawienie na 3,8 s', mode2: 'Harpun wybucha w promieniu 4,4 m' },
      emberstar: { mode1: 'Płomienie podpalają na 3,2 s', mode2: 'Kula ognia o promieniu 5,4 m' },
      stormorb: { mode1: 'Samonaprowadzające kule z łukiem elektrycznym', mode2: 'Wir przyciąga wrogów' },
      halberd: { mode1: 'Półksiężyce wywołują krwawienie na 4,2 s', mode2: 'Cięcie 360° w promieniu 8,2 m' },
      mercurypistol: { mode1: 'Igły spowalniają na 1,8 s', mode2: 'Krzyżowa salwa do 8 pocisków' },
      plaguebell: { mode1: 'Fala spowalnia na 2,5 s i podpala na 4 s', mode2: 'Usuwa pociski w promieniu 13,5 m' },
    },
    weaponMods: {
      daggers: {
        a: { name: 'Srebrna Lufa', desc: 'Krytyczne trafienia LPM mają dodatkowy mnożnik ×1,58.' },
        b: { name: 'Rdzeń przebijający', desc: 'Kula przebija dwa cele. Mnożnik krytyczny ×1,40.' },
      },
      lance: {
        a: { name: 'Gruba Sól', desc: 'Odepchnięcie śrutem wzrasta z 2,8 do 3,8.' },
        b: { name: 'Krwawy Śrut', desc: '9 odłamków w salwie. Podejdź bliżej, by skupić obrażenia.' },
      },
      scythe: {
        a: { name: 'Stalowe Cięciwy', desc: 'Dwa bełty w wachlarzu. Prędkość lotu +15%.' },
        b: { name: 'Ząbkowany Grot', desc: 'Jeden celny bełt. Spowalnia trafionych na 2,5 s.' },
      },
      emberstar: {
        a: { name: 'Bursztynowe Kadzidło', desc: 'Trzy strumienie ognia za jedną jednostkę paliwa.' },
        b: { name: 'Płonący Łańcuch', desc: 'Dwa strumienie. Wybuch razi też wrogów w promieniu 2,2 m.' },
      },
      stormorb: {
        a: { name: 'Szepty R’lyeh', desc: 'Wir PPM utrzymuje się o 0,8 s dłużej.' },
        b: { name: 'Osobliwość Pustki', desc: 'Odstęp między salwami −14%, prędkość kul +18%.' },
      },
      halberd: {
        a: { name: 'Ostrze Katowskie', desc: 'Półksiężyc jest o 25% szerszy. Łatwiej trafić grupę.' },
        b: { name: 'Ciężka Głowica', desc: 'Oba ataki odpychają o 50% mocniej.' },
      },
      mercurypistol: {
        a: { name: 'Płynna Rtęć', desc: 'Każda igła może trafić dwa cele w jednej linii.' },
        b: { name: 'Podwójny Kurek', desc: 'Przeładowanie trwa o 22% krócej.' },
      },
      plaguebell: {
        a: { name: 'Rozbity Spiż', desc: 'Promień wybuchu fali wzrasta z 3,4 do 4,2 m.' },
        b: { name: 'Kadzielnicowy Pył', desc: 'Zniszcz pocisk przez PPM, by odzyskać 5 poczytalności raz na użycie.' },
      },
    },
    modes: {
      survival: { label: 'Wyprawa Kręgów', desc: 'Przejdź przez sześć kręgów. Zbieraj relikty i rozstrzygnij los dzwonnika.' },
      bossrush: { label: 'Rytuał Strażników', desc: 'Każdy krąg wymaga zwycięstwa nad Strażnikiem. Mały oddział eskorty, kolejne pojedynki i finałowy Awatar.' },
      daily: { label: 'Szept Dnia', desc: 'Wspólne dzienne ziarno i próba precyzji, elit lub wytrwania. Nowe wyzwanie o północy UTC.' },
      siege: { label: 'Oblężenie Zaćmienia', desc: 'Utrzymaj Pieczęć, powstrzymaj hordy i oczyść jej wnętrze. Brama wymaga czasu rytuału oraz zabójstw.' },
    },
    difficulties: {
      normal: 'Normalny',
      dread: 'Groza',
      nightmare: 'Koszmar',
    },
    arenas: {
      hub: {
        label: 'Obóz / Zbrojownia',
        desc: 'Kaplica z ogniskiem, stojak broni, księga Kroniki i brama wyprawy.',
        lore: 'Na kamieniach wokół ognia schną małe, puste buty.',
      },
      cathedral: {
        label: 'Zatopiona Katedra',
        desc: 'Gotycka nawa pod Czarnym Zaćmieniem i gigantycznym Okiem.',
        lore: 'Ze sklepienia zwisa sznur. Po włóknach płynie słona woda.',
      },
      corridors: {
        label: 'Korytarze Szeptów',
        desc: 'Wąskie arkady z kolcami pułapek, pochodniami i zasadzkami.',
        lore: 'Za ścianą dziewczynka liczy uderzenia. Zawsze urywa na jedenastu.',
      },
      port: {
        label: 'Port Cienia (Innsmouth)',
        desc: 'Gnijące pomosty nad czarną wodą, wraki i gigantyczne macki.',
        lore: 'Przy ostatnim palu kończą się ślady bosych stóp.',
      },
      crypt: {
        label: 'Krypta Kości i Wosku',
        desc: 'Katakumby pełne czaszek, ściekających świec i sarkofagów.',
        lore: 'Wieko trumny Iwa jest całe. Sznur wrósł w jego kości.',
      },
      city: {
        label: 'Miasto Pradawnych',
        desc: 'Schody wiszą nad przepaścią. Tu czeka Awatar Zatonionego Oka.',
        lore: 'Pod miastem bije serce. Dźwięk przychodzi chwilę później.',
      },
    },
    arenaSizes: {
      classic: 'Klasyczna (promień 46 m)',
      wide: 'Rozszerzona (promień 64 m)',
    },
    weatherPrefs: {
      dynamic: 'Dynamiczna',
      clear: 'Spokój',
      ashen: 'Popielna Zamieć',
      blood: 'Krwawy Deszcz',
    },
    qualities: {
      low: 'Wydajna',
      medium: 'Zbalansowana',
      high: 'Wysoka',
      ultra: 'Ultra',
    },
    heroes: {
      hunter: {
        name: 'Łowca Cieni',
        title: 'Tropiciel Zaćmienia',
        quote: '„Srebro pamięta imię każdej bestii, zanim ta zamknie ślepie.”',
        desc: '+12% szybkości. Co 4 zabójstwa resetuje Unik. Start: Rewolwer z Kości.',
        lore: 'Weteran z pogranicza Innsmouth, który wymienił lewe oko na celownik z kości lewiatana.',
        passive: 'Co 4 zabójstwa odnawia Unik · +15% obrażeń kryt.',
        skill: 'Szybkie dobycie i natychmiastowy Perfekcyjny Unik.',
      },
      inquisitor: {
        name: 'Inkwizytor Popiołów',
        title: 'Strażnik Kadzielnicy',
        quote: '„Niech ogień przeczyta wyrok zapisany w waszym czarnym ichorze.”',
        desc: '+20 PŻ, Tarcza na start, +25% AoE i wyższa odporność Poczytalności.',
        lore: 'Ostatni egzekutor spalonego zakonu; jego kadzielnica nie gaśnie nawet pod wodą.',
        passive: '+25% odporności na mrok · +25% zasięgu płomieni.',
        skill: 'Rozbłysk kadzielnicy oczyszcza obszar i regeneruje światło.',
      },
      surgeon: {
        name: 'Chirurg Zarazy',
        title: 'Sekcjonista Próżni',
        quote: '„Każde oko ma nerw, a każde bluźnierstwo da się rozciąć.”',
        desc: '+15 PŻ, +2 PŻ za zabójstwo i podwójne klejnoty/Esencja z sekcji.',
        lore: 'Były medyk portowy, który zszył własny płaszcz ze skóry morskiego bóstwa.',
        passive: '+2 PŻ na zabójstwo · Podwójne klejnoty z ciał.',
        skill: 'Przebijające bełty wywołują głębokie Krwawienie (Bleed).',
      },
      maiden: {
        name: 'Służebnica Pustki',
        title: 'Lektor Zakazanej Księgi',
        quote: '„Słyszę chór z głębin — i zamierzam mu odpowiedzieć.”',
        desc: 'Start z Księgą Otchłani, Tarcza, co 4 zabójstwa wyzwala falę dusz.',
        lore: 'Ślepa nowicjuszka czytająca dotykowe runy na skórze Pradawnych bez utraty woli.',
        passive: 'Fala dusz co 4 zabójstwa · +22% zasięgu ataków obszarowych.',
        skill: 'Kontrolowana Czarna Dziura wciąga całe roje cieni.',
      },
      penitent: {
        name: 'Żelazny Pokutnik',
        title: 'Młot Katedry',
        quote: '„Mój ciężar utrzyma mnie na posadzce, gdy niebo runie.”',
        desc: '+55 PŻ, Tarcza, +3 PŻ za zabójstwo i +30% siły obłaskawienia solą.',
        lore: 'Zakuł własną zbroję w brązowe okucia z dzwonu Katedry, by odpokutować grzech milczenia.',
        passive: '+55 maks. PŻ · Kradzież życia +3 PŻ / zabójstwo.',
        skill: 'Podwójna przeklęta salwa Garłacza miażdży pancerz i ogłusza.',
      },
    },
    pacts: {
      none: { name: 'Brak Paktu', desc: 'Standardowe zasady bez modyfikatora ryzyka.' },
      blood: { name: 'Pakt Krwi', desc: '+30% mocy ataku / +25% otrzymywanych obrażeń. Nowy obszar walki kosztuje 5–9 HP i daje 13–25 oboli.' },
      whisper: { name: 'Pakt Szeptu', desc: '+30% tempa ataku / −35% zasięgu magnesu. Nowy obszar walki kosztuje 6–10 poczytalności i daje żeton ołtarza.' },
      shadow: { name: 'Pakt Cienia', desc: '+25% prędkości ruchu / −20% mocy ataku. Nowy obszar walki zaczynasz z zasadzką i dodatkową bronią.' },
    },
    focusNames: {
      daggers: 'REWOLWER Z KOŚCI',
      lance: 'GARŁACZ NA SÓL',
      scythe: 'KUSZA KOŁOWROTKOWA',
      emberstar: 'KADZIELNICA PŁOMIENIA',
      stormorb: 'KSIĘGA OTCHŁANI',
      halberd: 'HALABARDA KATOWSKA',
      mercurypistol: 'PISTOLETY NA RTĘĆ',
      plaguebell: 'DZWON ZARAZY',
    },
    evolvedNames: {
      daggers: 'REWOLWER SREBRNEJ KLĄTWY',
      lance: 'GARŁACZ CZARNEJ KRWI',
      scythe: 'KUSZA ROZRUSZNIKA DUSZ',
      emberstar: 'KADZIELNICA ZAĆMIENIA',
      stormorb: 'NEKRONOMIKON OTCHŁANI',
      halberd: 'HALABARDA PRADAWNEGO KATA',
      mercurypistol: 'BLIŹNIACZA RTĘĆ R’LYEH',
      plaguebell: 'DZWON CZARNEJ LITANII',
    },
    relics: {
      veil: 'OSŁONA',
      haste: 'PĘD',
      gravity: 'GRAWITACJA',
      bloodfury: 'KRWAWY SZAŁ',
      chrono: 'PIECZĘĆ CZASU',
      aegis: 'EGIDA POPIOŁU',
    },
    relicDesc: {
      veil: 'Pochłania następne trafienie. Kolejna Osłona daje tarczę.',
      haste: '+25% prędkości ruchu na 10s.',
      gravity: 'Przyciąga wszystkie klejnoty na 12s.',
      bloodfury: '+35% mocy ataku i +25% kryta na 10s.',
      chrono: 'Spowalnia wrogów o 45%, a pociski o 50% na 8 s.',
      aegis: '+30 PŻ, +2 Tarcze Otchłani i fala odrzutu.',
    },
    weather: {
      none: 'SPOKÓJ',
      ashen: 'POPIELNA ZAMIEĆ',
      blood: 'KRWAWY DESZCZ',
    },
    events: {
      bloodMoon: { name: 'KRWAWY KSIĘŻYC', desc: 'Furia bestii +25%, ale podwójna szansa na Amulet i Obole.' },
      bloodAltar: { name: 'OŁTARZ KRWI', desc: 'Przemienia ból w siłę: +30% DMG i +1 Token Ołtarza kosztem −12 PŻ.' },
      madnessWave: { name: 'FALA SZALEŃSTWA', desc: 'Iluzje cieni krążą po arenie — strzeż Poczytalności!' },
      mimicDescent: { name: 'ZEJŚCIE MIMIKA', desc: 'Otwarta skrzynia ożyła! Pokonaj Mimika, by zdobyć Amulet.' },
      blessedBell: { name: 'BŁOGOSŁAWIONY DZWON', desc: 'Spiż ogłusza wszystkie plugastwa na 3.5s i przywraca +25 Poczytalności.' },
      ashIchorRain: { name: 'DESZCZ POPIOŁU I ICHORU', desc: 'Szczeliny pustki zrzucają klejnoty Esencji, lecz parzą nieostrożnych.' },
    },
    bossNames: {
      veilboss: 'KARDYNAŁ ZGNILIZNY',
      oracleboss: 'AWATAR ZATONIONEGO OKA',
    },
    bossPhases: {
      summon: 'WEZWANIE PROROKÓW',
      chargeTell: 'PRZERWI SZARŻĘ',
      charge: 'UNIKAJ',
      exposed: 'ODSTRZEL OCZY',
      shielded: 'ZASŁONA ŚLEPI',
      boltTell: 'UNIK LUB DZWON',
    },
    perks: {
      strider: { name: 'WĘDROWIEC', desc: 'Każda ranga zwiększa szybkość ruchu o 12% i skraca odnowienie uniku o 14%.' },
      resonance: { name: 'REZONANS', desc: '+35% zasięgu przyciągania klejnotów.' },
      focus: { name: 'SKUPIENIE', desc: 'Każda ranga dodaje 14% obrażeń LPM. Rewolwer, pistolety i sfery mają mniejszy rozrzut.' },
      quickfire: { name: 'SZYBKOSTRZAŁ', desc: 'Każda ranga skraca odstęp między salwami o 12% i zwiększa szybkość przeładowania o 16%. Limit skrócenia z Kołem wynosi 28%.' },
      capacitor: { name: 'KONDENSATOR', desc: 'Zabójstwo pociskiem naprowadzanym skraca odnowienie PPM o 0,6 s.' },
      ward: { name: 'TARCZA OTCHŁANI', desc: 'Zyskaj tarczę teraz i po każdym zabiciu bossa. Tarcza pochłania cios i chroni przez 1 s.' },
      bloodchain: { name: 'ŁAŃCUCH KRWI', desc: 'Trafienie przenosi 36% obrażeń na rangę na jednego wroga w promieniu 5,8 m.' },
      echo: { name: 'ECHO ŻARU', desc: 'Co druga salwa LPM zyskuje jeden pocisk na rangę bez kosztu amunicji.' },
      harvest: { name: 'ŻNIWA', desc: 'Każde 8 zabójstw przywraca 8 PŻ.' },
      anchor: { name: 'MROŹNA KOTWICA', desc: 'Trafienia spowalniają wrogów i bossów.' },
      vampirism: { name: 'ŻAR KRWI', desc: 'Trafienia krytyczne leczą +2 PŻ.' },
      novaforge: { name: 'SERCE DZWONU', desc: 'Fala Dzwonu po 70 zabójstwach zadaje o 40% więcej obrażeń.' },
      tempest: { name: 'NAWAŁNICA', desc: 'Każda ranga daje 12% szansy na dodatkowy pocisk naprowadzany przy salwie LPM.' },
      bastion: { name: 'BASTION', desc: '+25 maks. PŻ i natychmiastowe uleczenie 25 PŻ.' },
    },
    skillBranches: {
      wrath: { name: 'GAŁĄŹ WOJNY', desc: 'Obrażenia, słabe punkty i dobijanie strażników.' },
      vitality: { name: 'GAŁĄŹ WIGORU', desc: 'Żywotność, wysysanie krwi i tarcze startowe.' },
      arcana: { name: 'GAŁĄŹ RYTUAŁU', desc: 'Mobilność, magnes klejnotów i moc reliktów.' },
    },
    skillNodes: {
      emberEdge: { name: 'Ostrze Żaru', desc: 'Wzmacnia strzały podstawowe i falę Dzwonu.', stat: '+6% obrażeń / rangę' },
      cruelFocus: { name: 'Okrutne Skupienie', desc: 'Zwiększa obrażenia krytyczne pocisków.', stat: '+12% kryta / rangę' },
      executioner: { name: 'Kat Otchłani', desc: 'Miażdży rannych wrogów (<40% PŻ) i bossów.', stat: '+25% dobicia / rangę' },
      ironVessel: { name: 'Żelazne Naczynie', desc: 'Zwiększa bazową wytrzymałość bohatera.', stat: '+15 maks. PŻ / rangę' },
      bloodTithe: { name: 'Dziesięcina Krwi', desc: 'Regularnie odnawia siły podczas walki.', stat: '+1 PŻ co 6/5/4 zab.' },
      wardborn: { name: 'Zrodzony w Tarczy', desc: 'Do 3 tarcz na start. Każda ranga zmniejsza utratę poczytalności w mroku o 12%.', stat: '+1 Tarcza na start' },
      windstep: { name: 'Krok Popiołu', desc: 'Przyspiesza bieg i skraca czas uniku.', stat: '+5% pręd. / -8% CD' },
      soulMagnet: { name: 'Magnes Dusz', desc: 'Zwiększa zasięg klejnotów i wynik.', stat: '+18% zasięg / +10% pkt' },
      relicEcho: { name: 'Echo Reliktów', desc: 'Wydłuża działanie reliktów i skraca czas do kolejnego pojawienia.', stat: '+20% czas / +15% spawn' },
    },
    loreChapters: {
      fall: {
        title: 'I. Upadek Katedry',
        subtitle: 'Księga Popiołów, werset 1–14',
        req: 'Odblokowano domyślnie',
        body: 'Zanim bazaltowa płyta Zatopionej Katedry zawisła pod Czarnym Zaćmieniem, dzwony z patynowanego brązu wzywały pielgrzymów. Gdy Pierwszy Płomień pękł, nawy zalała słona mgła R’lyeh, a na niebie otworzyło się gigantyczne Oko pilnujące wejścia w głębsze Kręgi.',
      },
      firstSeal: {
        title: 'II. Arsenał Zakazanej Kuźni',
        subtitle: 'Rejestr Zbrojowni',
        req: 'Odblokowano domyślnie',
        body: 'Łowcy nie schodzą z pustymi rękami: Rewolwer z Kości i Srebra przebija maski kultystów, Garłacz na Sól i Krew odrzuca potwory morskiej pustki, Kusza z Kołowrotkiem tnie ścięgna krwawieniem, Kadzielnica rozgania mrok, a Księga Otchłani otwiera rany grawitacji kosztem Poczytalności.',
      },
      pacts: {
        title: 'III. Pakty Żaru i Krwi',
        subtitle: 'Spis zakazanych przysiąg',
        req: '20 zabójstw lub rekord 30s',
        body: 'Każdy wędrowiec może przysiąc na jedną z trzech pieczęci albo zebrać dziesięć Pradawnych Amuletów. Otchłań nigdy nie daje nic za darmo — jedynie wystawia rachunek w krwi i śnie.',
      },
      veilGuardian: {
        title: 'IV. Kardynał Zgnilizny',
        subtitle: 'Raport Inkwizytora',
        req: 'Pokonaj Kardynała Zgnilizny lub 6 000 pkt',
        body: 'Niegdyś przełożony Zatopionej Katedry, dziś spleciony z czarnych macek i zgniłego jedwabiu. Gasi kandelabry jednym uderzeniem pastorału i przywołuje Śpiewających Proroków, by wyssać z łowcy ostatki rozumu.',
      },
      oracleDeep: {
        title: 'V. Awatar Zatonionego Oka',
        subtitle: 'Szepty spod Miasta Pradawnych',
        req: 'Pokonaj Awatara Zatonionego Oka',
        body: 'W sercu nie-euklidesowego Miasta unosi się Awatar otoczony wieńcem żywych oczu. Dopiero odstrzelenie krążących źrenic odsłania główny rdzeń istoty na śmiertelny cios.',
      },
      sunkenCity: {
        title: 'VI. Port Cienia w Innsmouth',
        subtitle: 'Dziennik Kapitana Marsha',
        req: '60 zabójstw lub rekord 90s',
        body: 'Gnijące drewniane pomosty drżą nad czarną tonią. W zielono-szarej mgle wyłaniają się wraki szkunerów i gigantyczne macki Kałamarnic Otchłani, pilnujące zatopionych skrzyń pełnych Amuletów.',
      },
      whisperLibrary: {
        title: 'VII. Krypta Kości i Wosku',
        subtitle: 'Katalog Katakumb',
        req: '100 zabójstw lub 12 000 pkt',
        body: 'Ściany katakumb wyłożone są czaszkami, po których spływa gorący wosk czarnych świec. W spękanych murach ukryto tajne kapliczki — tylko celny strzał otwiera drogę do Ksiąg Lore i Ołtarzy Krwi.',
      },
      bloodRain: {
        title: 'VIII. Krwawy Księżyc i Ichor',
        subtitle: 'Ostatnia strona kroniki',
        req: '160 zabójstw, 2 bossów lub 20 000 pkt',
        body: 'Kiedy dzwon bije bez dzwonnika, nad areną zapala się Krwawy Księżyc lub pada deszcz czarnego ichoru. Weterani wiedzą, że perfekcyjny unik daje ułamek ciszy w czasie i błyskawiczne przeładowanie broni.',
      },
    },
    enemies: {
      squid: {
        name: 'Kałamarnica Otchłani',
        threat: 'OSTRZAŁ Z POWIETRZA',
        weak: 'Największe oko w koronie',
        desc: 'Krąży nad areną i przywołuje kultystów. Kiedy oczy rozbłysną, traf w największe z nich, by opóźnić strzał.',
      },
      cultist: {
        name: 'Oskórowany Kultysta',
        threat: 'ATAK W GRUPIE',
        weak: 'Pęknięta maska',
        desc: 'Każdy z nich biegnie prosto na ciebie. Zatocz łuk wokół grupy i ustaw maski w jednej linii. Strzał przebijający dosięgnie kilku.',
      },
      rlyeh: {
        name: 'Sługa R’lyeh',
        threat: 'CIĘŻKA PIECHOTA',
        weak: 'Oko w piersi',
        desc: 'Idzie powoli, ale potrafi odciąć drogę odwrotu. Obejdź go od strony otwartej areny i strzelaj w oko na wysokości piersi.',
      },
      prophet: {
        name: 'Śpiewający Prorok',
        threat: 'AURA OCHRONNA',
        weak: 'Relikwiarz na gardle',
        desc: 'Jego śpiew odbiera poczytalność, a aura chroni pobliskie bestie. Ucisz go, zanim przywoła kolejnego kultystę.',
      },
      hound: {
        name: 'Ogar Cieni',
        threat: 'POŚCIG',
        weak: 'Świetlisty rdzeń na karku',
        desc: 'Ogar biegnie łukiem i nagle przyspiesza. Trzymaj celownik nisko. Gdy skoczy, uskocz w bok i strzel w kark.',
      },
      ripper: {
        name: 'Rozdzieracz Kości',
        threat: 'ELITA · SZARŻA',
        weak: 'Rdzeń pod czaszkami',
        desc: 'Śledzi cię wzrokiem aż do ruszenia z miejsca. Traf w rdzeń podczas zamachu albo zrób unik w bok, gdy ruszy.',
      },
      mimic: {
        name: 'Mimik Reliktu',
        threat: 'ZASADZKA',
        weak: 'Podniebienie w głębi paszczy',
        desc: 'Podejrzaną skrzynię sprawdź strzałem z daleka. Kiedy rozewrze szczęki, celuj ponad język i cofaj się.',
      },
      wraith: {
        name: 'Widmo Katakumb',
        threat: 'ATAK Z FLANKI',
        weak: 'Rdzeń między żebrami',
        desc: 'Gdy zniknie, spójrz na boki. Zielone iskry zdradzają miejsce, w którym Widmo pojawi się tuż obok ciebie.',
      },
      centipede: {
        name: 'Stonoga Ossuarium',
        threat: 'SZARŻA Z FLANKI',
        weak: 'Oko między żuwaczkami',
        desc: 'Zamiera przed szarżą. Traf w oko, by ją zatrzymać, albo zejdź z zaznaczonej linii i strzelaj w odsłonięte segmenty.',
      },
      brute: {
        name: 'Mięsisty Kolos',
        threat: 'ELITA · WSTRZĄS',
        weak: 'Serce w piersi',
        desc: 'Gdy unosi maczugę, traf w serce lub przeskocz falę uderzeniową. Po utracie połowy zdrowia uderza dwa razy.',
      },
      arachnid: {
        name: 'Chitynowy Pajęczak',
        threat: 'OSTRZAŁ JADEM',
        weak: 'Jadowity odwłok',
        desc: 'Biegnie zygzakiem i pluje jadem. Zejdź z toru zielonego pocisku. Gdy skręci, odsłoni odwłok.',
      },
      paladin: {
        name: 'Upadły Paladyn',
        threat: 'ELITA · TARCZA',
        weak: 'Pęknięcie w napierśniku',
        desc: 'Za tarczą porusza się powoli. Gdy przyspieszy, osłona słabnie. Wtedy oddaj najmocniejszy strzał.',
      },
      flagellant: {
        name: 'Biczownik Popiołów',
        threat: 'ELITA · SZAŁ',
        weak: 'Rozżarzone serce',
        desc: 'Kołysze kadzielnicą i rzuca się do przodu krótkimi zrywami. Celuj w żar między żebrami i zostaw sobie miejsce na unik.',
      },
      gargoyle: {
        name: 'Kamienny Gargulec',
        threat: 'OGNISTY POCISK',
        weak: 'Ślepia pod rogami',
        desc: 'Krąży nad głową. Kiedy przy pysku pojawi się ogień, traf w ślepia, by opóźnić strzał, albo skryj się za filarem.',
      },
      veilboss: {
        name: 'Kardynał Zgnilizny',
        threat: 'BOSS · SZARŻA',
        weak: 'Oko pod mitrą',
        desc: 'Gdy wyznaczy tor szarży, strzał w oko przerwie atak. W furii szarżuje dwukrotnie. Zachowaj unik na drugi atak.',
      },
      oracleboss: {
        name: 'Awatar Zatonionego Oka',
        threat: 'BOSS · PIERŚCIEŃ OCZU',
        weak: 'Źrenica w centrum pierścienia',
        desc: 'Zniszcz krążące oczy, by wyłączyć tarczę i ograniczyć salwy. Między strzałami sprawdzaj, czy pod Awatarem nie pojawił się ogar.',
      },
    },
    controls: [
      ['WASD', 'Ruch po kręgu areny'],
      ['Mysz / Prawy ekran', 'Rozglądanie i celowanie (można celować trzymając Ogień)'],
      ['Kontra', 'Traf w nadlatujący pocisk strzałem bez naprowadzania. Twój pocisk namierzy wroga i zyska połowę obrażeń przechwyconego strzału.'],
      ['LPM', 'Atak główny (unikalny dla każdej z 8 broni)'],
      ['PPM / E', 'Alternatywny strzał broni (ciężki atak / wir / czarna dziura)'],
      ['R', 'Przeładowanie broni'],
      ['XIII', 'Widmo odtwarza wstecz 5 s ruchu. Przecina pociski i uderza raz w każdy cel. Węzeł daje 2 obole za trafiony cel. Po przecięciu sznura wróć po światło w ciągu 6 s, by zyskać osłonę i 12 poczytalności.'],
      ['AUTO ×70', 'Co 70 zabójstw Dzwon odpiera pociski, broń uwalnia moc, a po niej uderza fala. Przez 4 s automatycznie dobijasz jednego rannego wroga przed sobą.'],
      ['Shift', 'Unik (Perfekcyjny Unik = slow-mo + auto-reload)'],
      ['Spacja', 'Skok'],
      ['L / T / G / B', 'Latarnia / Podnieś broń / Portal / Czarny Ołtarz'],
      ['V / LB', 'Aktywuj Odłamek Zaćmienia (w zasięgu)'],
      ['Rolka / 1–2', 'Zmiana broni. Zrzut co 40 zabójstw lub 90 s walki. W treningu klawisze 1–8.'],
      ['F3', 'Panel diagnostyczny (WebGPU / WebGL2, światła, ekspozycja)'],
    ],
    sanity: 'POCZYTALNOŚĆ',
    inLight: 'LATARNIA WŁ.',
    inDark: 'W MROKU',
    mindStates: {
      neutral: 'CZUJNY',
      virtue: 'CNOTA',
      affliction: 'UTRAPIENIE',
    },
    obols: 'OBOLE',
    style: 'STYL',
    execute: 'EGZEKUCJA',
    resumeRun: 'WZNÓW PRÓBĘ',
    narratorLabel: 'Narrator (napisy + głos)',
    brazierLit: 'KANDELABR ZAPALONY',
    brazierBlast: 'WYBUCH SADZY',
    narratorLines: {
      afterimage: 'Słyszysz trzynaste uderzenie? To moje kroki, w twoich śladach.',
      undertow: 'Idź dalej. Ja zabiorę tych, którzy idą za tobą.',
      lantern: 'Zostawiłem ci światło. Wróć po nie.',
      city: 'Sześć kręgów. Jeden grób. I twoja dłoń na sznurze.',
      rest: 'Iwo wreszcie śpi. Na brzegu dziewczynka woła matkę.',
      home: 'O świcie morze oddało nam dzieci. Dzwonnik został na straży.',
      hush: 'Przetnij sznur. Niech morze odda imiona.',
      bind: 'Niech zadzwoni. Póki słyszą dzwon, znajdą drogę do brzegu.',
      start: 'Trzy noce temu pochowaliśmy dzwonnika. Dziś znów bije w dzwon.',
      virtue: 'Poznałeś własny głos. Trzymaj się go.',
      affliction: 'Czyj to głos, skoro milczę?',
      execute: 'Jeszcze jeden oddech dla ciebie.',
      nova: 'Dwunaste uderzenie. A teraz słuchaj.',
      brazierLit: 'Jeszcze trochę światła.',
      brazierBlast: 'Został tylko popiół.',
      bossVeil: 'Kardynał połyka światło. Ucisz jego chór.',
      bossOracle: 'W każdym oku tonie ktoś, kogo znasz. Rozbij je.',
      wave: 'Słyszysz? Nadchodzą.',
      death: 'Zabrakło ci tchu. Dzwon dokończy za ciebie.',
      death2: 'Zgasło światło. Lecz twój ślad pozostaje.',
      death3: 'Odpocznij. Otchłań jeszcze nie zamknęła bramy.',
      wave2: 'Mgła drży. Coś wychodzi z ciemności.',
      resumed: 'Poznaję te kroki. Wracasz po niego.',
      shop: 'Uważaj, co obiecasz ślepemu zakrystianowi.',
      cursed: 'Pamiętaj o długu. On pamięta.',
      forge: 'To żelazo pamięta ogień.',
      transmute: 'Stare żelazo oddało duszę.',
      dualAlt: 'Pękła druga pieczęć.',
      synergy: 'Dwie relikwie. Jeden głos.',
      portal: 'Za tą bramą słychać kroki. Dzwonnik szedł tędy boso.',
      secret: 'Pod kamieniem ktoś wydrapał twoje imię.',
      perfectDodge: 'Ułamek sekundy między szponami. Broń sama przeładowała komorę!',
    },
    trainingBtn: 'OBÓZ / DZIEDZINIEC',
    trainingBanner: 'OBÓZ TRENINGOWY',
    trainingSub: 'Wszystkie 8 broni · Nieśmiertelność · B = Czarny Ołtarz',
    trainingDps: 'DPS',
    madnessLabel: 'PAKT OBŁĘDU',
    madnessDesc: 'Wyższe PŻ/szybkość/DMG wrogów i szybszy spadek Poczytalności za większe Obole, Wynik i Esencję.',
    synergiesLabel: 'SYNERGIE',
    synergyUnlocked: 'AKTYWNA SYNERGIA',
    postMortemTitle: 'RAPORT POST-MORTEM',
    pmPeakDps: 'SZCZYT DPS',
    pmMaxCombo: 'MAX SERIA',
    pmTotalDmg: 'OBRAŻENIA',
    pmCrits: 'KRYTY',
    pmExecutes: 'EGZEKUCJE',
    pmAltCasts: 'TRYB 2',
    pmSynergyProcs: 'SYNERGIE',
    pmKiller: 'ZADANE PRZEZ',
    pmBestStyle: 'MAX STYL',
    blackAltar: 'CZARNY OŁTARZ',
    blackAltarSub: 'ŚLEPY ZAKRYSTIAN',
    altFire: 'TRYB 2',
    altForge: 'KUŹNIA',
    cursedLabel: 'PRZEKLĘTY',
    holyLabel: 'ŚWIĘTY',
    minorLabel: 'RELIKT',
    chaliceLight: 'Oliwa Latarni',
    chaliceLightDesc: '+35% PŻ i +35 Poczytalności',
    chaliceInk: 'Krew Atramentu',
    chaliceInkDesc: '-20 Poczytalności, natychmiast +1 Transmutacja',
    rerollOffer: 'Przerzut oferty',
    transmuteBtn: 'Transmutacja',
    transmuteDesc: '45 Oboli + 15 Poczytalności → +18% DMG, +15% Tryb 2, +1 poziom losowego daru',
    forgeBtn: 'Ulepsz Broń',
    forgeMax: 'KUŹNIA MAX (+III)',
    purchased: 'NABYTO',
    leaveAltar: 'WRÓĆ NA ARENĘ',
    cursedRelics: {
      bloodChalice: { name: 'Krwawy Kielich', cost: '-20 HP', effect: '+35% DMG na cały bieg' },
      madnessEye: { name: 'Oko Obłędu', cost: '-22 Poczytalności', effect: '+30% obrażeń krytycznych' },
      boneSeal: { name: 'Pieczęć Kości', cost: '-15 HP', effect: '+2 osłony i odnowienie PPM' },
    },
    dualAltNames: {
      daggers: 'OPRÓŻNIENIE BĘBNA',
      lance: 'PODWÓJNA PRZEKLĘTA SALWA',
      scythe: 'BEŁT KRWAWIENIA',
      emberstar: 'KULA CIEMNEGO OGNIA',
      stormorb: 'MINI CZARNA DZIURA',
      halberd: 'MŁOTOWY WIR KRWI',
      mercurypistol: 'KASKADA RTĘCI',
      plaguebell: 'DZWON GROZY',
    },
    rarities: {
      common: 'Zwykła',
      cursed: 'Przeklęta',
      ancient: 'Pradawna',
    },
    affixes: {
      vampiric: { name: 'Wampiryczna', desc: 'Zabójstwa przywracają PŻ' },
      bleeding: { name: 'Krwawiąca', desc: 'Nakłada głębokie Krwawienie' },
      salt: { name: 'Solona', desc: '+10% DMG i mocny Stagger' },
      shadow: { name: 'Cienia', desc: 'Wyższa szansa krytyczna i tempo' },
      ember: { name: 'Żaru', desc: 'Nakłada Podpalenie na wrogach' },
    },
    weaponDropBanner: 'ODNALEZIONO BROŃ',
    weaponDropPrompt: '[T] Podnieś broń',
    flashlightLabel: '[L] LATARNIA',
  },
  en: {
    subtitle: 'THE LAST BELL',
    start: 'ENTER THE ABYSS',
    resume: 'RESUME',
    restart: 'PLAY AGAIN',
    retire: 'END RUN',
    best: 'BEST TIME',
    bestScore: 'HIGH SCORE',
    mode: 'MODE',
    difficulty: 'TIER',
    arena: 'ABYSS CIRCLE',
    arenaSizeLabel: 'ARENA SCALE',
    heroLabel: 'HUNTER CLASS',
    pactLabel: 'ABYSSAL PACT',
    weatherLabel: 'WEATHER',
    startWaveLabel: 'STARTING WAVE',
    frequentBosses: 'Frequent bosses',
    bestiary: 'BESTIARY',
    armory: 'ARMORY',
    altar: 'ALTAR',
    lore: 'CHRONICLE',
    chronicleTabPrologue: 'PROLOGUE & GOAL',
    chronicleTabChapters: 'LORE TOMES',
    chronicleTabBestiary: 'BESTIARY',
    prologueTitle: 'DESCENT BENEATH THE BLACK ECLIPSE',
    prologueSubtitle: 'Rite of Six Circles · The Pilgrimage',
    prologueBody: [
      'Three nights ago we buried Ivo. I put a bell rope in his hand so he could call for help if we were wrong. At dawn the rope was wet with seawater.',
      'The bell rings underground now. With every toll someone leaves the harbour barefoot and walks into the sea. Today I found my daughter’s shoes on the doorstep.',
      'Follow the bell ringer through the gates. In the Ancient City, find the Eye that borrowed his voice. If you hear a child’s name, do not answer.',
    ],
    essence: 'ESSENCE',
    essenceEarned: 'ESSENCE EARNED',
    respec: 'RESET TREE',
    rankLabel: 'RANK',
    requiresPrev: 'Requires previous seal',
    nova: 'CATHARSIS',
    hall: 'HALL OF MEMORY',
    options: 'OPTIONS',
    guide: 'GUIDE',
    close: 'CLOSE',
    back: 'BACK',
    menuBtn: 'MENU',
    paused: 'PAUSED',
    fallen: 'CLAIMED BY THE ABYSS',
    newRecord: 'NEW RECORD',
    deathHp: 'Vital ember extinguished',
    deathFall: 'Fell beyond the arena rim',
    deathRetire: 'Trial ended voluntarily',
    wave: 'WAVE',
    time: 'TIME',
    kills: 'KILLS',
    score: 'SCORE',
    combo: 'COMBO',
    overdrive: 'OVERDRIVE',
    tier: 'LVL',
    gems: 'GEMS',
    charges: 'CHARGES',
    homing: 'HOMING',
    dash: 'DODGE',
    ready: 'READY',
    auto: 'AUTO',
    evolved: 'EVOLVED',
    edgeWarning: 'ABYSS EDGE',
    chooseGift: 'CHOOSE AN ABYSSAL GIFT',
    giftTierSub: 'Power ascension unlocks a new seal',
    giftWaveSub: 'Reward for surviving the wave',
    chooseAmulet: 'CHOOSE AN ELDER AMULET',
    amuletSub: 'Bind an ancient relic into your 0–10 collection',
    amuletsLabel: 'AMULETS',
    circleMapTitle: 'CIRCLE OF THE ABYSS',
    circleMapSub: 'Select the next portal destination toward the Ancient City',
    portalReady: 'CIRCLE PORTAL OPEN',
    portalPrompt: '[G] Enter Abyss Portal',
    secretFoundBanner: 'SECRET SHRINE UNCOVERED',
    secretPrompt: 'A cracked wall hides an alcove — shatter it with gunfire',
    perfectDodgeLabel: 'PERFECT DODGE',
    reloadingLabel: 'RELOADING',
    clickToLock: 'Click screen to lock cursor',
    bossIncoming: 'GUARDIAN APPROACHES',
    bossSlain: 'GUARDIAN SLAIN',
    bossFury: 'BOSS FURY',
    relicSpawn: 'RELIC MATERIALIZED',
    tierUp: 'POWER ASCENSION',
    wavePrefix: 'WAVE',
    weatherForecast: 'STORM APPROACHING',
    unlockBanner: 'ARMORY UNLOCKED',
    noRecords: 'No recorded runs for this variant yet.',
    killsLabel: 'Defeated',
    volume: 'Ambience & Organ Drone',
    sfxVolume: 'Sound Effects',
    sensitivity: 'Mouse Sensitivity',
    fov: 'Field of View',
    screenShake: 'Screen Shake Intensity',
    critShake: 'Critical Hit Shake',
    combatFeedback: 'Combat Feedback',
    quality: 'Graphics Quality',
    autoDpr: 'Automatic scaling',
    invertY: 'Invert Y Axis',
    reduceMotion: 'Reduce Shake',
    autoFire: 'Auto-Fire Assist',
    showRadar: 'Tactical Radar',
    showDamageNumbers: 'Damage Numbers',
    palette: 'Weapon Skin',
    lockedAt: 'Unlock:',
    equipped: 'EQUIPPED',
    locked: 'LOCKED',
    unlockFor: 'UNLOCK FOR',
    language: 'Language',
    resetScores: 'Clear Local Data',
    on: 'ON',
    off: 'OFF',
    weakPoint: 'Weak Point',
    mastery: ['OBSERVER', 'SCHOLAR', 'HUNTER', 'ARCHIVIST'],
    undiscovered: 'UNDISCOVERED',
    tabs: { play: 'EXPEDITION', hero: 'HUNTERS & PACT', world: 'CIRCLES & RULES' },
    armorySections: {
      skins: 'PATINA & ALLOYS',
      chromas: 'RUNE & BOLT CHROMA',
      sigils: 'PROJECTILE SIGIL',
      tuning: 'WEAPON TUNING',
      totalKills: 'Bestiary Kills',
      highScore: 'High Score',
      bossKills: 'Bosses Slain',
    },
    skins: {
      bronze: { name: 'Patinated Bronze', req: 'Default starter finish' },
      obsidian: { name: 'Oxidized Obsidian', req: '20 Cultist kills or 30s survival' },
      bone: { name: 'Ossified Oracle', req: '40 total kills or 3,500 score' },
      emerald: { name: 'Abyssal Verdigris', req: '12 Squid kills or 60s survival' },
      crimson: { name: 'Crimson Ichor', req: '10 Rippers or 10,000 score' },
      amethyst: { name: 'Prophet Amethyst', req: '10 Prophets or 120s survival' },
      celestial: { name: 'R’lyeh Patina', req: 'Slay any Guardian Boss' },
      abyssgold: { name: 'Elder Amber', req: '25,000 score AND 120 kills' },
    },
    chromas: {
      native: { name: 'Native Element', req: 'Available from start' },
      ember: { name: 'Eclipse Blood', req: '30 Bestiary kills' },
      void: { name: 'Rotten Violet', req: '75 Bestiary kills' },
      astral: { name: 'Abyssal Jade', req: '6,000 High Score' },
      solar: { name: 'Ritual Amber', req: '15,000 High Score' },
      spectral: { name: 'Spectral Jade', req: '150 Bestiary kills' },
    },
    sigils: {
      shard: { name: 'Silver Tip', req: 'Default geometry' },
      spire: { name: 'Void Spire', req: '35 Bestiary kills' },
      orb: { name: 'Ember Sphere', req: '5,000 High Score' },
      crown: { name: 'Runic Halo', req: 'Slay any Guardian Boss' },
    },
    weaponModes: {
      daggers: { mode1: 'Precision silver round', mode2: 'Fan all remaining rounds' },
      lance: { mode1: 'Slowing buckshot with knockback', mode2: '12-pellet blast' },
      scythe: { mode1: 'Bolts inflict 3.8 s of bleeding', mode2: 'Explosive harpoon, 4.4 m radius' },
      emberstar: { mode1: 'Flames burn for 3.2 s', mode2: 'Fireball, 5.4 m radius' },
      stormorb: { mode1: 'Homing orbs with chain lightning', mode2: 'Vortex pulls enemies in' },
      halberd: { mode1: 'Crescents inflict 4.2 s of bleeding', mode2: '360° cleave within 8.2 m' },
      mercurypistol: { mode1: 'Needles slow for 1.8 s', mode2: 'Crossfire of up to 8 needles' },
      plaguebell: { mode1: 'A slowing wave with a 4 s burn', mode2: 'Clear incoming bolts within 13.5 m' },
    },
    weaponMods: {
      daggers: {
        a: { name: 'Silver Bore', desc: 'LMB critical hits gain a ×1.58 multiplier.' },
        b: { name: 'Piercing Core', desc: 'Hit two targets per bullet. Critical multiplier ×1.40.' },
      },
      lance: {
        a: { name: 'Coarse Salt', desc: 'Pellet knockback increases from 2.8 to 3.8.' },
        b: { name: 'Blood Buckshot', desc: '9 pellets per blast. Close the gap to land more hits.' },
      },
      scythe: {
        a: { name: 'Steel Cord', desc: 'Twin bolts in a narrow fan. +15% velocity.' },
        b: { name: 'Barbed Broadhead', desc: 'One precise bolt. Slows targets for 2.5 s.' },
      },
      emberstar: {
        a: { name: 'Amber Incense', desc: 'Three streams of fire per unit of fuel.' },
        b: { name: 'Slag Detonation', desc: 'Two streams. Blasts also hit enemies within 2.2 m.' },
      },
      stormorb: {
        a: { name: 'R’lyeh Whispers', desc: 'RMB vortex lasts 0.8 s longer.' },
        b: { name: 'Singularity Well', desc: '−14% volley interval, +18% orb velocity.' },
      },
      halberd: {
        a: { name: 'Executioner Edge', desc: '25% wider crescents catch groups more easily.' },
        b: { name: 'Crushing Pommel', desc: 'Both attacks gain 50% more knockback.' },
      },
      mercurypistol: {
        a: { name: 'Quicksilver Core', desc: 'Each needle can strike two targets in a line.' },
        b: { name: 'Twin Hammer', desc: 'Reload time reduced by 22%.' },
      },
      plaguebell: {
        a: { name: 'Cracked Bronze', desc: 'Wave blast radius increases from 3.4 to 4.2 m.' },
        b: { name: 'Censer Ash', desc: 'Clear a bolt with RMB to restore 5 sanity once per cast.' },
      },
    },
    modes: {
      survival: { label: 'Circle Expedition', desc: '6 portal-linked horror locations, secrets, amulets & bosses.' },
      bossrush: { label: 'Guardian Ritual', desc: 'One guardian per circle, limited escorts and a final Avatar duel.' },
      daily: { label: 'Daily Whisper', desc: 'Shared daily UTC seed; precision, elite hunt or endurance trial.' },
      siege: { label: 'Eclipse Siege', desc: 'Defend the ritual seal against swarms; earn gate access with ritual time and kills.' },
    },
    difficulties: {
      normal: 'Normal',
      dread: 'Dread',
      nightmare: 'Nightmare',
    },
    arenas: {
      hub: {
        label: 'Camp / Armory Hub',
        desc: 'Bonfire shrine, weapon rack, Chronicle tome & expedition gate.',
        lore: 'Tiny empty shoes dry on the stones around the fire.',
      },
      cathedral: {
        label: 'Sunken Cathedral',
        desc: 'Gothic nave beneath a Black Eclipse & watching Eye.',
        lore: 'A rope hangs from the vault. Salt water runs along its fibres.',
      },
      corridors: {
        label: 'Corridors of Whispers',
        desc: 'Narrow arcades lined with spike traps, torches & ambushes.',
        lore: 'A girl behind the wall counts the tolls. She always stops at eleven.',
      },
      port: {
        label: 'Shadow Port (Innsmouth)',
        desc: 'Rotting piers over black water, shipwrecks & giant tentacles.',
        lore: 'The bare footprints end at the last mooring post.',
      },
      crypt: {
        label: 'Crypt of Bone & Wax',
        desc: 'Catacombs choked with skulls, dripping candles & sarcophagi.',
        lore: 'The lid of Ivo’s coffin is intact. The rope has grown into his bones.',
      },
      city: {
        label: 'Ancient City (Finale)',
        desc: 'Non-Euclidean tilted monoliths, floating stairs & boss sanctum.',
        lore: 'A heart beats beneath the city. Sound follows a moment later.',
      },
    },
    arenaSizes: {
      classic: 'Classic (46 m radius)',
      wide: 'Expanded (64 m radius)',
    },
    weatherPrefs: {
      dynamic: 'Dynamic',
      clear: 'Calm',
      ashen: 'Ashen Blizzard',
      blood: 'Blood Rain',
    },
    qualities: {
      low: 'Performance',
      medium: 'Balanced',
      high: 'High',
      ultra: 'Ultra',
    },
    heroes: {
      hunter: {
        name: 'Shadow Hunter',
        title: 'Stalker of the Eclipse',
        quote: '“Silver remembers every beast’s name before its eyes close.”',
        desc: '+12% move speed. Resets Dodge every 4 kills. Starts with Bone Revolver.',
        lore: 'A grim Innsmouth veteran who traded an eye for a sight carved of leviathan bone.',
        passive: 'Dodge resets every 4 kills · +15% crit dmg.',
        skill: 'Quick draw and heightened Perfect Dodge precision.',
      },
      inquisitor: {
        name: 'Inquisitor of Ashes',
        title: 'Warden of the Censer',
        quote: '“Let dark flame read the sentence written in your black ichor.”',
        desc: '+20 HP, starts with Ward, +25% AoE & high Sanity resilience.',
        lore: 'Last executioner of a burned order; his bronze censer stays lit underwater.',
        passive: '+25% Sanity resistance · +25% flame area.',
        skill: 'Censer flare purges shadows and restores sanctuary light.',
      },
      surgeon: {
        name: 'Plague Surgeon',
        title: 'Dissector of the Deep',
        quote: '“Every eye has an optic nerve, and every horror bleeds.”',
        desc: '+15 HP, +2 HP per kill & double gems/Essence from dissection.',
        lore: 'Former harbor doctor who stitched his cloak from drowned leviathan hide.',
        passive: '+2 HP per kill · Double soul gems dropped.',
        skill: 'Barbed crossbow bolts inflict deep Bleed.',
      },
      maiden: {
        name: 'Maiden of the Void',
        title: 'Cantor of the Forbidden Tome',
        quote: '“I hear the deep choir — and I intend to answer it.”',
        desc: 'Starts with Abyss Tome, Ward, emits soul waves every 4 kills.',
        lore: 'Blind acolyte reading tactile runes off elder stone without breaking.',
        passive: 'Soul wave every 4 kills · +22% eldritch AoE.',
        skill: 'Conjures a Black Hole singularity pulling swarms inward.',
      },
      penitent: {
        name: 'Iron Penitent',
        title: 'Hammer of the Nave',
        quote: '“My iron keeps me rooted even as the sky fractures.”',
        desc: '+55 HP, Ward, +3 HP per kill & +30% salt-stagger blast.',
        lore: 'Riveted bronze cathedral bells onto his own plate as penance.',
        passive: '+55 Max HP · +3 HP lifesteal on kill.',
        skill: 'Double cursed Blunderbuss blast shatters and staggers elites.',
      },
    },
    pacts: {
      none: { name: 'No Pact', desc: 'Standard rules without risk modifiers.' },
      blood: { name: 'Blood Pact', desc: '+30% attack power / +25% damage taken. Each new combat area costs 5–9 HP and grants 13–25 obols.' },
      whisper: { name: 'Whisper Pact', desc: '+30% fire rate / −35% magnet range. Each new combat area costs 6–10 sanity and grants an altar token.' },
      shadow: { name: 'Shadow Pact', desc: '+25% move speed / −20% attack power. Start each new combat area with an ambush and an extra weapon drop.' },
    },
    focusNames: {
      daggers: 'BONE & SILVER REVOLVER',
      lance: 'SALT & BLOOD BLUNDERBUSS',
      scythe: 'WINDLASS CROSSBOW',
      emberstar: 'FLAME CENSER',
      stormorb: 'ABYSS TOME / WAND',
      halberd: 'EXECUTIONER HALBERD',
      mercurypistol: 'TWIN MERCURY PISTOLS',
      plaguebell: 'PLAGUE TOLL BELL',
    },
    evolvedNames: {
      daggers: 'CURSED SILVER REVOLVER',
      lance: 'ICHOR BLUNDERBUSS',
      scythe: 'SOUL-REEL CROSSBOW',
      emberstar: 'ECLIPSE CENSER',
      stormorb: 'ELDRITCH GRIMOIRE',
      halberd: 'RELIC CLEAVER HALBERD',
      mercurypistol: 'QUICKSILVER DUO OF R’LYEH',
      plaguebell: 'BELL OF BLACK LITANY',
    },
    relics: {
      veil: 'VEIL',
      haste: 'HASTE',
      gravity: 'GRAVITY',
      bloodfury: 'BLOODFURY',
      chrono: 'CHRONO SEAL',
      aegis: 'ASH AEGIS',
    },
    relicDesc: {
      veil: 'Absorbs the next hit. Another Veil grants a ward.',
      haste: '+25% move speed for 10s.',
      gravity: 'Pulls all gems for 12s.',
      bloodfury: '+35% damage & +25% crit for 10s.',
      chrono: 'Slows foes by 45% and bolts by 50% for 8 s.',
      aegis: '+30 HP, +2 Wards & knockback wave.',
    },
    weather: {
      none: 'CALM',
      ashen: 'ASHEN BLIZZARD',
      blood: 'BLOOD RAIN',
    },
    events: {
      bloodMoon: { name: 'BLOOD MOON', desc: 'Monsters deal +25% fury, but drop double Amulets & Obols.' },
      bloodAltar: { name: 'ALTAR OF BLOOD', desc: 'Sacrifice 12 HP for +30% DMG and +1 Black Altar Token.' },
      madnessWave: { name: 'WAVE OF MADNESS', desc: 'Shadow illusions stalk the arena — guard your Sanity!' },
      mimicDescent: { name: 'MIMIC DESCENT', desc: 'A relic chest awakens! Slay the Mimic for a guaranteed Amulet.' },
      blessedBell: { name: 'BLESSED BELL', desc: 'Sacred bronze stuns all horrors for 3.5s & restores +25 Sanity.' },
      ashIchorRain: { name: 'RAIN OF ASH & ICHOR', desc: 'Void rifts drop Essence shards while scorching careless feet.' },
    },
    bossNames: {
      veilboss: 'CARDINAL OF ROT',
      oracleboss: 'AVATAR OF THE SUNKEN EYE',
    },
    bossPhases: {
      summon: 'SUMMONING PROPHETS',
      chargeTell: 'STOP THE CHARGE',
      charge: 'EVADE',
      exposed: 'SHOOT THE EYES',
      shielded: 'WARDED IRIS',
      boltTell: 'DODGE OR BELL',
    },
    perks: {
      strider: { name: 'STRIDER', desc: 'Each rank grants 12% move speed and reduces dash cooldown by 14%.' },
      resonance: { name: 'RESONANCE', desc: '+35% gem magnet pull range.' },
      focus: { name: 'FOCUS', desc: 'Each rank adds 14% primary damage. Revolver, pistols and orbs gain tighter spread.' },
      quickfire: { name: 'QUICKFIRE', desc: 'Each rank cuts the volley interval by 12% and adds 16% reload speed. Interval reduction with the Cog caps at 28%.' },
      capacitor: { name: 'CAPACITOR', desc: 'Seeking kills trim 0.6 s off alt fire cooldown.' },
      ward: { name: 'ABYSS WARD', desc: 'Gain a ward now and after each boss kill. It blocks one hit and protects you for 1 s.' },
      bloodchain: { name: 'BLOODCHAIN', desc: 'Hits arc to one enemy within 5.8 m for 36% damage per rank.' },
      echo: { name: 'ECHO EMBER', desc: 'Every second primary volley fires one free extra shot per rank.' },
      harvest: { name: 'HARVEST', desc: 'Every 8 kills restores 8 HP.' },
      anchor: { name: 'FROST ANCHOR', desc: 'Hits chill & slow enemies.' },
      vampirism: { name: 'BLOOD EMBER', desc: 'Critical hits restore +2 HP.' },
      novaforge: { name: 'NOVA HEART', desc: 'The shockwave after 70 kills deals 40% more damage.' },
      tempest: { name: 'TEMPEST', desc: 'Each rank adds a 12% chance for an extra homing shot on primary fire.' },
      bastion: { name: 'BASTION', desc: '+25 max HP and heals 25 HP immediately.' },
    },
    skillBranches: {
      wrath: { name: 'BRANCH OF WRATH', desc: 'Raw damage, critical strikes & boss execution.' },
      vitality: { name: 'BRANCH OF VITALITY', desc: 'Max HP, blood sustain & starting wards.' },
      arcana: { name: 'BRANCH OF ARCANA', desc: 'Speed, magnet pull & relic mastery.' },
    },
    skillNodes: {
      emberEdge: { name: 'Ember Edge', desc: 'Boosts primary shots and the Bell shockwave.', stat: '+6% damage / rank' },
      cruelFocus: { name: 'Cruel Focus', desc: 'Amplifies projectile critical damage.', stat: '+12% crit dmg / rank' },
      executioner: { name: 'Executioner', desc: 'Crushes low-HP foes (<40%) and bosses.', stat: '+25% execute / rank' },
      ironVessel: { name: 'Iron Vessel', desc: 'Expands your maximum vitality.', stat: '+15 max HP / rank' },
      bloodTithe: { name: 'Blood Tithe', desc: 'Sustains health through combat kills.', stat: '+1 HP per 6/5/4 kills' },
      wardborn: { name: 'Wardborn', desc: 'Start with up to 3 wards. Each rank cuts sanity drain in darkness by 12%.', stat: '+1 starting Ward' },
      windstep: { name: 'Ash Step', desc: 'Faster movement and shorter dodge cooldown.', stat: '+5% speed / -8% CD' },
      soulMagnet: { name: 'Soul Magnet', desc: 'Broader gem pull and bonus score.', stat: '+18% pull / +10% score' },
      relicEcho: { name: 'Relic Echo', desc: 'Relics last longer and appear sooner.', stat: '+20% dur / +15% spawn' },
    },
    loreChapters: {
      fall: {
        title: 'I. Fall of the Cathedral',
        subtitle: 'Book of Ashes, verses 1–14',
        req: 'Unlocked by default',
        body: 'Before the Sunken Cathedral hung beneath the Black Eclipse, patinated bronze bells summoned pilgrims. When the First Flame cracked, R’lyeh mist flooded the naves and an unblinking Eye opened overhead.',
      },
      firstSeal: {
        title: 'II. The Hunter’s Arsenal',
        subtitle: 'Armory Codex',
        req: 'Unlocked by default',
        body: 'Bone & Silver Revolver, Salt & Blood Blunderbuss, Windlass Crossbow, Flame Censer, and the Abyss Tome give every hunter two lethal firing modes to answer the deep.',
      },
      pacts: {
        title: 'III. Pacts of Blood & Amber',
        subtitle: 'Ledger of Forbidden Oaths',
        req: '20 kills or 30s best time',
        body: 'Swear forbidden pacts or bind ten Amulets of R’lyeh. Every blessing extracted from the Abyss leaves a toll upon flesh and mind.',
      },
      veilGuardian: {
        title: 'IV. Cardinal of Rot',
        subtitle: 'Inquisitor’s Field Report',
        req: 'Slay Cardinal of Rot or 6,000 score',
        body: 'Once high prelate of the Cathedral, now bound in writhing tentacles and rotting silk. It extinguishes braziers and summons Singing Prophets.',
      },
      oracleDeep: {
        title: 'V. Avatar of the Sunken Eye',
        subtitle: 'Whispers Beneath R’lyeh',
        req: 'Slay Avatar of the Sunken Eye',
        body: 'Floating above the Ancient City behind an orbiting ring of eyes. Shoot out its ocular ward to expose the core iris.',
      },
      sunkenCity: {
        title: 'VI. Shadow Port (Innsmouth)',
        subtitle: 'Captain Marsh’s Log',
        req: '60 kills or 90s best time',
        body: 'Rotting piers quiver above black water while Abyssal Squids coil beneath shattered galleons.',
      },
      whisperLibrary: {
        title: 'VII. Crypt of Bone & Wax',
        subtitle: 'Catacomb Index',
        req: '100 kills or 12,000 score',
        body: 'Skull walls weep black tallow. Cracked masonry hides secret lore shrines waiting for gunfire.',
      },
      bloodRain: {
        title: 'VIII. Blood Moon & Ichor',
        subtitle: 'Final Page of the Chronicle',
        req: '160 kills, 2 bosses or 20,000 score',
        body: 'When the bell tolls unbidden, Blood Moons and Ichor Rains test resolve. Time a Perfect Dodge through claws for slow-mo and instant reload.',
      },
    },
    enemies: {
      squid: {
        name: 'Abyss Squid',
        threat: 'AERIAL FIRE',
        weak: 'Largest eye in the crown',
        desc: 'It circles overhead and calls cultists. When its eyes flare, hit the largest one to delay the shot.',
      },
      cultist: {
        name: 'Flayed Cultist',
        threat: 'SWARM',
        weak: 'Cracked mask',
        desc: 'They rush straight at you. Circle the pack to line up the masks, then fire a piercing shot.',
      },
      rlyeh: {
        name: 'Servant of R’lyeh',
        threat: 'HEAVY',
        weak: 'Chest eye',
        desc: 'Slow enough to evade but big enough to trap you. Pass on the open side and keep the chest eye in your sights.',
      },
      prophet: {
        name: 'Singing Prophet',
        threat: 'WARDING AURA',
        weak: 'Throat reliquary',
        desc: 'His song erodes sanity and his aura shields nearby beasts. Silence him before he summons another cultist.',
      },
      hound: {
        name: 'Shadow Hound',
        threat: 'PURSUIT',
        weak: 'Glowing spine at the neck',
        desc: 'The hound weaves, then bursts forward. Aim low, dodge sideways as it leaps and shoot the nape.',
      },
      ripper: {
        name: 'Bone Ripper',
        threat: 'ELITE · CHARGE',
        weak: 'Core beneath the skulls',
        desc: 'It tracks you until the charge begins. Hit the core during the windup or dodge sideways as it commits.',
      },
      mimic: {
        name: 'Relic Mimic',
        threat: 'AMBUSH',
        weak: 'Roof of the mouth',
        desc: 'Test a suspicious chest with a shot from afar. Once the jaws open, aim above the tongue and back away.',
      },
      wraith: {
        name: 'Catacomb Wraith',
        threat: 'FLANKING',
        weak: 'Core between the ribs',
        desc: 'When it vanishes, check your flanks. Green sparks mark the spot where the wraith reappears.',
      },
      centipede: {
        name: 'Ossuary Centipede',
        threat: 'FLANKING CHARGE',
        weak: 'Eye between the jaws',
        desc: 'It freezes before lunging. Hit the eye to interrupt it or leave the marked lane and shoot the exposed segments.',
      },
      brute: {
        name: 'Flesh Colossus',
        threat: 'ELITE · SHOCKWAVE',
        weak: 'Exposed heart',
        desc: 'Shoot the heart as the club rises or jump over the shockwave. Below half health it strikes twice.',
      },
      arachnid: {
        name: 'Chitin Arachnid',
        threat: 'VENOM SPIT',
        weak: 'Venom sac',
        desc: 'It zigzags and spits venom. Sidestep the green shot and hit the sac as it turns.',
      },
      paladin: {
        name: 'Fallen Paladin',
        threat: 'ELITE · SHIELD',
        weak: 'Crack in the breastplate',
        desc: 'He slows down behind his shield. When he speeds up, his guard drops. Save your strongest shot for that moment.',
      },
      flagellant: {
        name: 'Ash Flagellant',
        threat: 'ELITE · FRENZY',
        weak: 'Burning heart',
        desc: 'He swings a censer and rushes in bursts. Aim for the glow between his ribs and keep a dodge lane open.',
      },
      gargoyle: {
        name: 'Obsidian Gargoyle',
        threat: 'FIREBOLT',
        weak: 'Eyes under the horns',
        desc: 'It circles overhead. When fire gathers at its jaws, shoot the eyes to delay the bolt or duck behind a pillar.',
      },
      veilboss: {
        name: 'Cardinal of Rot',
        threat: 'BOSS · CHARGE',
        weak: 'Eye beneath the mitre',
        desc: 'Shoot the eye as the charge lane appears to interrupt him. In a rage he charges twice. Save a dodge for the second rush.',
      },
      oracleboss: {
        name: 'Avatar of the Sunken Eye',
        threat: 'BOSS · RING OF EYES',
        weak: 'Central pupil',
        desc: 'Destroy the orbiting eyes to disable the shield and thin out the volleys. Watch for hounds beneath the Avatar between shots.',
      },
    },
    controls: [
      ['WASD', 'Move across the circle'],
      ['Mouse / Right Screen', 'Look and aim (drag-to-aim works even while firing)'],
      ['Counter', 'Intercept an enemy bolt with an unguided shot. Your shot gains homing and half of the incoming damage.'],
      ['LMB', 'Primary fire (unique per weapon)'],
      ['RMB / E', 'Weapon Alt-Fire (fan / cleave / black hole)'],
      ['R', 'Reload weapon'],
      ['XIII', 'Your ghost retraces the last 5 s, intercepting shots and striking each foe once. Tie the knot for 2 obols per target. Cut the rope and return to the light within 6 s for a ward and 12 sanity.'],
      ['AUTO ×70', 'Every 70 kills, the Bell deflects shots, your weapon casts its special, then a shockwave erupts. For 4 s you automatically finish one wounded foe in front of you.'],
      ['Shift', 'Dodge (Perfect Dodge = slow-mo + auto-reload)'],
      ['Space', 'Jump'],
      ['L / T / G / B', 'Lantern / Pick weapon / Portal / Black Altar'],
      ['V / LB', 'Activate Eclipse Shard (within reach)'],
      ['Wheel / 1–2', 'Switch weapons. Drops every 40 kills or 90 s of combat. Use 1–8 in training.'],
      ['F3', 'Debug telemetry (WebGPU / WebGL2, lights, exposure)'],
    ],
    sanity: 'SANITY',
    inLight: 'LANTERN ON',
    inDark: 'IN SHADOW',
    mindStates: {
      neutral: 'STEADY',
      virtue: 'VIRTUE',
      affliction: 'AFFLICTION',
    },
    obols: 'OBOLS',
    style: 'STYLE',
    execute: 'EXECUTE',
    resumeRun: 'RESUME TRIAL',
    narratorLabel: 'Narrator and subtitles',
    brazierLit: 'BRAZIER LIT',
    brazierBlast: 'SOOT DETONATION',
    narratorLines: {
      afterimage: 'Hear the thirteenth toll? My footsteps in your tracks.',
      undertow: 'Keep going. I will take those who follow.',
      lantern: 'I left a light for you. Come back for it.',
      city: 'Six circles. One grave. And your hand on the rope.',
      rest: 'Ivo sleeps at last. On the shore, a girl calls for her mother.',
      home: 'At dawn the sea returned our children. The bell ringer kept watch.',
      hush: 'Cut the rope. Let the sea give back their names.',
      bind: 'Let it ring. As long as they hear the bell, they will find the shore.',
      start: 'We buried the bell ringer three nights ago. Today he rings again.',
      virtue: 'In the dark, keeping a clear mind is the purest heresy.',
      affliction: 'The corner moved first. Is that dread… or an invitation?',
      execute: 'A swift execution. Blood washed madness from the blade.',
      nova: 'The twelfth toll. Listen.',
      brazierLit: 'Light bit a piece from the night. Hold close to the ember.',
      brazierBlast: 'Fire turned dark faith into ash and blood.',
      bossVeil: 'The Cardinal of Rot snuffs the candles. Silence its Prophets.',
      bossOracle: 'The Avatar of the Sunken Eye rises. Shoot out its ring of eyes.',
      wave: 'Another litany of shadows pours from the portal.',
      death: 'Ash returns to basalt. The abyss keeps your scream for later.',
      death2: 'The light went out. But your trail remains.',
      death3: 'Rest. The abyss has not yet closed its gate.',
      wave2: 'The mist trembles. Something emerges from the dark.',
      resumed: 'The ember still trembles. Your trial was not forgotten.',
      shop: 'The Blind Sacristan weighs your obols. Choose with care.',
      cursed: 'You paid in blood and sleep. The shadows will remember.',
      forge: 'Brass and bone grind together. Your weapon speaks louder.',
      transmute: 'Old iron surrendered its soul. What you grip now breathes.',
      dualAlt: 'The second seal of your weapon speaks in full fury.',
      synergy: 'Two relics resonated as one dark hymn.',
      portal: 'Footsteps beyond the gate. The bell ringer walked barefoot.',
      secret: 'A secret shrine opened behind shattered stone.',
      perfectDodge: 'A hair’s breadth from death — time bends and your chamber reloads!',
    },
    trainingBtn: 'CAMP HUB',
    trainingBanner: 'CAMP TRAINING GROUNDS',
    trainingSub: 'All 8 weapons · Immortal · B = Black Altar',
    trainingDps: 'DPS',
    madnessLabel: 'MADNESS PACT',
    madnessDesc: 'Higher enemy HP/speed/damage & faster Sanity drain for bonus Obols, Score, and Essence.',
    synergiesLabel: 'SYNERGIES',
    synergyUnlocked: 'SYNERGY ACTIVE',
    postMortemTitle: 'POST-MORTEM REPORT',
    pmPeakDps: 'PEAK DPS',
    pmMaxCombo: 'MAX COMBO',
    pmTotalDmg: 'TOTAL DMG',
    pmCrits: 'CRITS',
    pmExecutes: 'EXECUTES',
    pmAltCasts: 'MODE 2',
    pmSynergyProcs: 'SYN. PROCS',
    pmKiller: 'SLAIN BY',
    pmBestStyle: 'PEAK STYLE',
    blackAltar: 'BLACK ALTAR',
    blackAltarSub: 'BLIND SACRISTAN',
    altFire: 'MODE 2',
    altForge: 'FORGE',
    cursedLabel: 'CURSED',
    holyLabel: 'SACRED',
    minorLabel: 'RELIC',
    chaliceLight: 'Oil of Light',
    chaliceLightDesc: '+35% HP & +35 Sanity',
    chaliceInk: 'Ink of Blood',
    chaliceInkDesc: '-20 Sanity, grants +1 instant Transmutation',
    rerollOffer: 'Reroll Offer',
    transmuteBtn: 'Transmute',
    transmuteDesc: '45 Obols + 15 Sanity → +18% DMG, +15% Mode 2, +1 random perk rank',
    forgeBtn: 'Forge Weapon',
    forgeMax: 'FORGE MAX (+III)',
    purchased: 'BOUGHT',
    leaveAltar: 'RETURN TO ARENA',
    cursedRelics: {
      bloodChalice: { name: 'Blood Chalice', cost: '-20 HP', effect: '+35% DMG for entire run' },
      madnessEye: { name: 'Eye of Madness', cost: '-22 Sanity', effect: '+30% critical damage' },
      boneSeal: { name: 'Bone Seal', cost: '-15 HP', effect: '+2 wards and instant alt fire refresh' },
    },
    dualAltNames: {
      daggers: 'CYLINDER FAN',
      lance: 'DOUBLE CURSED BLAST',
      scythe: 'EXPLOSIVE BLEED BOLT',
      emberstar: 'THROWN DARK FIREBALL',
      stormorb: 'MINI BLACK HOLE',
      halberd: 'WHIRLWIND CLEAVE',
      mercurypistol: 'MERCURY CASCADE',
      plaguebell: 'DREAD TOLL',
    },
    rarities: {
      common: 'Common',
      cursed: 'Cursed',
      ancient: 'Ancient',
    },
    affixes: {
      vampiric: { name: 'Vampiric', desc: 'Kills restore HP' },
      bleeding: { name: 'Serrated', desc: 'Inflicts deep Bleed' },
      salt: { name: 'Salted', desc: '+10% DMG & heavy Stagger' },
      shadow: { name: 'Shadow', desc: 'Bonus crit chance & fire rate' },
      ember: { name: 'Ember', desc: 'Inflicts Burn on hit' },
    },
    weaponDropBanner: 'WEAPON DISCOVERED',
    weaponDropPrompt: '[T] Equip weapon',
    flashlightLabel: '[L] LANTERN',
  },
};
