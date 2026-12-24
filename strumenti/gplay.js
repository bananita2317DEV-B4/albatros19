const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename); const GD=SP+'/game';
const srv=http.createServer((q,r)=>{ const f=GD+decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/rotta.html'); fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':f.endsWith('.json')?'application/json':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}); r.end(d); }); }).listen(8124);
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=await browser.newContext({viewport:{width:960,height:540},deviceScaleFactor:1}); const page=await ctx.newPage(); const logs=[];
  page.on('console',m=>{ const t=m.text(); if((m.type()==='error'||m.type()==='warning')&&!/ERR_FAILED|fonts\.g|GL Driver|GPU stall|swiftshader/i.test(t)) logs.push(m.type()+': '+t); }); page.on('pageerror',e=>logs.push('PAGEERROR: '+e.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:SP+'/vendor/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('http://localhost:8124/'); await page.waitForFunction(()=>!document.querySelector('#go').disabled,{timeout:60000});
  const R=async(n,f)=>{ const r=await page.evaluate(f); console.log((r.ok?'OK   ':'FAIL ')+n+(r.d?' — '+r.d:'')); };
  await R('pulsante Parti attivo', ()=>({ok:document.querySelector('#go').textContent==='Parti'}));
  // sceglie "Agitato" con il click vero
  await page.click('#seas .sea[data-k=agitato]'); await R('selezione mare', ()=>({ok:__game.SEA.k==='agitato'&&document.querySelector('#seas .sea[aria-checked=true]').dataset.k==='agitato'}));
  await page.click('#go'); await R('avvio partita', ()=>({ok:__game.GAME.mode==='play'&&!document.querySelector('#hud').classList.contains('hide')&&document.querySelector('#menu').classList.contains('hide')}));
  await page.keyboard.down('w'); await page.waitForTimeout(2500); await page.keyboard.up('w');
  await R('tasto W alza la manetta', ()=>({ok:__game.B.tp>0.05,d:'tp='+__game.B.tp.toFixed(2)}));
  await page.keyboard.down('d'); await page.waitForTimeout(1200); await R('tasto D sterza', ()=>({ok:Math.abs(__game.B.steer)>0.2,d:'steer='+__game.B.steer.toFixed(2)})); await page.keyboard.up('d');
  await page.keyboard.press('3'); await R('tasto 3 sprint', ()=>({ok:__game.B.tp===1}));
  await page.keyboard.press('c'); await R('tasto C camera', ()=>({ok:__game.GAME.cam===1,d:'cam='+__game.GAME.cam}));
  await page.keyboard.press('p'); await R('pausa', ()=>({ok:__game.GAME.mode==='pause'&&!document.querySelector('#pause').classList.contains('hide')}));
  await page.click('#resume'); await R('riprendi', ()=>({ok:__game.GAME.mode==='play'}));
  await page.keyboard.press(' '); await R('spazio ferma', ()=>({ok:__game.B.tp===0}));
  await page.click('#b-pau'); await page.click('#quit'); await R('torna al menu', ()=>({ok:__game.GAME.mode==='menu'&&!document.querySelector('#menu').classList.contains('hide')}));
  await page.check('#free'); await page.click('#go'); await R('navigazione libera', ()=>({ok:__game.GAME.free&&document.querySelector('#guide').classList.contains('hide')}));
  await page.evaluate(()=>{ __game.B.tp=1; for(let i=0;i<900;i++)__game.tick(1/30,true); }); await R('libera: nessun danno', ()=>({ok:__game.B.hull===100&&__game.B.energy===100,d:'kmh '+Math.round(__game.B.kmh)}));
  await R('NaN assenti', ()=>{ const B=__game.B; return {ok:Object.values(B).every(v=>typeof v!=='number'||isFinite(v))}; });
  console.log(logs.length?'FAIL console: '+logs.join(' | '):'OK   console pulita'); await browser.close(); srv.close();
})().catch(e=>{console.log('ERR',e.message); process.exit(1);});
