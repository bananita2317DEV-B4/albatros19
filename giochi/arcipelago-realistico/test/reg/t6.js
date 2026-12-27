const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage(); const errs=[];
  page.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(0,3).join('|')));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.click('#go'); await page.waitForTimeout(500);
  await page.evaluate(()=>{ const g=__game; document.getElementById('port').classList.add('hide'); g.startMission(g.MIS.find(x=>x.id==='m2')); const to=g.MS.to; g.B.x=to.berth.x-to.out[0]*30; g.B.z=to.berth.z-to.out[1]*30; g.B.psi=to.th; g.GAME.dockArmed=true; });
  for(let i=0;i<30;i++)await page.evaluate(()=>__game.tick(0.05,true));
  console.log(await page.evaluate(()=>({p:document.getElementById('prompt').textContent,hid:document.getElementById('prompt').className,can:__game.CAN.open,kmh:__game.B.kmh})));
  await page.screenshot({path:'s_dockprompt.png'});
  await page.keyboard.press('e'); 
  for(let i=0;i<60;i++)await page.evaluate(()=>__game.tick(0.05,true));
  console.log(await page.evaluate(()=>({mode:__game.GAME.mode,res:document.getElementById('r-h').textContent,stars:document.getElementById('r-s').textContent,docked:__game.GAME.docked})));
  await page.screenshot({path:'s_docked.png'});
  await page.click('#r-go'); await page.waitForTimeout(600);
  console.log(await page.evaluate(()=>({mode:__game.GAME.mode,port:document.getElementById('p-n').textContent,cred:document.getElementById('p-cr').textContent})));
  // rifornimento e officina
  await page.evaluate(()=>{__game.EN.bat*=0.4;__game.EN.h2*=0.5;}); await page.click('[data-tab=fuel]'); await page.waitForTimeout(200); console.log(await page.evaluate(()=>[...document.querySelectorAll('#p-body button')].map(b=>b.textContent+(b.disabled?'(x)':'')).join(' | '))); await page.click('[data-act=buy][data-k=all]'); console.log(await page.evaluate(()=>({bat:__game.EN.bat,h2:__game.EN.h2,cr:__game.SAVE().credits}))); await page.click('[data-tab=yard]'); console.log(await page.evaluate(()=>[...document.querySelectorAll('#p-body button')].map(b=>(b.dataset.k||'')+':'+b.textContent+(b.disabled?'(x)':'')).join(' | '))); await page.click('[data-act=up][data-k=rad]'); 
  console.log(await page.evaluate(()=>({sav:__game.SAVE().credits,up:__game.SAVE().up,radar:__game.EQ.radar})));
  await page.click('#p-sail'); await page.waitForTimeout(500);
  console.log(await page.evaluate(()=>({mode:__game.GAME.mode,docked:__game.GAME.docked})));
  console.log(errs);
  await browser.close();
})();
