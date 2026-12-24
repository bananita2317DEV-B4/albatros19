const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename), ROOT=SP+'/site';
const MT={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.css':'text/css'};
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/')u='/test.html'; const f=ROOT+u; fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':MT[path.extname(f)]||'application/octet-stream'}); r.end(d); }); }).listen(8132);
(async()=>{
  const browser=await chromium.launch();
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('http://localhost:8132/#progetto'); await page.waitForTimeout(1500);
  const w=await page.evaluate(()=>{ const out=[]; for(const e of document.querySelectorAll('.view:not([hidden]) *')){ const r=e.getBoundingClientRect(); if(r.right>391&&r.width>0&&getComputedStyle(e).position!=='fixed'){ let p=e.parentElement,clip=false; while(p){ const o=getComputedStyle(p).overflowX; if(o==='auto'||o==='scroll'||o==='hidden'){clip=true;break;} p=p.parentElement; } if(!clip)out.push(e.tagName+'.'+e.className+' id='+e.id+' r='+Math.round(r.right)+' w='+Math.round(r.width)+' parent='+e.parentElement.tagName+'.'+e.parentElement.className); } } return out.slice(0,25); });
  console.log(w.join('\n'));
  await browser.close(); srv.close();
})();
