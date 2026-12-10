"""Farbige Bilder für die Arbeitsblätter B3–B9.

Die Bilder in data198.txt waren schwarz-weiße Scans. Dieses Skript ersetzt sie:
- Scratch-Blöcke zeichnet der Block-Renderer der Kampagne (sbScript) neu,
- Bühnenbilder, Knöpfe, Würfel usw. kommen farbig aus den Startprojekten (data202.txt),
- Grafiken ohne Original (Tabellen, Diagramme, Dialoge) sind in bilder.js als HTML nachgebaut.

Benutzung (aus dem Ordner serverausfall):
    python entwicklung/build.py                    # index.html muss aktuell sein (Renderer)
    python entwicklung/arbeitsblaetter/farbe.py    # rendert und setzt die Bilder ein
    python entwicklung/build.py                    # Kampagne mit neuen Bildern bauen
Optional: farbe.py B5_18 B6_24  -> nur diese Bilder neu.
Braucht Node mit Playwright (Edge) und Python mit Pillow.
"""
import base64, io, json, os, re, subprocess, sys, zipfile
from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
ENTW = os.path.dirname(HIER)
REPO = os.path.dirname(ENTW)
BUILD = os.path.join(HIER, 'build')
DATA = os.path.join(ENTW, 'data198.txt')


def lade_objekt(pfad):
    t = open(pfad, encoding='utf-8').read()
    i = t.index('{')
    obj, ende = json.JSONDecoder().raw_decode(t[i:])
    return t[:i], obj, t[i + ende:]


def assets_auspacken():
    """Kostüme und Bühnenbilder der Startprojekte nach build/assets/<Projekt>/<Name>.<ext>."""
    _, sb3, _ = lade_objekt(os.path.join(ENTW, 'data202.txt'))
    for blatt, projekte in sb3.items():
        for p in projekte:
            z = zipfile.ZipFile(io.BytesIO(base64.b64decode(p['d'])))
            pj = json.loads(z.read('project.json'))
            ziel = os.path.join(BUILD, 'assets', p['name'].replace('.sb3', ''))
            os.makedirs(ziel, exist_ok=True)
            for tg in pj['targets']:
                for c in tg['costumes']:
                    with open(os.path.join(ziel, f"{c['name']}.{c['dataFormat']}"), 'wb') as f:
                        f.write(z.read(c['md5ext']))


IMG = re.compile(r'(<img[^>]*?src=")data:image/\w+;base64,[^"]+("[^>]*?style="width:)(\d+)(px)')


def main():
    nur = sys.argv[1:]
    assets_auspacken()
    png = os.path.join(BUILD, 'png')
    os.makedirs(png, exist_ok=True)
    node = os.path.join(os.environ.get('USERPROFILE', ''), 'Tools', 'node', 'node.exe')
    if not os.path.exists(node):
        node = 'node'
    subprocess.run([node, os.path.join(HIER, 'bilder.js'), os.path.join(REPO, 'index.html'),
                    os.path.join(BUILD, 'assets'), png] + nur, check=True)
    info = json.load(open(os.path.join(png, 'info.json'), encoding='utf-8'))

    kopf, ab, rest = lade_objekt(DATA)
    n = 0
    for blatt, v in ab.items():
        def ersetze(m):
            nonlocal n
            n += 1
            key = f'{blatt}_{n:02d}'
            if key not in info or (nur and key not in nur):
                return m.group(0)
            im = Image.open(os.path.join(png, key + '.png'))
            breite = info[key]['breite']
            # höchstens doppelte Anzeigegröße speichern (scharf auf hochauflösenden Bildschirmen)
            if im.width > 2 * breite:
                im = im.resize((2 * breite, round(im.height * 2 * breite / im.width)), Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, 'WEBP', quality=info[key].get('qualitaet', 86), method=6)
            b64 = base64.b64encode(buf.getvalue()).decode()
            print(f'{key}: {breite}px, {len(buf.getvalue()) // 1024} KB')
            return f'{m.group(1)}data:image/webp;base64,{b64}{m.group(2)}{breite}{m.group(4)}'
        v['html'] = IMG.sub(ersetze, v['html'])
    if n != 41:
        sys.exit(f'Unerwartete Bildanzahl {n} (erwartet 41) – nichts gespeichert.')
    with open(DATA, 'w', encoding='utf-8', newline='') as f:
        f.write(kopf + json.dumps(ab, ensure_ascii=False, separators=(',', ':')) + rest)
    print('data198.txt aktualisiert.')


if __name__ == '__main__':
    main()
