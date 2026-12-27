const { chromium } = require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage(); const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(0,4).join('|')));
  page.on('console',m=>{ if(m.type()==='error'&&!/ERR_FAILED|fonts/.test(m.text()))errs.push('CONSOLE '+m.text()); });
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.click('#go'); await page.waitForTimeout(800);
  await page.click('[data-act=start][data-id=m1]'); await page.waitForTimeout(500);
  // autopilota
  const r=await page.evaluate(()=>{ const g=__game; const log=[]; g.GAME.auto=(dt)=>{ const S=g.MS; if(!S)return; const gt=S.gates?S.gates[Math.min(S.gi,S.gates.length-1)]:null; if(!gt)return; const want=Math.atan2(gt.z-g.B.z,gt.x-g.B.x); let d=want-g.B.psi; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; g.ctl_steer=Math.max(-1,Math.min(1,d*2)); document.dispatchEvent(new Event('x')); g.CTL.steerKey=g.ctl_steer; if(!g.GAME.lockThrottle) g.B.tp=Math.abs(d)>0.6?0.36:0.85; };
    let t=0; for(let i=0;i<8000;i++){ g.tick(0.05,true); t+=0.05; if(i%200===0)log.push([Math.round(t),g.GAME.mode,Math.round(g.B.kmh),g.MS&&g.MS.gi,Math.round(g.B.hull),Math.round(g.EN.bat),Math.round(g.EN.h2)]); if(g.GAME.mode==='result')break; }
    return {log,mode:g.GAME.mode,gi:g.MS&&g.MS.gi,place:g.MS&&g.MS.place,rivals:g.MS&&g.MS.rivals.map(r=>[r.n,r.gi,r.fin,Math.round(r.finT)])}; });
  console.log(JSON.stringify(r)); console.log('errs',errs.slice(0,5));
  await page.screenshot({path:'s_res.png'});
  await browser.close();
})();
