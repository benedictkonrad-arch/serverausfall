"""Sprachaufnahmen: Länge messen, Stille am Rand abschneiden, Tonspur mischen."""
import array, math, os, subprocess, wave

BASE = os.path.dirname(os.path.abspath(__file__))
AUFNAHME = os.path.join(BASE, 'vertonung', 'aufnahme')
WIN = 0.05          # Messfenster in s
PAD_A, PAD_E = 0.15, 0.30   # Reserve vor/nach der erkannten Sprache
ZIEL_DB = -20       # Sprachpegel je Aufnahme vor der Gesamtlautheit
_cache = {}

def pfad(id_): return os.path.join(AUFNAHME, id_ + '.wav')

def clip(id_):
    """(Anfang, Ende, Verstärkung in dB) der Sprache in der Aufnahme, None wenn sie fehlt."""
    if id_ in _cache: return _cache[id_]
    if not os.path.exists(pfad(id_)):
        _cache[id_] = None; return None
    with wave.open(pfad(id_)) as w:
        assert w.getsampwidth() == 2 and w.getnchannels() == 1, id_ + ': bitte 16 Bit mono'
        sr = w.getframerate(); a = array.array('h', w.readframes(w.getnframes()))
    n = int(sr * WIN); r = []
    for o in range(0, len(a) - n + 1, n):
        s = a[o:o + n:4]
        r.append(math.sqrt(sum(v * v for v in s) / len(s)) / 32768)
    so = sorted(r); noise, loud = so[int(len(r) * .1)], so[int(len(r) * .9)]
    thr = min(max(noise * 3, loud * .05), loud * .5)
    on = [i for i, v in enumerate(r) if v > thr]
    total = len(a) / sr
    start = max(0, on[0] * WIN - PAD_A); end = min(total, (on[-1] + 1) * WIN + PAD_E)
    gain = max(0, min(26, ZIEL_DB - 20 * math.log10(max(loud, 1e-5))))
    _cache[id_] = (start, end, gain)
    return _cache[id_]

def dauer(id_):
    c = clip(id_)
    return c[1] - c[0] if c else 0.0

def mischen(plan, video, out):
    """plan = [(id, Startzeit im Video)]; hängt die Tonspur ohne Neukodierung des Bildes an."""
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', video]; fl = []
    for k, (id_, t) in enumerate(plan, 1):
        a, e, g = clip(id_); d = e - a; ms = round(t * 1000)
        cmd += ['-i', pfad(id_)]
        fl.append(f'[{k}:a]atrim={a:.3f}:{e:.3f},asetpts=PTS-STARTPTS,aresample=48000,highpass=f=80,'
                  f'afade=t=in:d=0.03,afade=t=out:st={d - 0.05:.3f}:d=0.05,volume={g:.1f}dB,adelay={ms}:all=1[a{k}]')
    fl.append(''.join(f'[a{k}]' for k in range(1, len(plan) + 1)) +
              f'amix=inputs={len(plan)}:normalize=0:duration=longest,alimiter=limit=0.8:level=0,'
              'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,apad[ton]')
    cmd += ['-filter_complex', ';'.join(fl), '-map', '0:v', '-map', '[ton]', '-c:v', 'copy',
            '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out]
    subprocess.run(cmd, check=True)
