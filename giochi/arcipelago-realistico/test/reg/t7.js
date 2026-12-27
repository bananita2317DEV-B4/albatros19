const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage();
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  console.log(JSON.stringify(await page.evaluate(([x,z])=>{ const g=__game; return {ports:g.PORTS.map(p=>[p.name,Math.round(p.px),Math.round(p.pz),Math.round(p.appr.x),Math.round(p.appr.z)]), isl:g.ISL.map(i=>[i.n,Math.round(i.x),Math.round(i.z),Math.round(i.R)]), near:g.OBST.filter(o=>Math.hypot(o.x-x,o.z-z)<400).map(o=>[o.t,Math.round(o.x),Math.round(o.z),o.r]), sd:[[0,0],[100,0],[-100,0],[0,100],[0,-100]].map(d=>g.landSd(x+d[0],z+d[1]))}; },[600,390])));
  await browser.close();
})();
