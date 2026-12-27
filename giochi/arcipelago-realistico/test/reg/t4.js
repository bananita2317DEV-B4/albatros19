const { chromium } = require('playwright');
const ids=process.argv.slice(2);
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await (await browser.newContext({viewport:{width:1280,height:760}})).newPage(); const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(0,4).join('|')));
  page.on('console',m=>{ if(m.type()==='error'&&!/ERR_FAILED|fonts/.test(m.text()))errs.push('CONSOLE '+m.text()); });
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+require('path').resolve(__dirname,'..','..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(8000);
  await page.click('#go'); await page.waitForTimeout(500); if(process.env.LOGALL)await page.evaluate(()=>{window.__LOGALL=true;});
  for(const id of ids){
    const r=await page.evaluate((id)=>{ const g=__game; const m=g.MIS.find(x=>x.id===id); g.GAME.auto=null; g.EN.bat=g.EQ.batCap; g.EN.h2=g.EQ.h2Cap; g.B.hull=100;
      if(g.GAME.mode==='result'||g.GAME.mode==='port'){} document.getElementById('res').classList.add('hide'); document.getElementById('port').classList.add('hide');
      g.startMission(m); const S=g.MS; const T=m.type; const log=[]; let t=0; const ang=(a,b)=>{ let d=a-b; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; return d; };
            const CELL=120, N=134, OX=-8040, OZ=-8040; const clearCache=new Map(); const clr=(ix,iz)=>{ const k=ix*1000+iz; let v=clearCache.get(k); if(v===undefined){ v=g.ptClear(OX+ix*CELL,OZ+iz*CELL,70); clearCache.set(k,v);} return v; };
      const astar=(sx,sz,tx,tz)=>{ const si=Math.round((sx-OX)/CELL), sj=Math.round((sz-OZ)/CELL), ti=Math.round((tx-OX)/CELL), tj=Math.round((tz-OZ)/CELL); const key=(i,j)=>i*N+j; const gs=new Map(), came=new Map(); const open=[[0,si,sj]]; gs.set(key(si,sj),0); const hh=(i,j)=>Math.hypot(i-ti,j-tj); let it=0; while(open.length&&it++<60000){ let bi=0; for(let q=1;q<open.length;q++) if(open[q][0]<open[bi][0])bi=q; const [f,i,j]=open.splice(bi,1)[0]; if(Math.abs(i-ti)<=1&&Math.abs(j-tj)<=1){ const path=[[tx,tz]]; let c=key(i,j); while(came.has(c)){ const ci=(c/N)|0,cj=c%N; path.unshift([OX+ci*CELL,OZ+cj*CELL]); c=came.get(c);} return path; } for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){ if(!di&&!dj)continue; const ni=i+di,nj=j+dj; if(ni<0||nj<0||ni>=N||nj>=N)continue; if(!clr(ni,nj)&&!(Math.abs(ni-ti)<=1&&Math.abs(nj-tj)<=1)&&Math.hypot(ni-si,nj-sj)>6)continue; const ng=gs.get(key(i,j))+Math.hypot(di,dj); const nk=key(ni,nj); if(ng<(gs.has(nk)?gs.get(nk):1e9)){ gs.set(nk,ng); came.set(nk,key(i,j)); open.push([ng+hh(ni,nj),ni,nj]); } } } return [[tx,tz]]; };
      let navKey=null, navPath=[];
      const steer=(tx,tz,k)=>{ const want0=Math.atan2(tz-g.B.z,tx-g.B.x); const key=Math.round(tx/50)+','+Math.round(tz/50); const far=Math.hypot(tx-g.B.x,tz-g.B.z)>260; if(far&&(navKey!==key||g.GAME.navRe)){ navKey=key; navPath=astar(g.B.x,g.B.z,tx,tz); g.GAME.navRe=false; }
        let px=tx,pz=tz; if(far){ while(navPath.length>1&&Math.hypot(navPath[0][0]-g.B.x,navPath[0][1]-g.B.z)<140)navPath.shift(); px=navPath[0][0]; pz=navPath[0][1]; for(let q=navPath.length-1;q>=0;q--){ const w=navPath[q]; if(Math.hypot(w[0]-g.B.x,w[1]-g.B.z)<900&&g.segClear(g.B.x,g.B.z,w[0],w[1],55)){ px=w[0];pz=w[1]; break; } } }
        g.GAME.avoid=far&&Math.abs(ang(Math.atan2(pz-g.B.z,px-g.B.x),want0))>0.35; const d=ang(Math.atan2(pz-g.B.z,px-g.B.x),g.B.psi); g.CTL.steerKey=Math.max(-1,Math.min(1,d*(k||2))); return ang(want0,g.B.psi); };
      if(T==='record'){ g.B.x=S.ax-S.c.dx*1700; g.B.z=S.az-S.c.dz*1700; g.B.psi=S.c.ang; }
      g.GAME.auto=(dt)=>{ const S=g.MS; if(!S||S.done)return; const type=S.def.type; const B=g.B;
        if(type==='regata'||type==='fari'){ const gt=S.gates[Math.min(S.gi,S.gates.length-1)]; const d=steer(gt.x,gt.z); if(!g.GAME.lockThrottle)B.tp=(Math.abs(d)>0.6||g.GAME.avoid)?0.36:0.85; }
        else if(type==='consegna'){ const to=S.to; const from=g.PORTS[S.def.port]; S.wp=S.wp||[from.appr,to.appr]; let dist=Math.hypot(to.berth.x-B.x,to.berth.z-B.z); if(S.wp.length){ const w=S.wp[0]; steer(w.x,w.z,2.5); B.tp=0.55; if(Math.hypot(w.x-B.x,w.z-B.z)<200)S.wp.shift(); } else { steer(to.berth.x,to.berth.z,3); B.tp=dist>400?0.45:(dist>150?0.2:(dist>100?0.08:0.05)); } if(dist<44&&B.kmh<6&&g.CAN.open>0.8){ g.dockNow(to); } if(dist<60)g.CAN.want=true; }
        else if(type==='pulito'){ const near=S.items.filter(i=>i.on).sort((a,b)=>Math.hypot(a.x-B.x,a.z-B.z)-Math.hypot(b.x-B.x,b.z-B.z))[0]; let tx=near?near.x:S.cx,tz=near?near.z:S.cz; if(!S.zoneIn){ tx=S.cx;tz=S.cz; B.tp=0.5; } else { const dd=near?Math.hypot(near.x-B.x,near.z-B.z):999; B.tp=dd<90?0.1:0.3; } const d=steer(tx,tz,3); if(Math.abs(d)>1)B.tp=0.1; }
        else if(type==='record'){ const c=S.c; const sx=B.x-S.ax,sz=B.z-S.az; const lat=-sx*c.dz+sz*c.dx; const d=ang(c.ang,B.psi)-lat*0.004; g.CTL.steerKey=Math.max(-1,Math.min(1,d*2.5)); B.tp=1; }
        else if(type==='soccorso'){ const from=g.PORTS[S.def.port]; if(S.phase===0){ S.wp=S.wp||[from.appr]; const dist=Math.hypot(S.bx-B.x,S.bz-B.z); if(S.wp.length){ const w=S.wp[0]; steer(w.x,w.z,2.5); B.tp=0.45; if(Math.hypot(w.x-B.x,w.z-B.z)<200)S.wp.shift(); } else { steer(S.bx,S.bz,3); B.tp=dist>600?0.45:(dist>200?0.2:(dist>30?0.07:0)); } if(dist<90)g.CAN.want=true; } else { const to=S.to; S.wp2=S.wp2||[to.appr]; const dist=Math.hypot(to.berth.x-B.x,to.berth.z-B.z); if(S.wp2.length){ const w=S.wp2[0]; steer(w.x,w.z,2.5); B.tp=0.4; if(Math.hypot(w.x-B.x,w.z-B.z)<200)S.wp2.shift(); } else { steer(to.berth.x,to.berth.z,3); B.tp=dist>400?0.35:(dist>150?0.2:(dist>100?0.08:0.05)); } if(dist<70)g.CAN.want=true; if(dist<44&&B.kmh<6&&g.CAN.open>0.8)g.dockNow(to); } }
        if(g.SEA.hs>4&&(type==='soccorso'))B.tp*=0.6;
        S.t0=(S.t0||0)+dt; if(S.t0<9&&type==='pulito'){ B.tp=0.45; g.CTL.steerKey=0; }
        S.stk=S.stk||0; S.rv=S.rv||0; if(B.kmh<2&&B.tp>0.05)S.stk+=dt; else S.stk=0; if(S.stk>3){ S.rv=3.5; S.stk=0; g.GAME.navRe=true; } if(S.rv>0){ S.rv-=dt; g.GAME.rev=true; B.tp=0; g.CTL.steerKey=0; }
      };
      for(let i=0;i<22000;i++){ g.tick(0.05,true); t+=0.05; if(i%400===0){ log.push([Math.round(t),Math.round(g.B.kmh),Math.round(g.B.hull),Math.round(g.EN.bat),g.SEA.name,g.MS&&g.MS.phase,g.MS&&Math.round(g.MS.hold||0),Math.round(g.B.x),Math.round(g.B.z)]); } if(g.GAME.mode==='result'||g.GAME.mode==='port')break; }
      const R=g.GAME.mode; const MSx=g.MS; return {dbg2:MSx&&MSx.to&&[Math.round(g.B.x),Math.round(g.B.z),Math.round(MSx.to.berth.x),Math.round(MSx.to.berth.z),(MSx.wp2||[]).length,Math.round(MSx.t),Math.round(MSx.par),Math.round(MSx.surv),g.GAME.mode],gates:MSx&&MSx.gates&&MSx.gates.map(q=>[Math.round(q.x),Math.round(q.z)]),gi:MSx&&MSx.gi,bpos:[Math.round(g.B.x),Math.round(g.B.z),+g.B.psi.toFixed(2),+g.B.v.toFixed(1)],land:g.landSd(g.B.x,g.B.z),dbg:MSx&&[MSx.phase,MSx.hold,Math.round(Math.hypot((MSx.bx||0)-g.B.x,(MSx.bz||0)-g.B.z)),Math.round(g.B.kmh),g.CAN.open,g.CAN.want],id,type:T,mode:R,t:Math.round(t),log:(window.__LOGALL?log.map(l=>[l[0],l[1],l[2],l[5],l[7],l[8]]):log.slice(0,12)),res:document.getElementById('r-h').textContent+' | '+document.getElementById('r-s').textContent+' | '+document.getElementById('r-p').textContent,stats:[...document.querySelectorAll('#r-stats div')].map(d=>d.textContent).join(' ; '),stars:g.SAVE().stars}; },id);
    console.log(JSON.stringify(r));
    await page.screenshot({path:'s_'+id+'.png'});
  }
  console.log('errs',errs.slice(0,6));
  await browser.close();
})();
