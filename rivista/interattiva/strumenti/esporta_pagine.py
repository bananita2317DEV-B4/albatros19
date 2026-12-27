#!/usr/bin/env python3
"""Converte le venti pagine PNG della rivista statica nelle immagini usate dalla rivista 3D:
pages/pNN.webp (1191 x 1685) per la lettura da vicino e lo/pNN.webp (512 px di larghezza) per la vista da lontano.

Prima: python3 grafica/strumenti/genera_html.py --png
Poi, dalla radice del repository: python3 rivista/interattiva/strumenti/esporta_pagine.py
"""
import glob, os
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = sorted(glob.glob(os.path.join(ROOT, 'rivista/statica/png/*.png')))
OUT = os.path.join(ROOT, 'rivista/interattiva')
assert len(SRC) == 20, 'servono 20 pagine PNG, trovate %d' % len(SRC)
os.makedirs(OUT + '/pages', exist_ok=True); os.makedirs(OUT + '/lo', exist_ok=True)
for i, f in enumerate(SRC, 1):
    im = Image.open(f).convert('RGB')
    im.save('%s/pages/p%02d.webp' % (OUT, i), 'WEBP', quality=86, method=6)
    lo = im.resize((512, round(512 * im.height / im.width)), Image.LANCZOS)
    lo.save('%s/lo/p%02d.webp' % (OUT, i), 'WEBP', quality=72, method=6)
    print(i, os.path.basename(f), im.size)
