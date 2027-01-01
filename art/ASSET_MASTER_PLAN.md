# Wariacja-FPS — kompletna mapa assetów (Blender + Hand Painted)

## Zakres
To jest inwentaryzacja całej gry, a nie czterech przykładowych grafik. Kierunek artystyczny całego zestawu: **Hand Painted / dark fantasy horror**. Blender jest źródłem modeli 3D, rigów, UV i map; Game Asset Studio dostarcza ilustracyjne referencje PNG. PNG nie zastępują modeli GLB ani materiałów produkcyjnych.

Nie zmieniać mechanik, identyfikatorów zapisu, balansu ani architektury Three.js tylko po to, aby wprowadzić assety. Nowe zasoby muszą mieć loader i proceduralny fallback, a wymiana ma następować etapami.

## Inwentaryzacja kodu na gałęzi combat-visual-overhaul
- 5 grywalnych postaci: `hunter`, `inquisitor`, `surgeon`, `maiden`, `penitent`.
- 16 typów przeciwników: `squid`, `cultist`, `rlyeh`, `prophet`, `hound`, `ripper`, `mimic`, `wraith`, `centipede`, `brute`, `arachnid`, `paladin`, `flagellant`, `gargoyle`, `veilboss`, `oracleboss`.
- 8 form broni: `daggers`, `lance`, `scythe`, `emberstar`, `stormorb`, `halberd`, `mercurypistol`, `plaguebell`.
- 8 skórek broni: `obsidian`, `bronze`, `bone`, `emerald`, `crimson`, `amethyst`, `celestial`, `abyssgold`.
- 6 chrom: `native`, `ember`, `void`, `astral`, `solar`, `spectral`.
- 4 znaki pocisków: `shard`, `spire`, `orb`, `crown`.
- 6 stylów lokacji: `hub`, `cathedral`, `corridors`, `port`, `crypt`, `city`.
- Osobne systemy: relikty, dropy broni, pociski, klejnoty, portale, kapliczki, obeliski, ołtarze, łańcuchy, klatki, posągi, ruiny, drzewa, groby, kruki, dzwon i pułapki.
- Tekstury proceduralne w `src/game/textures.ts`: bazalt, brąz, kamień, mięso, chityna, drewno, maź, bruk, marmur, kryształ, a także cienie kontaktowe, runy, krew, błyski wylotowe, fale uderzeniowe, dym, smugi cięcia, iskry, mgła krwi i płomień.
- Dźwięk jest obecnie syntetyzowany proceduralnie w `src/game/audio.ts`; nie ma osobnego katalogu bibliotek audio.
- W `src/assets/models` znajdują się obecnie tylko `gate.glb` oraz `gate-low.glb`. Większość geometrii gry jest budowana proceduralnie w Three.js (`models.ts`, `arenaBuilder.ts`).

## Pełny zakres produkcji

### 1. Postacie i przeciwnicy
- 5 bohaterów: odrębne sylwetki, rękawice/ramiona pierwszoosobowe, wyposażenie, materiały oraz modele ekspozycyjne.
- 14 zwykłych archetypów i 2 bossów: każdy z unikatową sylwetką, anatomia/armor/flesh/chitin, słabym punktem, rigami i zestawem animacji.
- Stonoga: segmenty jako osobne moduły, poprawne pivoty, ciągły łańcuch segmentów, odnóża i punkty trafień zgodne z colliderami.
- Animacje: idle, locomotion, wind-up, attack, charge, hit reaction, stagger, death; bossowie dodatkowo fazy i czytelne telegraphy.
- Warianty materiałów nie mogą rozmywać czytelności słabych punktów.

### 2. Broń, pociski i ręce gracza
- 8 odrębnych modeli broni, bez kopiowania jednej bryły z innym kolorem.
- 8 skórek i 6 chrom jako warianty materiałowe, nie duplikaty geometrii.
- 8 dopasowanych modeli pocisków i 4 znaki wizualne, z odrębnymi trailami, muzzle flash i impactem.
- Animacje: idle, fire/recoil, reload, alt-fire, inspect/ready; osobne odczucie masy i czasu dla każdej broni.
- Wszystkie warianty LPM/PPM/MMB/Q/H muszą zachować obecne mapowanie i mechanikę.

### 3. Lokacje i zestawy modularne
- 6 kompletnych zestawów: hub/obóz, katedra, korytarze, zatopiony port/miasto, krypta i miasto.
- Zestawy modularne: podłogi, ściany, łuki, filary, sklepienia, obrzeża areny, schody, ruiny, kolumny, bramy, klatki, groby, obeliski, ołtarze, posągi, drzewa, wraki, łańcuchy, dzwony, roślinność i drobny clutter.
- Brak pustych sektorów i powtarzalnego kopiuj-wklej: warianty uszkodzeń, obrotu, skali, decals oraz kontrolowane rozmieszczenie.
- Zachować istniejące wymiary aren, nav/kolizje, granice i pozycje gameplayowe.

### 4. Przedmioty, relikty i interfejs
- Unikatowe modele reliktów, dropów, klejnotów, skrzyń, zasobów, altarów i portali.
- Spójne ikony Hand Painted dla bestiariusza, broni, skórek, chrom, perków, reliktów, statusów i celów.
- Portrety 5 bohaterów, grafiki lokacji, karty wyboru, menu, zbrojownia, bestiariusz, mapa, obóz i ekrany wyników.
- Tekst pozostaje renderowany w UI; nie wypalać napisów w teksturach ikon.

### 5. Materiały i efekty
- Hand-painted albedo oraz bake map: normal, roughness, metallic, AO i emission tam, gdzie mają uzasadnienie.
- Zestawy materiałów dla bazaltu, kamienia, brązu, żelaza, kości, mięsa, chityny, drewna, wosku, kryształu, wody i mazi.
- Atlas efektów: krew/rozbryzg, trafienia, iskry, żar, dym, popiół, magia, runy, eksplozje, smugi i fale uderzeniowe.
- VFX z limitami puli, LOD i trybem ograniczonego ruchu; nie mnożyć kosztownych świateł dynamicznych.

### 6. Dźwięk
- Rozbudować obecny system proceduralny o odrębne sygnatury broni, przeładowań, trafień, pancerzy, potworów, bossów i powierzchni lokacji.
- Zachować spatial audio, miks, limity głosów oraz mobilne ograniczenia; Hand Painted nie jest wymogiem dla audio.

## Specyfikacja techniczna i integracja
- Źródło: edytowalne pliki `.blend` oraz skrypty `.py` w `art/blender`.
- Eksport: `.glb` do `src/assets/models`, z nazwami stabilnymi względem ID istniejących typów.
- Każdy model: UV, poprawne normalne, pivot/origin, skala w metrach, materiały nazwane konsekwentnie i collider proxy tam, gdzie potrzebny.
- LOD0 / LOD1 dla dużych postaci i elementów architektury; LOD2 lub uproszczenie instancingiem dla powtarzalnego clutteru.
- Tekstury: atlasy i mapy zoptymalizowane pod desktop RTX 2060 oraz urządzenia mobilne; kompresja KTX2/Basis dopiero po weryfikacji jakości.
- Wczytywanie asynchroniczne, cache współdzielonych geometrii i materiałów, pooling instancji, proceduralny fallback przy błędzie lub braku pliku.
- Żaden nowy asset nie może zmieniać hitboxów, punktów słabych, obrażeń, zasięgu ani identyfikatorów zapisu bez osobnego testu mechaniki.

## Etapy i kryteria odbioru
1. Prototyp pipeline'u: jeden przeciwnik, jedna broń, jeden moduł architektury — Blender → GLB → Three.js.
2. Bestiariusz: 16 przeciwników, z weryfikacją anatomii, rigów, słabych punktów i kolizji.
3. Bohaterowie i arsenał: 5 bohaterów, 8 broni, pociski, skórki/chromy.
4. Zestawy lokacji i wszystkie rekwizyty.
5. Materiały, atlasy VFX, ikony i UI.
6. Audio, optymalizacja, regresja i publikacja dopiero po testach.

Odbiór wymaga: `bun run lint`, `bun run test`, `bun run build` oraz testu przeglądarkowego na desktopie i telefonie. Porównać FPS, draw calls, pamięć GPU i czas ładowania przed/po. Nie uznawać samego renderu w Blenderze za ukończoną integrację w grze.
