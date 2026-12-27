const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage();
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.click('#go'); await page.waitForTimeout(400); await page.click('#p-sail'); await page.waitForTimeout(500);
  const out=await page.evaluate(()=>{ const g=__game, B=g.B; const res=[]; g.WX.mode='fixed'; g.WX.fixed=0.9; g.updateWeather(0,true);
    for(const rel of [0,90,180]) for(const tp of [0.15,0.25,0.4,0.6,0.9]){ B.x=0;B.z=-2500;B.psi=2.45+Math.PI+rel*Math.PI/180; B.v=0; B.hull=100; B.vx=B.vz=0; g.EN.bat=424; g.CAN.want=false;
      // lascia assestare
      g.GAME.auto=()=>{B.tp=tp; g.CTL.steerKey=0;}; for(let i=0;i<400;i++)g.tick(0.05,true); const h0=B.hull; let gs=0,n=0,mg=0; for(let i=0;i<1200;i++){ g.tick(0.05,true); gs+=B.g;n++; mg=Math.max(mg,B.g);} res.push({rel,tp,kmh:Math.round(B.kmh),hs:+g.SEA.hs.toFixed(2),lossPerMin:+((h0-B.hull)).toFixed(1),gAvg:+(gs/n).toFixed(2),gMax:+mg.toFixed(2),comf:Math.round(B.comfort)}); }
    return res; });
  for(const r of out)console.log(JSON.stringify(r));
  await browser.close();
})();
