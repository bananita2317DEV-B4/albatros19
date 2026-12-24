const { chromium } = require('playwright'); const path=require('path');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1440,height:900}})).newPage(); const errs=[];
  page.on('pageerror',e=>errs.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+__dirname+'/Albatros19-sito.html#gioco'); await page.waitForTimeout(9000);
  let g=null; for(const f of page.frames()){ if(f!==page.mainFrame() && await f.evaluate(()=>!!document.getElementById('go')).catch(()=>false)){ g=f; break; } }
  console.log('go btn:', await g.evaluate(()=>document.getElementById('go').textContent));
  await g.click('#go'); await g.waitForTimeout(800);
  await g.focus('body').catch(()=>{});
  await page.keyboard.press('v'); await g.waitForTimeout(400);
  console.log('want dopo V:', await g.evaluate(()=>window.__game.CAN.want), 'pulsante', await g.getAttribute('#b-can','aria-pressed'));
  await g.waitForTimeout(3000); console.log('rot', await g.evaluate(()=>window.__game.spin.canopy.rotation.z));
  console.log('errori', errs);
  await browser.close();
})();
