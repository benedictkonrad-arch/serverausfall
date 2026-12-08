#!/usr/bin/env python3
"""Spricht neue Texte mit der nachgebildeten Stimme von Herrn Konrad (Chatterbox Multilingual, komplett offline).

python stimme.py texte.json zielordner [id ...]    texte.json = [{"id": ..., "text": ...}, ...]

Nur mit Einverständnis von Herrn Konrad verwenden; Videos als KI-Stimme kennzeichnen.
"""
import json, os, subprocess, sys, time, unicodedata, wave
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer
import ton

MODELL = os.path.join(os.path.expanduser('~'), 'Tools', 'chatterbox')
ton.AUFNAHME = os.path.join(ton.BASE, 'vertonung', 'stimmprobe')
PROBE = ['stimmprobe_1', 'stimmprobe_2', 'stimmprobe_3']    # Aufnahmen, aus denen die Stimmprobe besteht
SR, START, STOP = 24000, 6561, 6562
TEMP, MIN_P, REP, EXAG = 0.7, 0.05, 1.3, 0.5
TOKEN_PRO_S = 25

def stimmprobe():
    """Aufnahmen ohne Randstille, auf gleichen Pegel gebracht, als float32 mit 24 kHz."""
    teile = []
    for id_ in PROBE:
        a, e, g = ton.clip(id_)
        roh = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', f'{a:.3f}', '-t', f'{e - a:.3f}', '-i', ton.pfad(id_),
                              '-af', f'highpass=f=70,volume={g:.1f}dB', '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'],
                             check=True, stdout=subprocess.PIPE).stdout
        teile.append(np.frombuffer(roh, np.float32))
    return np.clip(np.concatenate(teile), -1, 1)

class Stimme:
    def __init__(self):
        def s(n): return ort.InferenceSession(os.path.join(MODELL, 'onnx', n + '.onnx'), providers=['CPUExecutionProvider'])
        self.enc, self.emb, self.lm, self.dec = s('speech_encoder'), s('embed_tokens'), s('language_model_q4'), s('conditional_decoder')
        self.tok = Tokenizer.from_file(os.path.join(MODELL, 'tokenizer.json'))
        self.ref = self.merkmale(stimmprobe())

    def merkmale(self, audio): return self.enc.run(None, {'audio_values': audio[None].astype(np.float32)})

    def ids(self, text):
        t = unicodedata.normalize('NFKD', text.lower())
        return np.array([self.tok.encode('[de]' + t).ids], np.int64)

    def versuch(self, text, seed):
        """Ein Durchgang; gibt (Audio, sauber beendet) zurück."""
        rng = np.random.default_rng(seed)
        cond, prompt, xvec, feat = self.ref
        ids = self.ids(text)
        pos = np.where(ids >= START, 0, np.arange(ids.shape[1])[None] - 1).astype(np.int64)
        ex = np.array([EXAG], np.float32)
        x = np.concatenate([cond, self.emb.run(None, {'input_ids': ids, 'position_ids': pos, 'exaggeration': ex})[0]], axis=1)
        names = [i.name for i in self.lm.get_inputs() if i.name.startswith('past_key_values')]
        past = {n: np.zeros((1, 16, 0, 64), np.float32) for n in names}
        n, out, fertig = x.shape[1], [START], False
        for i in range(int(TOKEN_PRO_S * (4 + len(text) / 8))):
            logits, *pres = self.lm.run(None, {'inputs_embeds': x, 'attention_mask': np.ones((1, n), np.int64), **past})
            l = logits[0, -1].astype(np.float64)
            u = np.unique(out); l[u] = np.where(l[u] < 0, l[u] * REP, l[u] / REP)
            p = np.exp((l - l.max()) / TEMP); p /= p.sum()
            p[p < MIN_P * p.max()] = 0; p /= p.sum()
            t = int(rng.choice(len(p), p=p))
            if t == STOP: fertig = True; break
            out.append(t); past = dict(zip(names, pres)); n += 1
            x = self.emb.run(None, {'input_ids': np.array([[t]], np.int64), 'position_ids': np.array([[i + 1]], np.int64), 'exaggeration': ex})[0]
        sp = np.array([[t for t in out[1:] if t < START]], np.int64)
        wav = self.dec.run(None, {'speech_tokens': np.concatenate([prompt, sp], axis=1), 'speaker_embeddings': xvec, 'speaker_features': feat})[0]
        return np.squeeze(wav), fertig

    def aehnlichkeit(self, wav):
        a, b = self.ref[2].ravel(), self.merkmale(wav)[2].ravel()
        return float(a @ b / np.linalg.norm(a) / np.linalg.norm(b))

    def sprich(self, text, versuche=3):
        """Wiederholt mit anderem Startwert, wenn der Satz nicht sauber endet oder das Tempo unplausibel ist."""
        for seed in range(1, versuche + 1):
            wav, fertig = self.versuch(text, seed)
            tempo = len(text) / (len(wav) / SR)
            if fertig and 8 <= tempo <= 24: return wav, seed, True
        return wav, seed, False

def speichern(pfad, wav):
    with wave.open(pfad, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(wav, -1, 1) * 32767).astype('<i2').tobytes())

if __name__ == '__main__':
    texte = json.load(open(sys.argv[1], encoding='utf-8')); ziel = sys.argv[2]; nur = sys.argv[3:]
    os.makedirs(ziel, exist_ok=True)
    t0 = time.time(); st = Stimme(); print(f'Modell geladen in {time.time() - t0:.0f} s', flush=True)
    for e in texte:
        if nur and e['id'] not in nur: continue
        t0 = time.time(); wav, seed, ok = st.sprich(e['text'])
        speichern(os.path.join(ziel, e['id'] + '.wav'), wav)
        print(f"{e['id']}: {len(wav) / SR:.1f} s Ton in {time.time() - t0:.0f} s, Versuch {seed}, "
              f"Stimmähnlichkeit {st.aehnlichkeit(wav):.2f}{'' if ok else '  ACHTUNG: bitte anhören, Ende/Tempo auffällig'}", flush=True)
