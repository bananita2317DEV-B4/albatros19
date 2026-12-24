const { chromium } = require('playwright'); const path=require('path'); const fs=require('fs');
const SP=path.dirname(__filename);
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:640,height:400}});
  page.on('pageerror',e=>console.log('PAGEERROR',e.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:SP+'/vendor/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await page.route('https://fonts.googleapis.com/**',r=>r.abort()); await page.route('https://fonts.gstatic.com/**',r=>r.abort());
  await page.goto('file://'+SP+'/albatros19.html'); await page.waitForTimeout(1500);
  const out=await page.evaluate(()=>{
    const A=AL, T=THREE; const al=window.__albatros; al.setMode('cruise'); al.settle(); al.setCanopy(false); al.settle();
    A.pose.position.set(0,0,0); A.pose.rotation.set(0,0,0); A.boat.position.set(0,0,0);
    A.PARTS.forEach(p=>p.group.position.copy(p.home));
    A.scene.updateMatrixWorld(true);
    const INC=new Set(['scafi','ponte','guscio','solare','cockpit','dotazioni','propulsione']);
    const EXC_ID=/^(motor_|gear_)/;
    const LCG=7.78;
    const spinSet=new Map(); A.anim.props.forEach((g,i)=>spinSet.set(g,'prop'+i)); if(A.anim.radar) spinSet.set(A.anim.radar,'radar'); if(A.anim.canopy) spinSet.set(A.anim.canopy,'canopy');
    const pivots={}; spinSet.forEach((name,g)=>{ const v=new T.Vector3(); g.getWorldPosition(v); pivots[name]=[v.x-LCG,v.y,v.z]; });
    const matList=[], matIdx=new Map();
    const texMap=new Map(), texOut={};
    function texId(t){ if(!t) return ''; if(t===A.tex.solar) return 'solar'; if(t===A.tex.carbon) return 'carbon'; if(texMap.has(t.uuid)) return texMap.get(t.uuid); const id='t'+texMap.size; texMap.set(t.uuid,id); let url=''; try{ const im=t.image; if(im&&im.toDataURL) url=im.toDataURL('image/png'); else if(im&&im.width){ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; c.getContext('2d').drawImage(im,0,0); url=c.toDataURL('image/png'); } }catch(e){} texOut[id]={url,rep:[t.repeat.x,t.repeat.y],wrap:t.wrapS===T.RepeatWrapping?1:0}; return id; }
    function mkey(m){ const o={t:m.isMeshBasicMaterial?'b':'s',c:m.color.getHex(),r:m.roughness===undefined?1:+m.roughness.toFixed(3),m:m.metalness===undefined?0:+m.metalness.toFixed(3),
      o:m.transparent?+m.opacity.toFixed(3):1,tr:m.transparent?1:0,at:m.alphaTest||0,ds:m.side===T.DoubleSide?1:0,e:m.emissive?m.emissive.getHex():0,ei:m.emissiveIntensity||0,
      cc:m.clearcoat||0,map:texId(m.map)};
      return JSON.stringify(o); }
    const groups={}; // key = matIdx|spin
    const dead=[];
    function visible(o){ for(let p=o;p;p=p.parent){ if(!p.visible) return false; if(p.userData&&p.userData.xhide) return false; } return true; }
    let tris=0;
    A.PARTS.forEach(p=>{
      if(!INC.has(p.layer)||EXC_ID.test(p.id)) return;
      p.group.traverse(m=>{
        if(!m.isMesh||!visible(m)) return;
        const mat=m.material; if(Array.isArray(mat)) return;
        let spin=''; for(let q=m;q;q=q.parent){ if(spinSet.has(q)){ spin=spinSet.get(q); break; } }
        const k=mkey(mat); let mi=matIdx.get(k); if(mi===undefined){ mi=matList.length; matIdx.set(k,mi); matList.push(JSON.parse(k)); }
        const gk=mi+'|'+spin; const G=groups[gk]||(groups[gk]={mat:mi,spin,pos:[],nor:[],uv:[],idx:[]});
        const g=m.geometry; const pa=g.attributes.position; if(!pa) return;
        m.updateWorldMatrix(true,false);
        const mw=m.matrixWorld.clone(); const nm=new T.Matrix3().getNormalMatrix(mw);
        const off=pivots[spin]||[LCG,0,0]; const piv=spin?new T.Vector3(off[0]+LCG,off[1],off[2]):new T.Vector3(LCG,0,0);
        if(!g.attributes.normal) g.computeVertexNormals();
        const na=g.attributes.normal, ua=g.attributes.uv; const base=G.pos.length/3;
        const v=new T.Vector3(), n=new T.Vector3();
        for(let i=0;i<pa.count;i++){ v.fromBufferAttribute(pa,i).applyMatrix4(mw).sub(piv); n.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();
          if(!isFinite(v.x+v.y+v.z)){ dead.push(m.name||p.id); v.set(0,0,0);} G.pos.push(v.x,v.y,v.z); G.nor.push(n.x,n.y,n.z); if(matList[mi].map){ G.uv.push(ua?ua.getX(i):0,ua?ua.getY(i):0);} }
        const flip=mw.determinant()<0;
        const ic=g.index?g.index.count:pa.count;
        for(let i=0;i<ic;i+=3){ const a=g.index?g.index.getX(i):i,b=g.index?g.index.getX(i+1):i+1,c=g.index?g.index.getX(i+2):i+2; if(flip) G.idx.push(base+a,base+c,base+b); else G.idx.push(base+a,base+b,base+c); tris++; }
      });
    });
    // quantizzazione
    const keys=Object.keys(groups); let mn=[1e9,1e9,1e9], mx=[-1e9,-1e9,-1e9];
    keys.forEach(k=>{ const p=groups[k].pos; if(groups[k].spin) return; for(let i=0;i<p.length;i+=3) for(let a=0;a<3;a++){ mn[a]=Math.min(mn[a],p[i+a]); mx[a]=Math.max(mx[a],p[i+a]); } });
    const half=[0,0,0].map((_,a)=>Math.max(Math.abs(mn[a]),Math.abs(mx[a]))*1.001);
    // blob
    const chunks=[]; const meta=[]; let off=0;
    function push(arr){ const u8=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength); const pad=(4-(off%4))%4; off+=pad; chunks.push({pad,u8}); const start=off; off+=u8.length; return start; }
    keys.forEach(k=>{ const G=groups[k]; const spin=G.spin; let hf=half; if(spin){ hf=[0,0,0]; for(let i=0;i<G.pos.length;i+=3) for(let a=0;a<3;a++) hf[a]=Math.max(hf[a],Math.abs(G.pos[i+a])); hf=hf.map(x=>Math.max(x,0.01)*1.001); }
      const P=new Int16Array(G.pos.length); for(let i=0;i<P.length;i++) P[i]=Math.round(G.pos[i]/hf[i%3]*32767);
      const N=new Int8Array(G.nor.length); for(let i=0;i<N.length;i++) N[i]=Math.round(G.nor[i]*127);
      const big=G.pos.length/3>65535; const I=big?new Uint32Array(G.idx):new Uint16Array(G.idx);
      const e={mat:G.mat,spin,half:hf,n:G.pos.length/3,ni:G.idx.length,big,p:push(P),nn:push(N),i:push(I)}; if(G.uv.length){ e.uv=push(new Float32Array(G.uv)); } meta.push(e); });
    const total=off; const buf=new Uint8Array(total); let o2=0; chunks.forEach(c=>{ o2+=c.pad; buf.set(c.u8,o2); o2+=c.u8.length; });
    let bin=''; const CH=0x8000; for(let i=0;i<buf.length;i+=CH) bin+=String.fromCharCode.apply(null,buf.subarray(i,i+CH));
    const texs={solar:A.tex.solar.image.toDataURL('image/png'),carbon:A.tex.carbon.image.toDataURL('image/png')}; Object.keys(texOut).forEach(k=>texs[k]=texOut[k].url);
    const rep={solar:[A.tex.solar.repeat.x,A.tex.solar.repeat.y,1],carbon:[A.tex.carbon.repeat.x,A.tex.carbon.repeat.y,1]}; Object.keys(texOut).forEach(k=>rep[k]=[texOut[k].rep[0],texOut[k].rep[1],texOut[k].wrap]);
    // altri dati utili
    const bb=new T.Box3(); A.PARTS.filter(p=>p.layer==='scafi').forEach(p=>bb.expandByObject(p.group));
    return {b64:btoa(bin),meta,mats:matList,pivots,half,tris,dead,texs,rep,hull:{min:[bb.min.x-LCG,bb.min.y,bb.min.z],max:[bb.max.x-LCG,bb.max.y,bb.max.z]},
      modes:window.__albatros.data?null:null, size:total,
      cats:{prop:A.anim.props.length}};
  });
  console.log('tris',out.tris,'groups',out.meta.length,'mats',out.mats.length,'bytes',out.size,'dead',out.dead.length,JSON.stringify(out.hull),JSON.stringify(out.pivots),JSON.stringify(out.half));
  const bin=Buffer.from(out.b64,'base64'); fs.writeFileSync(SP+'/game/albatros.bin',bin);
  fs.writeFileSync(SP+'/game/albatros.json',JSON.stringify({meta:out.meta,mats:out.mats,pivots:out.pivots,half:out.half,texs:out.texs,rep:out.rep,hull:out.hull}));
  console.log('scritto',bin.length,fs.statSync(SP+'/game/albatros.json').size);
  await browser.close();
})();
