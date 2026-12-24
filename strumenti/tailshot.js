const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename), ROOT=SP+'/site';
const MT={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.css':'text/css'};
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/')u='/test.html'; const f=ROOT+u; fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':MT[path.extname(f)]||'application/octet-stream'}); r.end(d); }); }).listen(8133);
(async()=>{
  const browser=await chromium.launch();
  const ctx=await browser.newContext({viewport:{width:390,height:7800},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('http://localhost:8133/#progetto'); await page.waitForTimeout(1500);
  const H=await page.evaluate(()=>document.documentElement.scrollHeight); console.log('H',H);
  for(let i=0;i<2;i++){
    const y=H-7800*(2-i)+ (i==0?0:0);
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),Math.max(0,y));
    await page.waitForTimeout(800);
    await page.screenshot({path:SP+'/shots/mtail'+i+'.png'});
  }
  await browser.close(); srv.close();
})();
