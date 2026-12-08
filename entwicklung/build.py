"""Baut ../index.html aus src.html und den Datendateien.
Aufruf (im Ordner entwicklung):  python build.py  [Zieldatei]"""
import os, sys
H = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(H, 'src.html'), encoding='utf8').read()
for i in [198, 202, 203]:
    s = s.replace(f'@@DATA{i}@@', open(os.path.join(H, f'data{i}.txt'), encoding='utf8').read())
ziel = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'index.html')
open(ziel, 'w', encoding='utf8').write(s)
print('gebaut:', os.path.abspath(ziel), round(len(s) / 1e6, 1), 'MB')
