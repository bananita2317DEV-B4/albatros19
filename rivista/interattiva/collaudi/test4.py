import sys, time
from playwright.sync_api import sync_playwright
W, H = 1100, 680
PROJ = """([i, u, v]) => { const T = window.THREE; const lf = __riv.leaves[i]; const PW = 2.1, PH = PW*1123/794;
  const p = new T.Vector3(u*PW, 0, -PH/2 + v*PH); lf.meshF.updateWorldMatrix(true,false); lf.meshF.localToWorld(p); p.project(__riv.camera);
  const cam = __riv.camera; const vo = cam.view; 
  return [(p.x*0.5+0.5)*innerWidth, (-p.y*0.5+0.5)*innerHeight]; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text[:300]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)[:400]))
    pg.goto('http://localhost:8765/index.html')
    pg.wait_for_function("document.getElementById('load').classList.contains('off')", timeout=60000)
    pg.wait_for_timeout(800); pg.evaluate("__riv.finishIntro()"); pg.wait_for_timeout(1200)
    # hotspot sulla copertina: riga "Idrogeno, batterie e sole" (pagina 7)
    x, y = pg.evaluate(PROJ, [0, .5, .752 + .0185])
    print('click at', round(x), round(y))
    pg.mouse.click(x, y)
    pg.wait_for_function("!__riv.leaves.some(l=>l.moving)", timeout=90000)
    print('K after cover hotspot (expect 3):', pg.evaluate("__riv.K"))
    pg.wait_for_timeout(1500)
    pg.screenshot(path='shots/h_after_hotspot.png')
    # luci e viste
    pg.evaluate("__riv.cycleLight()"); pg.wait_for_timeout(5000); pg.screenshot(path='shots/h_tramonto.png')
    pg.evaluate("__riv.cycleLight()"); pg.wait_for_timeout(5000); pg.screenshot(path='shots/h_notte.png')
    pg.evaluate("__riv.cycleLight()"); pg.evaluate("__riv.cycleView()"); pg.wait_for_timeout(4500); pg.screenshot(path='shots/h_alto.png')
    pg.evaluate("__riv.cycleView()"); pg.wait_for_timeout(4500); pg.screenshot(path='shots/h_orizzonte.png')
    pg.evaluate("__riv.cycleView()")
    pg.click('#bLeggi'); pg.wait_for_timeout(1500); pg.screenshot(path='shots/h_lightbox.png')
    pg.keyboard.press('Escape')
    print('\n'.join(logs[:20]) or 'no console errors')
    b.close()
