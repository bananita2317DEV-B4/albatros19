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
  await page.evaluate(()=>{ const g=window.__game; g.GAME.cam=3; g.orbit.az=g.B.psi+Math.PI+0.9; g.orbit.el=0.32; g.orbit.r=17; });
  await page.waitForTimeout(1200);
  const rot=()=>page.evaluate(()=>window.__game.spin.canopy.rotation.z);
  console.log('aperta rot',await rot()); await page.screenshot({path:SP+'/shots/can_open.png',clip:{x:250,y:120,width:600,height:400}});
  await page.keyboard.press('v'); await page.waitForTimeout(3500);
  console.log('chiusa rot',await rot()); await page.screenshot({path:SP+'/shots/can_closed.png',clip:{x:250,y:120,width:600,height:400}});
  await page.keyboard.press('v'); await page.waitForTimeout(300);
  // prova in gioco: parte, apre/chiude col tasto V, sopra 40 chiude da sola
  console.log('in gioco want',await page.evaluate(()=>window.__game.CAN.want));
  await page.keyboard.press('v'); await page.waitForTimeout(300); console.log('dopo V want',await page.evaluate(()=>window.__game.CAN.want), 'btn',await page.getAttribute('#b-can','aria-pressed'));
  await page.keyboard.press('v'); await page.waitForTimeout(300); console.log('dopo V di nuovo want',await page.evaluate(()=>window.__game.CAN.want));
  await page.evaluate(()=>{ const g=window.__game; g.B.tp=0.5; });
  for(let i=0;i<40;i++){ await page.waitForTimeout(500); const s=await page.evaluate(()=>({k:Math.round(window.__game.B.kmh),w:window.__game.CAN.want})); if(s.k>45){ console.log('a',s.k,'km/h want',s.w); break; } }
  await page.keyboard.press('v'); await page.waitForTimeout(300);
  console.log('V a >40 km/h: want',await page.evaluate(()=>window.__game.CAN.want),'alert:',await page.evaluate(()=>document.getElementById('alert').textContent));
  await browser.close(); srv.close();
})().catch(e=>{console.log('ERR',e.message); process.exit(1);});
