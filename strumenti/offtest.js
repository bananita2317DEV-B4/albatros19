const { chromium } = require('playwright'); const path=require('path');
const SP=path.dirname(__filename); const URL='file://'+SP+'/Albatros19-sito.html';
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await ctx.newPage(); const errs=[], net=[];
  page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  page.on('console',m=>{ if(m.type()==='error')errs.push('console: '+m.text().slice(0,160)); });
  await page.route(/^https?:/,r=>{ net.push(r.request().url().slice(0,80)); r.abort(); });
  const t0=Date.now();
  await page.goto(URL+'#home'); await page.waitForTimeout(2500);
  console.log('load ms',Date.now()-t0);
  const imgs=await page.evaluate(()=>[...document.querySelectorAll('img')].map(i=>({s:(i.getAttribute('src')||'').slice(0,20),w:i.naturalWidth})).filter(x=>!x.w).length);
  console.log('imgs senza pixel:',imgs,'su',await page.locator('img').count());
  await page.screenshot({path:SP+'/shots/off_home.png'});
  // componenti
  await page.evaluate(()=>{location.hash='#componenti'}); await page.waitForTimeout(1500);
  console.log('componenti righe:', await page.locator('#p-list > *').count());
  // modello
  await page.evaluate(()=>{location.hash='#modello'}); await page.waitForTimeout(9000);
  const fr=page.frames().find(f=>f!==page.mainFrame()&&f.url().includes('srcdoc')) || page.frames()[1];
  console.log('frames', page.frames().map(f=>f.url().slice(0,30)));
  const ready=await page.evaluate(()=>typeof MODEL_READY!=='undefined'?MODEL_READY:'n/a'); console.log('MODEL_READY',ready);
  if(fr){ console.log('albatros parts', await fr.evaluate(()=>window.__albatros&&window.__albatros.parts&&window.__albatros.parts.length).catch(e=>e.message.slice(0,60))); }
  await page.screenshot({path:SP+'/shots/off_modello.png'});
  // gioco
  await page.evaluate(()=>{location.hash='#gioco'}); await page.waitForTimeout(9000);
  const g=page.frames().find(f=>f!==page.mainFrame());
  console.log('game loading overlay:', g? await g.evaluate(()=>{ const e=document.querySelector('#load, .load, #loading'); return e? (getComputedStyle(e).display+' '+(e.textContent||'').trim().slice(0,40)):'nessun overlay'; }).catch(e=>e.message.slice(0,60)):'no frame');
  await page.screenshot({path:SP+'/shots/off_gioco.png'});
  // video
  await page.evaluate(()=>{location.hash='#video'}); await page.waitForTimeout(2500);
  console.log('video src:', await page.evaluate(()=>{const v=document.getElementById('vid'); return (v.currentSrc||v.src).slice(0,30)+' poster='+(v.poster||'').slice(0,22); }));
  const vsize=await page.evaluate(async()=>{ const v=document.getElementById('vid'); const r=await fetch(v.src); return (await r.blob()).size; }).catch(e=>'err '+e.message.slice(0,50));
  console.log('video blob bytes', vsize, 'atteso 13586360');
  console.log('richieste di rete tentate:', net.length, [...new Set(net.map(u=>u.split('/')[2]))]);
  console.log('ERRORI', errs.length); errs.slice(0,8).forEach(e=>console.log(' ',e));
  await browser.close();
})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
