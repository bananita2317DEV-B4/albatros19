import sys, time
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/index.html'
W, H = 390, 844
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    pg = ctx.new_page()
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:300]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)[:400]))
    pg.goto(URL)
    pg.wait_for_function("document.getElementById('load').classList.contains('off')", timeout=90000)
    pg.wait_for_timeout(800); pg.evaluate("__riv.finishIntro()"); pg.wait_for_timeout(1500)
    pg.screenshot(path='shots/m_closed.png')
    cdp = ctx.new_cdp_session(pg)
    def swipe(x0, y0, x1, y1, steps=8):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
        for i in range(1, steps + 1):
            t = i / steps
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * t, 'y': y0 + (y1 - y0) * t}]})
            pg.wait_for_timeout(40)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    # tap sulla copertina per aprire
    pg.touchscreen.tap(W * 0.6, H * 0.45)
    pg.wait_for_function("!__riv.leaves.some(l=>l.moving)", timeout=90000)
    print('K after tap (expect 1):', pg.evaluate("__riv.K"))
    pg.wait_for_timeout(1200)
    pg.screenshot(path='shots/m_open1.png')
    # swipe: trascina da destra a sinistra
    PROJ = """([i, u, v]) => { const T = window.THREE; const lf = __riv.leaves[i]; const PW = 2.1, PH = PW*1123/794;
      const p = new T.Vector3(u*PW, 0, -PH/2 + v*PH); lf.meshF.updateWorldMatrix(true,false); lf.meshF.localToWorld(p); p.project(__riv.camera);
      return [(p.x*0.5+0.5)*innerWidth, (-p.y*0.5+0.5)*innerHeight]; }"""
    x0, y0 = pg.evaluate(PROJ, [1, .8, .5]); x1, y1 = pg.evaluate(PROJ, [1, -.9, .5])
    print('swipe', round(x0), round(y0), '->', round(x1), round(y1))
    swipe(x0, y0, x1, y1)
    pg.wait_for_function("!__riv.leaves.some(l=>l.moving)", timeout=90000)
    print('K after swipe (expect 2):', pg.evaluate("__riv.K"))
    pg.wait_for_timeout(1200)
    pg.screenshot(path='shots/m_open2.png')
    # barra toolbar visibile? lightbox
    pg.click('#bLeggi'); pg.wait_for_timeout(1500); pg.screenshot(path='shots/m_lightbox.png')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    # landscape
    pg.set_viewport_size({'width': 844, 'height': 390}); pg.wait_for_timeout(2500)
    pg.screenshot(path='shots/m_landscape.png')
    print('overflow-x:', pg.evaluate("document.documentElement.scrollWidth > innerWidth"))
    print('\n'.join(logs[:20]) or 'no console errors')
    b.close()
