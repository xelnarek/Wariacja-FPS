# Ember Abyss · Wariacja FPS

[Uruchom grę w przeglądarce](https://xelnarek.github.io/Wariacja-FPS/)

Wersja PWA działa na komputerze i urządzeniach dotykowych. Przy pierwszym uruchomieniu poczekaj na pobranie zasobów. Kolejne uruchomienia mogą działać bez sieci. Zapisy pozostają w profilu przeglądarki.

## Ostatni dzwon

Przy pierwszej bramie wybierasz los dzwonnika. Węzeł daje 20 oboli za 8 punktów poczytalności na kolejnych arenach. Przecięcie sznura daje jedną osłonę do trzech. Po pokonaniu Oka w Mieście Pradawnych możesz zakończyć wyprawę lub wrócić do obozu i walczyć dalej.

Przy pierwszym wyborze daru od poziomu 2 karta określa także specjalizację klasy na resztę wyprawy. Echo uruchamia talent co 12 zabójstw, Czuwanie wydłuża jego działanie o 2 sekundy, a Gorliwość skraca przerwę między aktywacjami do sekundy. Pierwszy wybór amuletu oferuje składnik ewolucji aktywnej broni.

Polskie kwestie narratora wygenerowano w AI Voice Generator. Głośność głosu można regulować osobno. Po zbudowaniu gry polecenie `python3 scripts/portable.py` tworzy paczkę do gry lokalnej w katalogu `portable`.

### Trzynaste uderzenie

Po dwunastym zabójstwie Iwo wraca po twoich śladach z ostatnich pięciu sekund. Jego widmo przez cztery sekundy przechwytuje wrogie pociski i uderza w każdego napotkanego wroga najwyżej raz. Zawiąż węzeł, by zwiększyć obrażenia i zyskać dwa obole od trafionego celu. Jeśli przetniesz sznur, Iwo zostawi światło. Wróć po nie w ciągu sześciu sekund, by odzyskać 12 punktów poczytalności i zyskać osłonę.

## Broń i walka

Zaczynasz z bronią swojej klasy. Co 40 zabójstw albo po 90 sekundach walki wypada losowa broń. Oba liczniki zerują się przy zrzucie. Zabicie bossa zwiększa szansę na rzadką broń przy kolejnym zrzucie. Pakt Cienia zapewnia osobną zdobycz przy wejściu do obszaru walki.

- Podnieś broń klawiszem **T** lub dotknij nazwy zdobyczy. Gdy oba miejsca są zajęte, wymienisz aktywną broń.
- Zmieniaj broń rolką, klawiszami **1–2** lub przyciskiem broni na ekranie. W treningu klawisze **1–8** pozwalają wybrać dowolną broń.
- LPM i PPM uruchamiają ataki broni. Co 12 zabójstw Dzwon odbija pociski, aktywna broń wyzwala atak specjalny, a po 0,65 s nadchodzi fala. Przez 4 s możesz automatycznie dobić jednego rannego wroga przed sobą. Przy Ostatnim Tchnieniu dobicie jest dostępne od razu. **F3** pokazuje statystyki renderera.
- **P** lub **Esc** wstrzymuje grę i zapisuje próbę. Wcześniejsze zapisy v2 zachowują aktywną broń i postęp. Dane, których v2 nie przechowywała, pojawią się w kolejnych zapisach.

## Zbrojownia i odpoczynek

Wybierz broń przy obrotowym modelu i porównaj dwa warianty. Statystyki uwzględniają wybraną modyfikację przed premiami klasy, paktów i darów. Karta pokazuje również koszt drugiego ataku i relikt wymagany do ewolucji.

W obozie zostaw 3 punkty na głęboki sen lub 2 na wartę przy dzwonie. Noc przy żarze jest darmowa. Po pierwszym rytuale Esc rozstrzyga noc przy żarze. Po każdym odpoczynku obie bronie są naładowane, a drugi atak jest gotowy. Wynik nocy pokazuje zmianę zasobów po uwzględnieniu limitów.

## Kontry

Traf w nadlatujący pocisk własnym strzałem bez naprowadzania. Po przechwyceniu twój pocisk namierza wroga i zyskuje połowę obrażeń wrogiego strzału. W opcjach możesz wyłączyć wskaźniki zdrowia zwykłych wrogów. Przerywniki bossów i oba epilogi pominiesz spacją, Esc lub przyciskiem Pomiń.

Stonoga Ossuarium zatrzymuje się przed szarżą. Trafienie w jasne oko przerywa atak. Strzały w segmenty również zadają obrażenia. Mięsisty Kolos sygnalizuje cios maczugą i czerwonym okręgiem. Strzel w serce w czasie zamachu albo przeskocz falę. Przy połowie zdrowia lub mniej Kolos wykonuje drugi zamach.

Podczas zamachu Kardynała Zgnilizny strzel w oko, by przerwać szarżę. Awatar traci osłonę i dodatkowe pociski furii po zniszczeniu sześciu oczu na pierścieniu. Wrogie pociski mają pomarańczowy romb. Dzwon niszczy je w promieniu 7 jednostek.

## Talenty klas i relikty

| Klasa | Co uruchamia talent | Efekt | Powiązany relikt |
| --- | --- | --- | --- |
| Łowca | Perfekcyjny unik | +35 p.p. szansy na trafienie krytyczne przez 4 s | Pęd |
| Inkwizytor | Zabicie płonącego celu | Podpalające pociski i o 30% krótsze przeładowanie przez 5 s | Krwawy Szał |
| Chirurg | Trafienie w słaby punkt | Krwawienie i przebicie dodatkowego celu przez 4 s | Grawitacja |
| Służebnica | Zniszczenie pocisku Dzwonem | Łuk między wrogami i +3 poczytalności za zabójstwo przez 5 s | Pieczęć Czasu lub Osłona |
| Pokutnik | Blok tarczą | +30% obrażeń pociskami i podwójny odrzut wrogów przez 5 s | Egida Popiołu |

Talent odnawia się 3 s po wygaśnięciu. Powiązany relikt uruchamia go od razu, nawet podczas odnowienia. Efekty czasowe tego samego reliktu sumują się do dwukrotności zwykłego czasu działania.

## Projekt webowy

Three.js r188 obsługuje WebGPU i WebGL2. F3 pokazuje między innymi rzeczywistą rozdzielczość, skalę poświaty oraz szacunek wielkości zasobów śledzonych przez Three.js. Sterownik i przeglądarka mogą zajmować dodatkową pamięć. Vite 8 dołącza dekoder Draco dla glTF z pakietu Three.js do PWA i wydania lokalnego.

Użyj Bun 1.5.0 i Node.js 24 LTS. Uruchom `bun install --frozen-lockfile`, a następnie `bun run dev`. Kontrole przed publikacją to `bun run lint`, `bun run test` oraz `bun run build`. Testy Playwright uruchamia `bun run e2e` po kompilacji i instalacji Chromium. Zmienna `CHROMIUM` może wskazywać lokalną przeglądarkę.

Model portalu powstaje poleceniem `blender -b -t 2 -P art/gate.py -- gate.glb`. Skompresuj oba wyeksportowane pliki poleceniem `gltf-transform meshopt` i umieść je w `src/assets/models` pod oryginalnymi nazwami.

<details>
<summary>Archiwalne notatki o odrębnym projekcie Unity</summary>

# EMBER ABYSS — FPS arena survival

## Głosy i ostrzeżenia we wszystkich pięciu trybach Unity

- Przetrwanie, Rytuał Strażników, Szept dnia i Pielgrzymka mają krótkie polskie wprowadzenia podczas gry. Kampania ma osobne ujęcia i kwestie na początku trzech aktów. Dziesięć nagrań z AI Voice Generator działa lokalnie, w tym trzy kwestie bossów.
- W ustawieniach „Dźwięk i intro” opcja „Wprowadzenia” steruje odtwarzaniem przy starcie. „Pierwszy raz” zapamiętuje prolog w profilu urządzenia, a wejścia do aktów i trybów na czas sesji. „Głosy i narracja” pozwala zostawić napisy. Podczas mowy cichną wiatr i puls.
- W Przetrwaniu i Szepcie dnia odliczanie dotyczy zaplanowanych wejść w 70., 105. i 135. sekundzie, o ile nie trwa już walka z bossem. Rytuał korzysta z czasu do kolejnego strażnika. W Pielgrzymce licznik pojawia się po spełnieniu celu zabójstw, gdy do końca odliczania pozostaje najwyżej pięć sekund. Kampania pokazuje własne warunki misji.
- Pasek bossa przez moment pokazuje ostatnią utratę PŻ. Redukcja ruchu wyłącza tę animację. Okrąg na ziemi pokazuje punkt docelowy nurkowania ćmy. Unikaj też jej toru lotu.
- Przycisk „Misje” otwiera siatkę dziewięciu misji. Wybór odblokowanej misji wraca do menu z jej celami. Rozgrywkę uruchamia przycisk startu.

## Kampania C36 i walka – zmiany do testów w Unity 6000.6.12f1

- Podłoga i collider kończą się na promieniu 36 m. Rozstaw pierścieni wynosi 0,5 m. W kampanii wrogowie korzystają z tarasów, a oznaczenia ochrony, eksplozji, przypływu i toru wrogiego pocisku biegną po powierzchni.
- Kolejne grupy w kampanii nadchodzą częściej w późniejszych aktach i po szybkim oczyszczeniu areny. Odstęp dla posiłków bossa pozostaje równy 6 s.
- Górny wiersz celu pokazuje czas do utraty gwiazdki i stracone PŻ względem limitu. Kreska oznacza utraconą premię. Niżej pozostają warunki ukończenia misji.
- Lanca, kosa, gwiazda i kula mają osobne efekty dźwiękowe oraz odrzut. Na PC limit świateł lecących pocisków wynosi 0, 1, 2 i 3 na kolejnych ustawieniach jakości. Na wysokich ustawieniach jeden punkt świetlny podąża za najbliższym klejnotem w promieniu 12 m. Na urządzeniach mobilnych i przy redukcji ruchu te światła są wyłączone.
- Wraz z napływem wrogów przyspiesza dryf mgły. W otwartej arenie unosi się warstwa mgły przy ziemi. Zatopione miasto ma mocniejszy połysk kamienia na wysokich ustawieniach.

Weryfikacja obejmuje projekty w katalogu `Tests` oraz istniejące testy w grze `VerifyWideMapSmoke` i `VerifySmokeImpactLight`. W Unity sprawdź też widoczność kręgów na zboczach, cel misji na wąskim ekranie, zmianę jakości podczas salwy oraz czas klatki z dużą liczbą klejnotów.

## 1.53.0 – Sterowanie i punkty za styl

AUTO włącza podstawowy ogień na dotyku po nakierowaniu celownika na aktywnego przeciwnika w zasięgu wzroku. Domyślnie wyłączone. Gra pamięta wybór lokalnie. Celowanie pozostaje niezależne, ręczny atak i ALT mają pierwszeństwo. Pierścienie wskazują stan odnowienia i naładowania. Pierwszy frag podczas kontry po idealnym uniku to +4 PD, każda nowa synergia +6 PD, każda ewolucja +10 PD raz na próbę. Premie trafiają do doświadczenia i salda przy rozliczeniu próby.

## 1.52.0 – Korona Otchłani

W Otchłani widać większe zaćmienie i warstwę popiołu za ruinami. Na Ultra mocniej żarzą się wgłębienia w bazalcie. Strzał i trafienie modulują próg i intensywność Bloom w URP. Smugi przy broni i trafieniu przejmują barwę zaklęcia. Redukcja ruchu wyłącza impulsy, a niski preset pomija efekt.

Punktem odniesienia był EmberRenderer.kt z xelnarek/FPS-unoty-test (1526af1). Zachowano ACES i piramidę URP. Limit intensywności wynosi 0,32 na Androidzie i 0,64 na PC. Nie dodano drugiego rozmycia ani tekstur ekranowych.

## 1.51.0 – Przebudzenie klas i rdzenie Kuźni

- Po śmierci rośnie stały poziom. W Kuźni przejdź przez Sygnety do Rdzeni. Załóż jeden obok sygnetu. Pierwsze odblokowanie zużywa wyłącznie saldo PD, zmiana jest darmowa. Poziom 2 daje darmowy Odłamek Lustra (po przechwyceniu pocisku w ciągu 1,65 s użyj salwy lub głównego ataku formy, aby dorzucić 4 ostrza). Na poziomie 4 za 60 PD Głód Rykoszetu przekierowuje zabójczy pocisk do kolejnego celu w promieniu 8 m z 55% mocy, maksymalnie raz, zamiast pierwszego przebicia lub wybuchu. Na poziomie 6 za 90 PD Kontra Astralna wypuszcza 3 naprowadzane gwiazdy po idealnym uniku, o ile jest cel i miejsce w puli.
- Pierwsza karta prowadzi do ewolucji aktualnie trzymanej broni, gdy brakuje jej składnika. Druga szuka daru klasy lub synergii. Trzecia pozostaje losowa. Zmiana darów pozwala odejść od tego kierunku. Rangi na kartach oznaczają stan po wyborze.
- ULT+ działa do końca próby. Wędrowiec ze Skupieniem gasi pociski Latarnią, Łowca z Wędrowcem uzbraja salwę, Piromanta z Pryzmatem naprowadza kule, Inkwizytor z Solą Głębin rzuca pięć lanc, Żniwiarz z Daniną odnawia unik, Nekromanta z Chórem Ostrzy odzyskuje tarczę, Alchemik z Krwawym Żniwem zyskuje 10 s pędu.
- Jedna dodatkowa zmiana darów za cel trybu na próbę. Przetrwanie wymaga 25 zabójstw, Rytuał pokonania bossa, Szept dnia trzech idealnych uników, Pielgrzymka wejścia do aktu II, Kampania zebrania ośmiu klejnotów.
- Format EMBER1 pozostaje bez zmian. Wcześniejszy profil startuje bez rdzeni. Przed aktualizacją zachowaj kopię eksportu.
## 1.50.0 - Powtarzalny benchmark grafiki

- Opcjonalny argument Windows -arena-benchmark <katalog> uruchamia kontrolowaną scenę renderowania z 22 uzbrojonymi bestiami i ruchomą kamerą, bez zapisu profilu. Trzy presety: High native, Ultra native i Ultra 2x. Cztery sekundy nagrzewania, osiem sekund próby, techniczny limit benchmarku 240 FPS (nie zmienia gry), pomiar zegarem monotonicznym po jawnym renderze kamery i synchronizacji jednopikselowym odczytem GPU (render-only, nie normalny FPS gry), średni FPS, średni/p95/p99 czas klatki i opcjonalne pomiary GPU, JSON wraz z rzeczywistą rozdzielczością i urządzeniem. Wynik nie jest pomiarem całej gry.

## 1.49.0 - Głębia minerałów i oszczędniejsze światło

- Materiał Ossified Stone: oryginalne mapy 2K albedo, normal i pakowane metal/AO/smoothness na gruzie katedry oraz zatopionych bramach. Android używa ograniczonego formatu ASTC. Makrozróżnicowanie bazaltu w światowej przestrzeni działa tylko w PC Ultra POM.
- Sygnały trafień i materializacja zachowują fakturę ciał; zwykłe renderery bez aktywnego efektu nie mają MaterialPropertyBlock. Mniejsza emisja rękawicy nie zmienia mechaniki strzałów.
- Governor reaguje na rzeczywisty docelowy FPS (30–120 Hz), Android 29+ ogranicza FPS wyłącznie przy poważnym przegrzaniu, po odzyskaniu temperatury przywraca ustawienie. Brak obietnicy FPS bez pomiarów sprzętowych.

## 1.48.0 - Pogoda Otchłani i sceny aktów

- Popielata zamieć i krwawy deszcz w otwartej Otchłani: zapowiedź, czasowe ograniczenie widoczności i ruchu, ograniczona pula GPU oraz tryb ograniczonego ruchu.
- Opcjonalna mapa taktyczna pokazuje wyłącznie dostrzeżone zagrożenia i chroni wolne obszary HUD.
- Trzy krótkie przerywniki 3D otwierają akty kampanii. POMIŃ / Esc, bez zegara rozgrywki, bez powtarzania przy każdym restarcie i bez nowych zależności narzędziowych.

## 1.47.0 - Rzeźbiony arsenał i bestie Otchłani

- Pięć własnych form pierwszoosobowych i pięć charakterystycznych pocisków z siatkami High/Low. PBR, wspólny atlas, zachowane działanie, kolizje i animacje. Lżejsze siatki pocisków na telefonach.
- Zszywacz Głębin i Rozszczepieniec: dwa odrębne, oryginalne modele i zachowania. Medyk ma sygnalizowane, ograniczone leczenie zwykłych wrogów; rozszczepienie respektuje istniejący limit hordy, a śmiertelne trafienie słabego punktu powstrzymuje podział.
- 22 wpisy bestiariusza; zachowane poprzednie ID i migracja zapisów. C# oraz geometria sprawdzana, native weryfikacja obejmuje prawdziwe zachowanie nowych typów, 5 form i 10 modeli pocisków.
- Wszystkie zasoby gry są natywne; do uruchomienia nie są potrzebne narzędzia zewnętrzne.

## 1.46.0 - Kampania i zegar gry

- Trzy akty i dziewięć misji z realnymi celami, bossami, osobnymi odblokowaniami, gwiazdkami i zapisem nagród bez duplikacji. Kampania korzysta ze sprawdzonej areny r=24; wszystkie dotychczasowe tryby zachowują zasady i ranking.
- Symulacja kampanii 60 Hz z buforowanym wejściem, maks. 6 podkroków na klatkę i czyszczeniem stanu na pauzie. Stare tryby zachowują pętlę per-frame.
- Niezależny profil C42 z oryginalnym Blenderem, 20 siatkami, dwoma LOD, 32 colliderami i osobną podłogą; w grze sprawdzany w izolowanym podglądzie fizycznym. Nie jest aktywną areną kampanii do czasu profilowej nawigacji, pocisków i ochrony krawędzi.
- Poprawka 1.45.1 podglądu bestiariusza zostaje zachowana.

## 1.45.1 - Widoczny bestiariusz 3D

- Oddzielne studyjne renderowanie autentycznych siatek w podglądzie, bez zależności od ciemności i SSAO areny. Natywny test sprawdza realne piksele podglądu.

## 1.45.0 - Kodeks 3D i pipeline tekstur

- Rzeczywiste modele bestiariusza renderowane w izolowanym podglądzie 3D, bez AI, kolizji ani wpływu na profil. Mistrzostwo widoczne na podstawie istniejących pokonań bez zmiany obrażeń i rankingu.
- Jawne formaty GPU BC7/BC5 na Windows, ASTC 6x6 na Androidzie dla wybranych materiałów 3D; mapy POM pozostają razem w pamięci, dalekie modele świata wykorzystują mip streaming. Kompilacja LZ4HC, zachowana wyjściowa rozdzielczość i format liniowy map danych.
- Pięć kart broni i siedem klas z parametrami rzeczywistych reguł; mechanicznie bez zmian.

## 1.44.0 - Oko w mroku i filmowy kontrast

- PC Ultra z wymaganą obsługą GPU: WetBasalt POM 8–20 kroków próbkowania z interpolacją, ograniczona głębia, lokalne samocieniowanie i żar szczelin podczas Dzwonu. Zachowana fizyczna siatka podłoża, standardowy Lit dla telefonu i niższej jakości.
- Istniejące niebo z ruchomą źrenicą, koroną Fresnela i barwą zależną od zagrożenia. Redukcja ruchu zatrzymuje spojrzenie. Fala Dzwonu biegnie poziomo po ziemi i zanika; nie jest to refrakcja bufora obrazu.
- Jeden ACES w URP, łagodniejszy bloom i ograniczenie przepaleń, niska mgła przy posadzce z tańszą wersją mobilną. Widoczne sylwetki bez rozświetlania całego świata. Brak nowych colliderów i mechanik walki.

## 1.43.0 - Rytuał strzału, omamy i ciężar walki

- Pięć istniejących form broni ma animowane wieko komory, żar run, sprężyste cofnięcie dłoni, ruch palców i drżenie przy niskiej poczytalności. Ruch wizualny nie odchyla faktycznego celowania.
- Omamy reagują na skupienie wzroku i przecięcie trajektorią istniejącego pocisku. Dwa skuteczne rozpędzenia na impuls, niewielka odzyskana poczytalność, brak PD, trafień ani zabójstw za fałszywych wrogów.
- Krótki wyłącznie wizualny hit-stop 25–45 ms; ciemniejsze materiały śmierci, odłamki kości, rdzy i mroku z odbiciem, tarciem i spoczynkiem. Pula ograniczona dla telefonu i trybu ograniczonego ruchu.
- Istniejące kolizje ciągłe, strefy bezpieczeństwa i warunki celowania bez zmian.

## 1.42.0 - Biblioteka Szaleństwa i wizualna rozbudowa Ultra

- Czwarta scenografia Biblioteka Szaleństwa: osiem oryginalnych modułów z Blendera, gotyckie łuki, księgi, pęknięte półki i mosiężne detale w jednym statycznym batchu. Własny atlas 1024 albedo, 512 normal; ta sama bezpieczna fizyczna arena. Fioletowa mgła, osobne niebo i ruchomy znak Archiwum: po 3-sekundowym ostrzeżeniu wytrzymaj 1,25 s w znaku, aby uzyskać +12 poczytalności i +10 PD (raz na zdarzenie).
- Maw i Rycerz Otchłani mają nowe, oryginalne rzeźbione karapaksy, albedo i normal. Jednoczęściowa rzeźbiona osłona Rycerza zastępuje pięć rendererów. Kolizje i archetypy pozostają.
- Na PC Ultra główne światło stosuje wyższą jakość miękkich cieni, a oddalone kolumny, zalane bramy i regały rzeczywiście rzucają cienie. Działa prawdziwe URP SSAO w połowie rozdzielczości i parallax map dopasowana do istniejącej normal/albedo WetBasalt, amplituda .026. Nie jest to POM ani ray tracing. Katedra i pozostałe scenografie mają pełny PBR podłoża, na Androidzie bez kosztownego SSAO/parallax.

## 1.41.0 - Pielgrzymka: trzy akty i fizyczne portale

- Czwarty tryb, niezależny ranking; trzy odrębne akty Katedra, Zatopione Miasto i Otchłań, każdy z własnym czasem, liczbą pokonań i bossem. Dwa portale pojawiają się w świecie po pokonaniu bossa; zagrożenia zostają usunięte, zegar nie nalicza wyniku podczas wyboru.
- Turkusowa brama daje do 20 PŻ i 10 PD; złota daje 40 PD za +15% otrzymywanych obrażeń w następnym akcie. Wejście do bramy wymaga fizycznego ruchu. Ostatnie wyjście daje 60 PD, kończy próbę sukcesem bez zwiększenia liczby śmierci. Wybory nie modyfikują zapisanych preferencji grafiki ani starszych trybów.
- Pierwsze trzy z docelowych aktów wykorzystują istniejące trzy odrębne oprawy; czwarty, Biblioteka, nowe zagrożenia i pełna kampania pozostają następną partią.

## 1.40.0 - Dzwon bojowy: Rezonans Otchłani

- Osobny złoty przycisk DZWON (B na PC), własny ładunek z pokonań: 10 za zwykłego przeciwnika, 30 za bossa. Ładuje się do 100%; nie zużywa się przy pustej fali ani na pauzie. Nie zmienia ULT ani fabularnego Dzwonu pod katedrą.
- Fala w promieniu 7 m neutralizuje wrogie pociski; zwykłe cele zatrzymuje na 0,6 s i spowalnia na 1,8 s. Elity i bossowie otrzymują 4-sekundowy znak: następne skuteczne trafienie zadaje +25% obrażeń bez obchodzenia osłon. Koszt: 8 punktów poczytalności.
- Jeden współdzielony złoty pierścień, oryginalny metaliczny dźwięk, czytelna liczba trafionych celów. Przytłumiona emisja błysku po trafieniu zachowuje szczegóły modelu. Obsługa czterech mobilnych układów, bez nowego światła ani collidera Dzwonu.

## 1.39.0 - Witalność: odzyskiwanie PŻ w walce

- Po otrzymaniu obrażeń ostatnia rana (do 20 PŻ) pozostaje do odzyskania przez 2,5 s aktywnej rozgrywki. Trafienie realnego przeciwnika przywraca część rany, maksymalnie 4 PŻ co 0,16 s; słabe trafienia sumują ułamki. Nie leczy pustych ani zablokowanych trafień.
- Czerwony pasek pokazuje rzeczywiste PŻ, jasny fragment i liczba +PŻ pokazują odzyskiwalną część. Leczenie z innych źródeł zmniejsza pulę; następna rana nie odnawia starszej, przerwa w grze jej nie zużywa, śmierć i restart ją kasują.

## 1.38.0 - Nowe synergie i semantyka HUD

- Mroźna Kotwica (Sól Głębin + Kotwica): spowolnienie zwykłego przeciwnika trwa 1,65 s zamiast 0,85 s.
- Krwawa Kontra (Krwawe Żniwo + Odwet): idealny unik przywraca do 6 PŻ, raz na unik, z rzeczywistym komunikatem odzyskanego życia.
- Odrębne kolory zasobów: czerwone PŻ, fioletowa poczytalność, niebieska moc/ALT i turkusowy unik.
- Audyt przekazanej specyfikacji i plan kolejnych partii: docs/DESIGN_SPEC_AUDIT_138.md.
## 1.37.0 - Zatopione Miasto

- Trzecia oprawa areny: oryginalne zalane ruiny, osiem popękanych bram w jednym meshu i przytłumiona morska poświata. Wykorzystano istniejące kolumny z Blendera, bez dodatkowych kolizji ani świateł. Ustawienia → Obraz / Efekty → Scenografia areny. Pierwotne Katedra i Otchłań pozostają dostępne.
- Dziesiąte zdarzenie: Czarny Przypływ. Wrogowie poruszają się o 12% szybciej; maksymalnie trzy ryzykowne klejnoty przywracają po 6 PŻ. Ostrzeżenie, pauza, reset i limit działają zgodnie z poprzednimi regułami.
## 1.36.0 - Mobilna walka i poprawka intro

- Prolog nie uruchamia się ponownie w trybie ZAWSZE; start gry jest bezpośredni. Film startowy ma niezależny limit czasu i awaryjne pominięcie.
- Android: domyślnie wysoka jakość, natywna rozdzielczość, HDR w razie wsparcia i maksymalne odświeżanie ekranu. Ustawienia nadal można zmienić.
- Większe, kontrastowe przyciski i czytelniejsze etykiety, prawdziwe obrażenia nad przeciwnikami (pula 12, łączenie szybkich trafień), wyrazistsza magia bez nowych świateł.
- SMAA w wysokiej jakości do 2,4 mln pikseli, FXAA przy większej rozdzielczości; mniej ziarna i winiety na telefonie.
## 1.35.0 — Znaki siedmiu klas

- Wędrowiec zyskuje defensywną Latarnię Spokoju, przywracającą do 36 punktów poczytalności; nie zużywa mocy przy pełnej poczytalności.
- Każda z siedmiu klas otrzymuje czytelny komunikat realnego działania zdolności oraz krótką, odrębną pieczęć na arenie. Pieczęcie są współdzielone, nie mają kolizji ani dodatkowych świateł; ustawienie ograniczenia ruchu wyłącza ich animację.
- Dotychczasowe mechaniki sześciu Ultimate oraz zapis mistrzostwa i postępów zostają zachowane.

## 1.34.0 — Zwiadowca Mi-Go (w przygotowaniu)

- Nowy przeciwnik inspirowany mitologią Cthulhu: Mi-Go zwiastuje szarżę, wystrzeliwuje przechwytywalny pocisk i ma widoczny słaby punkt. Może pojawiać się jako elita.
- Otwartą Otchłań otaczają sylwetki ruin oparte na istniejącym modelu z Blendera, z jedną dodatkową partią renderowania, bez kolizji i dodatkowego światła.
- Import profili z 18 i 19 rodzajami przeciwników zachowuje dotychczasowe wpisy. Wymaga kompilacji Unity i testu rozgrywki przed wydaniem.

## 1.33.0 — Mistrzostwo i próby

- Trzy trwałe rangi mistrzostwa każdej odblokowanej klasy, kupowane za PD po próbie. Dar klasowy wzmacnia broń startową w bieżącej próbie.
- Trzy losowane cele poboczne, płatne jednorazowo do rozwoju; alternatywne ataki czterech form broni i trzy nowe synergie darów.
- Bardziej równomierne występowanie zwykłych wrogów w późnej fazie, nowy event Łowy Żaru, uniki Widma oraz sześć lokalnych szeptów lektora z napisami i kodeksem.
- Starsze zapisy i archiwa EMBER1 zachowują dotychczasowe dane; nowe rangi domyślnie wynoszą zero. Informacje o podpisie APK i wynikach testów znajdują się w wydaniu.

## 1.32.0 — Zaćmienie i światło walki

- URP wykorzystuje wieloskalowy bloom, tonemapping ACES dla HDR, lekkie ziarno i FXAA na telefonach. Niski profil pomija postprocessing, a ustawienie ograniczenia ruchu wyłącza ziarno.
- Otwarta Otchłań zyskuje zaćmienie z koroną na niebie. Mgła przy horyzoncie nadal ukrywa odległe zagrożenia.
- Mocniejsze trafienia i wybuchy mogą na moment oświetlić pobliską scenę przy użyciu jednego współdzielonego światła bez cieni. Efekt działa w wysokiej jakości, z mniejszą intensywnością na telefonach i jest wyłączany przy ograniczeniu ruchu.
- Materiał bazaltu reaguje subtelnym połyskiem na oświetlenie w wysokich profilach, zachowując istniejące mapy PBR i matowy wygląd w niższych profilach.
- Bloom URP wykorzystuje piramidę filtrów Gaussa. Parallax occlusion i osobny algorytm Dual-Kawase nie są częścią tego etapu.

## 1.27.0 — Głębia Otchłani / nowy interfejs

- Rzeczywista przebudowa menu startowego, nawigacji pauzy, pięciu kategorii ustawień oraz kompaktowego HUD i okrągłych przycisków dotyku. Wszystkie dotychczasowe akcje zachowane.
- Kult Bohaterów: siedem bezpośrednio wybieranych klas, autorskie herby, broń startowa, umiejętności pasywne i Ultimate oraz rzeczywiste statystyki, koszt i warunki odblokowania. Bez zmian balansu.
- Otwarta Otchłań: matowy bazalt bez sztucznej emisji, niemal czarne tło, gęsta mgła Exp2, lokalne światło przy zachowaniu czytelnej granicy. Dostępny jaśniejszy preset i Katedra. Zachowane HDR/SDR, skalowanie, kolizje i zapis.
- Sześć oryginalnych modeli w Blenderze (trzy ołtarze i trzy relikwie; 5704 trójkąty razem). Te same interakcje i czasy; bez nowych kolizji i dodatkowych lamp.
- Dodatkowe testy reguł UI, realnych presetów mroku, materiałów, bezpiecznego przejścia i 7 nowych kadrów natywnej weryfikacji. Kompilacja Android i Windows przed udostępnieniem.

## 1.26.0 — Otwarta Otchłań

- Wariant wyglądu areny inspirowany swobodą ruchu Devil Daggers: płaska platforma, jednolity ciemny horyzont i delikatne okręgi pomiaru odległości. Nie kopiujemy zasobów ani geometrii tamtej gry.
- W menu Opcje → Obraz → ARENA przełączaj Otchłań i Katedrę z Blendera; domyślną nową oprawą walki jest Otchłań, menu/prolog zachowują katedrę. Otchłań wyłącza dekoracje, obserwatorów i beacony, nie przeszkody fizyczne.
- Obie oprawy korzystają z identycznej platformy 24 jednostek, tej samej bariery bezpieczeństwa, wrogów, fal i dotychczasowych zapisów. Cztery kardynalne widoki są częścią smoke testu.
- `scripts/fast-native-runner.py` przygotowuje platformowo osobne buildy oraz uruchamia test Windows po jego kompilacji, równolegle z Androidem; cache Library jest izolowany per platforma i wersja Unity. Nie zmniejsza liczby testów. Wymaga sprawdzenia na kolejnym rzeczywistym runie.


## 1.25.0 — Katedra z Blendera, pancerze i nowe menu

- Trzy oryginalne rzeźbione pancerze Squid/Spider/Oracle, osobne tekstury 512 px i normal mapy 256 px, trzy odrębne geometryczne znaki mutacji, bez zmian hitboxów i ID.
- Dwanaście autorskich bazaltowo-brązowych kolumn w jednej siatce statycznej, atlas 512 px i normal mapa 256 px, bez dodatkowych colliderów ani lamp.
- Nowa obsydianowo-miedziana kompozycja menu z responsywnym dokowaniem, czytelniejszymi przyciskami i kontrolą safe area.
- Natywna weryfikacja obejmuje rzeczywiste kadry kompletnych przeciwników i architektury oraz 153 kontrole zasad układu.


## 1.24.0 — HDR renderowania i ustawienia jakości

- W średniej i wysokiej jakości bufor FP16 zachowuje jasne światła i jest kompresowany łagodną krzywą tonalną na ekran SDR; niski preset i nieobsługiwane GPU pozostają SDR. To wewnętrzny HDR renderowania, nie sprzętowy HDR ekranu, którego Built-in Render Pipeline nie obsługuje.
- Opcje → Obraz: przełącz HDR, wybierz AUTO lub natywną rozdzielczość (do 4K na PC, limit pamięci renderowania na Androidzie), 30/60/90/120 FPS lub MAX. MAX na Androidzie respektuje częstotliwość ekranu, na PC znosi limit programowy. Nie zmieniono ograniczeń ruchu, areny, botów ani profilu.
- Wspólny shader prezentacji łączy tonalny HDR z subtelną gradacją koloru. Selektywny czteropróbkowy glow tylko w wysokiej jakości na PC; Android i niższe presety używają wariantu bez dodatkowych próbek. HUD pozostaje niezależny.
- AUTO zachowuje adaptacyjny governor; tryb natywny jest świadomym wyborem jakości i może obciążyć urządzenie. FPS/bateria wymagają rzeczywistego telefonu.


## 1.23.0 — [Jak grać](docs/JAK-GRAC.md)

Poradnik dostępny w menu i pauzie opisuje wszystkie trzy tryby, trudności, sterowanie, ewolucje, rytuał i rozwój postaci.

Oryginalny projekt Unity 6, osobny od LOBO. Mroczna stylizowana arena, magiczne pociski, przeciwnicy fantasy, kryształowy system progresji i wynik czasowy. Bez logowania, sieci, mikropłatności lub zewnętrznych usług podczas gry.

## 1.23.0 — Głębia katedry, scenografia i kolizje

- 12 tkanych, postrzępionych chorągwi, 8 zawieszonych relikwiarzy na łańcuchach, niskie odłamki kamienia i rozgałęzione pęknięcia posadzki.
- Detale są łączone w siedem statycznych siatek materiałowych. Nie dodają kolizji, świateł punktowych ani aktualizacji co klatkę; pozostają poza głównym polem walki lub nisko przy obrzeżu posadzki.
- Ciepła paleta oksydowanej miedzi i ciemnego wina kontrastuje z chłodnym światłem krawędziowym. Scenografia nie zmienia hitboxów ani reguł wrogów.
- Uzupełnione miękkie cienie kontaktowe, rozdzielczość na Androidzie i wygładzone siatki z 1.21.0. Natywna kompilacja wydania zintegrowanego jest odrębnym etapem weryfikacji.
- Ciągłe kolizje kapsuły bohatera z uzbrojonymi przeciwnikami, separacja obrysów wrogów, przechwytywanie przeciwnych magicznych pocisków. Własne salwy i zamierzone przebijanie zachowują reguły gry. Schemat zapisu pozostaje ten sam.


## 1.20.0 – Echo postaci

**Przed zmianą telefonu lub reinstalacją** otwórz Ustawienia → Profil w menu głównym lub po śmierci. Wybierz **Kopiuj kod**, wklej go do swoich notatek i sprawdź, czy zaczyna się od `EMBER1.`. Sam schowek może zostać wyczyszczony przez system.

Na drugim urządzeniu skopiuj cały kod. Ustawienia → Profil → **Wklej kod** pokażą obecny i przywracany poziom oraz PD. **Anuluj** zostawia bieżący stan, a **Zastąp profil** wczytuje kopię. **Poprzedni profil** przywraca stan sprzed ostatniego importu po kolejnym potwierdzeniu. Ta lokalna kopia znika przy odinstalowaniu aplikacji.

Kod obejmuje rozwój, bohaterów, zakupy, rekordy, osiągnięcia i Kronikę. Sterowanie i grafika zostają na urządzeniu. Grę w toku trzeba wcześniej zakończyć. Gra odczytuje schowek dopiero po naciśnięciu przycisku wklejania. Kod nie jest szyfrowany. Suma kontrolna służy wykrywaniu uszkodzeń przy kopiowaniu.

Wersje 1.19.x i starsze nie oferują eksportu. Nowy APK podpisany innym kluczem nie zaktualizuje tamtej instalacji w miejscu. Nie usuwaj jej, jeżeli zależy Ci na dotychczasowym zapisie.

## 1.19.0 – Dzwon pod katedrą

Po 12 sekundach na arenie pojawia się fioletowe oko. Wbiegnij w nie w ciągu 14 sekund, a potem w ciągu 10 sekund wybierz jedną pieczęć. Możesz też ominąć wydarzenie bez kary. Kolejne wezwania dzieli 52 sekundy czasu gry.

- Błękitna tarcza przywraca do 25 PŻ, koi obłęd i daje osłonę. Czerwone ostrza przez 8 sekund tropią widocznych wrogów i wystrzeliwują do sześciu par pocisków.
- Obie drogi dają 20 PD i oczyszczają okolicę z wrogich pocisków. W Kuźni otwórz Kodeks i Kronikę. Ostatni zapis odkryjesz, gdy poznasz obie drogi, także w osobnych próbach, lub przyjmiesz trzy pieczęcie w jednej próbie.
- Osiem polskich kwestii działa offline. Przełącznik „Głosy Katedry” pozostawia same napisy. Dotychczasowy profil zachowuje postęp.
- Nowe detale sylwetek wrogów, spiralne pociski, rozbłyski zależne od broni i faktury wnętrza katedry zachowują dotychczasowe pola trafień.

## 1.13.0 – Elity Otchłani

Od 45. sekundy wybrane czaszki, pająki i ćmy mogą mieć losową, oznaczoną mutację. Tylko jedna elita naraz przed 120. sekundą, następnie maksymalnie dwie; nie zwiększają limitu fali, nie zmieniają bossów ani przywołań. Osobny deterministyczny seed, gwarantowana mutacja najpóźniej w szóstej kwalifikującej się próbie, bez bezpośredniej powtórki. Każda pokonana elita daje dwa dodatkowe klejnoty.

- **Pancerna:** złoty pierścień i kryształ, +65% HP, −8% tempa ruchu.
- **Szalona:** cyjanowy pierścień i ostrze, +20% HP, +18% tempa ruchu.
- **Krwawa:** czerwony pierścień i gwiazda, +35% HP, +25% obrażeń dotykowych.

## 1.12.0 – Moc klas

Wypełnij 100%: +6 za pokonanego przeciwnika, +30 za bossa, +2 za fizyczny klejnot. U / ULT na ekranie dotykowym aktywuje moc wybranej klasy. Licznik jest zerowany przy każdej aktywacji i nowej próbie; Wędrowiec pozostaje w klasycznym balansie. Ataki i moc korzystają z istniejących pul.

- Łowca Cieni: Krok Cienia — odnowienie uniku, Haste i jednorazowa osłona.
- Piromanta: Korona Żaru — osiem promienistych kul ognia.
- Inkwizytor: Pieczęć Sądu — tarcza i trzy lance.
- Żniwiarz: Krwawe Żniwa — +35 PŻ i wachlarz dziewięciu sierpów.
- Nekromanta: Chór Dusz — fala przeciw wrogim pociskom, obszarowe uderzenie i grawitacja.
- Alchemik: Transmutacja — sześć fizycznych klejnotów w granicach areny i grawitacja.

## 1.11.0 – Ewolucje Otchłani

W każdej próbie zbieraj pary darów. Ewolucje nie zmieniają poziomów dostępności form, nie wymagają wydawania waluty i resetują się przy rozpoczęciu nowej próby. Arsenal pokazuje receptury, a kafelek daru oznacza domknięcie kombinacji.

| Forma | Dary | Ewolucja |
|---|---|---|
| Sztylety | Skupienie II + Szybkostrzał | Sztylety Żaru: +20% zwykłego ataku, bez premii do ładunków samonaprowadzania |
| Lanca | Skupienie + Sól Głębin | Bliźniacza Lanca: dwa przebijające się promienie po 77% mocy bazowej |
| Sierp | Wędrowiec + Danina | Sierp Krwawej Fali: 9 ostrzy w szerszym wachlarzu zamiast 7 |
| Gwiazda | Pogłos + Szybkostrzał | Gwiazda Sześciu Ogni: 6 promieni zamiast 4 |
| Oko Burzy | Odwet + Rezonans II | Oko Otchłani: promień eksplozji 3,2 m zamiast 2,4 m |

Po wybraniu dwóch zwykłych darów można dobrowolnie poświęcić kolejny wybór na jeden pakt. Przycisk PAKTY / P otwiera trzy jawne propozycje, powrót nie pobiera daru. Pakt trwa do restartu, nie zapisuje się i nie można go zmienić w tej samej próbie.

- **Krew:** +30% mocy magii, otrzymywane obrażenia +25% (po trudności, tylko po przełamaniu osłon).
- **Szept:** +30% tempa ataku, −35% całkowitego zasięgu przyciągania klejnotów.
- **Cień:** +25% szybkości ruchu, −20% mocy magii.

## 1.10.2 — Mgła wojny

Otwórz Opcje → Obraz → Mgła. W Otchłani zasłona zaczyna się 17 m od gracza, w Głębi 13 m. W miarę narastania zaćmienia zasięg spada do 15 albo 11 m. Atak rozświetla do 5 m więcej, lecz wstrzymuje przyciąganie klejnotów. Asysta nie wybiera celu za zasłoną. Tryb WYŁ. przywraca klasyczne oświetlenie. Opcja ograniczonych wstrząsów zatrzymuje ruch chmur i łagodzi zmianę promienia.

## 1.10.1 — Czarny przypływ

Na telefonie przeciągaj palcem po przycisku ognia lub pocisków naprowadzanych. Szybki obrót chwilowo wyłącza korektę. W ustawieniach wybierz lekką, normalną albo mocną asystę lub ją wyłącz.

Lanca przebija jeden cel i zachowuje 65% mocy na kolejny. Sierp spowalnia trafionych. Gwiazda zostawia piętno na 2,2 s. Zmień broń i traf ponownie, żeby dodać 45% obrażeń. Oko burzy oszałamia zwykły cel na 0,32 s. Falochron rozprasza pociski po uniku w granicę areny. Sól Głębin spowalnia zwykłych wrogów po trafieniu w słaby punkt.

Topielec, Dzwonnik i Lewiatan znaczą podłogę kręgami. Wyjdź poza turkusowy obrys, skocz nad falą albo przerwij rytuał strzałem w perłę. Lewiatan pojawia się po 135 s, gdy arena jest wolna od innych bossów, oraz jako co czwarty boss w trybie szturmu.

## 1.10.0 — Kuźnia i sygnety

Próba zaczyna się od wyboru klasy, trybu i trudności. Przytrzymaj atak, by strzelać strumieniem. Krótki nacisk daje salwę, która może też wybić cię w powietrze po strzale w ziemię. Puść spust, by przyciągnąć klejnoty. Jeśli przy podniesieniu aktywny wróg jest w promieniu 5 m od gracza, dostajesz dodatkowe 3 PD.

Każdy rozliczony punkt próby zasila zarówno doświadczenie postaci, jak i saldo sklepu. Wydatki nie obniżają poziomu. Odznaki dają dodatkowe PD do wydania. Przy pierwszym odczycie starszej Kuźni każda niewydana pieczęć zamienia się w 3 PD. Ceny i nagrody przeliczono w tej samej proporcji. Kupione rangi i klasy pozostają.

| Sygnet | Cena | Działanie |
| --- | ---: | --- |
| Prorok | 60 PD | Dwie zmiany oferty darów zamiast jednej na próbę |
| Iskrownik | 105 PD | Cztery dodatkowe ostrza w salwie lub czarze do 1,65 s po podniesieniu klejnotu |
| Krwawnik | 150 PD | Ryzykowne podniesienie klejnotu leczy 4 PŻ |

W sklepie wybierz **Sygnety**. Zakup od razu zakłada sygnet. Działa tylko jeden, wymiana już kupionych jest darmowa. Zestaw darów zmieniasz klawiszem Tab albo przyciskiem na ekranie. Oferta obejmuje też Daninę (leczenie co trzecie zabójstwo w serii), Pogłos (sześć dodatkowych ostrzy co trzecią salwę lub czar) oraz Odwet (idealny unik rozprasza kule w promieniu 10 m).

Opcje z menu i pauzy mają oddzielne zakładki obrazu, sterowania i dźwięku z prologiem. Można ograniczyć liczbę klatek, wybrać częstotliwość odtwarzania prologu i włączyć ograniczenie ruchu kamery. Dalsze sekcje dokumentują poprzednie wersje gry.

## 1.7.0 — Kodeks Otchłani

Bestiariusz 18 typów demonów z prawdziwymi licznikami pokonanych jednostek i krótkimi wskazówkami taktycznymi. Dwanaście osiągnięć przystosowanych do własnej mechaniki Unity, każdorazowo jednorazowa nagroda pieczęci i opcjonalny tytuł. Dostęp: Kuźnia → Kodeks. Wpisy utrwalane po zakończeniu próby razem z dotychczasowym profilem; starsze zapisy zachowują wszystkie PD, pieczęcie, czasy i talenty. Nie zgadujemy typów wcześniej pokonanych demonów.
## 1.6.1 — Burza i pamięć próby

Sześć losowanych wydarzeń bez sąsiadujących powtórek: istniejący rezonans, szczelina, echo oraz burza ośmiu klejnotów (co 1,5 s), szał roju (+15% tempa przeciwników i dodatkowe klejnoty poza bossami), przeładowanie (do 4 ładunków po odblokowaniu, pozostałe w postaci klejnotów; odnowienie uniku). Trzy sekundy ostrzeżenia, 12 s działania, bez kumulowania i bez obchodzenia progu mocy. Pauza zawiera wykaz aktywnych darów, reliktów i statystyk próby. Opcja FPS pokazuje aktualną liczbę klatek oraz faktyczną rozdzielczość renderowania, niezależnie od ustawienia jakości.
## 1.6.0 — Strażnicy popiołu

Dwa nowo zaprojektowane typy demonów inspirowane mechanikami wersji 2: pękacz (czytelny promień zapowiadanego wybuchu, ucieczka lub zniszczenie przed samozniszczeniem) oraz rycerz Otchłani (kierunkowa garda, odsłaniany rdzeń na plecach i sygnalizowana szarża). Kapłan dzwonu daje pobliskim demonom widoczną aurę ochrony: osłabia trafienia w korpus, lecz nie w słaby punkt; aura nie chroni bossów i nie kumuluje się. 15 typów, niezmienione limity spawnu i system nagród.
## 1.5.1 — Prawdziwa otchłań

Podczas gry domyślnie znika jasne niebo; dalekie arkady toną w czarnej mgle, a światło magicznej rękawicy wydobywa pobliską posadzkę i sylwetki. Trzy tryby ciemności (Klasyczna, Otchłań, Głębia) w opcjach, niezależne od jakości grafiki. Zagęszczanie mgły przy wzroście presji jest ograniczone, a ostrzeżenia kierunkowe w ciemności działają z 12 zamiast 8 metrów. Uniki, asysta, bariera, balans życia, etapy i Kuźnia nie zmieniają się. Menu oraz animowany prolog zachowują własne oświetlenie. Efekt świetlny ataku nadal respektuje ograniczenie ruchu.
Z repozytorium referencyjnego FPS-unity-wersja-2- (eb45507) przeniesiono wzór punktacji, rangi D–S+, medale i pięć najlepszych prób. Sala Pamięci dostępna z Kuźni; dane profilu starszych wersji pozostają zgodne. Punktacja nie wpływa na PD ani pieczęcie.

## 1.5.0 — Strażnik Iskry

- Domyślna asysta celowania na telefonie, kontrolowana przez gracza (ręczny ruch kamery ma pierwszeństwo, atak nie odbywa się automatycznie). Domyślna widoczna bariera areny oraz ratunek przed niezamierzonym upadkiem. Obie funkcje można wyłączyć w opcjach.
- Adaptacyjna rozdzielczość na telefonie (do 900 linii, średnia do 720), ograniczona do ekranu i dynamicznie obniżana przy wolnych klatkach. Wzrost FOV podczas szybkiego biegu i uniku jest wyłączony przy ograniczonym ruchu.
- Kuźnia: pieczęcie z rozliczanych prób (jedna za 3 PD); serce +15 PŻ/ranga, zapas +2 klejnoty/ranga, runa osłony pierwszego trafienia. Stare PD dają jednorazową migrację pieczęci, talentów nie tracisz. Zakupy obowiązują od następnej próby.
- Etapy: przetrwaj 30 s, pokonaj Strażnika, pokonaj Wyrocznię, przetrwaj 150 s, bezkresna próba. Zaliczenie etapu daje 20 PD i odnawia do 20 PŻ; rekord etapu zapisuje się po próbie. Są to kamienie milowe, nie zapisy w połowie rundy.
- Dwa dodatkowe typy demonów (łącznie 13): ćma szczeliny i dzwonnik, nowe losowane archetypy późnych fal, istniejące limity. Pięć własnych form rękawicy z osobną geometrią i animacją, bez zasłaniania celu.
- Pierwsze rozpoczęcie pokazuje trzy oryginalne animowane ujęcia 3D z polskim lektorem AI i napisami, można pominąć lub odtworzyć z menu. Kolejne etapy 2–5 mają krótkie nagrane komunikaty, bez zatrzymywania gry.

## 1.4.1 — Pęknięcia otchłani

Po 32 sekundach pojawia się 3-sekundowa zapowiedź losowego wydarzenia. Każde trwa 12 sekund: Krwawy Rezonans (+20% tempa ataku magicznego), Szczelina Grawitacyjna (-28% grawitacji gracza), Echo Kryształów (+4 m zasięgu przyciągania klejnotów). Losowanie obejmuje wszystkie trzy przed powtórką, bez dwóch takich samych pod rząd. Wydarzenia nie kumulują się, zatrzymują podczas pauzy oraz wyboru daru i nie naruszają zasad uniku, osłony ani końca areny. HUD pokazuje nazwę, efekt i pozostały czas.

## 1.4.0 — Posłańcy chaosu

**Zdrowie:** 100 PŻ, zwykłe/mocne trafienia odejmują 34/45/55 PŻ, przez 1,05 s kolejne trafienie nie zabiera życia. Unik i osłona zachowują pierwszeństwo. Leczenie: boss +40, awans mocy +25, dar +10 (tarcza +25), relikt +15 (osłona +30). Upadek w otchłań nadal kończy próbę. Nowy rekord PŻ jest zapisywany osobno; historyczny rekord i rozwój postaci są zachowane. HUD pokazuje zdrowie i łagodną czerwoną winietę (bez impulsu przy ograniczonej animacji).


- Losowanie z własnym ziarnem dla każdej próby. Pierwsze sekundy pozostają czytelne, później zmieniają się skład grup, kierunki i posiłki; momenty pierwszych bossów oraz limity jednoczesnych wrogów pozostają stałe.
- Latarnik: widmowy przeciwnik krążący w dystansie, wykorzystuje czytelnie zapowiedziane zaklęcia. Paszcza: ciężki pancerz, widoczna szarża i słaby punkt odsłaniany po ataku.
- Gwiazda Popiołu (III): krzyż czterech iskier. Oko Burzy (IV): wolniejsza kula z obszarowym rozbłyskiem, bez pomijania pancerza i podwójnego trafienia w bezpośredni cel.
- Trzy relikty pojawiają się w losowanej kolejności, każda trójka zawiera wszystkie rodzaje. Oryginalne sztylety, lanca, sierp, homing i mobilne przełączanie pozostają.
- Pokonani wrogowie rozpadają się w odmiennych kolorach, a boss ma większą falę i niższy dźwięk. Efekty korzystają z istniejących pul, na telefonie mają mniejszą liczbę fragmentów. Ekran śmierci ma krótkie wygaszenie (wyłączone przy ograniczonych wstrząsach).

## 1.3.2 - Potwierdzenie slabego punktu

Trafienie w odsloniety slaby punkt pokazuje zolty X, napis SLABY PUNKT, oddzielny dzwiek i blysk. Nie zmienia obrazen ani odpornosci pancerza. Inspiracja: FPS-unity-wersja-2-, rewizja b877b0c.

## 1.3.0 — Zaćmienie

Broń, klejnoty i dary zmieniają przebieg jednej próby. **Po śmierci** zdobyte PD zostają z postacią. Na ekranie wyniku otwórz **Rozwój postaci** i rozdziel punkty. Po pierwszych 30 PD dostajesz pierwszy punkt. Poziom 26 pozwala wykupić wszystkie 25 rang. Punkty można odzyskać bez utraty PD, po potwierdzeniu.

| Źródło | PD |
| --- | --- |
| Pokonany przeciwnik | 6 oraz do 4 za serię |
| Boss | dodatkowe 44 |
| Klejnot | 2 |
| Pełne 10 sekund przeżycia | 4 |

Każdy z pięciu talentów ma pięć rang. Za rangę otrzymujesz +6% obrażeń, +3% szybkości, +1 m przyciągania lub skrócenie odnowienia uniku o 0,16 s. Piąty talent daje dodatkowy klejnot co 12, 10, 8, 6 lub 4 pokonanych wrogów. Osobny zapis lokalny `emberarena.echo.v1` obejmuje PD, talenty, zgony, zabójstwa, bossów i rekord serii. Dotychczasowy rekord czasu pozostaje w swoim kluczu. Wyjście z aplikacji w trakcie walki pomija rozliczenie. Aby wcześniej odebrać PD, w pauzie wybierz **Zakończ próbę**. To liczy się jako śmierć.

### Jak utrzymać serię

- Pięć zabójstw z przerwami poniżej 2,8 s rozpala Żar. Kolejne pociski zadają o 25% więcej obrażeń do wygaśnięcia serii.
- Unik przesuwa cię o 3,65 m w 0,18 s. Gdy w tym czasie przejdziesz przez atak, odnowienie skraca się do maksymalnie 1,3 s. Przez 1,7 s kontra dodaje 50% obrażeń. Uważaj na krawędź.
- Dwie smugi na ziemi pokazują tor ataku dystansowego. Zejdź z linii, przerwij przygotowanie, zabijając napastnika, albo przetnij już wystrzeloną kulę Sierpem Żniwiarza i zbierz klejnot.
- Zwolnij spust między salwami, aby przyciągnąć klejnoty. Kolor rozbłysku rozróżnia słaby punkt, odbicie od pancerza i zabójstwo.

## Oprawa i menu
Trzy rzeczywiste tryby rozdzielczości obrazu (480×270, 640×360 i 960×540), ostre HUD i sterowanie niezależne od rozdzielczości sceny, ekran arsenału, opcje głośności dostępne również w pauzie. Tekstura kamienia i mapa normalnych z Poly Haven CC0 są zawarte lokalnie; patrz [licencje i źródła](docs/asset-credits.md).

## Oprawa 0.5
Własne współdzielone siatki sześciu rodzin potworów: model czaszki z oczodołami, ryflowany płaszcz Squida, pancerze stawonogów, dwie odrębne bryły bossów i zakrzywione macki. Animowany ekran startowy przedstawia rzeczywisty model Wyroczni Głębin, nie reklamowy obrazek. Ustawienia czułości i ograniczonych wstrząsów są dostępne podczas pauzy.

## Zasłona i relikty
Co 24 s pojawia się relikt. Osłona zatrzymuje jedno trafienie i daje 1,1 s ochrony, Pęd zwiększa prędkość o 25% na 10 s, a Grawitacja wzmacnia przyciąganie na 12 s.

Przy wzroście mocy i na początku parzystych fal wybierasz jeden z dostępnych darów. Wędrowiec przyspiesza ruch, Rezonans wzmacnia magnes, Skupienie zmniejsza rozrzut, Szybkostrzał przyspiesza atak. Kondensator odzyskuje ładunek za zabójstwo pociskiem naprowadzanym od III poziomu mocy. Do awansu z III na IV nadal trzeba zdobyć ostatni klejnot. Tarcza Otchłani przejmuje jedno uderzenie po wyczerpaniu Osłony. Można ją wybrać ponownie po zużyciu.

Strażnik Zasłony (od 70 s) zamyka oko i szarżuje. Wyrocznia Głębin (od 105 s, kiedy nie ma aktywnego bossa) krąży nad areną, chroni oko, przywołuje pająki i strzela. Trafienia w pancerz odbijają się. Kolejne fale przyspieszają z zachowaniem limitów populacji i odstępu między pojawieniami.

## Sterowanie
| PC | Funkcja |
| --- | --- |
| WASD, mysz | ruch i obrót |
| Spacja | skok |
| Krótki LPM / przytrzymanie | salwa / strumień |
| PPM, E lub Shift | magiczny atak naprowadzany od poziomu 3 |
| Q lub 1–5 | zmiana formy broni |
| F lub lewy Ctrl | unik w kierunku ruchu lub do przodu |
| 1–6 na ekranie darów | wybór daru |
| Esc | pauza lub powrót |
| R | w walce otwiera pauzę, w pauzie rozlicza próbę, po śmierci rozpoczyna kolejną |

Na Androidzie: osobne obszary ruchu i kamery, przyciski ATAK, MOC, SKOK, ZMIANA, UNIK oraz pauza. Zbieranie klejnotów odbywa się pomiędzy salwami. Cztery poziomy mocy i zapis najlepszego czasu lokalnie.

## Uruchomienie i kompilacja
Otwórz projekt w **Unity 6000.6.12f1** z modułami Windows Build Support (Mono) oraz Android Build Support (SDK/NDK i OpenJDK).
Otwórz `Assets/Scenes/Arena.unity` i wybierz Play. Scena oraz efekty są montowane przez kod przy uruchomieniu.
Menu **Tools → Ember Arena → Build Windows portable** tworzy `Builds/Windows/EmberAbyss.exe` i katalogi danych. Polecenie `python scripts/package-windows.py` pakuje prawdziwy build do ZIP z sumą SHA-256. Rozpakuj cały katalog i uruchom EXE. Nie potrzebujesz Unity ani połączenia do gry.
Menu **Build Android APK** tworzy `Builds/Android/EmberAbyss.apk` (ARM64, Android 8+); instalacja wymaga zgody Androida na instalację spoza sklepu.
Opcjonalny WebGL nie jest wymagany do gry offline.

Testy logiki niezależnej od Unity: `dotnet run --project Tests/RulesTests.csproj`.
Opcjonalny test natywnego gracza: uruchom EXE z argumentem `-arena-smoke <katalog wyników>`; testuje rozruch, modele, menu, ruch, pociski, klejnot, śmierć, przyznanie PD, zakup talentu, restart, unik i kontrę oraz zapisuje ujęcia do wskazanego katalogu. Nie zmienia rekordu gracza.

Paczka źródłowa nie jest binarnym wydaniem gry. Gotowe wydanie powstaje dopiero po udanej kompilacji Unity i sprawdzeniu artefaktów.

### Źródła techniczne wersji 1.3

W [projekcie Android v2](https://github.com/xelnarek/FPS-unity-wersja-2-/tree/84665d87d43bdcf2aa7f9a823b1574ab162e29da) przejrzano symulację, HUD i przewodnik portowania. W Unity wykorzystano m.in. sprawdzanie odcinka ruchu dla szybkich pocisków oraz sygnały ostrzegawcze. Kod Kotlin i moduły Android z drugiego repozytorium pozostają poza kompilacją Unity. Przy projekcie interfejsu wykorzystano zalecenia [Unity o podziale Canvas](https://unity.com/how-to/unity-ui-optimization-tips), [XAG 102](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102) i [XAG 103](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/103).

### 0.6.0 — best of both versions
Ported selected Android companion design features from FPS-unity-wersja-2- (a514125900cb62f16af35e12a8bc2b77608ea310): adjustable field of view, inverted vertical look, four touch layouts and opacity, a run kill/combo summary, and warning near the arena edge. Native Unity remains the single game engine; AI Studio Kotlin code and signing are not mixed into its build. Existing physics, tier thresholds, bosses, relics and offline mode are preserved.

### 0.7.0 — Combat depth
Original dagger path remains unchanged. Level II adds the concentrated fictional Void Lance, Level III the wide Reaper Scythe; Q / 1–3 / ZMIANA cycles available forms, homing remains separate. Nearby hostile direction hints are sampled every 120 ms and only for close active enemies outside the forward view. Android versionCode increments for upgrades.

### 0.8.0 — Android responsiveness and projectile visibility
Report-driven hotfix: adaptive mobile render aspect and safe-area menus, no gesture drag threshold, screen-height-normalized look and visible move joystick. Unlit pooled projectile cores and bounded streaks make shots visible without extra mobile point lights. Deterministic aspect checks and real Unity EventSystem multi-pointer routing smoke; hardware Android retest remains required.

### 0.9.0 — Atmosphere and boss phase
Selected ideas from AI Studio FPS-unity-wersja-2- (27e63d8c52d5fc42f3488af8aa18d39de2a9c026): original non-musical arena noise and danger pulse with separate volumes; one-time boss fury below 35% with visible cue and measured behavior change; four cosmetic bracer palettes unlocked by offline personal records (0/30/60/120 s). Tier colors, shot visibility, input routing and established progression remain unchanged.

### 1.0.0 — encounter pacing and feel rework
Bounded normal-enemy queue, one release per interval, active pressure caps shared by summons, fewer squid brood spawns, safer spawn distance, early periodic rewards, clearer wave HUD. Ground/air movement and jump buffer/coyote time follow the AI Studio reference values with preserved progression. First attack now responds immediately; a quick tap still totals the original burst count. Smaller articulated claw gauntlet with animated fingers, recoil, sway and optional subtle movement bob. Existing offline/mobile hotfixes and palette/audio/boss phase preserved.

### 1.8.0 – Rytuał Strażników
Tryb i trudność wybiera się w dolnym rzędzie karty menu przed rozpoczęciem. Przetrwanie/Normalny zachowuje wcześniejszy balans; Groza +25% obrażeń wrogów/+8% tempa, Koszmar +50%/+17%. Szept dnia powtarza seed danego dnia UTC; Rytuał Strażników wprowadza naprzemienne potyczki z bossami. Sala Pamięci pokazuje TOP 5 wybranego wariantu (dla Szeptu dnia tylko aktualnej daty). Wszystkie tryby działają offline.

### 1.21.0 — Głębia katedry (przygotowanie)
- Ciepłe światło główne, mocniejszy chłodny kontur i miękkie cienie kontaktowe pod przeciwnikami; bez nowych lamp na każdym wrogu.
- Zachowane modele i hitboxy, gładsze wspólne powierzchnie z poprawnym szwem UV, materiały metalu i czaszki importowane do 1024 px, proceduralne ziarno 256 px.
- Android: średnia jakość do 810, wysoka do 1080 linii, limit 2,4 mln pikseli i automatyczne skalowanie. Rzeczywista rozdzielczość zależy od ekranu oraz obciążenia; pomiar FPS na fizycznym telefonie pozostaje wymagany.

</details>
