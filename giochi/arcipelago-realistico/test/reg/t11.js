const { chromium, devices } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1}); const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.screenshot({path:'s_mob_title.png'});
  await page.tap('#go'); await page.waitForTimeout(500); await page.screenshot({path:'s_mob_port.png'});
  await page.tap('#p-sail'); await page.waitForTimeout(500);
  await page.evaluate(()=>{ const g=__game; g.GAME.auto=()=>{g.B.tp=0.5;}; for(let i=0;i<120;i++)g.tick(0.05,true); g.tick(0.016,false); });
  await page.waitForTimeout(500); await page.screenshot({path:'s_mob_play.png'}); console.log(errs);
  await browser.close();
})();
