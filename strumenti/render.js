// uso: node render.js shots.json  -> rend/<name>.png (trasparente)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const SP = path.dirname(__filename);
(async () => {
  const shots = JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport:{width:1600,height:900}, deviceScaleFactor:1 })).newPage();
  const logs=[]; page.on('pageerror',e=>logs.push('PAGEERROR '+e.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r =>
    r.fulfill({ path: SP+'/vendor/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route('https://fonts.gstatic.com/**', r => r.abort());
  await page.goto('file://'+SP+'/albatros19.html');
  await page.waitForTimeout(2500);
  await page.addStyleTag({content:`html,body,.stage{background:transparent!important} .app{display:block!important;height:100vh!important} .stage{position:fixed!important;inset:0!important;height:100vh!important;width:100vw!important} .panel,.hud-top,.viewbar,.readout,.tip,.chip,#labels,.hudbox,header,.cmdbar{display:none!important}`});
  for (const s of shots) {
    const w=s.w||1600,h=s.h||900;
    await page.setViewportSize({width:w,height:h});
    await page.waitForTimeout(400);
    await page.evaluate((s)=>{
      const A=window.AL,al=window.__albatros,T=THREE;
      const sky=A.scene.children.find(o=>o.geometry&&o.geometry.type==='SphereGeometry'&&o.geometry.parameters.radius===500); if(sky)sky.visible=false;
      A.scene.fog=null;
      al.setWater(!!s.water);
      al.setMode(s.mode||'moor');
      al.setCanopy(s.canopy===undefined?false:s.canopy);
      al.setXray(!!s.xray); al.setExplode(s.explode||0);
      const ALL=['scafi','ponte','guscio','solare','cockpit','interni','acqua','propulsione','pod','celle','idrogeno','batterie','impianti','dotazioni'];
      ALL.forEach(k=>al.layer(k,true));
      if(s.only){ ALL.forEach(k=>al.layer(k,s.only.includes(k))); }
      if(s.hide){ s.hide.forEach(k=>al.layer(k,false)); }
      al.settle();
      A.scene.traverse(o=>{ if(!o.material)return; (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(m.envMapIntensity===undefined)return; if(m.userData.__env0===undefined)m.userData.__env0=m.envMapIntensity; m.envMapIntensity=m.userData.__env0*(s.env===undefined?1:s.env); }); });
      const cam=al.cam, c=A.camera;
      if(c.userData.n0===undefined){c.userData.n0=c.near;c.userData.f0=c.far;}
      if(s.r>60){c.near=s.r-30;c.far=s.r+30;}else{c.near=c.userData.n0;c.far=c.userData.f0;}
      c.fov=s.fov||38; c.updateProjectionMatrix();
      cam.az=s.az*Math.PI/180; cam.el=s.el*Math.PI/180; cam.r=s.r; cam.t.set(...s.t);
      if(s.offset){ c.setViewOffset(w,h,s.offset[0]*w,s.offset[1]*h,w,h); } else c.clearViewOffset&&c.clearViewOffset();
    }, s);
    await page.waitForTimeout(s.wait||2600);
    await page.screenshot({ path: SP+'/rend/'+s.name+'.png', omitBackground:true });
    console.log('ok',s.name);
  }
  console.log(logs.join('\n')||'no errors');
  await browser.close();
})();
