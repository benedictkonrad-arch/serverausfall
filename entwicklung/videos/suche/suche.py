#!/usr/bin/env python3
"""Zwei 30-Sekunden-Videos zu System 1: lineare und binäre Suche, mit 3D-Avatar und KI-Stimme.

python suche/suche.py still linear@8 binaer@12     Einzelbilder nach build_suche/
python suche/suche.py alles [linear|binaer]        -> suche_linear.mp4, suche_binaer.mp4
"""
import json, math, os, subprocess, sys, tempfile
from PIL import Image
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE)
import ton, bubble as b
from bubble import W, H, SS, FPS, F, C, ACC, TXT, MUT, ORA, GRN, RED, PANEL, LINE, BG, ease, eob, lerp, mix, wrap

ton.AUFNAHME = os.path.join(BASE, 'vertonung', 'suche')
OUT = os.path.join(BASE, 'build_suche'); os.makedirs(OUT, exist_ok=True)
AVDIR = os.path.join(tempfile.gettempdir(), 'suche_avatar3d')
TEXT = {e['id']: e['anzeige'] for e in json.load(open(os.path.join(BASE, 'suche', 'texte.json'), encoding='utf-8'))}
GESAMT, ZIEL = 30.0, 29
LISTE = {'linear': [47, 13, 35, 4, 51, 22, 29, 9, 40, 18], 'binaer': [4, 9, 13, 18, 22, 29, 35, 40, 47, 51]}
TITEL = {'linear': 'Lineare Suche', 'binaer': 'Binäre Suche'}
# Pausen vor jedem Abschnitt und am Ende, als Anteile der Zeit, die neben der Sprache übrig ist
PAUSEN = {'linear': [1, .8, 3.0, 1.2, 2.2], 'binaer': [1, .6, .9, .9, .9, 1.8]}

def zeitplan(v):
    """[(id, Start, Dauer)], zusammen genau 30 s."""
    ids = [i for i in TEXT if i.startswith(v)]; d = [ton.dauer(i) for i in ids]; p = PAUSEN[v]
    rest = GESAMT - sum(d); assert rest > 2, f'{v}: Sprache zu lang ({sum(d):.1f} s)'
    t, plan = 0, []
    for i, x, q in zip(ids, d, p): t += rest * q / sum(p); plan.append((i, t, x)); t += x
    return plan
PLAN = {v: zeitplan(v) for v in LISTE}

def schritte(v):
    """[(Zeit, Position, links, rechts)]: wann welche Akte geöffnet wird und welcher Bereich dabei gilt."""
    p = PLAN[v]
    if v == 'linear':
        a, e, n = p[1][1] + .3, p[2][1] - .1, LISTE[v].index(ZIEL)
        return [(lerp(a, e, i / n), i, 0, 9) for i in range(n + 1)]
    lo, hi, out = 0, 9, []
    for k, anteil in enumerate((.42, .45, .40)):
        m = (lo + hi) // 2; out.append((p[k + 1][1] + p[k + 1][2] * anteil, m, lo, hi)); w = LISTE[v][m]
        if w < ZIEL: lo = m + 1
        elif w > ZIEL: hi = m - 1
    assert LISTE[v][m] == ZIEL
    return out
SCHRITTE = {v: schritte(v) for v in LISTE}

# ---------- Zeichnen ----------
def grund(v):
    im = b.make_bg(); from PIL import ImageDraw
    d = ImageDraw.Draw(im); d.rectangle([190 * SS, 0, W * SS, 51 * SS], fill=(16, 11, 24))
    d.text((196 * SS, 26 * SS), '·  System 1 · Das Schülerakten-Archiv', font=F('Medium', 18), fill=MUT, anchor='lm')
    d.text(((W - 28) * SS, 26 * SS), 'Erklärvideo: ' + TITEL[v], font=F('SemiBold', 18), fill=TXT, anchor='rm')
    return im
GRUND = {v: grund(v) for v in LISTE}
CW, CH_, GAP, CY = 104, 124, 14, 262
X0 = (W - 10 * CW - 9 * GAP) / 2
def cx(i): return X0 + i * (CW + GAP)

def pille(cv, x, y, s, farbe, gr=24, mitte=True):
    f = F('SemiBold', gr); w = cv.tw(s, f) + 40
    if mitte: x = min(max(x - w / 2, 20), W - 20 - w)
    cv.rect(x, y, w, gr + 22, (gr + 22) / 2, fill=(30, 23, 44), outline=farbe, width=2); cv.text(x + w / 2, y + gr / 2 + 11, s, f, farbe, 'mm')

def akte(cv, i, wert, offen, zustand, hell):
    """offen 0..1 = Umklappen, zustand: n, jetzt, nein, treffer; hell 0..1 = noch im Suchbereich."""
    x, y = cx(i), CY; br = abs(math.cos(math.pi * min(1, offen))) if offen < 1 else 1; br = max(.06, br); vorn = offen >= .5
    m = x + CW / 2; w = CW * br
    farben = {'n': ((214, 160, 72), (240, 190, 100)), 'jetzt': ((60, 44, 34), ORA), 'nein': ((48, 38, 66), LINE), 'treffer': ((24, 66, 50), GRN)}
    fl, ol = farben[zustand if vorn else 'n']; fl, ol = mix((26, 20, 36), fl, hell), mix((44, 36, 60), ol, hell)
    cv.text(m, y - 16, f'Pos. {i}', F('Medium', 16), mix((60, 52, 78), MUT, hell), 'mm')
    if not vorn: cv.rect(m - w / 2, y - 2, w * .46, 26, 7, fill=ol)
    cv.rect(m - w / 2, y + (0 if vorn else 10), w, CH_ - (0 if vorn else 10), 12, fill=fl, outline=ol, width=4 if zustand in ('jetzt', 'treffer') and vorn else 2)
    if br > .5:
        if vorn: cv.text(m, y + CH_ / 2, str(wert), F('mono', 44), mix((70, 62, 88), TXT if zustand != 'nein' else MUT, hell), 'mm')
        else: cv.text(m, y + CH_ / 2 + 8, '?', F('Black', 44), mix((50, 42, 66), (120, 80, 24), hell), 'mm')

def lupe(cv, x, y):
    cv.line([(x + 17, y + 17), (x + 36, y + 36)], (240, 236, 250), 9); cv.circle(x, y, 23, fill=(70, 100, 150), outline=(240, 236, 250), width=5)

BILD = ['', 0]
def sprechblase(cv, s, lt):
    cv.rect(24, 588, W - 48, 112, 16, fill=PANEL, outline=LINE); cv.circle(96, 640, 64, fill=ACC)
    im = Image.open(os.path.join(AVDIR, f'{BILD[0]}_{BILD[1]:05d}.png')).convert('RGBA'); cv.paste(im, 36, 580)
    cv.text(178, 602, 'Herr Konrad', F('Bold', 17), ACC); cv.text(W - 44, 602, 'Stimme KI-generiert', F('Medium', 15), MUT, 'ra')
    n = int(len(s) * min(1, max(0, lt) / .7))
    for i, ln in enumerate(wrap(cv, s, F('Medium', 24), W - 242)): cv.text(178, 628 + i * 32, ln[:max(0, n)], F('Medium', 24), TXT); n -= len(ln) + 1

def szene(v, t):
    b.BGIMG = GRUND[v]; cv = C(); plan, st, werte = PLAN[v], SCHRITTE[v], LISTE[v]
    cv.rect(0, 52, max(1, W * t / GESAMT), 5, 0, fill=ACC)                                   # Zeitleiste
    e = eob(t / .6); cv.text(lerp(-400, 57, e), 78, TITEL[v], F('Black', 46), TXT); tw = cv.tw(TITEL[v], F('Black', 46))
    if t > .5: cv.text(57 + tw + 22, 104, 'in 30 Sekunden', F('Medium', 24), MUT)
    getan = [s for s in st if t >= s[0]]; n = len(getan); fertig = n == len(st)
    if t > plan[0][1] + plan[0][2] * .35: pille(cv, 1127, 78, f'Gesucht: {ZIEL}', GRN if fertig else ORA, 26)
    if n: pille(cv, 1155, 138, f'Schritte: {n}', TXT, 20)
    if v == 'linear': marke, farbe, ab = 'unsortiert', MUT, .75
    else: marke, farbe, ab = 'sortiert: klein → groß', GRN, .45
    if t > plan[0][1] + plan[0][2] * ab: pille(cv, 57, 142, marke, farbe, 18, mitte=False)
    # Suchbereich: nach jedem Schritt der binären Suche fällt ein Teil weg
    hell = [1.0] * 10
    if v == 'binaer':
        for k, (ts, m, lo, hi) in enumerate(st[:-1]):
            weg = ease((t - (plan[k + 1][1] + plan[k + 1][2] * .72)) / .6); nlo, nhi = st[k + 1][2], st[k + 1][3]
            for i in range(lo, hi + 1):
                if not nlo <= i <= nhi: hell[i] = min(hell[i], 1 - weg)
    for i in range(10):
        a = eob((t - .2 - i * .05) / .5)
        if a <= 0: continue
        auf = next((s[0] for s in st if s[1] == i), None); offen = min(1, max(0, (t - auf) / .3)) if auf is not None else 0
        aktuell = n and getan[-1][1] == i
        zu = 'n' if not offen else 'treffer' if werte[i] == ZIEL else 'jetzt' if aktuell else 'nein'
        if zu == 'treffer' and offen >= 1:
            p = 5 + 3 * math.sin(t * 6); cv.rect(cx(i) - p, CY - p, CW + 2 * p, CH_ + 2 * p, 16, outline=(40, 130, 92), width=3)
        akte(cv, i, werte[i], offen, zu, hell[i])
    if n:
        ts, m, lo, hi = getan[-1]; lt = t - ts; mx = cx(m) + CW / 2; w = werte[m]
        vorher = cx(getan[-2][1]) + CW / 2 if n > 1 else mx
        if not fertig or lt < 1: lupe(cv, lerp(vorher, mx, ease(lt / .22)) + 30, CY + CH_ + 2)
        if lt > .3:
            if w == ZIEL: pille(cv, mx, 190, 'gefunden!', GRN)
            elif v == 'linear':
                if lt > .32: pille(cv, mx, 190, 'nein → weiter', ORA, 20)
            else: pille(cv, mx, 190, f'{w} < {ZIEL}  →  zu klein' if w < ZIEL else f'{w} > {ZIEL}  →  zu groß', ORA)
    if v == 'binaer':                                                                        # Rechnung zur Mitte
        for k, (ts, m, lo, hi) in enumerate(st):
            an = plan[k + 1][1] + .1; bis = plan[k + 2][1]
            if an <= t < bis:
                hinweis = '  (abgerundet)' if (lo + hi) % 2 else ''
                s = f'Mitte: ({lo} + {hi}) : 2 = {(lo + hi) / 2:g}'.replace('.', ',') + (f'  →  {m}{hinweis}' if hinweis else '')
                y = 452; cv.line([(cx(lo) + 4, y - 14), (cx(lo) + 4, y), (cx(hi) + CW - 4, y), (cx(hi) + CW - 4, y - 14)], ACC, 4)
                pille(cv, (cx(lo) + cx(hi) + CW) / 2, y + 16, s, ACC, 24)
    # Merksätze
    i, s0, d0 = plan[-1]
    merke = ([(.02, GRN, 'Klappt immer', 'auch bei unsortierten Listen'), (.45, ORA, '1000 Akten', 'bis zu 1000 Schritte')] if v == 'linear' else
             [(.02, ACC, 'Halbiert den Suchbereich', 'nur bei sortierten Listen'), (.45, GRN, '1000 Akten', 'höchstens 10 Schritte')])
    for k, (a, farbe, o, u) in enumerate(merke):
        x = eob((t - s0 - a * d0) / .5)
        if x > 0:
            px = 57 + k * 594; py = lerp(600, 446, x)
            cv.rect(px, py, 572, 112, 18, fill=PANEL, outline=farbe, width=3); cv.text(px + 286, py + 36, o, F('Bold', 30), farbe, 'mm'); cv.text(px + 286, py + 78, u, F('SemiBold', 26), TXT, 'mm')
    sp = [p for p in plan if t >= p[1] - .15]
    sprechblase(cv, TEXT[sp[-1][0]] if sp else '', t - sp[-1][1] + .15 if sp else 0)
    return cv

# ---------- Avatar, Rendern, Ton ----------
ANZ = int(GESAMT * FPS)
def avatare(v, nur=None):
    os.makedirs(AVDIR, exist_ok=True); mund = [0.0] * (ANZ + 90)
    for id_, st, d in PLAN[v]:
        for k, x in enumerate(b.mundkurve(id_)): mund[round(st * FPS) + k] = x
    serie = []
    for i in nur or range(ANZ):
        t = i / FPS + (5 if v == 'binaer' else 0)
        serie.append(dict(datei=os.path.join(AVDIR, f'{v}_{i:05d}.png'), opt=dict(figur='k', n=240, auf=round(mund[i], 3),
            lid=round(max(0, *(1 - abs(t % 16 - x) / .10 for x in b.BLINZELN)), 3), gier=round(.10 * math.sin(t * .8) + .05 * math.sin(t * 1.9 + 1), 4),
            nick=round(.025 * math.sin(t * 1.3) + .02 * mund[i], 4))))
    plan = os.path.join(AVDIR, 'serie.json')
    with open(plan, 'w', encoding='utf-8') as f: json.dump(serie, f)
    subprocess.run(['node', os.path.join(BASE, 'avatar3d', 'rendern.js'), 'serie', plan], check=True)

def bild(v, i):
    BILD[:] = [v, i]; return b.fade(szene(v, i / FPS).frame(), i / FPS + .05, GESAMT + .05)

def rendern(v):
    stumm, aus = os.path.join(OUT, v + '.mp4'), os.path.join(BASE, f'suche_{v}.mp4')
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264',
                          '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', stumm], stdin=subprocess.PIPE)
    for i in range(ANZ): p.stdin.write(bild(v, i).tobytes())
    p.stdin.close(); assert p.wait() == 0
    ton.mischen([(i, s) for i, s, d in PLAN[v]], stumm, aus); print(aus, flush=True)

if __name__ == '__main__':
    if sys.argv[1] == 'still':
        wahl = [(x.split('@')[0], round(float(x.split('@')[1]) * FPS)) for x in sys.argv[2:]]
        for v in LISTE:
            nr = [i for w, i in wahl if w == v]
            if nr: avatare(v, nr)
            for i in nr: bild(v, i).save(os.path.join(OUT, f'still_{v}_{i:05d}.jpg'), quality=90)
        for v in LISTE: print(v, [(i, round(s, 1), round(d, 1)) for i, s, d in PLAN[v]], [round(s[0], 1) for s in SCHRITTE[v]])
    elif sys.argv[1] == 'alles':
        for v in sys.argv[2:] or LISTE: avatare(v); rendern(v)
