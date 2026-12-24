const { chromium } = require('playwright'); const path=require('path'); const http=require('http'); const fs=require('fs');
const SP=path.dirname(__filename), ROOT=SP+'/site';
const MT={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/')u='/test.html'; fs.readFile(ROOT+u,(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':MT[path.extname(u)]||'application/octet-stream'}); r.end(d); }); }).listen(8131);
(async()=>{
  const browser=await chromium.launch(); const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.5}); const page=await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERROR',e.message));
  await page.route('https://fonts.g*/**',r=>r.abort());
  await page.goto('http://localhost:8131/#progetto'); await page.waitForSelector('#dr-box svg'); await page.waitForTimeout(800);
  const combos=[['side','moor'],['side','sprint'],['side','xray'],['top'],['front'],['rear']];
  for(const [v,s] of combos){
    await page.click('#drawing [data-v='+v+']'); if(s)await page.click('#drawing [data-s='+s+']');
    await page.waitForTimeout(500);
    await (await page.$('#drawing .sheet')).screenshot({path:SP+'/shots/dr_'+v+(s?'_'+s:'')+'.png'});
  }
  await browser.close(); srv.close();
})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
