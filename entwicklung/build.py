"""Baut ../index.html aus src.html und den Datendateien, dazu ../lehrer.html (Live-Übersicht für Lehrkräfte).
Aufruf (im Ordner entwicklung):  python build.py  [Zieldatei]
Zum lokalen Testen mit einem anderen Server:  python build.py --live http://127.0.0.1:8787 <Zieldatei>
  (dann ist eine Zieldatei Pflicht; lehrer.html landet im selben Ordner wie die Zieldatei)"""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__))
rd = lambda f: open(os.path.join(H, f), encoding='utf8').read()

args = sys.argv[1:]
live = None
if '--live' in args:
    i = args.index('--live'); live = args[i + 1]; del args[i:i + 2]
    if not args: sys.exit('Mit --live bitte eine Zieldatei angeben (nicht die echte index.html).')
cfg = rd('config.js')
if live is not None:
    cfg = re.sub(r"const LIVE_URL='[^']*';", "const LIVE_URL=" + json.dumps(live) + ";", cfg)
elif re.search(r"LIVE_URL='https?://(localhost|127\.)", cfg):
    sys.exit('config.js: LIVE_URL zeigt auf localhost. Das darf nicht veröffentlicht werden.')

s = rd('src.html').replace('@@CONFIG@@', cfg)
s = s.replace('@@LOESUNGEN@@', 'const LOESUNG=' + json.dumps(json.loads(rd('loesungen.json')), ensure_ascii=False) + ';')
for i in [198, 202, 203]:
    s = s.replace(f'@@DATA{i}@@', rd(f'data{i}.txt'))
ziel = args[0] if args else os.path.join(H, '..', 'index.html')
open(ziel, 'w', encoding='utf8').write(s)
print('gebaut:', os.path.abspath(ziel), round(len(s) / 1e6, 1), 'MB')

# Lehrerseite: Systeme und Schritte kommen aus den Kapiteldaten (CH.push in src.html).
# Jeder Schritt steht dort auf einer eigenen Zeile, die mit " { t:'Name'" beginnt; test_live.js prüft, dass das zum Spiel passt.
src = rd('src.html')
kap = []
for teil in src.split('CH.push(')[1:]:
    teil = teil.split('\nCH.push(')[0]
    g = lambda k: (re.search(k + r":'((?:[^'\\]|\\.)*)'", teil) or [None, ''])[1].replace("\\'", "'")
    # Logbuch-Schritte entstehen über logStep(...) (Zeile beginnt mit " logStep(")
    steps = [['Logbuch', 0] if m.group(3) else [m.group(1).replace("\\'", "'"), 1 if m.group(2) else 0]
             for m in re.finditer(r"^ (?:\{ t:'((?:[^'\\]|\\.)*)'(\s*,\s*kann:true)?|(logStep)\()", teil[teil.index('steps:['):], re.M)]
    kap.append({'t': g('title'), 'th': g('theme'), 'ic': g('icon'), 's': steps})
l = rd('lehrer.html').replace('/*CONFIG*/', cfg).replace('/*KAPITEL*/', 'const KAP=' + json.dumps(kap, ensure_ascii=False) + ';')
lz = os.path.join(os.path.dirname(os.path.abspath(ziel)), 'lehrer.html')
open(lz, 'w', encoding='utf8').write(l)
print('gebaut:', lz, len(kap), 'Systeme,', sum(len(k['s']) for k in kap), 'Schritte')
