# Rozdzieracz Kości: Blender → gra
Istniejąca gałąź Codexa zawierała generator, ale nie model runtime. Wersja ta dodaje dwie nogi z osobnymi biodrami (poprzedni generator nie miał nóg), tkankę/poszarpane blizny, stępioną paletę, właściwe materiały i UV ostrza. Asset jest redukowany i kompresowany offline, nie budowany na urządzeniu gracza.

## Odtworzenie
1. W katalogu repozytorium: `WARIACJA_RUNTIME_ONLY=1 blender -b -t 4 --python art/blender/generate_ripper.py` (Blender 4.3.2).
2. Zachowaj tymczasowy GLB poza repository; uruchom `art/blender/derive_ripper_runtime.mjs` z przypiętymi zależnościami podanymi w skrypcie; zapisz wynik w `src/assets/models/ripper_bone_executioner.glb`.
3. Manifest opisuje rzeczywisty wynik eksportu i kompresji. Limit 26 tys. trójkątów na instancję; jeden umiarkowany model dla wszystkich presetów, geometria/tekstury współdzielone; materiały są lokalne dla instancji. W razie błędu ładowania działa dotychczasowy model.

## Kontrakt
- Oryginalny autorytatywny słaby punkt, promień 1,15, wysokość kapsuły 2,6 m i cykl 4,6 s pozostają bez zmian. Rogi i krawędź tasaka to dekoracja poza kapsułą.
- Importowane biodra i ramię przemapowane do osi Y-up; chód, zamach, ostrzeżenie i odtworzenie zapisu testuje `tests/ripperAsset.spec.ts`.
- Brak deklaracji FPS na fizycznym sprzęcie bez pomiarów.
