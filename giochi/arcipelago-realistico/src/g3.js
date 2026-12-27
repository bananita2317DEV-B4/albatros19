/* =====================================================================
   G3 · DETTAGLI: aloni luminosi, fasci volumetrici, gabbiani,
   luci di navigazione, fari della barca, materiali della barca
   ===================================================================== */
const GLOWM={}; let GLOWT=null;
function glowTex(){ if(GLOWT)return GLOWT; const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'); const gr=g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.1,'rgba(255,255,255,0.8)'); gr.addColorStop(0.35,'rgba(255,255,255,0.2)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,128,128); GLOWT=new T.CanvasTexture(c); return GLOWT; }
function glowSprite(kind,size){ if(!GLOWM[kind]){ const hex={lamp:0xffd9a0,green:0x55ff99,red:0xff4a3a,white:0xdfeaff}[kind]; const m=new T.SpriteMaterial({map:glowTex(),color:hex,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}); m.color.multiplyScalar(2.2); m.visible=false; GLOWM[kind]=m; }
  const s=new T.Sprite(GLOWM[kind]); s.scale.set(size,size,1); s.renderOrder=4; return s; }
function glowSet(kind,op){ const m=GLOWM[kind]; if(!m)return; m.opacity=op; m.visible=op>0.01; }

/* fascio volumetrico: cono con bordo morbido, dissolvenza con la distanza e polvere sospesa */
function makeBeam(len,rad,color){ const g=new T.ConeGeometry(rad,len,28,1,true); g.translate(0,-len/2,0); g.rotateZ(PI/2);
  const mat=new T.ShaderMaterial({uniforms:{uI:{value:0},uC:{value:new T.Color(color).multiplyScalar(1.7)},uLen:{value:len}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false,
    vertexShader:'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }',
    fragmentShader:'varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform float uI,uLen; uniform vec3 uC; void main(){ float t=clamp(vP.x/uLen,0.,1.); float f=pow(abs(dot(normalize(vN),normalize(vV))),1.4); float fall=pow(1.-t,1.3)*smoothstep(0.,0.02,t); float dust=0.86+0.14*sin(vP.x*0.045+vP.y*0.3);'
      +' float nearF=smoothstep(4.,40.,length(vV)); float a=f*fall*dust*uI*0.2*nearF; gl_FragColor=vec4(uC,a); }'});
  const mesh=new T.Mesh(g,mat); mesh.frustumCulled=false; mesh.renderOrder=3; return {mesh,mat}; }

/* ---------- luci di navigazione (rosso a sinistra, verde a destra, bianco in testa e a poppa) ---------- */
const NAVM={r:new T.MeshBasicMaterial({color:0x201010}),g:new T.MeshBasicMaterial({color:0x102010}),w:new T.MeshBasicMaterial({color:0x202020})};
const NAVC={r:[1,0.12,0.08],g:[0.1,1,0.35],w:[1,0.96,0.88]}, navSph=new T.SphereGeometry(1,8,6);
function navNight(kl){ for(const k of ['r','g','w']){ const c=NAVC[k], m=NAVM[k]; const d=0.12+kl*3.6; m.color.setRGB(c[0]*d,c[1]*d,c[2]*d); }
  glowSet('red',kl*0.9); glowSet('white',kl*0.9); glowSet('green',GLOWM.green?GLOWM.green.opacity:0); }
function addNav(parent,x,y,z,k,size){ const m=new T.Mesh(navSph,NAVM[k]); m.scale.setScalar(size); m.position.set(x,y,z); parent.add(m); const gk={r:'red',g:'green',w:'white'}[k]; const s=glowSprite(gk,size*9); s.position.set(x,y,z); parent.add(s); }
function shipLights(){ const H={ferry:[3.6,10.5,22,6.5],cargo:[8,17,50,9],fish:[2.4,6,6,3],sail:[1.6,15,4,3]};
  for(const s of SHIPS){ const [yb,ym,xb,hw]=H[s.kind]||H.fish, sz=s.kind==='cargo'?0.7:0.4; addNav(s.g,xb,yb,hw*0.5,'g',sz); addNav(s.g,xb,yb,-hw*0.5,'r',sz); addNav(s.g,s.kind==='sail'?0.8:-xb*0.2,ym,0,'w',sz); addNav(s.g,-xb*(s.kind==='sail'?0.8:1),yb+0.5,0,'w',sz*0.8); } }

/* ---------- barca: luci di navigazione e fari volumetrici ---------- */
const BOATL={};
(function(){ addNav(boat,6.4,1.7,2.15,'g',0.12); addNav(boat,6.4,1.7,-2.15,'r',0.12); addNav(boat,-8.4,2.0,0,'w',0.1); addNav(boat,0.5,4.4,0,'w',0.1);
  for(const sd of [-1,1]){ const b=makeBeam(100,8,0xfff1d0); b.mesh.position.set(8.6,1.5,sd*1.1); b.mesh.rotation.z=-0.07; b.mesh.rotation.y=sd*0.05; boat.add(b.mesh); (BOATL.beams=BOATL.beams||[]).push(b); } })();
const _nn=navNight; navNight=function(kl){ _nn(kl); const on=kl>0.05&&GAME.mode!=='title'; for(const b of BOATL.beams){ b.mat.uniforms.uI.value=on?kl*0.8:0; b.mesh.visible=on; } };

/* ---------- gabbiani: istanze con battito d'ali nel vertex shader ---------- */
const BIRD={n:44,list:[],t0:performance.now()};
(function(){ const pos=[],col=[],idx=[]; const V=(x,y,z,c)=>{ pos.push(x,y,z); col.push(c,c,c); return pos.length/3-1; };
  const body=new T.SphereGeometry(1,10,8); body.scale(0.55,0.14,0.16); { const p=body.attributes.position; for(let i=0;i<p.count;i++){ pos.push(p.getX(i),p.getY(i),p.getZ(i)); col.push(0.95,0.95,0.95); } const bi=body.index.array, off=0; for(let i=0;i<bi.length;i++)idx.push(bi[i]+off); }
  const o=pos.length/3; for(const sd of [-1,1]){ const rows=[]; for(let s=0;s<=4;s++){ const z=sd*(0.1+0.22*s), xf=0.14-0.06*s, xb=-0.2+0.1*s, tip=s>=3?0.18:0.96; rows.push([V(xf,0,z,tip),V(xb,0,z,tip)]); }
    for(let s=0;s<4;s++){ const a=rows[s],b=rows[s+1]; if(sd>0)idx.push(a[0],a[1],b[0],a[1],b[1],b[0]); else idx.push(a[0],b[0],a[1],a[1],b[0],b[1]); } }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); g.scale(1.8,1.8,1.8);
  const ph=new Float32Array(BIRD.n); for(let i=0;i<BIRD.n;i++)ph[i]=Math.random()*6.28; g.setAttribute('aPh',new T.InstancedBufferAttribute(ph,1));
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:0.8,side:T.DoubleSide,envMapIntensity:0.6});
  m.onBeforeCompile=sh=>{ sh.uniforms.uT={value:0}; BIRD.u=sh.uniforms.uT; sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aPh; uniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.y+=sin(uT*9.+aPh*3.)*abs(position.z)*0.55*step(0.05,abs(position.z));'); };
  const im=new T.InstancedMesh(g,m,BIRD.n); im.frustumCulled=false; im.castShadow=false; scene.add(im); BIRD.mesh=im;
  const rnd=mulberry(8181); for(let i=0;i<BIRD.n;i++){ const isl=ISL[(rnd()*ISL.length)|0]; BIRD.list.push({isl,a:rnd()*TAU,w:(8+rnd()*7)/(60+rnd()*140)*(rnd()<0.5?1:-1),r:60+rnd()*160,y:22+rnd()*55,boat:rnd()<0.28,ph:rnd()*TAU,bob:rnd()}); } })();
const _bd=new T.Object3D();
function birdsStep(cam){ const t=performance.now()*0.001, dt=Math.min(0.1,t-(BIRD.last||t)); BIRD.last=t; const m=BIRD.mesh; if(!m)return; if(BIRD.u)BIRD.u.value=t;
  const show=SEA.night<0.6&&SEA.storm<0.6&&GFX.opt.grass!==undefined; m.visible=show; if(!show)return;
  BIRD.list.forEach((b,i)=>{ b.a+=b.w*dt; const cx=b.boat?B.x:b.isl.x, cz=b.boat?B.z:b.isl.z, r=b.boat?b.r*0.7:b.isl.R*0.6+b.r; const x=cx+Math.cos(b.a)*r, z=cz+Math.sin(b.a)*r, y=b.y+Math.sin(t*0.5+b.ph)*4+(b.boat?0:Math.sin(b.a*3)*6);
    _bd.position.set(x,y,z); _bd.rotation.set(Math.sin(t*0.7+b.ph)*0.2*Math.sign(b.w),-(b.a+PI/2*Math.sign(b.w))+(b.w<0?PI:0)+PI/2*0,0,'YXZ'); _bd.rotation.y=-(b.a+Math.sign(b.w)*PI/2); _bd.updateMatrix(); m.setMatrixAt(i,_bd.matrix); });
  m.instanceMatrix.needsUpdate=true; }
const _pre=GFX.pre; GFX.pre=function(cam){ _pre(cam); birdsStep(cam); boatUpgrade(); };

/* ---------- materiali della barca ---------- */
let boatUp=0;
function boatUpgrade(){ if(boatUp||hullRoot.children.length<4)return; boatUp=1; hullRoot.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; const ms=Array.isArray(o.material)?o.material:[o.material]; ms.forEach(m=>{ if(m&&(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial)){ if(!m.transparent&&m.color&&(m.color.r+m.color.g+m.color.b)/3>0.7)m.color.multiplyScalar(0.8); m.needsUpdate=true; } }); } }); }
