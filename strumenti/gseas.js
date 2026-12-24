const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename); const GD=SP+'/game';
const srv=http.createServer((q,r)=>{ const f=GD+decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/rotta.html'); fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':f.endsWith('.json')?'application/json':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}); r.end(d); }); }).listen(8125);
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1}); const page=await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERROR: '+e.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:SP+'/vendor/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('http://localhost:8125/'); await page.waitForFunction(()=>!document.querySelector('#go').disabled,{timeout:90000});
  await page.screenshot({path:SP+'/site/img/game_menu.jpg',type:'jpeg',quality:82});
  for(const k of ['calmo','mosso','agitato','tempesta','notte']){
    await page.evaluate(()=>{ if(__game.GAME.mode!=='menu')__game.toMenu(); });
    await page.click('#seas .sea[data-k='+k+']'); await page.click('#go');
    await page.evaluate(()=>{ __game.B.tp=0.58; for(let i=0;i<30*14;i++)__game.tick(1/30,true); });
    await page.waitForTimeout(2200);
    await page.screenshot({path:SP+'/site/img/game_'+k+'.jpg',type:'jpeg',quality:82});
    console.log('ok',k, await page.evaluate(()=>JSON.stringify({kmh:Math.round(__game.B.kmh),hull:Math.round(__game.B.hull)})));
  }
  await browser.close(); srv.close();
})().catch(e=>{console.log('ERR',e.message); process.exit(1);});
