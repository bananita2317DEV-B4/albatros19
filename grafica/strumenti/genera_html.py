#!/usr/bin/env python3
"""Trasforma i sorgenti dei poster e della rivista statica (.dc.html, pensati per la piattaforma
di pubblicazione) in pagine HTML che si aprono da sole con un doppio clic.

- sostituisce i riferimenti /_blob/<id> con le immagini di grafica/immagini (mappa-id.json)
- carica i caratteri da grafica/fonts invece che da Google Fonts
- toglie lo script di piattaforma

Uso, dalla radice del repository:
    python3 grafica/strumenti/genera_html.py            # scrive poster/html e rivista/statica/html
    python3 grafica/strumenti/genera_html.py --png      # scrive anche le immagini PNG (serve Playwright)
"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MAPPA = json.load(open(os.path.join(ROOT, 'grafica/immagini/mappa-id.json')))
FONTS = """<style>
@font-face{font-family:'Archivo';src:url(%(f)s/archivo.woff2) format('woff2');font-weight:100 900;font-stretch:62%% 125%%;font-style:normal}
@font-face{font-family:'Source Serif 4';src:url(%(f)s/serif.woff2) format('woff2');font-weight:200 900;font-style:normal}
@font-face{font-family:'Source Serif 4';src:url(%(f)s/serif-italic.woff2) format('woff2');font-weight:200 900;font-style:italic}
@font-face{font-family:'JetBrains Mono';src:url(%(f)s/mono.woff2) format('woff2');font-weight:100 800;font-style:normal}
</style>"""

# nome cartella, dimensioni pagina in pixel, fattore di scala per le immagini PNG
SET = [
    ('poster', 1123, 1587, 1.5),
    ('rivista/statica', 794, 1123, 1.5),
]


def converti(src, prefisso):
    src = src.replace('<script src="./support.js"></script>', '')
    src = re.sub(r'<link[^>]+googleapis[^>]*>', '', src)
    src = re.sub(r'/_blob/([0-9a-f]{32})',
                 lambda m: prefisso + 'grafica/immagini/' + MAPPA.get(m.group(1), 'MANCANTE-' + m.group(1)), src)
    src = src.replace('</head>', FONTS % {'f': prefisso + 'grafica/fonts'} + '</head>')
    src = re.sub(r'<script type="text/x-dc".*?</script>', '', src, flags=re.S)
    return src


def main():
    png = '--png' in sys.argv
    pw = None
    if png:
        from playwright.sync_api import sync_playwright
        pw = sync_playwright().start()
        browser = pw.chromium.launch()
    for cartella, w, h, scala in SET:
        base = os.path.join(ROOT, cartella)
        canvas = json.load(open(os.path.join(base, 'sorgenti/canvas.json'), encoding='utf-8'))
        profondita = len(cartella.split('/')) + 1          # html/ è una cartella più in basso
        prefisso = '../' * (profondita + 0)
        os.makedirs(os.path.join(base, 'html'), exist_ok=True)
        if png:
            os.makedirs(os.path.join(base, 'png'), exist_ok=True)
        for i, nome in enumerate(canvas['order'], 1):
            stem = nome.replace('.dc.html', '')
            src = open(os.path.join(base, 'sorgenti', nome), encoding='utf-8').read()
            out = os.path.join(base, 'html', '%02d-%s.html' % (i, stem))
            open(out, 'w', encoding='utf-8').write(converti(src, prefisso))
            if png:
                ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scala)
                pg = ctx.new_page()
                pg.goto('file://' + out)
                pg.evaluate('document.fonts.ready')
                pg.wait_for_timeout(300)
                rotte = pg.evaluate('[...document.images].filter(i=>!i.complete||i.naturalWidth===0).length')
                pg.screenshot(path=os.path.join(base, 'png', '%02d-%s.png' % (i, stem)))
                print(cartella, i, stem, 'immagini rotte:', rotte)
                ctx.close()
            else:
                print(cartella, i, stem)
    if png:
        browser.close(); pw.stop()


if __name__ == '__main__':
    main()
