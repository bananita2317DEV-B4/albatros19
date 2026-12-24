const { chromium } = require('playwright'); const path=require('path');
const SP=path.dirname(__filename);
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:640,height:400}});
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:SP+'/vendor/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('file://'+SP+'/albatros19.html'); await page.waitForTimeout(1500);
  console.log(await page.evaluate(()=>{ const al=window.__albatros, A=AL; const r0=A.anim.canopy.rotation.z; al.setMode('cruise'); al.settle(); al.setCanopy(false); al.settle(); const r1=A.anim.canopy.rotation.z; return {r0,r1,open:al.state.canopyOpen}; }));
  await page.waitForTimeout(2500);
  console.log(await page.evaluate(()=>AL.anim.canopy.rotation.z));
  await browser.close();
})();
