const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage(); const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(0,4).join('|')));
  page.on('console',m=>{ if(m.type()==='error'&&!/ERR_FAILED|fonts/.test(m.text()))errs.push('CONSOLE '+m.text()); });
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(9000);
  await page.click('#go'); await page.waitForTimeout(1500);
  await page.screenshot({path:'s_port.png'});
  console.log('mode',await page.evaluate(()=>__game.GAME.mode),'errs',errs);
  for(const t of ['fuel','yard','rest','log']){ await page.click('[data-tab='+t+']'); await page.waitForTimeout(300); await page.screenshot({path:'s_port_'+t+'.png'}); }
  await page.click('[data-tab=missions]');
  await page.click('[data-act=start][data-id=m1]'); await page.waitForTimeout(1500);
  console.log('mode',await page.evaluate(()=>__game.GAME.mode),'gates',await page.evaluate(()=>__game.MS.gates.map(g=>[Math.round(g.x),Math.round(g.z)])));
  await page.screenshot({path:'s_start.png'});
  console.log('errs',errs);
  await browser.close();
})();
