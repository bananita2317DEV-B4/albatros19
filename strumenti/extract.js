const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const SP = path.dirname(__filename);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport:{width:900,height:600} })).newPage();
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r =>
    r.fulfill({ path: SP+'/vendor/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route('https://fonts.gstatic.com/**', r => r.abort());
  await page.goto('file://'+SP+'/albatros19.html');
  await page.waitForTimeout(2500);
  const out = await page.evaluate(()=>{
    const A=window.AL;
    const info=A.INFO;
    const parts=A.PARTS.map(p=>({id:p.id,name:p.name,layer:p.layer,mass:p.mass,x:p.x}));
    return {info, parts, data: JSON.parse(JSON.stringify(window.__albatros.data||{})), layers:[...document.querySelectorAll('#layers label')].map(l=>({id:(l.querySelector('input')||{}).dataset?.layer||'',t:l.textContent.trim()}))};
  });
  fs.writeFileSync(SP+'/site/data/raw_extract.json', JSON.stringify(out,null,1));
  console.log(Object.keys(out.info).length, out.parts.length, Object.keys(out.data));
  await browser.close();
})();
