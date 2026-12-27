const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1000,height:560}})).newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.click('#go'); await page.waitForTimeout(400); await page.click('#p-sail'); await page.waitForTimeout(400);
  for(const [name,want] of [['closed',false],['open',true]]){
    await page.evaluate((want)=>{ const g=__game; g.CAN.want=want; g.CAN.open=want?1:0; g.GAME.cam=3; g.orbit.az=g.B.psi+Math.PI/2+0.35; g.orbit.el=0.22; g.orbit.r=15; for(let i=0;i<4;i++)g.tick(0.05,true); g.tick(0.016,false); },want);
    await page.waitForTimeout(400); await page.evaluate(()=>__game.tick(0.016,false)); await page.waitForTimeout(300);
    console.log(name, await page.evaluate(()=>__game.spin.canopy.rotation.z));
    await page.screenshot({path:'s_can_'+name+'.png',clip:{x:200,y:130,width:600,height:300}});
  }
  console.log(errs); await browser.close();
})();
