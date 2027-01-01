"""Bundle the Vite production output as one offline HTML file, plus a Polish quick start."""
import base64
import json
from pathlib import Path
import sys
import zipfile

dist = Path(__file__).resolve().parents[1] / "dist"
out = Path(sys.argv[1]) if len(sys.argv) > 1 else dist.parent / "portable"
out.mkdir(exist_ok=True, parents=True)
mime = {".wasm": "application/wasm", ".js": "text/javascript", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary",
        ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml"}

def uri(file):
    return "data:" + mime[file.suffix] + ";base64," + base64.b64encode(file.read_bytes()).decode()

assets = dist / "assets"
script, = assets.glob("*.js")
style, = assets.glob("*.css")
js = script.read_text(encoding="utf-8")
css = style.read_text(encoding="utf-8")
for file in assets.iterdir():
    if file.suffix in mime and file != script:
        url = uri(file)
        js = js.replace(f'new URL("{file.name}",import.meta.url).href', f'"{url}"')
        css = css.replace("./" + file.name, url)

# Vite wraps new URL(asset, import.meta.url) twice for imported GLB files.
js = js.replace('",import.meta.url)', '",document.baseURI)')
decoder = {f.name: uri(f) for f in (dist / "draco").iterdir() if f.suffix in (".js", ".wasm")}
assert "draco_decoder.wasm" in decoder and "draco_wasm_wrapper.js" in decoder
if "import.meta.url" in js or "</script" in js.lower() or "url(./" in css:
    raise ValueError("Check Vite output for external references before releasing.")
html = (dist / "index.html").read_text(encoding="utf-8")
html = (html[:html.index('<link rel="apple-touch-icon"')] + '<title>Ember Abyss · Ostatni dzwon</title>'
        + '<link rel="icon" href="' + uri(dist / 'icon.svg') + '"><style>' + css
        + '</style><script id="embedded-draco" type="application/json">' + json.dumps(decoder)
        + '</script><script type="module">' + js + '</script>' + html[html.index('</head>'):])
archive = out / "Ember-Abyss-Last-Bell.zip"
game = out / "Ember-Abyss-Last-Bell.html"
game.write_text(html, encoding="utf-8")
guide = """EMBER ABYSS • OSTATNI DZWON

PC
Rozpakuj ZIP. Otwórz Ember-Abyss.html w Chrome lub Edge. Gra zawiera modele, grafiki, polskie nagrania i czcionki. F11 włącza pełny ekran. Zachowaj lokalizację pliku i profil przeglądarki. Wersja lokalna i gra na stronie zapisują postęp oddzielnie.

Android
Otwórz https://xelnarek.github.io/Wariacja-FPS/ w Chrome, poczekaj na pobranie zasobów i wybierz z menu „Dodaj do ekranu głównego”, następnie „Zainstaluj aplikację”.

Walka
WASD – ruch, spacja – skok, Shift – unik, LPM/PPM – ataki, R – przeładowanie, T – podnieś, rolka lub 1/2 – zmiana broni. G – portal. P lub Esc – pauza i zapis.
Co 12 zabójstw Dzwon odpiera pociski, aktywna broń uwalnia moc, a po niej uderza fala. Przez 4 s możesz automatycznie dobić rannego wroga przed sobą. Zrzut co 40 zabójstw lub 90 s walki. Nosisz dwie bronie, walczysz jedną.
"""
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
    z.write(game, "Ember-Abyss.html")
    z.writestr("START.txt", guide.encode("utf-8-sig"))
with zipfile.ZipFile(archive) as z:
    if z.testzip() or z.read("Ember-Abyss.html") != game.read_bytes():
        raise ValueError("Portable build verification failed")
print(archive, archive.stat().st_size, "bytes")
