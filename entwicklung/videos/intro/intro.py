#!/usr/bin/env python3
"""Intro zur Kampagne „Serverausfall an der St. Landolin“ (Prolog) mit den 3D-Avataren.

python intro/intro.py still bot@3 ende@4     Einzelbilder nach build_intro/
python intro/intro.py alles                  Avatare, Bild und Ton -> intro_serverausfall.mp4
"""
import json, math, os, random, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE)
import ton, bubble as b
from bubble import W, H, SS, FPS, F, C, ACC, TXT, MUT, ORA, GRN, RED, PANEL, LINE, BG, ease, eob, lerp, mix, wrap

ton.AUFNAHME = os.path.join(BASE, 'vertonung', 'intro')
BOTROH = os.path.join(BASE, 'vertonung', 'intro_bot')
OUT = os.path.join(BASE, 'build_intro'); os.makedirs(OUT, exist_ok=True)
AVDIR = os.path.join(tempfile.gettempdir(), 'intro_avatar3d')
SR = 48000

def botstimme():
    """Windows-Stimme tiefer, mit Ringmodulation, Verzerrung und Blechhall."""
    for i in ('bot_1', 'bot_2'):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(BOTROH, i + '.wav'), '-af',
                        'aresample=48000,asetrate=48000*0.80,aresample=48000,atempo=1.18,tremolo=f=62:d=0.55,'
                        'acrusher=bits=9:mix=0.35:mode=log,aecho=0.8:0.7:18|31:0.35|0.25,highpass=f=90,lowpass=f=6500,volume=1.5,alimiter=limit=0.9',
                        '-ac', '1', '-c:a', 'pcm_s16le', os.path.join(ton.AUFNAHME, i + '.wav')], check=True)
botstimme()
TEXT = {e['id']: e['text'] for e in json.load(open(os.path.join(BASE, 'intro', 'texte_konrad.json'), encoding='utf-8'))}
SYSTEME = ['Das Schülerakten-Archiv', 'Der Stundenplan-Server', 'Die Kühlung des Serverraums', 'Die Ortsdatenbank',
           'Das Sortier-Modul', 'Die Türsteuerung', 'Der Zufallsgenerator', 'Der Wartungsroboter']
D = ton.dauer

# ---------- Hintergründe ----------
def grund(oben, gitter, kopf=True):
    im = Image.new('RGB', (W * SS, H * SS), oben); d = ImageDraw.Draw(im)
    for x in range(0, W, 40): d.line([(x * SS, 0), (x * SS, H * SS)], fill=gitter, width=SS)
    for y in range(0, H, 40): d.line([(0, y * SS), (W * SS, y * SS)], fill=gitter, width=SS)
    return im
NORMAL, DUNKEL = grund(BG, (27, 21, 38)), grund((20, 4, 8), (38, 8, 14))
def leinwand(bg=NORMAL):
    b.BGIMG = bg; return C()

BILD = ['', 0]
def figur(cv, f, cx, cy, size, ring=ACC, rand=8):
    if size < 2: return
    cv.circle(cx, cy, size / 2 + rand, fill=ring)
    im = Image.open(os.path.join(AVDIR, f'{BILD[0]}_{f}_{BILD[1]:05d}.png')).convert('RGBA').resize((int(size * SS),) * 2, Image.LANCZOS)
    cv.paste(im, cx - size / 2, cy - size / 2)

def untertitel(cv, s, lt, f=None):
    """Mitlesetext unten; mit Figur als Sprechblase."""
    if lt < 0: return
    cv.rect(24, 588, W - 48, 112, 16, fill=PANEL, outline=LINE)
    x = 60
    if f: figur(cv, f, 96, 640, 120, rand=4); cv.text(178, 602, 'Herr Konrad', F('Bold', 17), ACC); x = 178
    z = wrap(cv, s, F('Medium', 24), W - 60 - x); y = 628 if f else 644 - 16 * len(z)
    n = int(len(s) * min(1, lt / 0.7))
    for i, ln in enumerate(z):
        cv.text(x, y + i * 32, ln[:max(0, n)], F('Medium', 24), TXT); n -= len(ln) + 1

def schloss(cv, x, y, s, farbe, offen=0.0):
    """Vorhängeschloss, Mitte (x, y), Breite s."""
    by = y - s * .12 - s * .28 * offen
    cv.d.arc([(x - s * .3) * SS, (by - s * .42) * SS, (x + s * .3) * SS, (by + s * .18) * SS], 180, 360, fill=farbe, width=int(s * .13 * SS))
    for sx in (-1, 1):
        if sx == 1 and offen > .3: continue
        cv.line([(x + sx * s * .237, by - s * .12), (x + sx * s * .237, y + s * .08)], farbe, s * .13)
    cv.rect(x - s * .45, y, s * .9, s * .62, s * .12, fill=farbe)
    cv.circle(x, y + s * .28, s * .09, fill=BG)

# ---------- Szenen ----------
D_START = .5 + D('start') + 1.6
T_AUS = .5 + D('start') * .66          # „Doch plötzlich …“
def s_start(t):
    cv = leinwand()
    cv.text(W / 2, 34, 'Freitag, 07:42 Uhr · Computerraum'[:int(max(0, t) * 30)], F('Bold', 26), ACC, 'mt')
    for k in range(6):
        x, y = 125 + (k % 3) * 355, 90 + (k // 3) * 245; aus = T_AUS + [0, .25, .1, .4, .15, .55][k]
        cv.rect(x, y, 320, 190, 12, fill=(52, 44, 70), outline=LINE); cv.rect(x + 135, y + 190, 50, 22, 2, fill=(52, 44, 70)); cv.rect(x + 95, y + 210, 130, 8, 4, fill=(52, 44, 70))
        flacker = aus - .35 < t < aus and int(t * 22 + k) % 2
        if t < aus and not flacker:
            cv.rect(x + 10, y + 10, 300, 170, 6, fill=(226, 233, 246))
            cv.text(x + 160, y + 48, 'Halbjahresinformationen', F('Bold', 19), (50, 50, 80), 'mm')
            pz = min(1, .12 + .07 * k + t * .055)
            cv.text(x + 160, y + 80, f'werden gedruckt … {int(pz * 100)} %', F('Medium', 16), (90, 90, 120), 'mm')
            cv.rect(x + 40, y + 108, 240, 18, 9, fill=(200, 208, 228)); cv.rect(x + 40, y + 108, max(18, 240 * pz), 18, 9, fill=(70, 120, 230))
        else:
            cv.rect(x + 10, y + 10, 300, 170, 6, fill=(6, 6, 9))
            lt = t - T_AUS - 1.3 - k * .08
            if lt > 0 and (int(t * 13 + k * 3) % 5 or lt > 1):
                cv.text(x + 160, y + 95, 'HA HA HA', F('mono', 42), (60, 255, 130), 'mm')
    untertitel(cv, TEXT['start'], t - .4)
    return cv

B1, B2 = .9, .9 + D('bot_1') + .35
D_BOT = B2 + D('bot_2') + .9
BOTZEILEN = [(0.00, 'HAHAHA.', RED, 46), (0.30, 'ICH BIN CHAOS-BOT.', TXT, 40), (0.52, 'ICH HABE ACHT SYSTEME', TXT, 32), (0.74, 'EURES SCHULNETZES ÜBERNOMMEN.', TXT, 32)]
BOTZEILEN2 = [(0.00, 'UM SIE ZURÜCKZUBEKOMMEN,', TXT, 32), (0.25, 'MÜSST IHR DENKEN', ORA, 40), (0.42, 'WIE EIN COMPUTER.', ORA, 40), (0.70, 'DAS KÖNNT IHR NICHT.', RED, 46)]
def s_bot(t):
    cv = leinwand(DUNKEL)
    figur(cv, 'c', 300, 350, 440 * min(1.06, eob(t / .7)) if t < .7 else 440, ring=(150, 24, 34), rand=10)
    zeilen, st, d = (BOTZEILEN, B1, D('bot_1')) if t < B2 - .1 else (BOTZEILEN2, B2, D('bot_2'))
    for k, (a, s, farbe, gr) in enumerate(zeilen):
        lt = t - st - a * d
        if lt > 0: cv.text(580, 215 + k * 72, s[:int(lt * 32)], F('mono', gr * .80 if gr == 32 else gr * .9), farbe, 'lm')
    return cv

D_SYS = .4 + D('systeme') + .7
def s_systeme(t):
    cv = leinwand()
    cv.text(50, 40, 'Acht Systeme gesperrt', F('Bold', 40), TXT)
    for k, n in enumerate(SYSTEME):
        x, y = 50 + (k % 2) * 395, 112 + (k // 2) * 112; lt = t - .5 - k * .2; zu = lt > 0
        ru = 5 * math.sin(lt * 60) * max(0, 1 - lt / .25) if zu else 0
        cv.rect(x + ru, y, 375, 94, 14, fill=(62, 20, 34) if zu else (24, 66, 50), outline=RED if zu else GRN, width=2)
        schloss(cv, x + 45 + ru, y + 40, 36, RED if zu else GRN, 0 if zu else 1)
        cv.text(x + 86 + ru, y + 30, f'System {k + 1}', F('Medium', 17), MUT, 'lm'); cv.text(x + 86 + ru, y + 58, n, F('SemiBold', 18.5), TXT, 'lm')
    a = eob((t - .4 - D('systeme') * .27) / .7)
    if a > 0:
        figur(cv, 'f', lerp(1500, 1060, a), 290, 310, ring=ORA)
        cv.text(lerp(1500, 1060, a), 482, 'Herr Förderer', F('Bold', 28), ORA, 'mm'); cv.text(lerp(1500, 1060, a), 516, 'im Serverraum', F('Medium', 21), MUT, 'mm')
    untertitel(cv, TEXT['systeme'], t - .3)
    return cv

D_KON = .6 + D('konrad') + .8
def s_konrad(t):
    cv = leinwand()
    a = eob(t / .7)
    figur(cv, 'k', lerp(-300, 310, a), 310, 420)
    d = D('konrad')
    if t > .5: cv.text(590, 130, 'Herr Konrad', F('Bold', 34), ACC); cv.text(590, 176, 'am Funkgerät', F('Medium', 24), MUT)
    x = eob((t - .6 - d * .34) / .6)
    if x > 0: cv.text(lerp(1300, 590, x), 262, 'Denken wie ein Computer', F('Bold', 46), TXT)
    x = eob((t - .6 - d * .78) / .6)
    if x > 0:
        cv.rect(lerp(1300, 590, x), 350, 470, 110, 20, fill=PANEL, outline=GRN, width=3); cv.text(lerp(1300, 590, x) + 235, 405, 'Algorithmen', F('Black', 56), GRN, 'mm')
    untertitel(cv, TEXT['konrad'], t - .5)
    return cv

D_ABL = .4 + D('ablauf') + .7
SCHRITTE = [(.10, 'Erkunden', 'selbst ausprobieren'), (.30, 'Wissen', 'aus dem Terminal'), (.50, 'Üben', 'bis es sitzt'), (.62, 'Scratch-Mission', 'selbst programmieren'), (.82, 'Logbuch', 'alles festhalten')]
def s_ablauf(t):
    cv = leinwand()
    cv.text(W / 2, 70, 'So knackt ihr ein System', F('Bold', 40), TXT, 'mt')
    for k, (a, n, u) in enumerate(SCHRITTE):
        e = eob((t - .4 - a * D('ablauf')) / .5)
        if e <= 0: continue
        x, y = 40 + k * 244, lerp(420, 220, e); farbe = [ACC, (90, 160, 255), ORA, (255, 140, 60), GRN][k]
        if k: cv.line([(x - 22, y + 100), (x - 4, y + 100)], MUT, 4)
        cv.rect(x, y, 222, 210, 18, fill=PANEL, outline=farbe, width=3); cv.circle(x + 111, y + 62, 34, fill=farbe)
        cv.text(x + 111, y + 62, str(k + 1), F('Black', 34), BG, 'mm'); cv.text(x + 111, y + 132, n, F('Bold', 24), TXT, 'mm'); cv.text(x + 111, y + 168, u, F('Medium', 18), MUT, 'mm')
    untertitel(cv, TEXT['ablauf'], t - .3, 'k')
    return cv

D_CODE = .4 + D('code') + 1.3
def s_code(t):
    cv = leinwand()
    cv.text(W / 2, 70, 'Zugangscode für das nächste System', F('Bold', 40), TXT, 'mt')
    n = 5; fertig = .4 + D('code') * .95
    for k in range(n):
        lt = t - .8 - k * (fertig - 1.2) / n; x = 230 + k * 118; an = lt > 0
        s = 1 + .12 * max(0, 1 - lt / .3) if an else 1
        cv.rect(x + 50 - 50 * s, 290 - 60 * s, 100 * s, 120 * s, 16, fill=(24, 66, 50) if an else PANEL, outline=GRN if an else LINE, width=3)
        if an: cv.line([(x + 27, 292), (x + 44, 310), (x + 75, 270)], GRN, 9)
        else: cv.text(x + 50, 290, '?', F('Black', 56), MUT, 'mm')
    o = ease((t - fertig) / .4)
    cv.line([(838, 290), (890, 290)], MUT, 5)
    schloss(cv, 985, 270, 130, mix(RED, GRN, o), o)
    untertitel(cv, TEXT['code'], t - .3, 'k')
    return cv

D_END = .7 + D('ende') + 3.0
def s_ende(t):
    cv = leinwand()
    for k, (f, x, r) in enumerate([('f', 360, ORA), ('k', 640, ACC), ('c', 920, RED)]):
        e = eob((t - .1 - k * .15) / .6)
        if e > 0: figur(cv, f, x, 190, (250 if f == 'k' else 215) * e, ring=r, rand=7 * min(1, e))
    if t > .6: cv.text(W / 2, 395, 'SERVERAUSFALL', F('Black', 84), TXT, 'mm')
    if t > .9: cv.text(W / 2, 462, 'an der St. Landolin', F('Medium', 34), MUT, 'mm')
    e = eob((t - .7 - D('ende') * .62) / .5)
    if e > 0:
        p = 1 + .02 * math.sin(t * 5); w = 420 * e * p
        cv.rect(W / 2 - w / 2, 560 - 36 * e * p, w, 72 * e * p, 36 * e * p, fill=ACC)
        if e > .8: cv.d.polygon([((W / 2 - 160) * SS, 544 * SS), ((W / 2 - 160) * SS, 576 * SS), ((W / 2 - 132) * SS, 560 * SS)], fill=BG); cv.text(W / 2 + 22, 560, 'Mission starten', F('Bold', 32), BG, 'mm')
    cv.text(W / 2, 680, 'Stimmen computergeneriert (KI)', F('Medium', 18), MUT, 'mm')
    return cv

# Name, Funktion, Dauer, Sprache [(id, Start, Figur)], Figuren {f: Renderbreite}, (ab, bis) sichtbar
SZENEN = [('start', s_start, D_START, [('start', .5, '')], {}),
          ('bot', s_bot, D_BOT, [('bot_1', B1, 'c'), ('bot_2', B2, 'c')], {'c': 620}),
          ('systeme', s_systeme, D_SYS, [('systeme', .4, '')], {'f': 440}),
          ('konrad', s_konrad, D_KON, [('konrad', .6, 'k')], {'k': 600}),
          ('ablauf', s_ablauf, D_ABL, [('ablauf', .4, 'k')], {'k': 240}),
          ('code', s_code, D_CODE, [('code', .4, 'k')], {'k': 240}),
          ('ende', s_ende, D_END, [('ende', .7, 'k')], {'k': 360, 'f': 310, 'c': 310})]
def bilder(d): return int(round(d * FPS))

def avatare(nur=None):
    os.makedirs(AVDIR, exist_ok=True); serie = []; off = 0
    for nm, fn, d, spr, figs in SZENEN:
        for nr, (f, n) in enumerate(figs.items()):
            mund = [0.0] * (bilder(d) + 90)
            for id_, st, wer in spr:
                if wer == f:
                    for k, x in enumerate(b.mundkurve(id_)):
                        if round(st * FPS) + k < len(mund): mund[round(st * FPS) + k] = x
            for i in range(bilder(d)):
                if nur and (nm, i) not in nur: continue
                t = off + i / FPS + nr * 5.3; bot = f == 'c'
                lid = max(0, *(1 - abs(t % 16 - x) / .10 for x in b.BLINZELN))
                serie.append(dict(datei=os.path.join(AVDIR, f'{nm}_{f}_{i:05d}.png'), opt=dict(
                    figur=f, n=n, auf=round(mund[i], 3), lid=round(lid, 3), gier=round((.20 if bot else .10) * math.sin(t * .8) + .05 * math.sin(t * 1.9 + 1), 4),
                    nick=round(.03 * math.sin(t * 1.3) + (.05 if bot else .02) * mund[i], 4))))
        off += bilder(d) / FPS
    plan = os.path.join(AVDIR, 'serie.json'); json.dump(serie, open(plan, 'w', encoding='utf-8'))
    subprocess.run(['node', os.path.join(BASE, 'avatar3d', 'rendern.js'), 'serie', plan], check=True)

def stoerung(im, t, d):
    """Bildstörung beim Auftritt und Abgang des Bots: verschobene Streifen, Farbversatz."""
    st = max(0, 1 - t / .7, 1 - (d - t) / .35, .5 if 0 <= (t - B2 + .3) < .22 else 0)
    if st <= 0: return im
    rnd = random.Random(int(t * 15)); a = np.array(im)
    for _ in range(int(14 * st)):
        y = rnd.randrange(H - 50); h = rnd.randrange(4, 46); a[y:y + h] = np.roll(a[y:y + h], rnd.randrange(-90, 90), axis=1)
    v = int(9 * st); a[:, :, 0] = np.roll(a[:, :, 0], v, axis=1); a[:, :, 2] = np.roll(a[:, :, 2], -v, axis=1)
    return Image.fromarray(a)

def einzelbild(nm, fn, d, i):
    BILD[:] = [nm, i]; t = i / FPS; im = fn(t).frame()
    if nm == 'bot': return stoerung(im, t, d)
    if nm == 'start' and d - t < .3: return im
    return b.fade(im, t, d)

def ton_mischen(ziel):
    ges = sum(bilder(s[2]) for s in SZENEN) / FPS; n = int(ges * SR) + SR; spur = np.zeros(n); fx = np.zeros(n); rng = np.random.default_rng(5)
    def rein(sp, t, x): i = int(t * SR); m = min(len(x), n - i); sp[i:i + m] += x[:m]
    def zeit(d): return np.arange(int(d * SR)) / SR
    def glocke(f, d, v): z = zeit(d); return v * np.sin(2 * np.pi * f * z) * np.exp(-z * 5) * np.minimum(1, z * 200)
    off = {}; t = 0
    for nm, fn, d, spr, figs in SZENEN:
        off[nm] = t
        for id_, st, wer in spr:
            a, e, g = ton.clip(id_)
            roh = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', f'{a:.3f}', '-t', f'{e - a:.3f}', '-i', ton.pfad(id_), '-af',
                                  f'highpass=f=80,volume={g:.1f}dB', '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], check=True, stdout=subprocess.PIPE).stdout
            x = np.frombuffer(roh, np.float32).astype(float); pegel = np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)); x = x * (.13 / pegel)
            r = int(.03 * SR); x[:r] *= np.linspace(0, 1, r); x[-r:] *= np.linspace(1, 0, r); rein(spur, t + st, x)
        t += bilder(d) / FPS
    z = zeit(1.1); rein(fx, T_AUS, .16 * np.sin(2 * np.pi * np.cumsum(420 * np.exp(-z * 2.6) + 30) / SR) * (1 - z / 1.1))         # Strom weg
    z = zeit(D_BOT + .4); dr = sum(np.sin(2 * np.pi * f * z + p) / k for k, (f, p) in enumerate([(55, 0), (55.6, 1), (82.5, 2), (110.4, .5)], 1))
    rein(fx, off['bot'] - .2, .035 * dr * np.minimum(1, z * 2) * np.minimum(1, (z[-1] - z) * 2) * (1 + .3 * np.sin(2 * np.pi * .7 * z)))   # Brummen
    for st, d in [(0, .5), (B2 - .3, .2), (D_BOT - .3, .3)]:                                                                     # Störgeräusch
        z = zeit(d); rein(fx, off['bot'] + st, .07 * np.repeat(rng.uniform(-1, 1, len(z) // 12 + 1), 12)[:len(z)] * (np.sin(2 * np.pi * 17 * z) > 0) * (1 - z / d))
    for k in range(8): z = zeit(.09); rein(fx, off['systeme'] + .5 + k * .2, .10 * np.sin(2 * np.pi * (170 - 5 * k) * z) * np.exp(-z * 45))    # Schlösser
    f_ = .4 + D('code') * .95
    for k in range(5): rein(fx, off['code'] + .8 + k * (f_ - 1.2) / 5, glocke(523 * 2 ** (k * 2 / 12), .5, .035))
    for k, f in enumerate([523, 659, 784]): rein(fx, off['code'] + f_ + k * .07, glocke(f, 1.0, .05))
    for k, f in enumerate([262, 392, 523, 659, 784]): rein(fx, off['ende'] + .7 + D('ende') + .1 + k * .10, glocke(f, 2.2, .055))
    x = np.clip(spur + fx, -1, 1)[:int(ges * SR)]; x[-SR // 2:] *= np.linspace(1, 0, SR // 2)
    import wave
    with wave.open(ziel, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())

def rendern():
    stumm, wav, aus = os.path.join(OUT, 'stumm.mp4'), os.path.join(OUT, 'ton.wav'), os.path.join(BASE, 'intro_serverausfall.mp4')
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264',
                          '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', stumm], stdin=subprocess.PIPE)
    for nm, fn, d, spr, figs in SZENEN:
        for i in range(bilder(d)): p.stdin.write(einzelbild(nm, fn, d, i).tobytes())
        print(nm, f'{d:.1f} s', flush=True)
    p.stdin.close(); assert p.wait() == 0
    ton_mischen(wav)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', stumm, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000',
                    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', aus], check=True)
    print(aus)

if __name__ == '__main__':
    if sys.argv[1] == 'still':
        wahl = [(x.split('@')[0], round(float(x.split('@')[1]) * FPS)) for x in sys.argv[2:]]; avatare(set(wahl))
        for nm, i in wahl:
            s = next(s for s in SZENEN if s[0] == nm); einzelbild(nm, s[1], s[2], i).save(os.path.join(OUT, f'still_{nm}_{i:05d}.jpg'), quality=90)
    elif sys.argv[1] == 'alles': avatare(); rendern()
    print('Dauer', round(sum(s[2] for s in SZENEN), 1), 's')
