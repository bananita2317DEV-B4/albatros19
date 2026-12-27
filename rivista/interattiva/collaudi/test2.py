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
    pg.wait_for_timeout(800); pg.evaluate("__riv.finishIntro()"); pg.wait_for_timeout(1500)
    pg.screenshot(path='shots/d_closed.png')
    # girata con scatti a vari avanzamenti
    pg.evaluate("__riv.setK(1)")
    done = set()
    t0 = time.time()
    while time.time() - t0 < 90:
        p = pg.evaluate("__riv.leaves[0].p")
        for th in (.3, .55, .8):
            if p >= th and th not in done:
                pg.screenshot(path=f'shots/e_flip_{int(th*100)}.png'); done.add(th)
        if not pg.evaluate("__riv.leaves[0].moving"): break
        pg.wait_for_timeout(60)
    print('flip shots', sorted(done), 'p=', pg.evaluate("__riv.leaves[0].p"))
    pg.wait_for_timeout(1500)
    # trascinamento con il mouse: afferra il foglio destro e tira a sinistra
    pg.evaluate("__riv.setK(2)"); pg.wait_for_function("!__riv.leaves[1].moving", timeout=60000); pg.wait_for_timeout(1200)
    pg.mouse.move(760, 300); pg.mouse.down()
    for i in range(1, 9):
        pg.mouse.move(760 - i * 55, 300 + i * 4); pg.wait_for_timeout(120)
    pg.screenshot(path='shots/f_drag.png')
    print('drag state p=', pg.evaluate("__riv.leaves[2].p"), 'drag', pg.evaluate("__riv.leaves[2].drag"))
    pg.mouse.up(); pg.wait_for_function("!__riv.leaves[2].moving", timeout=60000)
    print('after release K=', pg.evaluate("__riv.K"))
    print('\n'.join(logs[:20]) or 'no console errors')
    b.close()
