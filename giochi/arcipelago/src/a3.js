
/* =====================================================================
   MONDO: isole, porti, fari, scogli, traffico
   ===================================================================== */
const WORLD_HALF=9000;
const ISL_DEF=[
 {n:'Isola Bruma',x:0,z:0,R:540,H:58,seed:3,h:[.16,.4,.10,1.3,.05,2.1],port:{th:1.35,name:'Porto Bruma'}},
 {n:'Capo Vento',x:2700,z:-1000,R:800,H:88,seed:7,h:[.22,2.2,.12,.6,.06,1.0],port:{th:3.45,name:'Capo Vento'}},
 {n:'Isola Corallo',x:-2400,z:1900,R:650,H:46,seed:11,h:[.14,1.1,.18,2.5,.05,.2],port:{th:-0.5,name:'Corallo'}},
 {n:'Scoglio Alto',x:1000,z:3700,R:480,H:100,seed:5,h:[.12,3.0,.15,.9,.07,1.7],port:{th:-1.9,name:'Scoglio Alto'}},
 {n:'Fratello Maggiore',x:-1200,z:-2400,R:430,H:44,seed:13,h:[.18,.7,.12,1.9,.06,2.8]},
 {n:'Fratello Minore',x:-700,z:-3050,R:300,H:36,seed:17,h:[.2,2.9,.1,.3,.05,1.2]},
 {n:'Isola Lunga',x:3900,z:2300,R:900,H:72,seed:19,h:[.36,.9,.08,2.0,.05,.5]},
 {n:'Isolotto del Faro',x:-4000,z:-600,R:260,H:32,seed:23,h:[.14,1.7,.1,.8,.05,2.4],light:{th:0.6}},
 {n:'Capo Nero',x:5300,z:-3000,R:580,H:112,seed:29,h:[.2,.3,.14,1.1,.07,2.0],light:{th:2.9}},
 {n:'Sentinella',x:-400,z:5700,R:360,H:54,seed:31,h:[.16,2.3,.12,.4,.06,.9],light:{th:-1.3}}];
const ISL=ISL_DEF.map((d,i)=>Object.assign({i},d));
function shoreR(I,th){ const h=I.h; return I.R*(1+h[0]*Math.sin(2*th+h[1])+h[2]*Math.sin(3*th+h[3])+h[4]*Math.sin(5*th+h[5])); }
function heightS(I,s,x,z){ if(s>=1)return -Math.min(30,(s-1)*I.R*0.14); const t=1-s, base=1-Math.exp(-t*2.8), n=fbm2(x*0.0042,z*0.0042,I.seed), hump=0.35+0.65*Math.exp(-s*s*2.6); return I.H*base*hump*(0.55+0.9*n); }
function islandH(I,x,z){ const dx=x-I.x,dz=z-I.z, th=Math.atan2(dz,dx); return heightS(I,Math.hypot(dx,dz)/shoreR(I,th),x,z); }
function landSd(x,z){ let m=1e9; for(let k=0;k<ISL.length;k++){ const I=ISL[k], dx=x-I.x,dz=z-I.z, r2=dx*dx+dz*dz, lim=I.R*1.5+60; if(r2>lim*lim*4){ m=Math.min(m,Math.sqrt(r2)-I.R*1.5); continue; } const sd=Math.sqrt(r2)-shoreR(I,Math.atan2(dz,dx)); if(sd<m)m=sd; } return m; }
function groundH(x,z){ let h=-30; for(const I of ISL){ const dx=x-I.x,dz=z-I.z; if(dx*dx+dz*dz>(I.R*1.6)**2)continue; h=Math.max(h,islandH(I,x,z)); } return h; }

const world=new T.Group(); scene.add(world);
const OBST=[];  // cerchi fissi: scogli e moli
const PORTS=[]; const LH=[]; const ROCKS=[];
const CL={sand:col('#dccb9b'),sea:col('#c8b98a'),g1:col('#86a85a'),g2:col('#4e7a3a'),g3:col('#3f6a35'),rock:col('#837d72'),rock2:col('#a39c8e')};
const terrMat=new T.MeshStandardMaterial({vertexColors:true,roughness:0.97,metalness:0});
const lampMat=new T.MeshBasicMaterial({color:0x303840}), litMat=new T.MeshBasicMaterial({color:0x303840});
const stdMat=(c,r,m)=>new T.MeshStandardMaterial({color:c,roughness:r===undefined?0.8:r,metalness:m||0});

function terrainColor(I,h,slope,n,out){
  if(h<0.4){ out.copy(CL.sea); return; }
  const sandTop=2.2+n*1.8;
  if(h<sandTop){ out.copy(CL.sand).lerp(CL.g1,sstep(sandTop*0.6,sandTop,h)*0.5); return; }
  const rockK=Math.max(sstep(0.5,0.8,slope),sstep(I.H*0.62,I.H*0.9,h));
  out.copy(CL.g1).lerp(CL.g2,sstep(sandTop,I.H*0.45,h)); out.lerp(CL.g3,sstep(0.3,0.7,n)*0.5); out.lerp(CL.rock,rockK*0.9); if(h>I.H*0.8)out.lerp(CL.rock2,0.4);
  const v=0.9+0.2*n; out.multiplyScalar(v);
}
function buildIsland(I){
  const NA=128,NR=56,S=1.22, pos=[],cols=[],idx=[], c=new T.Color();
  for(let j=0;j<=NR;j++){ const s=j===0?0.0005:j/NR*S; for(let i=0;i<NA;i++){ const th=i/NA*TAU, R=shoreR(I,th), r=s*R, x=I.x+Math.cos(th)*r, z=I.z+Math.sin(th)*r; const h=heightS(I,s,x,z);
      pos.push(x,h,z); const hx=islandH(I,x+6,z)-islandH(I,x-6,z), hz=islandH(I,x,z+6)-islandH(I,x,z-6); const slope=Math.hypot(hx,hz)/12; const n=fbm2(x*0.011+3,z*0.011,I.seed+5);
      terrainColor(I,h,slope,n,c); cols.push(c.r,c.g,c.b); } }
  for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){ const a=j*NA+i,b=j*NA+(i+1)%NA,cc=(j+1)*NA+i,d=(j+1)*NA+(i+1)%NA; idx.push(a,b,cc,b,d,cc); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(cols,3)); g.setIndex(idx); g.computeVertexNormals();
  const m=new T.Mesh(g,terrMat); m.frustumCulled=false; world.add(m); I.mesh=m; }

/* alberi: coni e chiome, istanziati */
const treeGeoA=(function(){ const g=new T.ConeGeometry(2.3,9,7); g.translate(0,4.5,0); return g; })();
const treeGeoB=(function(){ const g=new T.IcosahedronGeometry(3.1,0); g.scale(1,1.1,1); g.translate(0,4.6,0); return g; })();
const trunkGeo=(function(){ const g=new T.CylinderGeometry(0.35,0.5,2.4,5); g.translate(0,1.2,0); return g; })();
function buildTrees(I){ const rnd=mulberry(I.seed*977+1), spots=[]; const avoid=[]; if(I.portInfo)avoid.push([I.portInfo.px,I.portInfo.pz,120]); if(I.lhInfo)avoid.push([I.lhInfo.x,I.lhInfo.z,40]);
  for(let a=0;a<2600&&spots.length<(I.R>600?520:340);a++){ const th=rnd()*TAU, s=Math.sqrt(rnd())*0.97, R=shoreR(I,th), x=I.x+Math.cos(th)*s*R, z=I.z+Math.sin(th)*s*R; const h=heightS(I,s,x,z); if(h<3.4||h>I.H*0.6)continue;
    const n=fbm2(x*0.013,z*0.013,I.seed+9); if(n<0.42)continue; let bad=false; for(const q of avoid){ if(Math.hypot(x-q[0],z-q[1])<q[2]){ bad=true; break; } } if(bad)continue;
    const hx=islandH(I,x+5,z)-islandH(I,x-5,z), hz=islandH(I,x,z+5)-islandH(I,x,z-5); if(Math.hypot(hx,hz)/10>0.42)continue; spots.push([x,h,z,0.7+rnd()*0.9,rnd(),h>I.H*0.34]); }
  const nA=spots.filter(p=>p[5]).length, nB=spots.length-nA; const mA=new T.InstancedMesh(treeGeoA,stdMat(0xffffff,0.9),Math.max(1,nA)), mB=new T.InstancedMesh(treeGeoB,stdMat(0xffffff,0.9),Math.max(1,nB)), mT=new T.InstancedMesh(trunkGeo,stdMat(0x5a4330,1),Math.max(1,spots.length));
  const d=new T.Object3D(), c=new T.Color(); let ia=0,ib=0,it=0;
  spots.forEach(p=>{ d.position.set(p[0],p[1]-0.3,p[2]); d.rotation.set(0,p[4]*6,0); d.scale.set(p[3],p[3]*(0.9+p[4]*0.4),p[3]); d.updateMatrix(); mT.setMatrixAt(it++,d.matrix);
    c.setHSL(0.27+p[4]*0.06,0.38+p[4]*0.15,p[5]?0.16+p[4]*0.05:0.22+p[4]*0.08).convertSRGBToLinear(); if(p[5]){ mA.setMatrixAt(ia,d.matrix); mA.setColorAt(ia++,c); } else { mB.setMatrixAt(ib,d.matrix); mB.setColorAt(ib++,c); } });
  mA.count=ia; mB.count=ib; mT.count=it; [mA,mB,mT].forEach(m=>{ m.instanceMatrix.needsUpdate=true; if(m.instanceColor)m.instanceColor.needsUpdate=true; m.frustumCulled=false; world.add(m); }); }

/* testi su cartelli */
function makeSign(text,sub){ const cv=document.createElement('canvas'); cv.width=512; cv.height=160; const c=cv.getContext('2d'); c.fillStyle='#0d1720'; c.fillRect(0,0,512,160); c.strokeStyle='#d9a05b'; c.lineWidth=6; c.strokeRect(6,6,500,148);
  c.fillStyle='#f3e3c8'; c.font='700 62px "Space Grotesk",Inter,sans-serif'; c.textAlign='center'; c.fillText(text,256,84); c.fillStyle='#7fd0e2'; c.font='600 30px Inter,sans-serif'; c.fillText(sub||'',256,128);
  const t=new T.CanvasTexture(cv); t.encoding=T.sRGBEncoding; t.anisotropy=4; return t; }
const winGeo=new T.BoxGeometry(1.5,1.4,0.18); const winIM=new T.InstancedMesh(winGeo,litMat,520); winIM.count=0; winIM.frustumCulled=false; world.add(winIM); const wd=new T.Object3D();
function addWin(x,y,z,ry){ if(winIM.count>=520)return; wd.position.set(x,y,z); wd.rotation.set(0,ry,0); wd.updateMatrix(); winIM.setMatrixAt(winIM.count++,wd.matrix); }
const boxM=(w,h,d,mat,x,y,z,ry)=>{ const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); if(ry)m.rotation.y=ry; world.add(m); return m; };

function buildPort(I,idx){
  const th=I.port.th, R=shoreR(I,th), out=[Math.cos(th),Math.sin(th)], perp=[-out[1],out[0]], px=I.x+out[0]*R, pz=I.z+out[1]*R;
  const rnd=mulberry(I.seed*31+idx); const info={id:idx,name:I.port.name,isl:I.i,th,px,pz,out,perp};
  info.berth={x:px+out[0]*64+perp[0]*15,z:pz+out[1]*64+perp[1]*15,psi:th}; info.appr={x:px+out[0]*340,z:pz+out[1]*340};
  I.portInfo=info; PORTS.push(info);
  // molo
  const pierMat=stdMat(0x8d8a84,0.9), woodMat=stdMat(0x6d5a47,0.9);
  const pier=boxM(110,1.1,7,pierMat,px+out[0]*42,2.05,pz+out[1]*42,-th); const rail=boxM(110,0.2,0.3,woodMat,px+out[0]*42+perp[0]*3.2,2.75,pz+out[1]*42+perp[1]*3.2,-th); boxM(110,0.2,0.3,woodMat,px+out[0]*42-perp[0]*3.2,2.75,pz+out[1]*42-perp[1]*3.2,-th);
  const tee=boxM(7,1.1,36,pierMat,px+out[0]*95-perp[0]*16,2.05,pz+out[1]*95-perp[1]*16,-th); // testa a L, dal lato opposto all'ormeggio
  for(let d=-10;d<=96;d+=7){ OBST.push({x:px+out[0]*d,z:pz+out[1]*d,r:4.2,t:'pier'}); }
  for(let k=-34;k<=2;k+=7){ OBST.push({x:px+out[0]*95+perp[0]*k,z:pz+out[1]*95+perp[1]*k,r:4.2,t:'pier'}); }
  for(let d=0;d<=96;d+=12){ for(const sd of [-3,3]){ const pl=new T.Mesh(new T.CylinderGeometry(0.28,0.28,5,6),woodMat); pl.position.set(px+out[0]*d+perp[0]*sd,0.2,pz+out[1]*d+perp[1]*sd); world.add(pl); } }
  for(let d=6;d<=96;d+=22){ const x=px+out[0]*d+perp[0]*3.1,z=pz+out[1]*d+perp[1]*3.1; boxM(0.22,4,0.22,stdMat(0x2a2f35,0.6),x,4.6,z); const bl=new T.Mesh(new T.SphereGeometry(0.42,8,6),lampMat); bl.position.set(x,6.7,z); world.add(bl); }
  // luce di testata
  const hl=new T.Mesh(new T.SphereGeometry(0.7,8,6),new T.MeshBasicMaterial({color:0x55ff99})); hl.position.set(px+out[0]*96-perp[0]*34,4.6,pz+out[1]*96-perp[1]*34); world.add(hl); info.headLight=hl;
  // case
  const walls=['#e8dcc4','#d9b38c','#e6c27a','#cfd6d6','#c98f6a','#efe7d6'], roofs=['#a8432d','#8b3a2b','#7a4a3a','#4a5560'];
  for(let k=0,tries=0;k<13&&tries<200;tries++){ const d=34+rnd()*150, lat=(rnd()-0.5)*190; const x=px-out[0]*d+perp[0]*lat, z=pz-out[1]*d+perp[1]*lat; const h=islandH(I,x,z); if(h<2.2||h>I.H*0.5)continue;
    const hx=islandH(I,x+6,z)-islandH(I,x-6,z), hz=islandH(I,x,z+6)-islandH(I,x,z-6); if(Math.hypot(hx,hz)/12>0.3)continue; let ok=true; for(const q of info.houses||[]){ if(Math.hypot(q[0]-x,q[1]-z)<17){ ok=false; break; } } if(!ok)continue; (info.houses=info.houses||[]).push([x,z]);
    const w=8+rnd()*7,hh=5+rnd()*4,dd=7+rnd()*5, ry=Math.PI/2-th+(rnd()-0.5)*0.5;
    const wallMat=stdMat(col(walls[(rnd()*walls.length)|0]),0.9), roofMat=stdMat(col(roofs[(rnd()*roofs.length)|0]),0.8);
    const hb=boxM(w,hh+3,dd,wallMat,x,h+hh/2-1.5,z,ry); const rf=new T.Mesh(new T.ConeGeometry(Math.hypot(w,dd)/2*1.06,3.2,4),roofMat); rf.position.set(x,h+hh+0.6+1.6,z); rf.rotation.y=ry+Math.PI/4; rf.scale.set(1,1,1); world.add(rf);
    const fx=Math.sin(ry),fz=Math.cos(ry); for(const o of [-w*0.28,w*0.28]){ const cx=Math.cos(ry),cz=-Math.sin(ry); addWin(x+fx*(dd/2+0.05)+cx*o,h+hh*0.5,z+fz*(dd/2+0.05)+cz*o,ry); }
    k++; }
  // stazione idrogeno
  const hx0=px-out[0]*44+perp[0]*52, hz0=pz-out[1]*44+perp[1]*52, hh0=Math.max(islandH(I,hx0,hz0),2.6); const tankM=stdMat(0xeef2f2,0.35,0.35);
  for(let k=-1;k<=1;k++){ const t=new T.Mesh(new T.CylinderGeometry(3.2,3.2,15,14),tankM); t.rotation.order='YXZ'; t.rotation.y=-th; t.rotation.z=PI/2; t.position.set(hx0+perp[0]*k*8,hh0+3.4,hz0+perp[1]*k*8); world.add(t); }
  boxM(12,7,9,stdMat(0x2f6b5c,0.7),hx0-out[0]*16,hh0+3,hz0-out[1]*16,-th); const hs=boxM(0.3,7,0.3,stdMat(0x888888),hx0+out[0]*10,hh0+3.5,hz0+out[1]*10); const hb=boxM(6,3.4,0.3,new T.MeshBasicMaterial({color:0x2fd49a}),hx0+out[0]*10,hh0+8.6,hz0+out[1]*10,-th+Math.PI/2); info.h2={x:hx0,z:hz0};
  // magazzino
  boxM(30,9,13,stdMat(0x9aa7ab,0.7),px-out[0]*70-perp[0]*50,Math.max(islandH(I,px-out[0]*70-perp[0]*50,pz-out[1]*70-perp[1]*50),2.4)+3.4,pz-out[1]*70-perp[1]*50,-th);
  // cartello
  const sp=new T.Sprite(new T.SpriteMaterial({map:makeSign(I.port.name,'PORTO · IDROGENO'),transparent:true})); sp.scale.set(44,13.75,1); sp.position.set(px-out[0]*20-perp[0]*26,Math.max(islandH(I,px-out[0]*20-perp[0]*26,pz-out[1]*20-perp[1]*26),2)+16,pz-out[1]*20-perp[1]*26); world.add(sp);
}
function buildLight(I){ const th=I.light.th, R=shoreR(I,th), x=I.x+Math.cos(th)*R*0.88, z=I.z+Math.sin(th)*R*0.88, y=Math.max(islandH(I,x,z),3); const info={x,z,y,isl:I.i,name:'Faro di '+I.n.replace('Isola ','').replace('Isolotto del ','')}; I.lhInfo=info; LH.push(info);
  const g=new T.Group(); g.position.set(x,y,z); const wM=stdMat(0xf2efe8,0.7), rM=stdMat(0xc0392b,0.7);
  for(let k=0;k<4;k++){ const c=new T.Mesh(new T.CylinderGeometry(3.3-k*0.28,3.6-k*0.28,7,14),k%2?rM:wM); c.position.y=3.5+k*7; g.add(c); }
  const gal=new T.Mesh(new T.CylinderGeometry(4.6,4.6,0.8,16),stdMat(0x2a2f35,0.6)); gal.position.y=28.4; g.add(gal); const lm=new T.Mesh(new T.CylinderGeometry(2.3,2.3,3.6,12),lampMat); lm.position.y=30.5; g.add(lm); const rf=new T.Mesh(new T.ConeGeometry(3,3,12),rM); rf.position.y=33.8; g.add(rf);
  const bg=new T.ConeGeometry(34,1100,18,1,true); bg.translate(0,-550,0); bg.rotateZ(PI/2); { const pa=bg.attributes.position, ca=new Float32Array(pa.count*3); for(let i=0;i<pa.count;i++){ const f=Math.pow(Math.max(0,1-Math.abs(pa.getX(i))/1100),1.5); ca[i*3]=ca[i*3+1]=ca[i*3+2]=f; } bg.setAttribute('color',new T.BufferAttribute(ca,3)); } const bm=new T.MeshBasicMaterial({color:0xfff0c4,vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
  const piv=new T.Group(); piv.position.y=30.5; const b1=new T.Mesh(bg,bm), b2=new T.Mesh(bg,bm); b2.rotation.y=PI; piv.add(b1,b2); g.add(piv); info.beam=piv; info.beamMat=bm; info.lampMesh=lm; world.add(g); }

/* scogli */
const rockMat=new T.MeshStandardMaterial({color:0x5b5a56,roughness:1,flatShading:true});
function portZone(x,z,pad){ for(const p of PORTS){ const ax=p.px,az=p.pz,bx=p.appr.x,bz=p.appr.z, dx=bx-ax,dz=bz-az, t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1.15); if(Math.hypot(x-(ax+dx*t),z-(az+dz*t))<150+pad)return true; if(Math.hypot(x-bx,z-bz)<380+pad)return true; } return false; }
function addRock(x,z,r,seed){ const g=new T.IcosahedronGeometry(r,1), rnd=mulberry(seed|0), p=g.attributes.position; for(let i=0;i<p.count;i++){ const k=0.78+rnd()*0.5; p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*0.8,p.getZ(i)*k); } g.computeVertexNormals(); const m=new T.Mesh(g,rockMat); m.position.set(x,r*0.12,z); world.add(m); ROCKS.push({x,z,r}); OBST.push({x,z,r:r*0.9,t:'rock'}); }
function buildRocks(){ const rnd=mulberry(4242); let n=0;
  for(const I of ISL){ const cl=I.port?2:4; for(let c=0;c<cl;c++){ const th=rnd()*TAU, sd=70+rnd()*300, R=shoreR(I,th); const cx=I.x+Math.cos(th)*(R+sd), cz=I.z+Math.sin(th)*(R+sd); if(portZone(cx,cz,40))continue; const k=2+((rnd()*3)|0); for(let j=0;j<k;j++){ const x=cx+(rnd()-0.5)*70,z=cz+(rnd()-0.5)*70; if(landSd(x,z)<30||portZone(x,z,30))continue; addRock(x,z,5+rnd()*9,(rnd()*1e6)); n++; } } }
  for(let c=0;c<16;c++){ const x=(rnd()-0.5)*2*6800, z=(rnd()-0.5)*2*6800; if(landSd(x,z)<500||portZone(x,z,200))continue; const k=2+((rnd()*4)|0); for(let j=0;j<k;j++){ addRock(x+(rnd()-0.5)*90,z+(rnd()-0.5)*90,4+rnd()*8,rnd()*1e6); n++; } }
  return n; }
function ptClear(x,z,m){ if(landSd(x,z)<m)return false; for(const o of ROCKS){ if(Math.hypot(x-o.x,z-o.z)<o.r+m)return false; } return true; }
function segClear(ax,az,bx,bz,m){ const L=Math.hypot(bx-ax,bz-az), n=Math.ceil(L/50); for(let i=0;i<=n;i++){ const t=i/n; if(!ptClear(ax+(bx-ax)*t,az+(bz-az)*t,m))return false; } return true; }

/* ---------- mappa del mondo (rasterizzata una volta sola) ---------- */
const MAPN=2048, MPP=WORLD_HALF*2/MAPN; const MAPC=document.createElement('canvas'); MAPC.width=MAPC.height=MAPN;
function drawWorldMap(){ const c=MAPC.getContext('2d'); const g=c.createRadialGradient(MAPN/2,MAPN/2,0,MAPN/2,MAPN/2,MAPN*0.72); g.addColorStop(0,'#0b3244'); g.addColorStop(1,'#071c28'); c.fillStyle=g; c.fillRect(0,0,MAPN,MAPN);
  const tmp=new T.Color(); for(const I of ISL){ const half=Math.ceil(I.R*1.7/MPP), cx=Math.round((I.x+WORLD_HALF)/MPP), cz=Math.round((I.z+WORLD_HALF)/MPP); const w=half*2+1; const img=c.createImageData(w,w), d=img.data;
    const hmap=new Float32Array(w*w); for(let j=0;j<w;j++)for(let i=0;i<w;i++){ const x=(cx-half+i+0.5)*MPP-WORLD_HALF, z=(cz-half+j+0.5)*MPP-WORLD_HALF; hmap[j*w+i]=islandH(I,x,z); }
    for(let j=1;j<w-1;j++)for(let i=1;i<w-1;i++){ const h=hmap[j*w+i], k=(j*w+i)*4; let r,gg,b,a=255;
      if(h<=0){ const dep=-h; const t=clamp(1-dep/6,0,1); if(t<=0.02){ a=0; } else { r=20+90*t; gg=90+110*t; b=110+80*t; a=Math.round(230*t); } }
      else { const hs=(hmap[j*w+i-1]-hmap[j*w+i+1]+hmap[(j-1)*w+i]-hmap[(j+1)*w+i])*0.35; const sh=clamp(1+hs*0.09,0.6,1.45); let t=clamp(h/I.H,0,1); if(h<2.5){ r=224;gg=208;b=158; } else if(t<0.45){ const u=t/0.45; r=118-30*u;gg=162-30*u;b=84-20*u; } else if(t<0.8){ const u=(t-0.45)/0.35; r=88+60*u;gg=132+0*u;b=64+50*u; } else { r=150;gg=146;b=136; }
        r=clamp(r*sh,0,255); gg=clamp(gg*sh,0,255); b=clamp(b*sh,0,255); }
      d[k]=r; d[k+1]=gg; d[k+2]=b; d[k+3]=a; }
    const tc=document.createElement('canvas'); tc.width=tc.height=w; tc.getContext('2d').putImageData(img,0,0); c.drawImage(tc,cx-half,cz-half); }
  c.strokeStyle='rgba(255,255,255,.07)'; c.lineWidth=2; for(let k=-8;k<=8;k+=2){ const p=(k*1000+WORLD_HALF)/MPP; c.beginPath(); c.moveTo(p,0); c.lineTo(p,MAPN); c.moveTo(0,p); c.lineTo(MAPN,p); c.stroke(); }
  c.fillStyle='rgba(120,130,140,.9)'; for(const r of ROCKS){ c.beginPath(); c.arc((r.x+WORLD_HALF)/MPP,(r.z+WORLD_HALF)/MPP,Math.max(2.5,r.r/MPP*1.2),0,TAU); c.fill(); } }

/* ---------- traffico marittimo ---------- */
const SHIPS=[]; const shipGroup=new T.Group(); scene.add(shipGroup);
function hullGeo(len,wid,dep,bowK){ const s=new T.Shape(); s.moveTo(-len/2,-wid/2); s.lineTo(len/2-wid*bowK,-wid/2); s.quadraticCurveTo(len/2,-wid*0.18,len/2,0); s.quadraticCurveTo(len/2,wid*0.18,len/2-wid*bowK,wid/2); s.lineTo(-len/2,wid/2); s.closePath(); const g=new T.ExtrudeGeometry(s,{depth:dep,bevelEnabled:false}); g.rotateX(-PI/2); return g; }
function mkShip(kind,rnd){ const g=new T.Group(); const add=(geo,mat,x,y,z)=>{ const m=new T.Mesh(geo,mat); m.position.set(x,y,z); g.add(m); return m; }; let len,r,spd;
  if(kind==='ferry'){ len=54; r=14; spd=33; add(hullGeo(len,13,4.2,1.1),stdMat(0x1f3d63,0.6),0,-1.2,0); add(new T.BoxGeometry(44,0.4,12),stdMat(0xe7e3da,0.7),-1,3.2,0); add(new T.BoxGeometry(38,4.2,11),stdMat(0xf1eee8,0.6),-2,5.3,0); add(new T.BoxGeometry(14,3.4,10),stdMat(0xf1eee8,0.6),5,9,0); add(new T.BoxGeometry(36,0.8,11.2),stdMat(0x2a3a4a,0.3),-2,5.6,0); add(new T.CylinderGeometry(1.6,2,5,10),stdMat(0xc0392b,0.6),-14,10.5,0); }
  else if(kind==='cargo'){ len=118; r=22; spd=21; add(hullGeo(len,19,7,1.3),stdMat(0x7a2e2a,0.7),0,-2.5,0); add(new T.BoxGeometry(14,14,17),stdMat(0xe8e8e8,0.6),-44,11.5,0); const cc=[0xc0392b,0x2d6fa6,0xd9a05b,0x3f7d54,0xb9b3a6]; for(let k=0;k<7;k++)for(let l=0;l<2;l++){ add(new T.BoxGeometry(10,5.2,15),stdMat(cc[(rnd()*cc.length)|0],0.8),-24+k*10.5,6.8+l*5.3,0); } }
  else if(kind==='fish'){ len=15; r=7; spd=12; add(hullGeo(len,4.6,1.9,1),stdMat(0x2d6fa6,0.7),0,-0.6,0); add(new T.BoxGeometry(4,2.6,3.4),stdMat(0xf1eee8,0.7),-1.5,2.2,0); add(new T.CylinderGeometry(0.12,0.12,7,6),stdMat(0x333,0.6),1.5,4.5,0); add(new T.BoxGeometry(5,0.2,5.2),stdMat(0xc0392b,0.8),-4.5,1.4,0); }
  else { len=12; r=6; spd=14; add(hullGeo(len,3.4,1.2,1.2),stdMat(0xf1eee8,0.5),0,-0.4,0); add(new T.CylinderGeometry(0.1,0.1,15,6),stdMat(0xbbbbbb,0.4,0.6),0.8,8.2,0);
    const sg=new T.BufferGeometry(); sg.setAttribute('position',new T.Float32BufferAttribute([0.8,15.4,0,0.8,2.2,0,-4.6,2.2,0, 0.8,15.2,0.04,1.9,2.4,0.04,5.4,2.4,0.04],3)); sg.setIndex([0,1,2,3,4,5]); sg.computeVertexNormals(); add(sg,new T.MeshStandardMaterial({color:0xf6f3ea,roughness:0.8,side:T.DoubleSide}),0,0,0); }
  g.userData={kind,len,r,spd}; return g; }
function pickLane(rnd,anchors,lo,hi){ for(let t=0;t<400;t++){ const a=anchors[(rnd()*anchors.length)|0]; let b; if(rnd()<0.5)b=anchors[(rnd()*anchors.length)|0]; else b={x:(rnd()-0.5)*13000,z:(rnd()-0.5)*13000}; const L=Math.hypot(a.x-b.x,a.z-b.z); if(L<lo||L>hi)continue; if(!ptClear(a.x,a.z,230)||!ptClear(b.x,b.z,230))continue; if(!segClear(a.x,a.z,b.x,b.z,230))continue; return [a,b]; } return null; }
function buildTraffic(){ const rnd=mulberry(777); const anchors=PORTS.map(p=>({x:p.px+p.out[0]*520,z:p.pz+p.out[1]*520})); for(let i=0;i<8;i++)anchors.push({x:(rnd()-0.5)*12000,z:(rnd()-0.5)*12000});
  const plan=[['ferry',2],['cargo',1],['fish',3],['sail',3]];
  for(const [kind,n] of plan)for(let i=0;i<n;i++){ const lane=pickLane(rnd,anchors,kind==='cargo'?5000:2200,kind==='fish'||kind==='sail'?4500:9000); if(!lane)continue; const g=mkShip(kind,rnd); shipGroup.add(g); const u=rnd(); const a=lane[0],b=lane[1]; const s={g,kind,a,b,dir:1,r:g.userData.r,len:g.userData.len,x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,psi:Math.atan2(b.z-a.z,b.x-a.x),spd:g.userData.spd/3.6,ph:rnd()*TAU,vx:0,vz:0}; SHIPS.push(s); } }
const DYN=[]; // cerchi mobili (navi e rivali), ricalcolati a ogni frame
function stepShips(dt){ DYN.length=0; for(const s of SHIPS){ const tgt=s.dir>0?s.b:s.a; const want=Math.atan2(tgt.z-s.z,tgt.x-s.x); const da=angDiff(want,s.psi); s.psi+=clamp(da,-0.22*dt,0.22*dt); const cs=Math.cos(s.psi),sn=Math.sin(s.psi); s.vx=cs*s.spd; s.vz=sn*s.spd; s.x+=s.vx*dt; s.z+=s.vz*dt; if(Math.hypot(tgt.x-s.x,tgt.z-s.z)<90)s.dir*=-1;
    const hy=waveH(s.x,s.z,GAME.tw); s.g.position.set(s.x,hy*0.85+0.4,s.z); const rk=(0.3+SEA.hs*0.2)*0.045; s.g.rotation.set(Math.sin(GAME.tw*0.7+s.ph)*rk,-s.psi,Math.sin(GAME.tw*0.5+s.ph*2)*rk*0.6,'YXZ');
    const n=s.kind==='cargo'?3:(s.kind==='ferry'?2:1); for(let k=0;k<n;k++){ const o=n===1?0:(k/(n-1)-0.5)*(s.len*0.55); DYN.push({x:s.x+cs*o,z:s.z+sn*o,r:s.r*(n>1?0.62:1),vx:s.vx,vz:s.vz,t:'ship'}); } } }

/* ---------- delfini ---------- */
const DOLPH=[]; const dolGeo=(function(){ const g=new T.SphereGeometry(1,10,8); g.scale(1.9,0.5,0.5); return g; })(); const dolMat=stdMat(0x5d7482,0.5);
function dolphinTick(dt){ if(!DOLPH.length){ for(let i=0;i<6;i++){ const m=new T.Mesh(dolGeo,dolMat); m.visible=false; scene.add(m); DOLPH.push({m,t:-Math.random()*8,x:0,z:0,a:0}); } }
  for(const d of DOLPH){ d.t+=dt; if(d.t<0)continue;
    if(!d.m.visible){ if(GAME.mode!=='play'||SEA.hs>1.8||B.kmh<8||SEA.night>0.5){ d.t=-3; continue; } const ang=B.psi+(Math.random()-0.5)*1.3, dist=40+Math.random()*90; d.x=B.x+Math.cos(ang)*dist; d.z=B.z+Math.sin(ang)*dist; d.a=B.psi+(Math.random()<0.5?1:-1)*(1.2+Math.random()); d.m.visible=true; d.t=0; }
    if(d.t>1.6){ d.m.visible=false; d.t=-(4+Math.random()*14); continue; }
    const u=d.t/1.6; const y=waveH(d.x,d.z,GAME.tw)+Math.sin(u*PI)*2.4-0.5; d.x+=Math.cos(d.a)*9*dt; d.z+=Math.sin(d.a)*9*dt; d.m.position.set(d.x,y,d.z); d.m.rotation.set(0,-d.a,Math.cos(u*PI)*0.9); } }

/* ---------- collisioni ---------- */
const BCIR=[[8.6,0],[3.2,0],[-2.6,0],[-6.6,0]];
function hullHit(impact,what){ const dmg=EQ.dmgMul*Math.min(65,Math.pow(impact/24,2)*3.2); if(GAME.mode==='play'&&!(GAME.sb&&SB.inv)){ B.hull=Math.max(0,B.hull-dmg); flashVig(Math.min(1,0.35+impact*0.01)); toast((what||'Collisione')+': scafo -'+Math.max(1,Math.round(dmg))+'%','bad'); GAME.hitFlag=(GAME.hitFlag||0)+1; GAME.hitDmg=(GAME.hitDmg||0)+dmg; } Snd.crash(impact);
  const w=bodyPoint(7,0); for(let i=0;i<26;i++){ const a=Math.random()*TAU; spawn(0,w[0],B.hs+0.5,w[1],Math.cos(a)*6+B.vx*0.2,5+Math.random()*6,Math.sin(a)*6+B.vz*0.2,1.1,1.2,1.3,0.8); } }
function bump(nx,nz,pen,what){ B.x+=nx*pen; B.z+=nz*pen; const vn=B.vx*nx+B.vz*nz; if(vn<0){ const imp=-vn*3.6; B.vx-=1.18*vn*nx; B.vz-=1.18*vn*nz; B.v=Math.max(0,B.v+vn*1.05); if(imp>5&&GAME.hitCd<=0){ GAME.hitCd=0.35; hullHit(imp,what); } } }
GAME.hitCd=0;
function collideBoat(dt){ GAME.hitCd-=dt; if(GAME.docked)return;
  for(const p of [[9,0],[-7.2,0],[1,2.4],[1,-2.4]]){ const w=bodyPoint(p[0],p[1]); const sd=landSd(w[0],w[1]); if(sd<4){ const gx=landSd(w[0]+2,w[1])-landSd(w[0]-2,w[1]), gz=landSd(w[0],w[1]+2)-landSd(w[0],w[1]-2), gl=Math.hypot(gx,gz)||1; bump(gx/gl,gz/gl,4-sd,'Spiaggia'); } }
  const rb=2.6; for(const list of [OBST,DYN]){ for(const o of list){ const dx0=B.x-o.x,dz0=B.z-o.z; const rr=o.r+rb+10; if(dx0*dx0+dz0*dz0>(rr+10)*(rr+10))continue;
    for(const c of BCIR){ const w=bodyPoint(c[0],c[1]); const dx=w[0]-o.x,dz=w[1]-o.z, d=Math.hypot(dx,dz), mn=o.r+rb; if(d<mn){ const nx=d>0.01?dx/d:1,nz=d>0.01?dz/d:0; if(o.vx!==undefined){ const rv=(B.vx-o.vx)*nx+(B.vz-o.vz)*nz; if(rv<0){ const imp=-rv*3.6; B.x+=nx*(mn-d); B.z+=nz*(mn-d); B.vx-=1.1*rv*nx; B.vz-=1.1*rv*nz; B.v=Math.max(0,B.v+rv*1.0); if(imp>5&&GAME.hitCd<=0){ GAME.hitCd=0.35; hullHit(imp,o.t==='rival'?'Contatto con un rivale':'Collisione con una nave'); } } else { B.x+=nx*(mn-d)*0.5; B.z+=nz*(mn-d)*0.5; } } else bump(nx,nz,mn-d,o.t==='pier'?'Molo':'Scoglio'); break; } } } } }

/* ---------- luce notturna del mondo ---------- */
const WINDAY=new T.Color(0x2a3036), WINNIGHT=new T.Color(0xffd08a), LAMPDAY=new T.Color(0x303840), LAMPNIGHT=new T.Color(0xfff0c0);
function worldNight(nf,dt){ litMat.color.copy(WINDAY).lerp(WINNIGHT,sstep(0.15,0.7,nf)); lampMat.color.copy(LAMPDAY).lerp(LAMPNIGHT,sstep(0.15,0.6,nf));
  const blink=Math.sin(GAME.tw*3)>0?1:0.25; for(const p of PORTS){ if(p.headLight)p.headLight.material.color.setRGB(0.2*blink+0.1,1*blink,0.55*blink); }
  for(const l of LH){ l.beam.rotation.y+=dt*0.9; l.beamMat.opacity=sstep(0.12,0.6,nf)*0.2; l.beam.visible=nf>0.1; } }

function buildWorld(){ ISL.forEach(buildIsland); ISL.forEach((I,i)=>{ if(I.port)buildPort(I,PORTS.length); if(I.light)buildLight(I); }); ISL.forEach(buildTrees); const nr=buildRocks(); buildTraffic(); drawWorldMap();
  ISL.forEach((I,i)=>{ uIs[i].set(I.x,I.z,I.R,0); uIs2[i].set(I.h[0],I.h[1],I.h[2],I.h[3]); uIs3[i].set(I.h[4],I.h[5],0,0); }); winIM.instanceMatrix.needsUpdate=true; return nr; }
function nearestPort(x,z){ let b=null,bd=1e12; for(const p of PORTS){ const d=Math.hypot(x-p.berth.x,z-p.berth.z); if(d<bd){ bd=d; b=p; } } return b; }
