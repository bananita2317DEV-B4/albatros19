const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename), ROOT=SP+'/site';
const MT={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.css':'text/css'};
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/')u='/test.html'; const f=ROOT+u; fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':MT[path.extname(f)]||'application/octet-stream'}); r.end(d); }); }).listen(8130);
const args=process.argv.slice(2); const mode=args[0]||'desktop';
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const mobile=mode==='mobile'; const dark=args.includes('dark');
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:1,colorScheme:dark?'dark':'light',isMobile:mobile,hasTouch:mobile});
  const page=await ctx.newPage(); const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR: '+e.message)); page.on('console',m=>{ if(m.type()==='error')errs.push('console: '+m.text()); });
  page.on('requestfailed',r=>{ const u=r.url(); if(!/fonts\.g/.test(u))errs.push('reqfail: '+u); });
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:SP+'/vendor/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  const views=(args.find(a=>a.startsWith('v='))||'v=home,progetto,componenti,prestazioni,modello,gioco,video,sostenibilita,info').slice(2).split(',');
  await page.goto('http://localhost:8130/#'+views[0]);
  for(const v of views){
    await page.evaluate(v=>{ location.hash='#'+v; },v);
    await page.waitForTimeout(v==='modello'||v==='gioco'?7000:1200);
    if(!(v==='modello'||v==='gioco')){ await page.evaluate(async()=>{ const H=document.documentElement.scrollHeight; for(let y=0;y<H;y+=700){ scrollTo({top:y,behavior:'instant'}); await new Promise(r=>setTimeout(r,60)); } scrollTo({top:0,behavior:'instant'}); }); await page.waitForTimeout(500); }
    const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,h:document.documentElement.scrollHeight}));
    console.log(v,JSON.stringify(m), m.sw>m.iw+1?'OVERFLOW-X':'');
    if(m.sw>m.iw+1){ const w=await page.evaluate(()=>{ const out=[]; for(const e of document.querySelectorAll('.view:not([hidden]) *')){ const r=e.getBoundingClientRect(); if(r.right>innerWidth+1&&r.width>0&&getComputedStyle(e).position!=='fixed'){ let p=e.parentElement,clip=false; while(p){ const o=getComputedStyle(p).overflowX; if(o==='auto'||o==='scroll'||o==='hidden'){clip=true;break;} p=p.parentElement; } if(!clip)out.push(e.tagName+'.'+e.className+' '+Math.round(r.right)); } } return out.slice(0,8); }); console.log('  wide:',w.join(' | ')); }
    await page.screenshot({path:SP+'/shots/'+mode+(dark?'_dark':'')+'_'+v+'.png',fullPage:!(v==='modello'||v==='gioco')});
  }
  console.log('ERRORS:',errs.length); errs.slice(0,20).forEach(e=>console.log(' ',e.slice(0,300)));
  await browser.close(); srv.close();
})().catch(e=>{console.log('ERR',e.message); process.exit(1);});
