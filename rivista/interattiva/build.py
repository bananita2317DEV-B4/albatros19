#!/usr/bin/env python3
"""Costruisce la rivista interattiva: versione per test, per l'artifact e file unico offline."""
import base64, json, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = HERE + '/src'
PAGES = HERE + '/pages'; LO = HERE + '/lo'
THREE = os.environ.get('THREE_JS') or HERE + '/vendor/three.min.js'
FONTS = os.environ.get('FONT_DIR') or HERE + '/vendor'
meta = json.load(open(HERE + '/meta.json', encoding='utf-8'))
shell = open(SRC + '/shell.html', encoding='utf-8').read()
app = open(SRC + '/app.js', encoding='utf-8').read()
def b64(path, mime):
    return 'data:%s;base64,%s' % (mime, base64.b64encode(open(path, 'rb').read()).decode())
def assets(hi, lo):
    return json.dumps({'hi': hi, 'lo': lo, 'titles': meta['titles'], 'hot': meta['hot']}, ensure_ascii=False)
def fill(html, assets_json, three_tag, fonts_html):
    return (html.replace('<!--__FONTS__-->', fonts_html).replace('<!--__THREE__-->', three_tag)
            .replace('/*__ASSETS__*/null', assets_json).replace('/*__APP__*/', app))
def names(d): return ['%s/p%02d.webp' % (d, i) for i in range(1, 21)]
target = sys.argv[1] if len(sys.argv) > 1 else 'all'
out = HERE + '/dist'; os.makedirs(out, exist_ok=True)
if target in ('dev', 'all'):
    d = out + '/dev'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    shutil.copytree(PAGES, d + '/pages'); shutil.copytree(LO, d + '/lo'); shutil.copy(THREE, d + '/three.min.js')
    html = fill(shell, assets(names('pages'), names('lo')), '<script src="three.min.js"></script>', '')
    open(d + '/index.html', 'w', encoding='utf-8').write(html)
if target in ('artifact', 'all'):
    d = out + '/artifact'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    shutil.copytree(PAGES, d + '/pages'); shutil.copytree(LO, d + '/lo')
    fonts = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
             '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=JetBrains+Mono:wght@400;500&display=swap">')
    tag = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
    html = fill(shell, assets(names('pages'), names('lo')), tag, fonts)
    # l'artifact aggiunge da solo lo scheletro del documento: si scrive solo il contenuto
    import re
    html = re.sub(r'(?is)<!doctype[^>]*>', '', html)
    html = re.sub(r'(?is)</?(html|head|body)\b[^>]*>', '', html)
    html = re.sub(r'(?is)<meta\s+charset=[^>]*>\s*', '', html)
    html = re.sub(r'(?is)<meta\s+name="viewport"[^>]*>\s*', '', html)
    open(d + '/index.html', 'w', encoding='utf-8').write(html.strip() + '\n')
if target in ('offline', 'all'):
    hi = [b64(PAGES + '/p%02d.webp' % i, 'image/webp') for i in range(1, 21)]
    lo = [b64(LO + '/p%02d.webp' % i, 'image/webp') for i in range(1, 21)]
    ff = ('<style>@font-face{font-family:"Archivo";src:url(%s) format("woff2");font-weight:100 900;font-stretch:62%% 125%%}'
          '@font-face{font-family:"JetBrains Mono";src:url(%s) format("woff2");font-weight:100 800}</style>') % (
          b64(FONTS + '/archivo.woff2', 'font/woff2'), b64(FONTS + '/mono.woff2', 'font/woff2'))
    tag = '<script>' + open(THREE, encoding='utf-8').read().replace('</script', '<\\/script') + '</script>'
    open(out + '/Albatros19-Rivista-offline.html', 'w', encoding='utf-8').write(fill(shell, assets(hi, lo), tag, ff))
print('ok', target)
