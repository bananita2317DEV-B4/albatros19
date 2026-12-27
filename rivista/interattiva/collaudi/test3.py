import sys, time
from playwright.sync_api import sync_playwright
W, H = 1100, 680
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:300]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)[:400]))
    pg.goto('http://localhost:8765/index.html')
    pg.wait_for_function("document.getElementById('load').classList.contains('off')", timeout=60000)
    pg.wait_for_timeout(800); pg.evaluate("__riv.finishIntro()"); pg.wait_for_timeout(1800)
    pg.screenshot(path='shots/g_closed.png')
    pg.evaluate("__riv.setK(4)")
    pg.wait_for_function("!__riv.leaves.some(l=>l.moving)", timeout=90000); pg.wait_for_timeout(1800)
    pg.screenshot(path='shots/g_open4.png')
    # drag backward: grab the left page and pull right
    pg.mouse.move(330, 330); pg.mouse.down()
    for i in range(1, 6):
        pg.mouse.move(330 + i * 70, 330 + i * 3); pg.wait_for_timeout(150)
    pg.screenshot(path='shots/g_drag_back.png')
    print('p', pg.evaluate("__riv.leaves[3].p"))
    pg.mouse.up(); pg.wait_for_function("!__riv.leaves.some(l=>l.moving)", timeout=90000)
    print('K after drag back', pg.evaluate("__riv.K"))
    print('\n'.join(logs[:20]) or 'no console errors')
    b.close()
