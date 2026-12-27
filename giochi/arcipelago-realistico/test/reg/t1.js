const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage(); const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(0,3).join('|')));
  page.on('console',m=>{ if(m.type()==='error'&&!/ERR_FAILED|fonts/.test(m.text()))errs.push('CONSOLE '+m.text()); });
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(12000);
  console.log('go:', await page.evaluate(()=>document.getElementById('go').textContent), 'errs', errs.slice(0,6));
  await page.screenshot({path:'s_title.png'});
  console.log('mode', await page.evaluate(()=>window.__game&&window.__game.GAME.mode), 'rocks', await page.evaluate(()=>window.__game&&window.__game.nRocks), 'ships', await page.evaluate(()=>window.__game&&window.__game.SHIPS.length));
  await browser.close();
})();
