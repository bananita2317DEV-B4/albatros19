// uso: node shot.js file.html out.png [width height] ["js da eseguire prima dello scatto"] [attesa ms]
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const SP = path.dirname(__filename);
(async () => {
  const [,, html, out, w='1280', h='760', pre='', wait='1500'] = process.argv;
  const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, colorScheme: process.env.SCHEME||'light' });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(m.type()+': '+m.text()); });
  page.on('pageerror', e => logs.push('PAGEERROR: '+e.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r =>
    r.fulfill({ path: SP+'/vendor/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route('https://fonts.gstatic.com/**', r => r.abort());
  await page.goto('file://'+path.resolve(html));
  await page.waitForTimeout(+wait);
  if (pre) { const r = await page.evaluate(pre); if (r !== undefined) console.log('EVAL:', JSON.stringify(r)); await page.waitForTimeout(900); }
  await page.screenshot({ path: out });
  console.log(logs.length ? logs.join('\n') : 'nessun errore in console');
  await browser.close();
})();
