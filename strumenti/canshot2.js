const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename); const GD=SP+'/game';
const srv=http.createServer((q,r)=>{ const f=GD+decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/rotta.html'); fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':f.endsWith('.json')?'application/json':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}); r.end(d); }); }).listen(8124);
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const page=await (await browser.newContext({viewport:{width:1100,height:640}})).newPage();
  page.on('pageerror',e=>console.log('PAGEERROR: '+e.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:SP+'/vendor/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('http://localhost:8124/'); await page.waitForTimeout(6000);
  await page.click('#go'); await page.waitForTimeout(800);
  await page.evaluate(()=>{ const g=window.__game; g.GAME.cam=2; g.B.tp=0.4; });
  await page.waitForTimeout(6000);
  console.log('km/h',await page.evaluate(()=>Math.round(window.__game.B.kmh)),'near',await page.evaluate(()=>window.__game.camera?window.__game.camera.near:'n/a'));
  await page.screenshot({path:SP+'/shots/old_cockpit.png'});
  await browser.close(); srv.close();
})().catch(e=>{console.log('ERR',e.message); process.exit(1);});
