import sys, time, json
from playwright.sync_api import sync_playwright
W, H = int(sys.argv[1]) if len(sys.argv) > 1 else 1100, int(sys.argv[2]) if len(sys.argv) > 2 else 680
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:300]) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)[:400]))
    pg.goto('http://localhost:8765/index.html')
    pg.wait_for_function("document.getElementById('load').classList.contains('off')", timeout=60000)
    pg.wait_for_timeout(1500)
    pg.evaluate("__riv.finishIntro()")
    pg.wait_for_timeout(2500)
    pg.screenshot(path='shots/a_closed.png')
    pg.evaluate("__riv.setK(1)")
    pg.wait_for_timeout(500)
    pg.screenshot(path='shots/b_flip_mid.png')
    pg.wait_for_function("!__riv.leaves[0].moving", timeout=60000)
    pg.wait_for_timeout(2500)
    pg.screenshot(path='shots/c_open1.png')
    print('K', pg.evaluate("__riv.K"))
    print('\n'.join(logs[:20]) or 'no console errors')
    b.close()
