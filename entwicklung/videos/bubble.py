#!/usr/bin/env python3
"""Erklärvideo Bubble Sort – Serverausfall, System 5."""
import array, json, math, subprocess, sys, os, tempfile, wave
from PIL import Image, ImageDraw, ImageFont
import ton

W, H, SS, FPS = 1280, 720, 2, 30
VOR, NACH = 0.25, 0.35   # Pause vor/nach jeder Sprachaufnahme im Abschnitt
def lang(mind, id_, vor=VOR, nach=NACH):
    """Abschnittsdauer: mindestens mind, sonst so lang wie die Aufnahme braucht."""
    d = ton.dauer(id_)
    return max(mind, vor + d + nach) if d else mind
BASE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(BASE, 'assets') + os.sep
# --ki: nachgebildete Stimme (vertonung/ki) statt der echten Aufnahmen, eigener Build-Ordner
KI = '--ki' in sys.argv
if KI:
    sys.argv.remove('--ki'); ton.AUFNAHME = os.path.join(BASE, 'vertonung', 'ki')
# --windows: Windows-Stimme (vertonung/windows, erzeugt von sprechen.ps1), eigener Build-Ordner
WIN = '--windows' in sys.argv
if WIN:
    sys.argv.remove('--windows'); ton.AUFNAHME = os.path.join(BASE, 'vertonung', 'windows')
# --3d: neue KI-Stimme (vertonung/ki_neu) und sprechender 3D-Avatar (avatar3d), eigener Build-Ordner
DREI = '--3d' in sys.argv
assert KI + WIN + DREI < 2, 'bitte nur eines von --ki, --windows, --3d'
if DREI:
    sys.argv.remove('--3d'); KI = True; ton.AUFNAHME = os.path.join(BASE, 'vertonung', 'ki_neu')
AVDIR = os.path.join(tempfile.gettempdir(), 'bubble_avatar3d')   # tausende Einzelbilder, nicht ins OneDrive
OUT = os.path.join(BASE, 'build_3d' if DREI else 'build_ki' if KI else 'build_windows' if WIN else 'build') + os.sep
os.makedirs(OUT, exist_ok=True)
FI = os.path.join(BASE, 'fonts') + os.sep
FM = os.path.join(BASE, 'fonts', 'DejaVuSansMono-Bold.ttf')
_fc = {}
def F(name, size):
    k = (name, size)
    if k not in _fc:
        path = FM if name == 'mono' else FI + 'Inter-%s.otf' % name
        _fc[k] = ImageFont.truetype(path, int(size * SS))
    return _fc[k]

BG = (21, 16, 30); PANEL = (36, 28, 52); LINE = (74, 61, 102)
ACC = (166, 108, 255); TXT = (238, 234, 246); MUT = (160, 150, 185)
ORA = (255, 179, 71); GRN = (61, 220, 151); RED = (255, 92, 110)
CARD = (43, 33, 64); DONEF = (24, 66, 50)

def ease(x):  # ease in-out
    x = max(0, min(1, x)); return x * x * (3 - 2 * x)
def eob(x):  # ease out back
    x = max(0, min(1, x)); c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
def lerp(a, b, t): return a + (b - a) * t
def mix(c1, c2, t): return tuple(int(lerp(a, b, t)) for a, b in zip(c1, c2))

AV = {k: Image.open(D + 'av_%s.png' % k).convert('RGBA') for k in 'kfc'}
_avc = {}
BILD = ['', 0]   # Szene und Bildnummer, die gerade gezeichnet werden (für den 3D-Avatar)
def avatar(k, size):
    if DREI and k == 'k':
        im = Image.open(os.path.join(AVDIR, '%s_%05d.png' % tuple(BILD))).convert('RGBA')
        return im.resize((size * SS, size * SS), Image.LANCZOS)
    if (k, size) not in _avc: _avc[(k, size)] = AV[k].resize((size * SS, size * SS), Image.LANCZOS)
    return _avc[(k, size)]
BLK = {k: Image.open(D + 'blk_%s.png' % k).convert('RGBA') for k in ['b2', 'cond']}
_bc = {}
def blk(k, w):
    if (k, w) not in _bc:
        im = BLK[k]; h = round(im.height * w / im.width)
        _bc[(k, w)] = im.resize((w * SS, h * SS), Image.LANCZOS)
    return _bc[(k, w)]

def make_bg():
    im = Image.new('RGB', (W * SS, H * SS), BG); d = ImageDraw.Draw(im)
    for x in range(0, W, 40): d.line([(x * SS, 0), (x * SS, H * SS)], fill=(27, 21, 38), width=SS)
    for y in range(0, H, 40): d.line([(0, y * SS), (W * SS, y * SS)], fill=(27, 21, 38), width=SS)
    d.rectangle([0, 0, W * SS, 52 * SS], fill=(16, 11, 24))
    d.line([(0, 52 * SS), (W * SS, 52 * SS)], fill=LINE, width=SS)
    d.text((28 * SS, 26 * SS), 'SERVERAUSFALL', font=F('Bold', 18), fill=ACC, anchor='lm')
    d.text((196 * SS, 26 * SS), '·  System 5 · Das Sortier-Modul', font=F('Medium', 18), fill=MUT, anchor='lm')
    d.text(((W - 28) * SS, 26 * SS), 'Erklärvideo: Bubble Sort', font=F('SemiBold', 18), fill=TXT, anchor='rm')
    return im
BGIMG = make_bg()

class C:
    def __init__(self):
        self.im = BGIMG.copy(); self.d = ImageDraw.Draw(self.im)
    def rect(self, x, y, w, h, r=12, fill=None, outline=None, width=2):
        self.d.rounded_rectangle([x * SS, y * SS, (x + w) * SS, (y + h) * SS], r * SS, fill=fill, outline=outline, width=int(width * SS))
    def text(self, x, y, s, font, fill=TXT, anchor='la'):
        self.d.text((x * SS, y * SS), s, font=font, fill=fill, anchor=anchor)
    def tw(self, s, font): return self.d.textlength(s, font=font) / SS
    def paste(self, img, x, y):
        self.im.paste(img, (int(x * SS), int(y * SS)), img)
    def circle(self, cx, cy, r, fill=None, outline=None, width=2):
        self.d.ellipse([(cx - r) * SS, (cy - r) * SS, (cx + r) * SS, (cy + r) * SS], fill=fill, outline=outline, width=int(width * SS))
    def line(self, pts, fill, width=3):
        self.d.line([(x * SS, y * SS) for x, y in pts], fill=fill, width=int(width * SS))
    def frame(self):
        return self.im.resize((W, H), Image.LANCZOS)

def wrap(cv, s, font, maxw):
    out, cur = [], ''
    for wd in s.split(' '):
        t = (cur + ' ' + wd).strip()
        if cv.tw(t, font) <= maxw: cur = t
        else: out.append(cur); cur = wd
    if cur: out.append(cur)
    return out

def caption(cv, s, lt, who='k', name='Herr Konrad'):
    """Sprechblase unten, Schreibmaschineneffekt über 0,7 s."""
    if not s: return
    cv.rect(24, 588, W - 48, 112, 16, fill=PANEL, outline=LINE)
    if DREI: cv.circle(96, 640, 64, fill=ACC); cv.paste(avatar(who, 120), 36, 580); tx = 178
    else: cv.circle(86, 644, 44, fill=ACC); cv.paste(avatar(who, 82), 45, 603); tx = 146
    cv.text(tx, 602, name, F('Bold', 17), ACC)
    n = int(len(s) * min(1, lt / 0.7)) if lt < 0.7 else len(s)
    lines = wrap(cv, s, F('Medium', 24), W - 64 - tx)
    left = n
    for i, ln in enumerate(lines):
        part = ln[:max(0, left)]; left -= len(ln) + 1
        cv.text(tx, 628 + i * 32, part, F('Medium', 24), TXT)

# ---------- Stundenplan-Karten ----------
SP = [('Mathe', '11:30'), ('Deutsch', '08:00'), ('Sport', '13:15'), ('Englisch', '09:45'), ('Bio', '07:50'), ('IMP', '10:35')]
CW, CH_, GAP, CY = 160, 124, 28, 300
X0 = (W - (6 * CW + 5 * GAP)) / 2
def cx(i): return X0 + i * (CW + GAP)

def card(cv, x, y, item, state='n'):
    name, tm = item
    if state == 'done': fill, ol, w = DONEF, GRN, 3
    elif state == 'cmp': fill, ol, w = (60, 44, 34), ORA, 4
    else: fill, ol, w = CARD, LINE, 2
    if state == 'cmp':
        cv.rect(x - 6, y - 6, CW + 12, CH_ + 12, 18, outline=(120, 85, 40), width=3)
    cv.rect(x, y, CW, CH_, 14, fill=fill, outline=ol, width=w)
    cv.text(x + CW / 2, y + 30, name, F('SemiBold', 21), MUT if state != 'done' else (170, 235, 205), 'mm')
    cv.text(x + CW / 2, y + 78, tm, F('mono', 38), TXT, 'mm')

def draw_row(cv, order, done=(), cmp=(), swap=None, sp=0.0):
    """swap=(i) Position des linken Partners, sp = Fortschritt 0..1"""
    for pos, it in enumerate(order):
        x, y = cx(pos), CY
        if swap is not None and pos in (swap, swap + 1):
            e = ease(sp); a = math.sin(math.pi * e)
            if pos == swap: x = lerp(cx(swap), cx(swap + 1), e); y = CY - 70 * a
            else: x = lerp(cx(swap + 1), cx(swap), e); y = CY + 70 * a
        st = 'done' if pos in done else ('cmp' if pos in cmp else 'n')
        card(cv, x, y, it, st)

def decision(cv, i, a, b, lt):
    if lt < 0: return
    sw = a[1] > b[1]
    s = f'{a[1]}  >  {b[1]}   →   tauschen' if sw else f'{a[1]}  <  {b[1]}   →   bleibt'
    col = ORA if sw else GRN
    mx = (cx(i) + cx(i + 1) + CW) / 2
    f = F('SemiBold', 24); w = cv.tw(s, f) + 40
    y = CY - 92 + 10 * (1 - eob(lt / 0.3))
    cv.rect(mx - w / 2, y, w, 46, 23, fill=(30, 23, 44), outline=col, width=2)
    cv.text(mx, y + 23, s, f, col, 'mm')

def counter(cv, label):
    f = F('SemiBold', 20); w = cv.tw(label, f) + 32
    cv.rect(W - 28 - w, 72, w, 40, 20, fill=PANEL, outline=LINE)
    cv.text(W - 28 - w / 2, 92, label, f, TXT, 'mm')

# ---------- Szenen ----------
def s_title(t):
    cv = C()
    e = eob(t / 0.8)
    cv.circle(930, 330, 150 * min(1, e) + 0.1, fill=ACC)
    if t > 0.2: cv.paste(avatar('k', int(280 * min(1, eob((t - 0.2) / 0.7))) or 1), 930 - 140 * min(1, eob((t - 0.2) / 0.7)), 330 - 140 * min(1, eob((t - 0.2) / 0.7)))
    x = lerp(-500, 110, eob(t / 0.9))
    cv.text(x, 210, 'ERKLÄRVIDEO · SYSTEM 5', F('Bold', 22), ACC)
    cv.text(x, 245, 'Bubble Sort', F('Black', 88), TXT)
    x2 = lerp(-700, 110, eob((t - 0.3) / 0.9))
    cv.text(x2, 360, 'Sortieren durch Nachbartausch', F('Medium', 34), MUT)
    if t > 1.2:
        n = int(min(1, (t - 1.2) / 0.8) * 40)
        cv.text(110, 430, 'Ein Erklärvideo von Herrn Konrad'[:n], F('Medium', 22), MUT)
    return cv

def s_problem(t):
    cv = C()
    cv.text(W / 2, 110, 'Das Problem', F('Bold', 40), TXT, 'mt')
    for i, it in enumerate(SP):
        e = eob((t - 0.2 - i * 0.12) / 0.6)
        if e <= 0: continue
        card(cv, cx(i), lerp(-150, CY, e), it)
    if t > 1.6:
        cv.text(W / 2, 470, 'Erlaubt: nur zwei direkt benachbarte Karten tauschen', F('SemiBold', 26), ORA, 'mt')
    caption(cv, 'Der Server hat unseren Stundenplan durcheinandergebracht. Wir sollen ihn nach Uhrzeit sortieren – aber nur Nachbarn dürfen ihre Plätze tauschen.', t - 0.4)
    return cv

def s_rule(t):
    cv = C()
    cv.text(W / 2, 80, 'Die Regel', F('Bold', 40), TXT, 'mt')
    hl = (0, 1) if int(t * 2) % 2 == 0 or t > 2 else ()
    draw_row(cv, SP, cmp=hl)
    # Regelkasten
    e = eob((t - 0.6) / 0.6)
    if e > 0:
        y = lerp(480, 455, e)
        cv.rect(190, y, 900, 100, 16, fill=PANEL, outline=ACC, width=2)
        cv.text(230, y + 22, 'Steht links die spätere Stunde?', F('SemiBold', 26), TXT)
        cv.text(230, y + 60, 'Ja  →  tauschen', F('Bold', 24), ORA)
        cv.text(560, y + 60, 'Nein  →  so lassen und eins weiterrücken', F('Bold', 24), GRN)
    caption(cv, 'Die Regel des Servers: Wir vergleichen immer zwei Nachbarn. Steht links die spätere Stunde, werden die beiden getauscht.', t - 0.3)
    return cv

def build_ops():
    a = list(SP); ops = []; done = set(); swaps = 0
    for p in range(5):
        for j in range(5 - p):
            sw = a[j][1] > a[j + 1][1]
            ops.append(dict(p=p, j=j, sw=sw, order=list(a), done=set(done), swaps=swaps))
            if sw: a[j], a[j + 1] = a[j + 1], a[j]; swaps += 1
        done.add(5 - p)
        ops.append(dict(p=p, mark=5 - p, order=list(a), done=set(done), swaps=swaps))
    done.add(0)
    return ops, a, swaps
OPS, FINAL, NSW = build_ops()

CAP1 = ['Wir vergleichen die ersten beiden: 11:30 steht vor 08:00 – falsch herum. Also tauschen.',
        '11:30 und 13:15 stehen richtig herum. Nichts tun, eins weiterrücken.',
        '13:15 vor 09:45? Falsch herum – tauschen!',
        'Die 13:15 wandert immer weiter nach rechts …',
        '… bis ganz ans Ende.',
        'Durchlauf 1 ist fertig. Die späteste Stunde ist nach rechts aufgestiegen – wie eine Luftblase. Sie steht jetzt fest.']

def timeline(ops, slow):
    tl = []; t = 0
    for k, o in enumerate(ops):
        if 'mark' in o:
            d = 3.6 if slow else 0.6
        else:
            d = (0.5 + 0.9 + (0.8 if o['sw'] else 0.5)) if slow else (0.35 + 0.35 + (0.45 if o['sw'] else 0.15))
        if slow: d = lang(d, f'04_pass1_{k}')
        tl.append((t, d, o)); t += d
    return tl, t

P1 = [o for o in OPS if o['p'] == 0]
P2 = [o for o in OPS if o['p'] > 0]
TL1, D1 = timeline(P1, True)
TL2, D2 = timeline(P2, False)

def swap_start(d):
    """Beginn des Tauschs in Durchlauf 1: bei langer Sprache später, aber immer vor Abschnittsende fertig."""
    return min(d - 0.8, max(1.4, 0.6 * d))

def play(cv, tl, t, slow):
    cur = tl[-1]
    for e in tl:
        if e[0] <= t < e[0] + e[1]: cur = e; break
    st, d, o = cur; lt = t - st
    if 'mark' in o:
        draw_row(cv, o['order'], done=o['done'])
        return o, lt
    hl, dec = (0.5, swap_start(d) - 0.5) if slow else (0.35, 0.35)
    j = o['j']
    if lt < hl:
        draw_row(cv, o['order'], done=o['done'], cmp=(j, j + 1))
    elif lt < hl + dec or not o['sw']:
        draw_row(cv, o['order'], done=o['done'], cmp=(j, j + 1))
        decision(cv, j, o['order'][j], o['order'][j + 1], lt - hl)
    else:
        sp = (lt - hl - dec) / ((0.8 if slow else 0.45) - 0.1)
        draw_row(cv, o['order'], done=o['done'], cmp=(j, j + 1), swap=j, sp=min(1, sp))
        decision(cv, j, o['order'][j], o['order'][j + 1], lt - hl)
    return o, lt

def s_pass1(t):
    cv = C()
    cv.text(W / 2, 80, 'Durchlauf 1', F('Bold', 40), TXT, 'mt')
    o, lt = play(cv, TL1, min(t, D1 - 0.001), True)
    idx = next(k for k, e in enumerate(TL1) if e[2] is o)
    counter(cv, f'Tausche: {o["swaps"] + (1 if "sw" in o and o["sw"] and lt > swap_start(TL1[idx][1]) else 0)}')
    st = TL1[idx][0]
    caption(cv, CAP1[idx], t - st)
    return cv

def s_rest(t):
    cv = C()
    end = t >= D2
    if not end:
        o, lt = play(cv, TL2, t, False)
        cv.text(W / 2, 80, f'Durchlauf {o["p"] + 1}', F('Bold', 40), TXT, 'mt')
        counter(cv, f'Durchlauf {o["p"] + 1} von 5  ·  Tausche: {o["swaps"]}')
        caption(cv, 'Durchlauf 2 bis 5: gleiches Prinzip. Die grünen Karten sind schon fertig und werden nicht mehr verglichen.', t)
    else:
        lt = t - D2
        draw_row(cv, FINAL, done=set(range(6)))
        cv.text(W / 2, 80, 'Sortiert!', F('Bold', 44), GRN, 'mt')
        counter(cv, f'5 Durchläufe  ·  {NSW} Tausche')
        caption(cv, f'Fertig! Nach 5 Durchläufen und {NSW} Tauschen steht der Stundenplan richtig: von 07:50 bis 13:15.', lt)
    return cv

MERKE_T = [0.3]
for _k in range(2): MERKE_T.append(MERKE_T[-1] + lang(1.6, f'06_merke_{_k}'))
D_MERKE = max(8.0, MERKE_T[2] + lang(1.6, '06_merke_2', nach=1.2))

def s_merke(t):
    cv = C()
    cv.text(W / 2, 80, 'Merke', F('Bold', 40), TXT, 'mt')
    rows = [('Bubble Sort vergleicht immer zwei Nachbarn', 'und tauscht sie, wenn sie falsch herum stehen.'),
            ('Nach jedem Durchlauf steht das größte', 'noch unsortierte Element ganz rechts.'),
            ('Bei n Elementen braucht man', 'höchstens n − 1 Durchläufe.')]
    for k, (a, b) in enumerate(rows):
        e = eob((t - MERKE_T[k]) / 0.6)
        if e <= 0: continue
        y = 150 + k * 140; x = lerp(W, 140, e)
        cv.rect(x, y, 1000, 112, 16, fill=PANEL, outline=ACC if k < 2 else GRN, width=2)
        cv.circle(x + 56, y + 56, 30, fill=ACC if k < 2 else GRN)
        cv.text(x + 56, y + 56, str(k + 1), F('Black', 30), BG, 'mm')
        cv.text(x + 110, y + 28, a, F('SemiBold', 28), TXT)
        cv.text(x + 110, y + 64, b, F('Medium', 26), MUT)
    return cv

# ---------- Scratch-Szene ----------
LIST0 = [it[1] for it in SP]
LX, LY, LW = 1036, 112, 234
def scratch_list(cv, vals, hl=(), flash=0.0):
    rh = 40
    cv.rect(LX, LY, LW, 46 + 6 * rh + 34, 10, fill=(233, 236, 244), outline=(200, 205, 220))
    cv.text(LX + LW / 2, LY + 22, 'Meine Liste', F('Bold', 18), (60, 60, 80), 'mm')
    for k, v in enumerate(vals):
        y = LY + 46 + k * rh
        cv.text(LX + 16, y + rh / 2, str(k + 1), F('Bold', 18), (90, 90, 110), 'lm')
        fill = (252, 102, 44)
        if k in hl and flash > 0: fill = mix(fill, (40, 180, 110), flash)
        cv.rect(LX + 40, y + 5, LW - 54, rh - 10, 6, fill=fill, outline=(255, 210, 90) if k in hl else None, width=3)
        if v: cv.text(LX + 40 + (LW - 54) / 2, y + rh / 2, v, F('mono', 20), (255, 255, 255), 'mm')
    cv.text(LX + LW / 2, LY + 46 + 6 * rh + 17, 'Länge 6', F('SemiBold', 15), (90, 90, 110), 'mm')
def slot_pos(k): return (LX + 40 + (LW - 54) / 2, LY + 46 + k * 40 + 20)
VX, VW = 1036, 234
def monitor(cv, y, label, val):
    cv.rect(VX, y, VW, 44, 8, fill=(233, 236, 244), outline=(200, 205, 220))
    cv.text(VX + 10, y + 22, label, F('Bold', 14), (60, 60, 80), 'lm')
    w = max(58, cv.tw(val, F('mono', 18)) + 22)
    cv.rect(VX + VW - w - 8, y + 8, w, 28, 14, fill=(255, 140, 26))
    if val: cv.text(VX + VW - w / 2 - 8, y + 22, val, F('mono', 18), (255, 255, 255), 'mm')
MZ = 480
ZPOS = (VX + VW - 37, MZ + 22)
def flyer(cv, val, p0, p1, e):
    x = lerp(p0[0], p1[0], ease(e)); y = lerp(p0[1], p1[1], ease(e)) - 60 * math.sin(math.pi * ease(e))
    f = F('mono', 22); w = cv.tw(val, f) + 26
    cv.rect(x - w / 2, y - 18, w, 36, 18, fill=(255, 200, 60), outline=(120, 70, 0), width=2)
    cv.text(x, y, val, f, (40, 25, 0), 'mm')

PX, PY, PW = 28, 112, 1004
BW = PW - 40
def code_panel(cv, which, row=None, glow=0):
    im = blk(which, BW)
    h = im.height / SS
    cv.rect(PX, PY, PW, h + 40, 14, fill=(249, 249, 251), outline=(200, 205, 220))
    cv.paste(im, PX + 20, PY + 20)
    if row is not None:
        s = BW / BLK['cond'].width * 1.0
        rows = {'if': (4, 140), 'b1': (150, 246), 'b2': (246, 357), 'b3': (357, 455)}
        y0, y1 = rows[row]
        x0 = 4 if row == 'if' else 44
        x1 = {'if': 1468, 'b1': 1058, 'b2': 1448, 'b3': 1190}[row]
        cv.rect(PX + 20 + x0 * s - 4, PY + 20 + y0 * s * 2 / 2 - 2, (x1 - x0) * s + 8, (y1 - y0) * s + 4, 10,
                outline=(255, 214, 0), width=4)
    return PY + h + 40

SC0 = lang(6.2, '07_scratch_0', 0.3)          # Ende des Fehlversuchs
SC = [0.0]                                    # Beginn der Schritte 1-3 und der Bedingung, ab SC0
for _k in range(1, 4): SC.append(SC[-1] + lang(4.0, f'07_scratch_{_k}'))
D_SCRATCH = SC0 + SC[3] + lang(4.5, '07_scratch_4', nach=0.8)

def s_scratch(t):
    cv = C()
    cv.text(PX, 72, 'In Scratch: zwei Listenelemente tauschen', F('Bold', 30), TXT)
    vals = list(LIST0); z = ''; cap = ''; ct = 0
    hl = (0, 1)
    if t < SC0:
        code_panel(cv, 'b2')
        e = (t - 1.8) / 1.0
        if e >= 1: vals[0] = '08:00'
        scratch_list(cv, vals, hl)
        monitor(cv, 428, 'Index i', '1'); monitor(cv, MZ, 'Zwischenspeicher', '')
        if 0 < e < 1: flyer(cv, '08:00', slot_pos(1), slot_pos(0), e)
        if t > 3.0:
            cv.rect(PX, 280, 560, 60, 12, fill=(70, 22, 34), outline=RED)
            cv.text(PX + 22, 310, 'Oh nein: Die 11:30 ist weg!', F('Bold', 28), RED, 'lm')
        cap = 'Tauschen ist in Scratch knifflig. Kopieren wir einfach Element i+1 auf Platz i, wird die alte 11:30 überschrieben.'; ct = t - 0.3
    else:
        lt = t - SC0
        steps = list(zip(SC, ['b1', 'b2', 'b3', 'if']))
        row = [r for s0, r in steps if lt >= s0][-1]
        code_panel(cv, 'cond', row)
        if lt >= 1.4: z = '11:30'
        if lt >= SC[1] + 1.4: vals[0] = '08:00'
        if lt >= SC[2] + 1.4: vals[1] = '11:30'
        flash = min(1, max(0, (lt - SC[2] - 1.6) / 0.4)) if lt < SC[3] else 1
        scratch_list(cv, vals, hl, flash)
        monitor(cv, 428, 'Index i', '1'); monitor(cv, MZ, 'Zwischenspeicher', z)
        if 0.4 < lt < 1.4: flyer(cv, '11:30', slot_pos(0), ZPOS, lt - 0.4)
        if 0.4 < lt - SC[1] < 1.4: flyer(cv, '08:00', slot_pos(1), slot_pos(0), lt - SC[1] - 0.4)
        if 0.4 < lt - SC[2] < 1.4: flyer(cv, '11:30', ZPOS, slot_pos(1), lt - SC[2] - 0.4)
        caps = ['Deshalb merken wir uns Element i zuerst in einer Variablen: dem Zwischenspeicher.',
                'Jetzt dürfen wir Element i+1 nach vorne kopieren – die 11:30 ist ja gesichert.',
                'Zum Schluss kommt der gemerkte Wert auf Platz i+1. Getauscht!',
                'Und das Ganze passiert nur, falls Element i größer ist als Element i+1 – genau unsere Regel.']
        k = [s0 for s0, r in steps if lt >= s0]; cap = caps[len(k) - 1]; ct = lt - k[-1]
        nums = ['1', '2', '3']
        if lt < SC[3]:
            n = len(k)
            cv.rect(PX, 526, 300, 48, 24, fill=PANEL, outline=ACC)
            cv.text(PX + 150, 550, f'Schritt {n} von 3', F('Bold', 24), ACC, 'mm')
    caption(cv, cap, ct)
    return cv

def s_outro(t):
    cv = C()
    e = eob(t / 0.7)
    cv.circle(W / 2, 230, 110 * e + 0.1, fill=ACC)
    if t > 0.15:
        s = max(1, int(200 * min(1, eob((t - 0.15) / 0.6))))
        cv.paste(avatar('k', s), W / 2 - s / 2, 230 - s / 2)
    if t > 0.6:
        cv.text(W / 2, 380, 'Jetzt seid ihr dran!', F('Black', 52), TXT, 'mt')
    if t > 1.1:
        cv.text(W / 2, 455, 'Kampagne, System 5  ·  Arbeitsblatt B6: Bubble Sort in Scratch', F('SemiBold', 26), MUT, 'mt')
    if t > 1.6:
        cv.rect(W / 2 - 330, 515, 660, 60, 30, fill=PANEL, outline=GRN)
        cv.text(W / 2, 545, 'Nachbarn vergleichen · falsch herum → tauschen', F('Bold', 24), GRN, 'mm')
    if KI and t > 1.6: cv.text(W / 2, 640, 'Stimme KI-generiert', F('Medium', 20), MUT, 'mm')
    return cv

SCENES = [('01_title', s_title, 4.0), ('02_problem', s_problem, lang(7.5, '02_problem_0', 0.4, 0.6)),
          ('03_rule', s_rule, lang(7.5, '03_rule_0', 0.3, 0.6)),
          ('04_pass1', s_pass1, D1 + 0.2), ('05_rest', s_rest, D2 + lang(5.0, '05_rest_1', nach=0.8)), ('06_merke', s_merke, D_MERKE),
          ('07_scratch', s_scratch, D_SCRATCH), ('08_outro', s_outro, 5.0)]

# Startzeit jeder Aufnahme innerhalb ihrer Szene
TON = [('02_problem', '02_problem_0', 0.4), ('03_rule', '03_rule_0', 0.3)]
TON += [('04_pass1', f'04_pass1_{k}', e[0] + VOR) for k, e in enumerate(TL1)]
TON += [('05_rest', '05_rest_0', VOR), ('05_rest', '05_rest_1', D2 + VOR)]
TON += [('06_merke', f'06_merke_{k}', s + VOR) for k, s in enumerate(MERKE_T)]
TON += [('07_scratch', '07_scratch_0', 0.3)]
TON += [('07_scratch', f'07_scratch_{k + 1}', SC0 + s + VOR) for k, s in enumerate(SC)]

def tonplan():
    """[(id, Startzeit im Gesamtvideo)], prüft dass sich nichts überlappt."""
    off, t = {}, 0
    for nm, fn, dur in SCENES: off[nm] = t; t += round(dur * FPS) / FPS
    plan = [(i, off[nm] + s) for nm, i, s in TON if ton.clip(i)]
    ends = [s for i, s in plan[1:]] + [t]
    for (i, s), nxt in zip(plan, ends):
        assert s + ton.dauer(i) <= nxt, f'{i} überlappt den nächsten Text'
    return plan

def zusammenbauen():
    lst = OUT + 'list.txt'; stumm = OUT + 'erklaervideo_bubblesort.mp4'
    with open(lst, 'w', encoding='utf-8') as f:
        for nm, fn, dur in SCENES: f.write(f"file 'sc_{nm}.mp4'\n")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst,
                    '-c', 'copy', '-movflags', '+faststart', stumm], check=True)
    out = os.path.join(BASE, 'erklaervideo_bubblesort_3d.mp4' if DREI else 'erklaervideo_bubblesort_ki_stimme.mp4' if KI else
                       'erklaervideo_bubblesort_windows_stimme.mp4' if WIN else 'erklaervideo_bubblesort_mit_ton.mp4')
    ton.mischen(tonplan(), stumm, out)
    print(out)

def mundkurve(id_):
    """Mundöffnung 0..1 je Videobild, aus der Lautstärke der (zugeschnittenen) Aufnahme."""
    a, e, g = ton.clip(id_)
    with wave.open(ton.pfad(id_)) as w:
        sr = w.getframerate(); d = array.array('h', w.readframes(w.getnframes()))[int(a * sr):int(e * sr)]
    n = sr // FPS; roh = []
    for o in range(0, len(d), n):
        s = d[o:o + n]; roh.append(math.sqrt(sum(x * x for x in s) / len(s)))
    laut = sorted(roh)[int(len(roh) * .95)] or 1; m = 0; out = []
    for x in roh:
        z = min(1, max(0, (x / laut - .06) * 1.05)); m += (z - m) * (.65 if z > m else .45); out.append(m)
    return out

BLINZELN = [1.4, 4.3, 7.1, 7.5, 10.8, 13.9]   # Sekunden, wiederholt sich alle 16 s
def avatarbilder(nur=None):
    """Rendert den 3D-Avatar für jedes Videobild (Node, Playwright). nur = {(Szene, Bildnummer)} für Einzelbilder."""
    os.makedirs(AVDIR, exist_ok=True); serie = []; off = 0
    for nm, fn, dur in SCENES:
        anz = int(round(dur * FPS)); mund = [0.0] * (anz + 60)
        for sz, id_, start in TON:
            if sz != nm or not ton.clip(id_): continue
            for k, x in enumerate(mundkurve(id_)):
                i = round(start * FPS) + k
                if i < len(mund): mund[i] = max(mund[i], x)
        gr = {'01_title': 560, '08_outro': 400}.get(nm, 240)
        for i in range(anz):
            if nm == '06_merke' or (nur and (nm, i) not in nur): continue
            t = off + i / FPS
            serie.append(dict(datei=os.path.join(AVDIR, '%s_%05d.png' % (nm, i)), opt=dict(
                figur='k', n=gr, auf=round(mund[i], 3), lid=round(max(0, *(1 - abs(t % 16 - b) / .10 for b in BLINZELN)), 3),
                gier=round(.10 * math.sin(t * .8) + .05 * math.sin(t * 1.9 + 1), 4), nick=round(.025 * math.sin(t * 1.3) + .02 * mund[i], 4))))
        off += anz / FPS
    plan = os.path.join(AVDIR, 'serie.json')
    with open(plan, 'w', encoding='utf-8') as f: json.dump(serie, f)
    subprocess.run(['node', os.path.join(BASE, 'avatar3d', 'rendern.js'), 'serie', plan], check=True)

def fade(img, t, dur, f=0.3):
    a = min(1, t / f, (dur - t) / f)
    if a >= 1: return img
    return Image.blend(Image.new('RGB', img.size, BG), img, max(0, a))

def render(name, fn, dur):
    tmp = OUT + 'sc_%s.tmp.mp4' % name; out = OUT + 'sc_%s.mp4' % name
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp], stdin=subprocess.PIPE)
    n = int(round(dur * FPS))
    for i in range(n):
        t = i / FPS; BILD[:] = [name, i]
        p.stdin.write(fade(fn(t).frame(), t, dur).tobytes())
    p.stdin.close()
    if p.wait() == 0: os.replace(tmp, out)
    return out

if __name__ == '__main__':
    if sys.argv[1] == 'avatar': avatarbilder()
    elif sys.argv[1] == 'still':
        if DREI: avatarbilder({(x.split('@')[0], round(float(x.split('@')[1]) * FPS)) for x in sys.argv[2:]})
        for spec in sys.argv[2:]:
            nm, t = spec.split('@'); BILD[:] = [nm, round(float(t) * FPS)]; fn = dict((a, b) for a, b, c in SCENES)[nm]
            fn(float(t)).frame().save(OUT + f'still_{nm}_{t}.jpg', quality=90)
    elif sys.argv[1] == 'render':
        names = sys.argv[2:] or [s[0] for s in SCENES]
        for nm, fn, dur in SCENES:
            if nm in names: print(render(nm, fn, dur), flush=True)
    elif sys.argv[1] == 'ton': zusammenbauen()
    elif sys.argv[1] == 'plan':
        for i, s in tonplan(): print(f'{i:14s} {s:7.2f} s  Länge {ton.dauer(i):5.2f} s  +{ton.clip(i)[2]:.0f} dB')
    print('Dauer gesamt', sum(s[2] for s in SCENES))
