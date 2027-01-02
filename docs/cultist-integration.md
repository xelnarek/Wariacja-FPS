# Kultysta — model Blendera i integracja
- GLB: 28 380 trójkątów, 7 tekstur i wielomateriałowy korpus. GLTFLoader tworzy dla niego Group z osobnymi prymitywami; adapter musi sprawdzać potomne meshe, nie isMesh na korpusie.
- Słaby punkt, statystyki, kolizje i RNG pozostają autorytatywne w silniku. Dwa rzeczywiste pivoty wykonują dotychczasowe animacje ataku.
- Low/software: maksymalnie jeden bliski GLB (wejście 7 m, wyjście 9 m). Na wyższych presetach korzysta ze wspólnego budżetu szczegółów; dalsi wrogowie zachowują proceduralne modele. Po zmianie jakości/dystansu przywracane są pierwotne materiały i pivoty. Wczytanie checkpointu ponownie wybiera modele bez zmiany zapisu.
- Docelowo osobny lekki GLB LOD o tej samej sylwetce pozwoli ograniczyć widoczny przeskok między formami. Nie zastępuje testu na fizycznym GPU.
- Regresja: prawdziwy GLB, WebGL2, zgodność punktu słabego, animacja, budżet, obniżenie LOD i zapis/odczyt (tests/cultistAsset.spec.ts).
