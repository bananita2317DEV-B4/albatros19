const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1}); const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+__dirname+'/Albatros19-Arcipelago.html'); await page.waitForTimeout(8000);
  await page.screenshot({path:'s_sb_mob_title.png'});
  await page.tap('#sbox'); await page.waitForTimeout(600);
  await page.evaluate(()=>{ const g=__game; g.GAME.auto=()=>{g.B.tp=0.4;}; for(let i=0;i<120;i++)g.tick(0.05,true); g.GAME.auto=null; g.tick(0.016,false); });
  await page.waitForTimeout(500); await page.screenshot({path:'s_sb_mob_play.png'});
  await page.tap('#b-sb'); await page.waitForTimeout(500); await page.evaluate(()=>__game.tick(0.016,false)); await page.waitForTimeout(300);
  await page.screenshot({path:'s_sb_mob_drawer.png'});
  await page.tap('#sb-wx .opt[data-w="0.95"]'); await page.tap('#sb-tq .opt[data-h="17.8"]');
  await page.evaluate(()=>{ for(let i=0;i<30;i++)__game.tick(0.05,true); __game.tick(0.016,false); });
  await page.tap('#sb-x'); await page.waitForTimeout(500); await page.screenshot({path:'s_sb_mob_storm.png'});
  console.log('drawer hidden', await page.evaluate(()=>document.querySelector('#sb').classList.contains('hide')), errs);
  await browser.close();
})();
