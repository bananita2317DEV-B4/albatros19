const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage(); const errs=[];
  page.on('pageerror',e=>errs.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.click('#go'); await page.waitForTimeout(500);
  const r=await page.evaluate(()=>{ const g=__game; const m=g.MIS.find(x=>x.id==='m6'); document.getElementById('port').classList.add('hide'); g.startMission(m); const S=g.MS; const to=S.to;
    // teletrasporto: fase 1 direttamente
    S.phase=1; S.hold=7; if(S.bobj)S.bobj.visible=false; S.bShip.visible=false; g.B.x=to.appr.x; g.B.z=to.appr.z; g.B.psi=Math.atan2(to.berth.z-to.appr.z,to.berth.x-to.appr.x);
    const ang=(a,b)=>{ let d=a-b; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; return d; }; const log=[];
    g.GAME.auto=(dt)=>{ const B=g.B; const dist=Math.hypot(to.berth.x-B.x,to.berth.z-B.z); const d=ang(Math.atan2(to.berth.z-B.z,to.berth.x-B.x),B.psi); g.CTL.steerKey=Math.max(-1,Math.min(1,d*3)); B.tp=dist>400?0.35:(dist>150?0.2:(dist>70?0.08:0)); if(dist<70)g.CAN.want=true; if(dist<44&&B.kmh<6&&g.CAN.open>0.8)g.dockNow(to); };
    for(let i=0;i<1600;i++){ g.tick(0.05,true); if(i%40===0)log.push([Math.round(i*0.05),Math.round(g.B.x-to.berth.x),Math.round(g.B.z-to.berth.z),Math.round(g.B.kmh),Math.round(g.B.hull),+g.B.psi.toFixed(2),g.GAME.mode]); if(g.GAME.mode!=='play')break; }
    return log; });
  console.log(r.map(x=>x.join(',')).join('\n')); console.log(errs);
  await browser.close();
})();
