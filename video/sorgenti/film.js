const { chromium } = require('playwright'); const path=require('path'); const fs=require('fs'); const {spawn}=require('child_process');
const SP=path.dirname(__filename);
const args=Object.fromEntries(process.argv.slice(2).map(a=>{const [k,v]=a.split('=');return [k,v===undefined?'1':v];}));
const W=+(args.w||1280), H=+(args.h||720); const names=(args.scenes||'').split(',').filter(Boolean);
const mode=args.preview?'preview':'render'; const outDir=SP+'/film'; fs.mkdirSync(outDir,{recursive:true});
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,colorScheme:'dark'});
  await ctx.addInitScript(()=>{ let vt=1000; const q=[]; let id=0; window.requestAnimationFrame=cb=>{q.push(cb);return ++id;}; window.cancelAnimationFrame=()=>{}; performance.now=()=>vt; window.__adv=ms=>{ vt+=ms; const c=q.splice(0); for(const f of c) f(vt); }; });
  const page=await ctx.newPage(); page.on('pageerror',e=>console.log('PAGEERROR',e.message)); page.on('console',m=>{ if(m.type()==='error'&&!/ERR_FAILED|fonts/.test(m.text())) console.log('CONSOLE',m.text()); });
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:SP+'/vendor/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('file://'+SP+'/albatros19.html'); await page.waitForTimeout(1500);
  await page.evaluate(()=>window.__adv(33)); await page.addScriptTag({path:SP+'/film_page.js'});
  const durs=await page.evaluate(()=>window.__film.scenes);
  for(const name of (names.length?names:Object.keys(durs))){
    const dur=durs[name]; const n=Math.round(dur*30); const t0=Date.now();
    await page.evaluate(n=>window.__film.begin(n),name);
    if(mode==='preview'&&args.seq){ const fr=(args.at||'0.12,0.5,0.9').split(',').map(Number).map(x=>Math.round(x*(n-1))); for(let i=0;i<n;i++){ await page.evaluate(t=>window.__film.frame(t),i/30); if(fr.includes(i)) await page.screenshot({path:`${outDir}/pv_${name}_${Math.round(i/(n-1)*100)}.jpg`,type:'jpeg',quality:88}); } console.log('anteprima seq',name,Math.round((Date.now()-t0)/1000)+'s'); continue; }
    if(mode==='preview'){ const fr=(args.at||'0.12,0.5,0.9').split(',').map(Number); for(const f of fr){ const i=Math.round(f*(n-1)); await page.evaluate(([nm,t])=>window.__film.frame(t),[name,i/30]); await page.screenshot({path:`${outDir}/pv_${name}_${Math.round(f*100)}.jpg`,type:'jpeg',quality:88}); } console.log('anteprima',name); continue; }
    const tmp=`${outDir}/${name}.tmp.mp4`, fin=`${outDir}/${name}.mp4`;
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','30','-g','30','-movflags','+faststart','-f','mp4',tmp]);
    let ffErr=''; ff.stderr.on('data',d=>ffErr+=d); const done=new Promise(r=>ff.on('close',r));
    for(let i=0;i<n;i++){ await page.evaluate(t=>window.__film.frame(t),i/30); const buf=await page.screenshot({type:'jpeg',quality:92}); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); if(i%60===0) console.log(name,i,'/',n,Math.round((Date.now()-t0)/1000)+'s'); }
    ff.stdin.end(); const code=await done; if(code===0){ fs.renameSync(tmp,fin); console.log('FATTO',name,Math.round((Date.now()-t0)/1000)+'s'); } else console.log('ERRORE ffmpeg',name,ffErr);
  }
  await browser.close();
})().catch(e=>{console.log('ERRORE',e.stack||e.message); process.exit(1);});
