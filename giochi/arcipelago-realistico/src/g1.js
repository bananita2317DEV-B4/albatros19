
/* =====================================================================
   G1 · MATERIALI PBR PROCEDURALI
   Texture generate al caricamento (nessun file esterno):
   albedo + rugosità nel canale alfa, mappa normale separata.
   ===================================================================== */
function tn(x,y,px,py,s){ const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  const wx=i=>((i%px)+px)%px, wy=i=>((i%py)+py)%py;
  const a=hash2(wx(ix),wy(iy),s),b=hash2(wx(ix+1),wy(iy),s),c=hash2(wx(ix),wy(iy+1),s),d=hash2(wx(ix+1),wy(iy+1),s);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
/* rumore a frattali che si ripete: (x,y) in celle, periodo px,py */
function tf(x,y,px,py,oct,s){ let a=0.5,sum=0,n=0; for(let o=0;o<oct;o++){ sum+=a*tn(x,y,px,py,s+o*7); n+=a; x*=2;y*=2;px*=2;py*=2;a*=0.5; } return sum/n; }
/* celle di Voronoi che si ripetono: restituisce [F1,F2,id] */
function vor(x,y,p,s){ const ix=Math.floor(x),iy=Math.floor(y); let f1=9,f2=9,id=0; for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){ const cx=ix+i,cy=iy+j, wx=((cx%p)+p)%p, wy=((cy%p)+p)%p; const px=cx+hash2(wx,wy,s), py=cy+hash2(wx,wy,s+91); const d=Math.hypot(x-px,y-py); if(d<f1){ f2=f1; f1=d; id=hash2(wx,wy,s+17); } else if(d<f2)f2=d; } return [f1,f2,id]; }
const _ss=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };

const PBR={};
/* shade(u,v,out) riempie out=[r,g,b (sRGB 0..1), rugosità, altezza] */
function bakePBR(N,shade,ns){ const H=new Float32Array(N*N), A=new Uint8Array(N*N*4), o=[0,0,0,0,0];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){ shade(i/N,j/N,o); const k=(j*N+i)*4; A[k]=clamp(o[0],0,1)*255; A[k+1]=clamp(o[1],0,1)*255; A[k+2]=clamp(o[2],0,1)*255; A[k+3]=clamp(o[3],0,1)*255; H[j*N+i]=o[4]; }
  const Nn=new Uint8Array(N*N*4); const w=i=>(i+N)%N;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){ const dx=(H[j*N+w(i+1)]-H[j*N+w(i-1)])*ns, dy=(H[w(j+1)*N+i]-H[w(j-1)*N+i])*ns; const l=1/Math.hypot(dx,dy,1); const k=(j*N+i)*4; Nn[k]=(-dx*l*0.5+0.5)*255; Nn[k+1]=(-dy*l*0.5+0.5)*255; Nn[k+2]=(l*0.5+0.5)*255; Nn[k+3]=255; }
  const mk=(d,srgb)=>{ const t=new T.DataTexture(d,N,N,T.RGBAFormat); t.wrapS=t.wrapT=T.RepeatWrapping; t.magFilter=T.LinearFilter; t.minFilter=T.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); if(srgb)t.encoding=T.sRGBEncoding; t.needsUpdate=true; return t; };
  return {a:mk(A,true),n:mk(Nn,false)}; }
const mixc=(o,a,b,t)=>{ o[0]=a[0]+(b[0]-a[0])*t; o[1]=a[1]+(b[1]-a[1])*t; o[2]=a[2]+(b[2]-a[2])*t; };

function buildPBRTextures(N){
  const t0=performance.now(); const S=N/256;
  /* roccia: strati, crepe e licheni */
  PBR.rock=bakePBR(N,(u,v,o)=>{ const x=u*8,y=v*8; const h=tf(x,y,8,8,5,3); const w=vor(u*6+tf(x,y,8,8,2,9)*0.35,v*6+tf(x+3,y,8,8,2,11)*0.35,6,5); const edge=w[1]-w[0]; const crack=_ss(0.0,0.10,edge);
    const strata=Math.sin((v*3+tf(u*4,v*4,4,4,3,21)*0.9)*TAU*2)*0.5+0.5; const hh=h*0.55+crack*0.30+strata*0.08+w[2]*0.12;
    const b=0.30+0.28*h+0.1*w[2]; const c=[0.50*b*2,0.47*b*2,0.43*b*2]; const lich=_ss(0.66,0.8,tf(u*5,v*5,5,5,4,33)); c[0]=c[0]*(1-lich*0.35)+0.34*lich*0.5; c[1]=c[1]*(1-lich*0.2)+0.46*lich*0.5; c[2]=c[2]*(1-lich*0.4)+0.22*lich*0.5;
    const dk=0.55+0.45*crack; o[0]=c[0]*dk; o[1]=c[1]*dk; o[2]=c[2]*dk; o[3]=0.82+0.15*h-lich*0.05; o[4]=hh; },6.0*S);
  /* sabbia: ondulazioni e grana */
  PBR.sand=bakePBR(N,(u,v,o)=>{ const rip=Math.sin((v*7+tf(u*3,v*3,3,3,3,41)*1.6)*TAU)*0.5+0.5; const gr=tf(u*64,v*64,64,64,2,43); const bits=_ss(0.78,0.9,tf(u*20,v*20,20,20,2,47)); const n=tf(u*6,v*6,6,6,3,45);
    const c=[0.86,0.77,0.58]; const k=0.88+0.2*n+0.08*gr-0.1*bits; o[0]=c[0]*k; o[1]=c[1]*k; o[2]=c[2]*k*(1-0.08*bits); o[3]=0.93+0.05*gr; o[4]=rip*0.42+gr*0.16+bits*0.1; },2.4*S);
  /* erba e terriccio */
  PBR.grass=bakePBR(N,(u,v,o)=>{ const a=tf(u*7,v*7,7,7,4,51), b=tf(u*40,v*40,40,40,2,53), soil=_ss(0.62,0.78,tf(u*9,v*9,9,9,3,55)); const g1=[0.17,0.30,0.08], g2=[0.34,0.44,0.14], so=[0.20,0.15,0.09];
    mixc(o,g1,g2,a); const k=0.8+0.4*b; o[0]*=k; o[1]*=k; o[2]*=k; o[0]=o[0]*(1-soil*0.6)+so[0]*soil*0.6; o[1]=o[1]*(1-soil*0.6)+so[1]*soil*0.6; o[2]=o[2]*(1-soil*0.6)+so[2]*soil*0.6; o[3]=0.88+0.1*b; o[4]=b*0.5+a*0.4; },3.2*S);
  /* corteccia */
  PBR.bark=bakePBR(N,(u,v,o)=>{ const r=tf(u*6,v*1.5,6,2,4,61), fine=tf(u*24,v*4,24,4,3,63); const ridge=Math.abs(r*2-1); const k=0.28+0.35*r+0.15*fine; o[0]=k*0.95; o[1]=k*0.76; o[2]=k*0.58; o[3]=0.9; o[4]=ridge*0.8+fine*0.3; },4.5*S);
  /* assi di legno (molo) */
  PBR.wood=bakePBR(N,(u,v,o)=>{ const row=Math.floor(v*8), loc=v*8-row; const seam=_ss(0,0.035,loc)*_ss(1,0.965,loc); const rv=hash2(row,7,71); const shift=hash2(row,3,73);
    const grain=tf(u*2+shift*2,v*8*8,2,64,4,75+row%5)*0.7+tf(u*14,v*64,14,64,2,77)*0.3; const base=[0.50+0.12*rv,0.36+0.09*rv,0.24+0.06*rv]; const k=0.7+0.55*grain; o[0]=base[0]*k*seam; o[1]=base[1]*k*seam; o[2]=base[2]*k*seam; o[3]=0.72+0.2*(1-grain)-0.15*(1-seam); o[4]=grain*0.3+seam*0.6; },3.0*S);
  /* cemento */
  PBR.concrete=bakePBR(N,(u,v,o)=>{ const n=tf(u*10,v*10,10,10,4,81), fine=tf(u*80,v*80,80,80,2,83); const pit=_ss(0.55,0.6,vor(u*24,v*24,24,85)[0]); const k=0.52+0.18*n+0.06*fine-0.08*(1-pit); o[0]=k; o[1]=k*0.99; o[2]=k*0.96; o[3]=0.88+0.1*fine; o[4]=n*0.3+fine*0.3-(1-pit)*0.2; },2.4*S);
  /* intonaco */
  PBR.plaster=bakePBR(N,(u,v,o)=>{ const n=tf(u*12,v*12,12,12,4,91), fine=tf(u*90,v*90,90,90,2,93), st=_ss(0.6,0.85,tf(u*3,v*6,3,6,3,95)); const k=0.88+0.08*n+0.05*fine-0.14*st*v; o[0]=k; o[1]=k*0.99; o[2]=k*0.97; o[3]=0.92; o[4]=fine*0.4+n*0.2; },1.8*S);
  /* tegole */
  PBR.roof=bakePBR(N,(u,v,o)=>{ const rows=10, cols=10; const ry=v*rows, row=Math.floor(ry), ly=ry-row; const cx=u*cols+(row%2?0.5:0), col=Math.floor(cx), lx=cx-col; const id=hash2(((col%cols)+cols)%cols,row,101);
    const curve=Math.sin(lx*PI), lap=_ss(0.0,0.22,ly)*(1-0.0); const shade=0.55+0.45*curve; const k=(0.72+0.5*id)*(0.55+0.45*ly)*(0.75+0.25*shade); const moss=_ss(0.7,0.92,tf(u*6,v*6,6,6,3,103))*0.5;
    o[0]=(0.60*k)*(1-moss)+0.28*moss; o[1]=(0.26*k)*(1-moss)+0.38*moss; o[2]=(0.16*k)*(1-moss)+0.18*moss; o[3]=0.62+0.2*(1-id); o[4]=curve*0.35+ly*0.55+id*0.05; },3.4*S);
  /* lamiera verniciata, spazzolata */
  PBR.metal=bakePBR(N,(u,v,o)=>{ const st=tf(u*2,v*180,2,180,3,111), sc=_ss(0.93,0.99,tn(u*40,v*8,40,8,113)); const k=0.86+0.07*st+0.06*sc; o[0]=k; o[1]=k; o[2]=k*1.01; o[3]=0.36+0.2*st; o[4]=st*0.14+sc*0.3; },1.2*S);
  /* onde: normali piccole che si ripetono, per l'oceano */
  PBR.water=bakePBR(N,(u,v,o)=>{ const a=tf(u*9,v*9,9,9,5,121), b=tf(u*22+a*3,v*22,22,22,3,123); const rid=1-Math.abs(a*2-1); o[0]=0.5; o[1]=0.5; o[2]=0.5; o[3]=0.5; o[4]=a*0.6+rid*0.5+b*0.25; },3.4*S);
  /* schiuma e caustiche: valore singolo nel canale rosso e verde */
  const FN=Math.min(N,256);
  PBR.fx=bakePBR(FN,(u,v,o)=>{ const w=vor(u*7,v*7,7,131), w2=vor(u*13+0.37,v*13+0.11,13,133); const ca=Math.pow(clamp(1-(w[1]-w[0])*2.4,0,1),3), cb=Math.pow(clamp(1-(w2[1]-w2[0])*2.6,0,1),3); const foam=tf(u*18,v*18,18,18,4,135)*0.6+tf(u*5,v*5,5,5,3,137)*0.4;
    o[0]=ca*0.7+cb*0.5; o[1]=foam; o[2]=ca; o[3]=cb; o[4]=0; },1.0);
  PBR.fx.a.encoding=T.LinearEncoding; PBR.fx.a.needsUpdate=true;
  console.log('texture PBR',Math.round(performance.now()-t0),'ms');
}

/* foglie, aghi, fronde, ciuffi: disegnati con canvas (canale alfa) */
const LEAF={};
function cvs(n,h){ const c=document.createElement('canvas'); c.width=n; c.height=h||n; return c; }
function cvTex(c,srgb){ const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=4; t.encoding=srgb===false?T.LinearEncoding:T.sRGBEncoding; t.premultiplyAlpha=false; t.generateMipmaps=true; t.minFilter=T.LinearMipmapLinearFilter; return t; }
function buildLeafTextures(){ const rnd=mulberry(77);
  { const c=cvs(256), g=c.getContext('2d'); g.clearRect(0,0,256,256); // foglie larghe
    for(let i=0;i<520;i++){ const x=rnd()*256,y=rnd()*256,a=rnd()*TAU,l=10+rnd()*13,w=l*0.42; const l1=22+rnd()*16, h=92+rnd()*30; g.save(); for(const ox of [-256,0,256])for(const oy of [-256,0,256]){ if((x+ox<-30||x+ox>286||y+oy<-30||y+oy>286))continue; g.setTransform(1,0,0,1,x+ox,y+oy); g.rotate(a); g.fillStyle='hsl('+h+' '+(38+rnd()*20)+'% '+(l1)+'%)'; g.beginPath(); g.ellipse(0,0,l,w,0,0,TAU); g.fill(); g.strokeStyle='rgba(0,0,0,.18)'; g.lineWidth=0.8; g.beginPath(); g.moveTo(-l,0); g.lineTo(l,0); g.stroke(); } g.restore(); }
    LEAF.broad=cvTex(c); }
  { const c=cvs(256), g=c.getContext('2d'); // aghi di pino: bordo inferiore irregolare
    g.clearRect(0,0,256,256); for(let i=0;i<1400;i++){ const x=rnd()*256, y0=rnd()*200+20, L=26+rnd()*40, a=(rnd()-0.5)*0.9+Math.PI/2; const h=100+rnd()*22, l=16+rnd()*14; g.strokeStyle='hsl('+h+' '+(34+rnd()*16)+'% '+l+'%)'; g.lineWidth=1.3+rnd()*1.1; g.beginPath(); g.moveTo(x,y0); g.lineTo(x+Math.cos(a)*L*0.4,y0+Math.sin(a)*L); g.stroke(); }
    g.globalCompositeOperation='destination-in'; g.fillStyle='#000'; g.beginPath(); g.moveTo(0,0); g.lineTo(256,0); for(let x=256;x>=0;x-=8){ g.lineTo(x,214+Math.sin(x*0.35)*26+rnd()*26); } g.closePath(); g.fill();
    LEAF.pine=cvTex(c); }
  { const c=cvs(128,256), g=c.getContext('2d'); // fronda di palma, nervatura al centro
    g.clearRect(0,0,128,256); g.strokeStyle='#4b6a2a'; g.lineWidth=3; g.beginPath(); g.moveTo(64,2); g.lineTo(64,254); g.stroke();
    for(let y=8;y<250;y+=5){ const t=y/256, L=(1-t*0.6)*58*(0.55+0.45*Math.sin(Math.min(1,t*1.8)*PI*0.9)+0.15); for(const sd of [-1,1]){ const h=96+rnd()*16, l=20+rnd()*10; g.strokeStyle='hsl('+h+' 45% '+l+'%)'; g.lineWidth=2.4; g.beginPath(); g.moveTo(64,y); g.quadraticCurveTo(64+sd*L*0.6,y+8+L*0.1,64+sd*L,y+22+L*0.35); g.stroke(); } }
    LEAF.palm=cvTex(c); }
  { const c=cvs(128,128), g=c.getContext('2d'); // ciuffo d'erba
    g.clearRect(0,0,128,128); for(let i=0;i<22;i++){ const x0=14+rnd()*100, lean=(rnd()-0.5)*54, hgt=60+rnd()*62, w=2.2+rnd()*2.6; const h=78+rnd()*26, s=34+rnd()*22, l=20+rnd()*20; const gr=g.createLinearGradient(0,128,0,128-hgt); gr.addColorStop(0,'hsl('+h+' '+s+'% '+(l*0.55)+'%)'); gr.addColorStop(1,'hsl('+(h+8)+' '+s+'% '+(l*1.25)+'%)'); g.fillStyle=gr; g.beginPath(); g.moveTo(x0-w,128); g.quadraticCurveTo(x0-w*0.5+lean*0.4,128-hgt*0.55,x0+lean,128-hgt); g.quadraticCurveTo(x0+w*0.5+lean*0.4,128-hgt*0.55,x0+w,128); g.closePath(); g.fill(); }
    LEAF.grass=cvTex(c); }
}

/* ---------- geometrie unite ---------- */
function mergeGeos(list){ const gs=list.map(g=>g.index?g.toNonIndexed():g); const names=['position','normal','uv','color']; const out=new T.BufferGeometry();
  for(const nm of names){ const sz=nm==='uv'?2:3; let tot=0; gs.forEach(g=>{ if(g.attributes[nm])tot+=g.attributes[nm].count; else tot+=g.attributes.position.count; }); const arr=new Float32Array(tot*sz); let o=0; gs.forEach(g=>{ const n=g.attributes.position.count; if(g.attributes[nm]){ arr.set(g.attributes[nm].array,o); } else if(nm==='color'){ for(let i=0;i<n*3;i++)arr[o+i]=1; } o+=n*sz; }); if(nm==='color'&&!gs.some(g=>g.attributes.color))continue; if(nm==='uv'&&!gs.some(g=>g.attributes.uv))continue; out.setAttribute(nm,new T.BufferAttribute(arr,sz)); }
  return out; }
function paint(g,r,gr,b){ const n=g.attributes.position.count, a=new Float32Array(n*3); for(let i=0;i<n;i++){ a[i*3]=r; a[i*3+1]=gr; a[i*3+2]=b; } g.setAttribute('color',new T.BufferAttribute(a,3)); return g; }
function tubeGeo(pts,r0,r1,seg){ const n=pts.length, pos=[], uv=[], idx=[], nrm=[]; for(let i=0;i<n;i++){ const t=i/(n-1), p=pts[i], q=pts[Math.min(n-1,i+1)], pr=pts[Math.max(0,i-1)]; const tx=q.x-pr.x, ty=q.y-pr.y, tz=q.z-pr.z, tl=Math.hypot(tx,ty,tz)||1; const t3=new T.Vector3(tx/tl,ty/tl,tz/tl); const a=Math.abs(t3.y)<0.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0); const s=new T.Vector3().crossVectors(t3,a).normalize(), u=new T.Vector3().crossVectors(s,t3); const r=r0+(r1-r0)*t;
    for(let k=0;k<=seg;k++){ const ang=k/seg*TAU, cx=Math.cos(ang), cy=Math.sin(ang); const nx=s.x*cx+u.x*cy, ny=s.y*cx+u.y*cy, nz=s.z*cx+u.z*cy; pos.push(p.x+nx*r,p.y+ny*r,p.z+nz*r); nrm.push(nx,ny,nz); uv.push(k/seg*2,t*3); } }
  for(let i=0;i<n-1;i++)for(let k=0;k<seg;k++){ const a=i*(seg+1)+k,b=a+1,c=a+seg+1,d=c+1; idx.push(a,c,b,b,c,d); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); return g; }

/* tre specie di albero, ciuffi, cespugli e rocce */
const GEO={};
function buildFoliageGeos(){ const rnd=mulberry(404);
  // pino: gonne di aghi sovrapposte
  { const L=[]; const n=8; for(let k=0;k<n;k++){ const t=k/(n-1), y0=2.6+t*10.2, r0=(1-t*0.82)*3.0+0.35, h=3.5-t*1.0; const g=new T.ConeGeometry(r0,h,13,1,true); g.rotateY(k*0.7); const uvs=g.attributes.uv; for(let i=0;i<uvs.count;i++){ uvs.setXY(i,uvs.getX(i)*3,uvs.getY(i)); } g.translate(0,y0+h/2,0); L.push(g); }
    GEO.pineCrown=mergeGeos(L); const tr=tubeGeo([new T.Vector3(0,-0.3,0),new T.Vector3(0.05,3,0),new T.Vector3(0,7,0.04),new T.Vector3(0,12.6,0)],0.55,0.09,6); GEO.pineTrunk=tr; }
  // latifoglia: tronco con rami e chioma a blocchi
  { const blobs=[[0,7.0,0,3.5,1],[2.2,5.9,0.7,2.5,0],[-2.0,6.1,-0.9,2.6,0],[0.5,9.0,-0.5,2.4,0],[-0.7,5.0,2.0,2.2,0],[1.0,5.2,-2.1,2.3,0],[-2.3,7.4,1.5,2.0,0],[2.0,7.9,-1.6,2.0,0]]; const L=[];
    blobs.forEach((b,i)=>{ const g=new T.IcosahedronGeometry(b[3],b[4]); const p=g.attributes.position; for(let k=0;k<p.count;k++){ const f=0.82+0.36*hash2(Math.round(p.getX(k)*7),Math.round(p.getY(k)*7+i*5),Math.round(p.getZ(k)*7)); p.setXYZ(k,p.getX(k)*f,p.getY(k)*f*0.85,p.getZ(k)*f); } const uv=g.attributes.uv; for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*4,uv.getY(k)*3); g.translate(b[0],b[1],b[2]); g.computeVertexNormals(); L.push(g); });
    GEO.broadCrown=mergeGeos(L);
    const T1=tubeGeo([new T.Vector3(0,-0.3,0),new T.Vector3(0.1,2.5,0.05),new T.Vector3(0,5.2,0)],0.5,0.25,7), T2=tubeGeo([new T.Vector3(0,3.4,0),new T.Vector3(1.3,5.2,0.5),new T.Vector3(2.2,6.1,0.7)],0.2,0.08,5), T3=tubeGeo([new T.Vector3(0,3.8,0),new T.Vector3(-1.2,5.3,-0.5),new T.Vector3(-2.0,6.2,-0.9)],0.18,0.07,5), T4=tubeGeo([new T.Vector3(0,4.6,0),new T.Vector3(0.2,6.8,-0.2),new T.Vector3(0.5,8.6,-0.5)],0.17,0.07,5);
    GEO.broadTrunk=mergeGeos([T1,T2,T3,T4]); }
  // palma: tronco curvo e fronde che cadono
  { const pts=[]; for(let i=0;i<=8;i++){ const t=i/8; pts.push(new T.Vector3(Math.sin(t*1.5)*1.3*t,t*8.2,0)); } GEO.palmTrunk=tubeGeo(pts,0.42,0.26,7);
    const top=pts[8]; const L=[]; const FR=11; for(let f=0;f<FR;f++){ const a=f/FR*TAU+hash2(f,1,3)*0.4, len=4.4+hash2(f,2,3)*1.4, S=8, pos=[], uv=[], idx=[]; const dx=Math.cos(a), dz=Math.sin(a); const up0=0.9+hash2(f,5,3)*0.4;
      for(let s=0;s<=S;s++){ const t=s/S, d=t*len, y=up0*d*(1-t*0.0)-d*d*0.17, wid=0.95*Math.sin(Math.min(1,0.18+t*0.95)*PI*0.92)+0.04; const cx=top.x+dx*d, cy=top.y+y, cz=top.z+dz*d; const px=-dz, pz=dx; pos.push(cx-px*wid,cy,cz-pz*wid, cx+px*wid,cy,cz+pz*wid); uv.push(0,1-t, 1,1-t); if(s<S){ const k=s*2; idx.push(k,k+2,k+1,k+1,k+2,k+3); } }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); const nn=g.attributes.normal; for(let k=0;k<nn.count;k++)nn.setXYZ(k,0,1,0); L.push(g); }
    GEO.palmCrown=mergeGeos(L); }
  // ciuffo d'erba: tre piani incrociati
  { const L=[]; for(let k=0;k<3;k++){ const g=new T.PlaneGeometry(1.15,0.85); g.translate(0,0.425,0); g.rotateY(k*PI/3); const nn=g.attributes.normal; for(let i=0;i<nn.count;i++)nn.setXYZ(i,0,1,0); L.push(g); } GEO.tuft=mergeGeos(L); }
  // cespuglio: blob basso
  { const g=new T.IcosahedronGeometry(1.1,1); const p=g.attributes.position; for(let k=0;k<p.count;k++){ const f=0.8+0.4*hash2(Math.round(p.getX(k)*9),Math.round(p.getY(k)*9),Math.round(p.getZ(k)*9)); p.setXYZ(k,p.getX(k)*f*1.3,p.getY(k)*f*0.75,p.getZ(k)*f*1.3); } const uv=g.attributes.uv; for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*3,uv.getY(k)*2); g.translate(0,0.55,0); g.computeVertexNormals(); GEO.bush=g; }
  // rocce: quattro varianti ricavate da un'icosfera
  GEO.rock=[]; for(let v=0;v<4;v++){ const g=new T.IcosahedronGeometry(1,3), p=g.attributes.position, sd=11+v*17; for(let k=0;k<p.count;k++){ const x=p.getX(k),y=p.getY(k),z=p.getZ(k); const n1=fbm2(x*1.7+sd,z*1.7+y*1.3,sd), n2=Math.abs(fbm2(x*3.6+y*2.1,z*3.6-sd,sd+5)*2-1); let r=0.72+0.5*n1+0.22*(1-n2); const flat=y<-0.25?0.55+0.45*(1+y)/0.75:1; p.setXYZ(k,x*r*(1+0.18*v*0.4),y*r*0.78*flat,z*r*(1.12-0.1*v*0.3)); } g.computeVertexNormals(); GEO.rock.push(g); }
}

/* ---------- materiali ---------- */
const WIND={uTime:{value:0},uWind:{value:0.3},uFar:{value:260}};
function patchRough(mat){ const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev)prev(sh,r); sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','vec4 texelColor=mapTexelToLinear(texture2D(map,vUv)); diffuseColor.rgb*=texelColor.rgb; float pbrRough=texelColor.a;').replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*clamp(pbrRough*1.05,0.04,1.);'); }; return mat; }
/* materiale PBR generico: albedo/rugosità e normale da PBR.x, ripetizione in metri */
function pbrMat(set,o){ o=o||{}; const sx=o.rep||[1,1]; set.a.repeat.set(sx[0],sx[1]); set.n.repeat.set(sx[0],sx[1]);
  const m=new T.MeshStandardMaterial({map:set.a,normalMap:set.n,normalScale:new T.Vector2(o.ns||1,o.ns||1),color:o.color===undefined?0xffffff:o.color,roughness:o.rough===undefined?1:o.rough,metalness:o.metal||0,side:o.side||T.FrontSide,vertexColors:!!o.vc,envMapIntensity:o.env===undefined?0.8:o.env});
  if(o.emissive){ m.emissive=new T.Color(o.emissive); m.emissiveIntensity=o.ei||1; }
  return patchRough(m); }
/* BoxGeometry con UV in metri: la texture mantiene la scala reale */
function boxUV(w,h,d,tile){ const g=new T.BoxGeometry(w,h,d), uv=g.attributes.uv, n=g.attributes.normal; for(let i=0;i<uv.count;i++){ const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)); let a,b; if(ax>0.5){ a=d; b=h; } else if(ay>0.5){ a=w; b=d; } else { a=w; b=h; } uv.setXY(i,uv.getX(i)*a/tile,uv.getY(i)*b/tile); } return g; }

function windPatch(mat,o){ o=o||{}; const prev=mat.onBeforeCompile; mat.onBeforeCompile=(sh,r)=>{ if(prev)prev(sh,r); Object.assign(sh.uniforms,WIND);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uWind,uFar;').replace('#include <begin_vertex>',`#include <begin_vertex>
      { vec4 iw=vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          iw=instanceMatrix*iw;
        #endif
        vec3 wpp=(modelMatrix*iw).xyz;
        float sw=sin(uTime*1.6+wpp.x*0.19+wpp.z*0.23)+0.55*sin(uTime*3.4+wpp.x*0.61-wpp.z*0.4);
        float hw=${o.grass?'uv.y*uv.y':'clamp(position.y*0.07,0.,1.5)'};
        float amp=(0.05+uWind*${o.grass?'0.55':'0.12'})*hw;
        transformed.x+=sw*amp; transformed.z+=cos(uTime*1.3+wpp.z*0.3)*amp*0.7;
        ${o.fade?'transformed*=smoothstep(uFar,uFar*0.62,distance(wpp,cameraPosition));':''}
      }`); }; return mat; }
function leafDepth(map){ return new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:0.45}); }

/* terreno e rocce: triplanare con tre materiali PBR e normali, bagnato sotto i 2 m */
function makeTriMaterial(rockOnly){
  const m=new T.MeshStandardMaterial({vertexColors:!rockOnly?true:false,roughness:1,metalness:0,envMapIntensity:0.55});
  if(rockOnly)m.color=new T.Color(0xffffff);
  m.onBeforeCompile=(sh)=>{
    sh.uniforms.tSA={value:PBR.sand.a}; sh.uniforms.tSN={value:PBR.sand.n}; sh.uniforms.tGA={value:PBR.grass.a}; sh.uniforms.tGN={value:PBR.grass.n}; sh.uniforms.tRA={value:PBR.rock.a}; sh.uniforms.tRN={value:PBR.rock.n};
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
      ${rockOnly?'':'attribute vec4 aSplat; varying vec4 vSp;'} varying vec3 vWP; varying vec3 vWN;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      ${rockOnly?'':'vSp=aSplat;'}
      vec4 iwp=vec4(transformed,1.); vec3 inn=objectNormal;
      #ifdef USE_INSTANCING
        iwp=instanceMatrix*iwp; inn=mat3(instanceMatrix)*inn;
      #endif
      vWP=(modelMatrix*iwp).xyz; vWN=normalize(mat3(modelMatrix)*inn);`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      uniform sampler2D tSA,tSN,tGA,tGN,tRA,tRN; ${rockOnly?'':'varying vec4 vSp;'} varying vec3 vWP; varying vec3 vWN;`)
    .replace('#include <map_fragment>',`
      vec3 tWn=normalize(vWN); vec3 tw=pow(abs(tWn),vec3(4.)); tw/=(tw.x+tw.y+tw.z);
      ${rockOnly?'vec3 sp=vec3(0.,0.,1.); float wetK=0.;':'float sSum=max(vSp.x+vSp.y+vSp.z,1e-3); vec3 sp=vSp.xyz/sSum; float wetK=vSp.w;'}
      wetK=max(wetK,smoothstep(1.6,0.15,vWP.y)*0.9);
      vec2 uS=vWP.xz*0.23, uG=vWP.xz*0.34, uS2=vWP.xz*0.049+vec2(0.37,0.11), uG2=vWP.xz*0.067+vec2(0.52,0.23);
      vec4 sA=sRGBToLinear(texture2D(tSA,uS))*0.62+sRGBToLinear(texture2D(tSA,uS2))*0.38;
      vec4 gA=sRGBToLinear(texture2D(tGA,uG))*0.6+sRGBToLinear(texture2D(tGA,uG2))*0.4;
      vec2 uRx=vWP.zy*0.11, uRy=vWP.xz*0.11, uRz=vWP.xy*0.11;
      vec4 rA=sRGBToLinear(texture2D(tRA,uRx))*tw.x+sRGBToLinear(texture2D(tRA,uRy))*tw.y+sRGBToLinear(texture2D(tRA,uRz))*tw.z;
      float rAr=texture2D(tRA,uRx).a*tw.x+texture2D(tRA,uRy).a*tw.y+texture2D(tRA,uRz).a*tw.z;
      float tR=texture2D(tSA,uS).a*sp.x+texture2D(tGA,uG).a*sp.y+rAr*sp.z;
      vec3 tAlb=sA.rgb*sp.x+gA.rgb*sp.y+rA.rgb*sp.z;
      tAlb*=mix(1.,0.55,wetK); tR=mix(tR,0.2,wetK*0.8);
      diffuseColor.rgb*=tAlb;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(tR,0.04,1.);')
    .replace('#include <normal_fragment_maps>',`
      { vec3 nS=texture2D(tSN,uS).xyz*2.-1., nG=texture2D(tGN,uG).xyz*2.-1.;
        vec3 nrx=texture2D(tRN,uRx).xyz*2.-1., nry=texture2D(tRN,uRy).xyz*2.-1., nrz=texture2D(tRN,uRz).xyz*2.-1.;
        vec3 pS=vec3(nS.x,0.,nS.y)*sp.x*0.9, pG=vec3(nG.x,0.,nG.y)*sp.y*0.8;
        vec3 pR=(vec3(0.,nrx.y,nrx.x*sign(tWn.x))*tw.x+vec3(nry.x,0.,nry.y)*tw.y+vec3(nrz.x*sign(tWn.z),nrz.y,0.)*tw.z)*sp.z*1.15;
        vec3 wN=normalize(tWn+pS+pG+pR); normal=normalize((viewMatrix*vec4(wN,0.)).xyz); }`);
  };
  return m; }
