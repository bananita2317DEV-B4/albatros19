const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:1280,height:720}}); const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{ if(m.type()==='error')errs.push('console:'+m.text()); });
  await page.route(/^https?:/,r=>r.abort()); await page.addInitScript(()=>{ try{ localStorage.setItem('albatros19-realistico-gfx',JSON.stringify({q:0,look:0,refl:false,bloom:false,rays:false,flare:false,shadow:false,ao:false,fxaa:false,grass:false,fov:false})); }catch(e){} });
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  const log=(...a)=>console.log(...a);
  log('sbox enabled', await page.evaluate(()=>!document.querySelector('#sbox').disabled));
  await page.screenshot({path:'s_sb_title.png'});
  const save0=await page.evaluate(()=>JSON.stringify(__game.SAVE()));
  await page.click('#sbox'); await page.waitForTimeout(600);
  const st=()=>page.evaluate(()=>({mode:__game.GAME.mode,sb:__game.GAME.sb,x:Math.round(__game.B.x),z:Math.round(__game.B.z),tod:+__game.WX.tod.toFixed(2),storm:+__game.WX.storm.toFixed(2),wxmode:__game.WX.mode,rate:__game.WX.rate,bat:Math.round(__game.EN.bat),batCap:Math.round(__game.EQ.batCap),hull:Math.round(__game.B.hull),radar:__game.EQ.radar,drawer:!document.querySelector('#sb').classList.contains('hide'),hud:!document.querySelector('#hud').classList.contains('hide'),title:!document.querySelector('#title').classList.contains('hide')}));
  log('start',JSON.stringify(await st()));
  await page.evaluate(()=>{ const g=__game; g.GAME.auto=()=>{g.B.tp=0.5;}; for(let i=0;i<200;i++)g.tick(0.05,true); g.GAME.auto=null; g.tick(0.016,false); });
  await page.waitForTimeout(500); await page.evaluate(()=>__game.tick(0.016,false)); await page.waitForTimeout(300);
  log('sailing',JSON.stringify(await st()));
  await page.screenshot({path:'s_sb_drawer.png'});
  // time buttons
  await page.click('#sb-tq .opt[data-h="22.5"]'); await page.waitForTimeout(300);
  log('night',JSON.stringify(await st()));
  await page.evaluate(()=>{ for(let i=0;i<20;i++)__game.tick(0.05,true); __game.tick(0.016,false); }); await page.waitForTimeout(500); await page.screenshot({path:'s_sb_night.png'});
  // storm
  await page.click('#sb-wx .opt[data-w="0.95"]'); await page.waitForTimeout(300);
  await page.click('#sb-tq .opt[data-h="12.5"]'); await page.waitForTimeout(300);
  await page.evaluate(()=>{ for(let i=0;i<30;i++)__game.tick(0.05,true); __game.tick(0.016,false); }); await page.waitForTimeout(500); await page.screenshot({path:'s_sb_storm.png'});
  log('storm',JSON.stringify(await st()));
  // sliders
  await page.evaluate(()=>{ const t=document.querySelector('#sb-tod'); t.value=18.4; t.dispatchEvent(new Event('input',{bubbles:true})); t.dispatchEvent(new Event('change',{bubbles:true})); });
  await page.evaluate(()=>{ const t=document.querySelector('#sb-st'); t.value=0.2; t.dispatchEvent(new Event('input',{bubbles:true})); t.dispatchEvent(new Event('change',{bubbles:true})); });
  await page.evaluate(()=>{ for(let i=0;i<10;i++)__game.tick(0.05,true); });
  log('sliders',JSON.stringify(await st()));
  // rate fast
  await page.click('#sb-rate .opt[data-r="400"]'); const t0=await page.evaluate(()=>__game.WX.tod); await page.evaluate(()=>{ for(let i=0;i<100;i++)__game.tick(0.05,true); }); const t1=await page.evaluate(()=>__game.WX.tod); log('fast tod',t0.toFixed(2),'->',t1.toFixed(2));
  await page.click('#sb-rate .opt[data-r="0"]'); const t2=await page.evaluate(()=>__game.WX.tod); await page.evaluate(()=>{ for(let i=0;i<100;i++)__game.tick(0.05,true); }); log('stopped tod', t2.toFixed(2), (await page.evaluate(()=>__game.WX.tod)).toFixed(2));
  await page.click('#sb-rate .opt[data-r="24"]');
  // teleports
  const opts=await page.evaluate(()=>[...document.querySelectorAll('#sb-tp option')].map(o=>o.value+':'+o.textContent)); log('teleport opts',opts.join(' | '));
  for(const v of ['p:1','l:0','l:2','i:6','s:0','p:3']){ await page.selectOption('#sb-tp',v); await page.click('#sb-go'); await page.waitForTimeout(100); const r=await page.evaluate(()=>{ const g=__game; return {x:Math.round(g.B.x),z:Math.round(g.B.z),sd:Math.round(g.landSd(g.B.x,g.B.z)),clear:g.ptClear?g.ptClear(g.B.x,g.B.z,30):null}; }); log('tp',v,JSON.stringify(r)); }
  // collisions toggle, ships
  await page.selectOption('#sb-tp','l:0'); await page.click('#sb-go');
  await page.click('#sb-tg .opt[data-k="ships"]'); log('ships vis', await page.evaluate(()=>__game.scene.children.some(c=>false)), await page.evaluate(()=>__game.DYN.length));
  await page.click('#sb-tg .opt[data-k="ships"]');
  // invulnerable: slam into the island
  await page.evaluate(()=>{ const g=__game; const I=g.ISL[7]; g.GAME.auto=()=>{ g.B.tp=1; }; });
  await page.evaluate(()=>{ for(let i=0;i<400;i++)__game.tick(0.05,true); __game.GAME.auto=null; });
  log('after rush inv', JSON.stringify(await st()));
  await page.click('#sb-tg .opt[data-k="inv"]'); await page.click('#sb-tg .opt[data-k="inf"]');
  await page.evaluate(()=>{ const g=__game; g.B.hull=100; g.EN.bat=100; const I=g.ISL[7]; g.resetBoat; });
  // teleport at porto 0 and refuel at berth
  await page.selectOption('#sb-tp','p:2'); await page.click('#sb-go');
  await page.evaluate(()=>{ const g=__game, p=g.PORTS[2]; g.EN.bat=50; g.EN.h2=50; g.B.hull=40; Object.assign(g.B,{x:p.berth.x-20*Math.cos(p.berth.psi)*0,z:p.berth.z,psi:p.berth.psi,v:0,vx:0,vz:0,kmh:0}); g.B.x=p.berth.x+10; g.B.z=p.berth.z; for(let i=0;i<4;i++)g.tick(0.05,true); });
  log('prompt', await page.evaluate(()=>document.querySelector('#prompt').textContent+' hidden='+document.querySelector('#prompt').classList.contains('hide')));
  await page.keyboard.press('e'); await page.waitForTimeout(100);
  log('refuel', JSON.stringify(await st()));
  // keyboard B toggle
  await page.keyboard.press('b'); await page.waitForTimeout(100); log('B closes', (await st()).drawer); await page.keyboard.press('b'); await page.waitForTimeout(100); log('B opens', (await st()).drawer);
  // pause -> exit
  await page.keyboard.press('p'); await page.waitForTimeout(200);
  log('pause buttons tow hidden', await page.evaluate(()=>document.querySelector('#tow').classList.contains('hide')), 'sb-exit hidden', await page.evaluate(()=>document.querySelector('#sb-exit').classList.contains('hide')));
  await page.screenshot({path:'s_sb_pause.png'});
  await page.click('#sb-exit'); await page.waitForTimeout(500);
  log('exit',JSON.stringify(await st()));
  await page.waitForTimeout(500); await page.screenshot({path:'s_sb_title2.png'});
  const save1=await page.evaluate(()=>JSON.stringify(__game.SAVE()));
  log('save unchanged', save0===save1, 'ls save?', await page.evaluate(()=>localStorage.getItem('albatros19-arcipelago-v1')!==null));
  log('sandbox prefs', await page.evaluate(()=>localStorage.getItem('albatros19-arcipelago-sandbox')));
  // normal game still works
  await page.click('#go'); await page.waitForTimeout(500);
  log('port open', JSON.stringify(await st()), await page.evaluate(()=>({up:__game.SAVE().up,batCap:__game.EQ.batCap,bat:__game.EN.bat})));
  await page.click('#p-sail'); await page.waitForTimeout(400);
  log('playing', JSON.stringify(await st()), 'sb-btn hidden', await page.evaluate(()=>document.querySelector('#b-sb').classList.contains('hide')));
  log('ERRS',errs);
  await browser.close();
})();
