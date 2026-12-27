"""Assembla Albatros19-Arcipelago-Realistico.html: un unico file che funziona offline.
Uso: python3 build.py
"""
import os
D = os.path.dirname(os.path.abspath(__file__))
head = open(D + '/src/head.html', encoding='utf-8').read()
three = open(D + '/vendor/three.min.js', encoding='utf-8').read()
js = ''.join(open(D + '/src/' + f, encoding='utf-8').read() + '\n' for f in ['a1.js', 'g1.js', 'g2.js', 'a2.js', 'a3.js', 'g3.js', 'a4.js', 'a5.js'])
data = open(D + '/data/albatros.json', encoding='utf-8').read()
for name, txt in (('three', three), ('sorgenti', js), ('modello', data)):
    assert '</script' not in txt, name
out = head + '<script id="albatros-data" type="application/json">' + data + '</script>\n<script>' + three + '</script>\n<script>\n' + js + '</script>\n</body></html>\n'
open(D + '/Albatros19-Arcipelago-Realistico.html', 'w', encoding='utf-8').write(out)
print(len(out), 'byte')
