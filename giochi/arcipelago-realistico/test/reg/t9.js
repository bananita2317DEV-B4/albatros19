const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage();
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.click('#go'); await page.waitForTimeout(400);
  const r=await page.evaluate(()=>{ const g=__game,B=g.B; document.getElementById('port').classList.add('hide'); g.startMission(g.MIS.find(x=>x.id==='m9')); const S=g.MS; const out=[]; out.push(['start',B.x|0,B.z|0,+B.psi.toFixed(2),g.GAME.docked,g.GAME.mode,S.cx|0,S.cz|0]);
    const P=g.PORTS[2]; out.push(['port',P.px|0,P.pz|0,P.out,P.berth,P.perp]);
    for(const [name,tp,st,n] of [['straight',0.4,0,100],['left',0.4,-1,60],['right',0.4,1,60]]){ g.GAME.auto=()=>{B.tp=tp; g.CTL.steerKey=st;}; for(let i=0;i<n;i++)g.tick(0.05,true); out.push([name,B.x|0,B.z|0,+B.psi.toFixed(2),+B.kmh.toFixed(1),B.hull|0]); }
    return out; });
  for(const l of r)console.log(JSON.stringify(l));
  await browser.close();
})();
