import sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1100, 'height': 680})
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:300]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)[:400]))
    pg.on('requestfailed', lambda r: logs.append('REQFAIL: ' + r.url[:120]))
    pg.goto(URL)
    pg.wait_for_function("document.getElementById('load').classList.contains('off')", timeout=90000)
    pg.wait_for_timeout(800); pg.evaluate("__riv.finishIntro()"); pg.wait_for_timeout(1200)
    pg.screenshot(path='shots/o_closed.png')
    pg.keyboard.press('ArrowRight')
    pg.wait_for_function("!__riv.leaves.some(l=>l.moving)", timeout=90000)
    pg.keyboard.press('ArrowRight')
    pg.wait_for_function("!__riv.leaves.some(l=>l.moving)", timeout=90000)
    print('K (expect 2):', pg.evaluate('__riv.K'))
    pg.wait_for_timeout(2500)
    pg.screenshot(path='shots/o_open.png')
    print('fonts:', pg.evaluate("[...document.fonts].map(f=>f.family+':'+f.status).join(', ')"))
    print('\n'.join(logs[:20]) or 'no console errors')
    b.close()
