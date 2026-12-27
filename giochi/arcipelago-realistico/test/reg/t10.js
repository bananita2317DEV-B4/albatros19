const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage(); const errs=[];
  page.on('pageerror',e=>errs.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.click('#go'); await page.waitForTimeout(400);
  const shot=async(name,setup,ticks,cam)=>{ await page.evaluate(([setup,ticks,cam])=>{ const g=__game,B=g.B; document.getElementById('port').classList.add('hide'); document.getElementById('res').classList.add('hide'); B.hull=100; g.EN.bat=g.EQ.batCap; g.EN.h2=g.EQ.h2Cap; (new Function('g','B',setup))(g,B); for(let i=0;i<ticks;i++)g.tick(0.05,true); if(cam!==undefined)g.GAME.cam=cam; },[setup,ticks,cam]); await page.waitForTimeout(300); await page.evaluate(()=>__game.tick(0.016,false)); await page.waitForTimeout(500); await page.screenshot({path:name}); };
  // regata partenza
  await shot('s_a_regata.png',"g.startMission(g.MIS.find(x=>x.id==='m5')); g.GAME.auto=()=>{ if(g.MS&&g.MS.go){B.tp=0.85; g.CTL.steerKey=0;} };",110,0);
  // faro di notte
  await shot('s_a_faro.png',"g.startMission(g.MIS.find(x=>x.id==='m8')); const gt=g.MS.gates[0]; const lh=g.LH.slice().sort((a,b)=>Math.hypot(a.x-gt.x,a.z-gt.z)-Math.hypot(b.x-gt.x,b.z-gt.z))[0]; B.x=gt.x+(gt.x-lh.x)*0.9; B.z=gt.z+(gt.z-lh.z)*0.9; B.psi=Math.atan2(lh.z-B.z,lh.x-B.x)+0.5; g.GAME.auto=()=>{ if(g.MS&&g.MS.go){B.tp=0.15; g.CTL.steerKey=0;} };",80,0);
  // tempesta
  await shot('s_a_tempesta.png',"g.startMission(g.MIS.find(x=>x.id==='m10')); g.GAME.auto=()=>{B.tp=0.3; g.CTL.steerKey=0;};",300,0);
  console.log(errs);
  await browser.close();
})();
