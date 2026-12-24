const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename); const GD=SP+'/game';
const srv=http.createServer((q,r)=>{ const f=GD+decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/rotta.html'); fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':f.endsWith('.json')?'application/json':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}); r.end(d); }); }).listen(8123);
(async()=>{
  const args=process.argv.slice(2); const out=args[0]||'shots/g.png'; const W=+(args[1]||1280), H=+(args[2]||720); const js=args[3]||''; const wait=+(args[4]||4000);
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:!!process.env.TOUCH}); const page=await ctx.newPage();
  page.on('console',m=>{ const t=m.text(); if((m.type()==='error'||m.type()==='warning')&&!/ERR_FAILED|fonts\.g|GL Driver|GPU stall|swiftshader/i.test(t)) console.log(m.type()+': '+t); }); page.on('pageerror',e=>console.log('PAGEERROR: '+e.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:SP+'/vendor/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('http://localhost:8123/'); await page.waitForTimeout(wait);
  if(js){ const r=await page.evaluate(js); if(r!==undefined)console.log('EVAL:',typeof r==='string'?r:JSON.stringify(r)); await page.waitForTimeout(+(args[5]||1500)); }
  await page.screenshot({path:out}); await browser.close(); srv.close();
})().catch(e=>{console.log('ERR',e.message); process.exit(1);});
