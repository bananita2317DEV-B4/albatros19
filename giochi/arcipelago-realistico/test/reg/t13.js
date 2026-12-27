const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1100,height:620}})).newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.click('#go'); await page.waitForTimeout(400); await page.click('#p-sail'); await page.waitForTimeout(400);
  for(const [name,want,tp] of [['aperta',true,0.1],['chiusa',false,0.5]]){
    await page.evaluate(([want,tp])=>{ const g=__game; g.CAN.want=want; g.CAN.open=want?1:0; g.GAME.cam=2; g.GAME.auto=()=>{g.B.tp=tp;}; for(let i=0;i<60;i++)g.tick(0.05,true); g.tick(0.016,false); },[want,tp]);
    await page.waitForTimeout(500); await page.evaluate(()=>__game.tick(0.016,false)); await page.waitForTimeout(300);
    await page.screenshot({path:'s_cock_'+name+'.png'});
  }
  console.log(errs); await browser.close();
})();
