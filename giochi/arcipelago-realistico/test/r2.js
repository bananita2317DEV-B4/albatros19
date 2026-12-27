const { chromium } = require('playwright');
const path=require('path');
const OUT=path.resolve(__dirname,'..','shots');
const shots=process.argv[2]?process.argv[2].split(','):['day'];
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:1100,height:620},deviceScaleFactor:1}); const page=await ctx.newPage(); const errs=[];
  page.on('pageerror',e=>errs.push('PE '+e.message+' '+(e.stack||'').split('\n').slice(0,4).join('|')));
  page.on('console',m=>{ const t=m.text(); if((m.type()==='error'||m.type()==='warning')&&!/GPU stall|ReadPixels|Failed to load resource/.test(t)) errs.push(m.type()+' '+t.slice(0,240)); });
  await page.route(/^https?:/,r=>r.abort()); if(process.env.GFXQ){ await page.addInitScript((q)=>{ try{ localStorage.setItem('albatros19-realistico-gfx',JSON.stringify({q:+q,look:+(window.__look||0),refl:true,bloom:true,rays:true,flare:true,shadow:true,ao:true,fxaa:true,grass:true,fov:true})); }catch(e){} },process.env.GFXQ); }
  await page.goto('file://'+path.resolve(__dirname,'..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(9000);
  const info=await page.evaluate(()=>({q:GFX_Q=window.__game&&1}));
  async function setup(o){ await page.evaluate((o)=>{ const g=__game; if(!g.GAME.sb){ g.startSandbox(); } g.sbTeleport(o.tp); const [k,n]=o.tp.split(':'); if(o.d!==undefined){ const p=g.PORTS[+n]; if(p){ g.B.x=p.px+p.out[0]*o.d+p.perp[0]*(o.lat||0); g.B.z=p.pz+p.out[1]*o.d+p.perp[1]*(o.lat||0); g.B.psi=p.th; } }
      if(o.look){ const L=g.LH[+n]; if(L){ g.B.psi=Math.atan2(L.z-g.B.z,L.x-g.B.x); } }
      g.WX.tod=o.tod; g.WX.mode='fixed'; g.WX.fixed=o.storm; g.WX.target=o.storm; g.WX.storm=o.storm; g.updateWeather(0,true); g.GAME.cam=o.cam===undefined?3:o.cam;
      g.orbit.az=g.B.psi+(o.az||0); if(o.sun){ g.updateWeather(0,true); const L=g.scene.children.find(x=>x.isDirectionalLight); g.orbit.az=Math.atan2(L.position.z,L.position.x)+Math.PI; } g.orbit.el=o.el===undefined?0.1:o.el; g.orbit.r=o.r||70; for(let i=0;i<40;i++)g.tick(0.05,true); g.tick(0.016,false); },o); await page.waitForTimeout(2500); await page.evaluate(()=>{ __game.tick(0.016,false); }); await page.waitForTimeout(1500); }
  const S={ sun1:{tp:'p:1',tod:17.3,storm:0.1,d:260,lat:30,r:60,el:0.06,sun:1}, sun2:{tp:'p:1',tod:18.0,storm:0.1,d:260,lat:30,r:60,el:0.05,sun:1},  gold:{tp:'p:1',tod:17.3,storm:0.1,d:260,lat:30,r:90,el:0.1,az:0.25}, dusk:{tp:'i:3',tod:19.3,storm:0.12,r:60,el:0.1,az:3.14},  closeport:{tp:'p:0',tod:15,storm:0.08,d:95,lat:22,r:26,el:0.16,az:1.0}, lhday:{tp:'l:1',tod:11,storm:0.08,r:34,el:0.1,az:3.14}, forest:{tp:'i:6',tod:10.5,storm:0.1,r:40,el:0.1,az:3.14},  day:{tp:'p:0',tod:11.5,storm:0.08,d:240,lat:40,r:80,el:0.12}, port:{tp:'p:0',tod:16,storm:0.08,d:150,lat:25,r:50,el:0.08,az:0.5}, sunset:{tp:'p:1',tod:18.7,storm:0.1,d:260,lat:30,r:90,el:0.1,az:0.3}, night:{tp:'l:0',tod:22.5,storm:0.1,look:1,r:60,el:0.12,az:0.2}, storm:{tp:'p:2',tod:14,storm:0.9,d:230,r:80,el:0.12}, cockpit:{tp:'p:1',tod:10,storm:0.15,cam:2,d:220}, chase:{tp:'p:3',tod:9.5,storm:0.12,cam:0,d:220} };
  for(const k of shots){ await setup(S[k]); await page.evaluate(()=>{ const cv=document.querySelector('canvas'); document.querySelectorAll('body *').forEach(e=>{ if(e.tagName==='CANVAS'||e.contains(cv)||cv.contains(e)||e.tagName==='SCRIPT'||e.tagName==='STYLE')return; const p=getComputedStyle(e).position; if(p==='fixed'||p==='absolute')e.style.display='none'; }); }); await page.waitForTimeout(400); await page.screenshot({path:OUT+'/r2_'+k+'.png'}); console.log('shot',k); }
  console.log('errors', JSON.stringify(errs,null,1));
  await browser.close();
})();
