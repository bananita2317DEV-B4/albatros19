const { chromium } = require('playwright');
const path=require('path'); const OUT=path.resolve(__dirname,'..','shots');
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:900,height:520},deviceScaleFactor:1}); const page=await ctx.newPage(); const errs=[];
  page.on('pageerror',e=>errs.push('PE '+e.message+' '+(e.stack||'').split('\n').slice(0,4).join('|')));
  page.on('console',m=>{ const t=m.text(); if((m.type()==='error'||m.type()==='warning')&&!/GPU stall|ReadPixels|Failed to load resource/.test(t)) errs.push(m.type()+' '+t.slice(0,240)); });
  await page.route(/^https?:/,r=>r.abort());
  await page.goto('file://'+path.resolve(__dirname,'..','Albatros19-Arcipelago-Realistico.html')); await page.waitForTimeout(9000);
  await page.click('#gfxt'); await page.waitForTimeout(1500); await page.screenshot({path:OUT+'/r3_title_panel.png'});
  await page.click('#gfx-x'); await page.click('#sbox'); await page.waitForTimeout(800);
  await page.evaluate(()=>{ const g=__game; g.sbTeleport('p:1'); for(let i=0;i<30;i++)g.tick(0.05,true); g.tick(0.016,false); });
  await page.keyboard.press('g'); await page.waitForTimeout(800);
  const seq=[['#gfx-q [data-q="0"]'],['#gfx-q [data-q="1"]'],['#gfx-q [data-q="3"]'],['#gfx-q [data-q="2"]'],['#gfx-l [data-l="1"]'],['#gfx-l [data-l="3"]'],['#gfx-l [data-l="0"]'],['#gfx-tg [data-k="refl"]'],['#gfx-tg [data-k="refl"]'],['#gfx-tg [data-k="bloom"]'],['#gfx-tg [data-k="bloom"]'],['#gfx-tg [data-k="shadow"]'],['#gfx-tg [data-k="shadow"]'],['#gfx-tg [data-k="grass"]'],['#gfx-tg [data-k="grass"]']];
  for(const [sel] of seq){ await page.click(sel); await page.evaluate(()=>{ __game.tick(0.016,false); }); await page.waitForTimeout(500); }
  await page.waitForTimeout(1500); await page.screenshot({path:OUT+'/r3_play_panel.png'});
  const st=await page.evaluate(()=>({fps:document.querySelector('#gfx-fps').textContent,pressed:[...document.querySelectorAll('#gfx-tg .opt')].map(b=>b.dataset.k+':'+b.getAttribute('aria-pressed')).join(' ')}));
  console.log(JSON.stringify(st)); console.log('errors',JSON.stringify(errs,null,1));
  await browser.close();
})();
