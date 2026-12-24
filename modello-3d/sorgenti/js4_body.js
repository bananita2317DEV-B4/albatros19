/* ===== Guscio centrale, tetto solare, modulo abitativo e cockpit ===== */
(function(){
const A=window.AL, {T,V,PI,clamp,lerp,sstep,M,mesh,box,cylX,cylY,sph,rbox,tube,loft,fan,addPart,boat,scene}=A;
const SH=0.8, Y0=1.66, XA=4.3, XNo=18.7, XN=XNo-SH, FL=1.70, sq=a=>Math.sqrt(Math.max(0,a));
const mat=(c,r,m,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:r==null?.6:r,metalness:m||0},o||{}));
const fabric=mat(0x6e8c99,.92,0), leather=mat(0x2f2a27,.55,.05), seatAcc=mat(0xb4783a,.6,.1), pillow=mat(0xf1ede4,.95,0), blanket=mat(0x7f9aa5,.95,0);
M.solar.side=T.DoubleSide;

/* ---- profilo del guscio: un'unica linea continua dal modulo al muso ---- */
const GX0=14.0-SH, GX1=17.7-SH, K0=11, NR=44; // il vetro del cockpit occupa x 13,2-16,9 sopra la linea di cintura
// la parte anteriore (da 13 m in avanti) arretra di SH: il profilo originale viene letto con un'ascissa traslata, con raccordo tra 11 e 13 m
const xw=x=>x+SH*sstep(11,13,x);
function mono(pts){ const n=pts.length,d=[],m=[]; for(let i=0;i<n-1;i++)d.push((pts[i+1][1]-pts[i][1])/(pts[i+1][0]-pts[i][0]));
  m[0]=d[0]; m[n-1]=d[n-2]; for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){ if(d[i]===0){m[i]=m[i+1]=0;continue;} const a=m[i]/d[i],b=m[i+1]/d[i],q=a*a+b*b; if(q>9){const t=3/Math.sqrt(q); m[i]=t*a*d[i]; m[i+1]=t*b*d[i];} }
  return x=>{ if(x<=pts[0][0])return pts[0][1]; if(x>=pts[n-1][0])return pts[n-1][1]; let i=0; while(x>pts[i+1][0])i++; const h=pts[i+1][0]-pts[i][0],t=(x-pts[i][0])/h,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*pts[i][1]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*pts[i+1][1]+(t3-t2)*h*m[i+1]; }; }
const topF=mono([[9.7,3.71],[11.8,3.64],[13.6,3.46],[15.2,3.20],[16.6,2.95],[17.8,2.66],[18.7,2.40]]);
const widF=mono([[9.7,1.5],[12.0,1.5],[14.3,1.24],[16.0,1.0],[17.3,0.82],[18.7,0.7]]);
const capA=x=>x<4.65?sq(1-((4.65-x)/0.35)**2):1;
const capN=x=>{const u=xw(x); return u>17.0?sq(1-((u-17.0)/(XNo-17.0))**2):1;};
const flr=x=>Y0;
const top=x=>{const u=xw(x); return u<=9.7?3.71:topF(u);};
const Wx=x=>{const u=xw(x); return (u<=9.7?1.5:widF(u))*capA(x)*Math.pow(capN(x),0.85);};
const Hx=x=>Math.max(0,top(x)-flr(x))*capA(x)*Math.pow(capN(x),0.7);
const px=x=>lerp(4,2.7,sstep(11,16,xw(x)));
function surf(x,a,side){const W=Wx(x),H=Hx(x),p=px(x); return V(x,flr(x)+H*a,side*W*Math.pow(Math.max(0,1-Math.pow(a,p)),1/p));}
function roofY(x,z){const W=Wx(x),H=Hx(x),p=px(x); const q=Math.min(0.9995,Math.abs(z)/Math.max(W,1e-3)); return flr(x)+H*Math.pow(1-Math.pow(q,p),1/p);}
function shellRing(x){const W=Wx(x),H=Hx(x),p=px(x),e=2/p,fl=flr(x),N=NR,r=[];
  for(let k=0;k<=N;k++){const t=k/N,ph=PI*(1-Math.cos(PI*t))/2,c=Math.cos(ph),s=Math.sin(ph);
    r.push(V(x,fl+H*Math.pow(Math.abs(s),e),W*Math.sign(c)*Math.pow(Math.abs(c),e)));}
  return r;}
function stations(){const xs=[]; for(let i=0;i<=8;i++)xs.push(lerp(XA,4.9,1-Math.cos(i/8*PI/2)));
  for(let x=5.15;x<GX0-0.05;x+=0.25)xs.push(x); xs.push(GX0);
  for(let i=1;i<=18;i++)xs.push(lerp(GX0,GX1,i/18)); for(let i=1;i<=14;i++)xs.push(lerp(GX1,XN,Math.sin(i/14*PI/2)));
  return xs.filter((x,i,a)=>i===0||x>a[i-1]+1e-4);}
const XS=stations();
function grid(xs,m,fn,uvs){const pos=[],uv=[],idx=[],n=xs.length;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const p=fn(xs[i],j/(m-1)); pos.push(p.x,p.y,p.z); uv.push(p.x*uvs,p.z*uvs);}
  for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+1,c=a+m,d=c+1; idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g;}
function area(g){const p=g.attributes.position,ix=g.index.array; let s=0; const a=V(),b=V(),c=V();
  for(let i=0;i<ix.length;i+=3){a.fromBufferAttribute(p,ix[i]);b.fromBufferAttribute(p,ix[i+1]);c.fromBufferAttribute(p,ix[i+2]); s+=b.clone().sub(a).cross(c.clone().sub(a)).length()/2;} return s;}

/* ---- guscio ---- */
const shellG=new T.Group();
const RINGS=XS.map(shellRing), iA=XS.findIndex(x=>Math.abs(x-GX0)<1e-6), iB=XS.findIndex(x=>Math.abs(x-GX1)<1e-6);
const sm=g=>{const m=mesh(g,M.shell); m.userData.shell=true; return m;}, band=(a,b)=>RINGS.slice(iA,iB+1).map(r=>r.slice(a,b+1));
shellG.add(sm(loft(RINGS.slice(0,iA+1),true)), sm(loft(band(0,K0),false)), sm(loft(band(NR-K0,NR),false)), sm(loft(RINGS.slice(iA,iB+1).map(r=>[r[0],r[NR]]),false)), sm(loft(RINGS.slice(iB),true)));
// calotta di poppa (primo anello è già degenere) e fascia in bronzo lungo la base
const accent=[]; for(let x=4.9;x<=17.4-SH;x+=0.3){accent.push([x,flr(x)+0.1,Wx(x)*1.004]);}
[1,-1].forEach(s=>{const t=tube(accent.map(p=>[p[0],p[1],p[2]*s]),0.014,M.bronze,70); t.userData.xhide=true; shellG.add(t);});
// guarnizione scura lungo la base del muso: il guscio poggia sulla base nera senza fessure
{const sd=[]; for(let x=13.5-SH;x<17.0-SH;x+=0.25)sd.push([x,Wx(x)*0.997]); for(let k=0;k<=28;k++){const x=17.0-SH+(XN-(17.0-SH))*Math.cos(PI/2*(1-k/28)); sd.push([x,Wx(x)*0.997]);}
 const pts=sd.map(p=>[p[0],Y0+0.011,p[1]]).concat(sd.slice(0,-1).reverse().map(p=>[p[0],Y0+0.011,-p[1]]));
 const gk=tube(pts,0.0125,M.rubber,260); gk.userData.xhide=true; shellG.add(gk);}
// finestrature continue sul modulo
function patch(x0,x1,a0,a1,side,off,m,nx){const xs=[];for(let i=0;i<=(nx||8);i++)xs.push(lerp(x0,x1,i/(nx||8)));
  const g=grid(xs,6,(x,t)=>{const p=surf(x,lerp(a0,a1,t),side); p.z+=side*off; return p;},1);
  const o=mesh(g,m,0,0,0,{noShadow:true}); o.userData.xhide=true; return o;}
[[4.98,6.5],[6.62,8.1],[8.22,9.38]].forEach(([x0,x1],i)=>[1,-1].forEach(sd=>{ if(sd===1&&i===2)return;
  shellG.add(patch(x0,x1,0.30,0.68,sd,0.004,M.winDark,10));}));
// portello d'accesso sul lato di dritta
shellG.add(patch(8.34,9.44,0.04,0.84,1,0.007,M.alu,6));
shellG.add(patch(8.56,9.22,0.36,0.72,1,0.012,M.winDark,6));
{const h=box(0.2,0.03,0.04,M.bronze,0,0,0); const p=surf(8.52,0.30,1); h.position.set(p.x,p.y,p.z+0.03); h.userData.xhide=true; shellG.add(h);}
// gocciolatoio nero sopra le finestre e presa d'aria di raffreddamento sul tetto
addPart(shellG,'shell',[0,3.2,0]);

/* ---- tetto solare ---- */
const solG=new T.Group();
const px0=4.70, px1=GX0-0.1, sx=[]; for(let x=px0;x<=px1+1e-6;x+=0.15)sx.push(x);
const solGeo=grid(sx,17,(x,t)=>{const pw=Wx(x)-0.06; const z=lerp(-pw,pw,t); return V(x,roofY(x,z)+0.014,z);},1.0);
const solM=mesh(solGeo,M.solar,0,0,0,{noShadow:false}); solM.userData.shell=true; solG.add(solM);
// bordo in alluminio
const edge=(side)=>{const pts=[]; for(let x=px0;x<=px1+1e-6;x+=0.3){const pw=Wx(x)-0.06; pts.push([x,roofY(x,side*pw)+0.016,side*pw]);} return tube(pts,0.012,M.alu,60);};
solG.add(edge(1),edge(-1));
A.solar={area:area(solGeo)}; A.shell={roofY,Wx,Hx,flr,top};
/* ---- base nera (ponte-ala): pianta rastremata che segue il muso, piano superiore piatto ---- */
(function(){
  const wm=A.wingMesh, G=A.GEO.wing, WW=G.W, X0=G.X0, r=1.6, XT=11.5, MG=0.11, Y0w=G.Y0, TH=G.TH;
  const hw=x=>{ const s=sstep(XT,16.5-SH,x); return lerp(WW, Wx(x)+MG, s); };
  const sh=new T.Shape();
  sh.moveTo(X0+r,-WW); sh.lineTo(XT,-WW);
  for(let x=XT+0.1;x<=XN+1e-6;x+=0.1) sh.lineTo(x,-hw(x));
  const tipR=hw(XN); // chiusura a semicerchio sottile davanti
  for(let k=1;k<=7;k++){const a=-PI/2+PI*k/8; sh.lineTo(XN+0.09*Math.cos(a), tipR*Math.sin(a));}
  for(let x=XN;x>=XT-1e-6;x-=0.1) sh.lineTo(x,hw(x));
  sh.lineTo(X0+r,WW); sh.quadraticCurveTo(X0,WW,X0,WW-r); sh.lineTo(X0,-WW+r); sh.quadraticCurveTo(X0,-WW,X0+r,-WW);
  const g=new T.ExtrudeGeometry(sh,{depth:TH-0.06,bevelEnabled:true,bevelSize:0.03,bevelThickness:0.03,bevelSegments:2,curveSegments:10});
  g.rotateX(-PI/2); g.translate(0,Y0w+0.03,0);
  // il piano superiore resta piatto (y 1,66); il fondo risale verso la punta e il bordo d'attacco diventa sottile
  const pos=g.attributes.position, mid=Y0w+TH/2, rise=0.34;
  for(let i=0;i<pos.count;i++){ const y=pos.getY(i); if(y<mid) pos.setY(i,y+rise*sstep(14.6-SH,18.5-SH,pos.getX(i))); }
  pos.needsUpdate=true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  wm.geometry.dispose(); wm.geometry=g; A.GEO.wing.hw=hw; A.GEO.wing.X1=XN+0.1;
})();
addPart(solG,'solar',[0,4.6,0]);

/* ---- sezione interna: ceiling e muri ---- */
const bx=(x0,x1,y0,y1,z0,z1,m)=>box(x1-x0,y1-y0,z1-z0,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
function bulkhead(x,t,zl,zr,notch,m){ // parete trasversale con sommità che segue il tetto interno
  const sh=new T.Shape(); sh.moveTo(zl,FL);
  if(notch){sh.lineTo(notch[0],FL);sh.lineTo(notch[0],notch[2]);sh.lineTo(notch[1],notch[2]);sh.lineTo(notch[1],FL);}
  sh.lineTo(zr,FL);
  const n=20; for(let i=0;i<=n;i++){const z=lerp(zr,zl,i/n); sh.lineTo(z,roofY(x,clamp(z,-1.44,1.44))-0.06);}
  const g=new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false}); g.rotateY(-PI/2); g.translate(x+t/2,0,0);
  const o=mesh(g,m,0,0,0); return o;}

/* ---- zona giorno: pavimento, paratia prodiera con porta, dinette ---- */
(function(){const g=new T.Group();
  g.add(bx(4.68,9.55,Y0,FL,-1.42,1.42,M.wood));
  { const xf=[]; for(let x=9.55;x<GX1-0.09;x+=0.25)xf.push(x); xf.push(GX1-0.09); const woodD=M.wood.clone(); woodD.side=T.DoubleSide;
    g.add(mesh(grid(xf,2,(x,t)=>V(x,FL,lerp(-1,1,t)*(Wx(x)-0.09)),1),woodD,0,0,0,{noShadow:true})); }
  // passaggio verso il cockpit: panche-baule e luce a soffitto
  [1,-1].forEach(sd=>{ const z0=sd>0?0.72:-1.2, z1=sd>0?1.2:-0.72; g.add(bx(10.1,12.5,FL,FL+0.5,z0,z1,M.oak), rbox(2.36,0.08,z1-z0-0.04,0.03,fabric,11.3,FL+0.54,(z0+z1)/2)); });
  { const pts=[]; for(let x=9.85;x<=13.7-SH;x+=0.25)pts.push([x,roofY(x,0)-0.08,0]); g.add(tube(pts,0.012,M.led,30)); }
  g.add(bulkhead(9.55,0.07,-1.43,1.43,[-0.3,0.3,FL+1.9],M.linen));
  // cornice e battente della porta
  g.add(bx(9.52,9.64,FL,FL+1.9,0.3,0.34,M.alu),bx(9.52,9.64,FL,FL+1.9,-0.34,-0.3,M.alu),bx(9.52,9.64,FL+1.9,FL+1.94,-0.34,0.34,M.alu));
  const leaf=new T.Group(); leaf.add(bx(0,0.04,FL,FL+1.88,0,0.6,M.white)); leaf.add(box(0.03,0.02,0.16,M.bronze,0.03,FL+0.95,0.5)); leaf.position.set(9.5,0,0.3); leaf.rotation.y=-PI*0.58; g.add(leaf);
  // dinette a L sul lato di dritta
  g.add(bx(8.05,9.5,FL,FL+0.42,1.0,1.42,M.oak), bx(9.05,9.5,FL,FL+0.42,0.35,1.0,M.oak));
  [[8.05,9.5,1.0,1.42],[9.05,9.5,0.35,1.0]].forEach(([x0,x1,z0,z1])=>g.add(rbox(x1-x0-0.04,0.1,z1-z0-0.04,0.04,fabric,(x0+x1)/2,FL+0.47,(z0+z1)/2)));
  g.add(rbox(1.38,0.4,0.1,0.04,fabric,8.78,FL+0.7,1.33), rbox(0.1,0.4,0.6,0.04,fabric,9.44,FL+0.7,0.68));
  // tavolino con piede centrale
  g.add(rbox(0.8,0.04,0.55,0.05,M.wood,8.56,FL+0.72,0.68), cylY(0.035,0.7,M.steel,8.56,FL+0.36,0.68,16), cylY(0.14,0.02,M.steel,8.56,FL+0.01,0.68,20));
  // cuscini sul bordo e luci a soffitto
  g.add(bx(5.0,9.3,3.585,3.60,-0.06,0.06,M.led), bx(5.0,9.3,3.585,3.60,0.84,0.9,M.led));
  // termostato e presa
  g.add(box(0.02,0.1,0.07,M.black,9.50,FL+1.3,-0.5));
  addPart(g,'lounge',[1.4,1.7,1.0]);})();

/* ---- letto e armadio ---- */
(function(){const g=new T.Group();
  g.add(bx(4.70,6.60,FL,FL+0.34,-1.38,0.12,M.oak));
  for(let i=0;i<3;i++){const x=4.7+0.63*i; g.add(bx(x+0.02,x+0.61,FL+0.05,FL+0.30,0.118,0.124,M.black), box(0.14,0.014,0.014,M.bronze,x+0.315,FL+0.27,0.133));}
  g.add(rbox(1.86,0.22,1.46,0.07,M.white,5.65,FL+0.45,-0.63));
  g.add(rbox(1.2,0.07,1.5,0.05,blanket,5.98,FL+0.6,-0.63));
  [-1.05,-0.2].forEach(z=>g.add(rbox(0.36,0.12,0.56,0.06,pillow,4.95,FL+0.62,z)));
  g.add(bx(4.68,4.74,FL,FL+1.15,-1.40,0.12,M.wood));
  [-1.05,-0.2].forEach(z=>g.add(sph(0.03,M.led,4.77,FL+0.95,z,10,8)));
  // armadio sul lato di dritta a poppa
  g.add(bx(4.75,5.55,FL,FL+1.55,0.75,1.38,M.oak), bx(4.75,5.55,FL+1.55,FL+1.6,0.75,1.38,M.wood));
  g.add(bx(5.1,5.12,FL+0.05,FL+1.5,0.745,0.752,M.black), box(0.02,0.3,0.02,M.bronze,5.0,FL+0.8,0.735), box(0.02,0.3,0.02,M.bronze,5.2,FL+0.8,0.735));
  addPart(g,'bed',[-1.0,1.7,-0.8]);})();

/* ---- cucina ---- */
(function(){const g=new T.Group();
  g.add(bx(5.70,7.60,FL,FL+0.86,0.82,1.42,M.oak), bx(5.70,7.60,FL+0.86,FL+0.90,0.80,1.42,M.counter));
  // frigorifero sottopiano 90 L
  g.add(bx(5.72,6.30,FL+0.02,FL+0.84,0.80,0.83,M.steel), box(0.02,0.4,0.03,M.black,6.25,FL+0.46,0.78));
  // lavello con rubinetto
  g.add(bx(6.38,6.95,FL+0.895,FL+0.905,0.9,1.32,M.steel));
  g.add(bx(6.38,6.95,FL+0.9,FL+0.905,0.9,1.32,M.black).translateY(0.001));
  g.add(cylY(0.014,0.28,M.steel,6.66,FL+1.04,1.36,10)); const sp=box(0.014,0.014,0.17,M.steel,6.66,FL+1.18,1.28); g.add(sp);
  // piano a induzione, due zone
  g.add(bx(7.0,7.55,FL+0.9,FL+0.912,0.88,1.34,M.black));
  const ringM=new T.MeshBasicMaterial({color:0xff6a3c,toneMapped:false,side:T.DoubleSide});
  [[7.17,1.11,0.085],[7.4,1.11,0.065]].forEach(([x,z,r])=>{const rg=new T.Mesh(new T.RingGeometry(r-0.012,r,28),ringM); rg.rotation.x=-PI/2; rg.position.set(x,FL+0.9135,z); g.add(rg);});
  // frontali dei pensili e maniglie
  [6.32,6.97].forEach(x=>g.add(bx(x-0.004,x+0.004,FL+0.03,FL+0.84,0.80,0.83,M.black)));
  [[6.65,0.4],[7.28,0.4]].forEach(([x,w])=>g.add(box(w,0.02,0.02,M.bronze,x,FL+0.76,0.79)));
  // dispensa alta
  g.add(bx(7.6,8.0,FL,FL+1.95,0.82,1.42,M.oak), bx(7.6,8.0,FL+0.88,FL+0.9,0.80,0.83,M.black), box(0.02,0.5,0.02,M.bronze,7.95,FL+1.3,0.79));
  addPart(g,'galley',[0.2,1.7,1.4]);})();

/* ---- bagno ---- */
(function(){const g=new T.Group();
  g.add(bx(7.2,9.55,FL,FL+0.012,-1.42,-0.35,M.tile));
  g.add(bulkhead(7.2,0.05,-1.43,-0.35,null,M.white));
  g.add(bx(7.2,7.3,FL,FL+1.9,-0.375,-0.325,M.white), bx(8.1,9.55,FL,FL+1.9,-0.375,-0.325,M.white), bx(7.3,8.1,FL+1.9,3.6,-0.375,-0.325,M.white));
  const door=new T.Group(); door.add(bx(0,0.75,FL,FL+1.88,0,0.035,M.linen)); door.position.set(7.35,0,-0.35); door.rotation.y=PI*0.38; g.add(door);
  // lavabo
  g.add(bx(7.25,7.85,FL,FL+0.8,-1.42,-0.97,M.oak));
  g.add(cylY(0.17,0.05,M.white,7.55,FL+0.83,-1.2,24), cylY(0.012,0.2,M.steel,7.55,FL+0.95,-1.36,8));
  g.add(bx(7.4,7.7,FL+1.05,FL+1.75,-1.425,-1.41,M.steel));
  // WC
  g.add(rbox(0.5,0.36,0.34,0.12,M.white,8.15,FL+0.2,-1.08), rbox(0.2,0.34,0.4,0.05,M.white,8.37,FL+0.55,-1.2), cylY(0.17,0.03,M.white,8.15,FL+0.4,-1.08,24));
  // doccia con vetro e soffione
  g.add(bx(8.55,8.57,FL+0.01,FL+1.85,-1.40,-0.4,M.glass));
  g.add(cylY(0.012,0.55,M.steel,9.4,FL+1.55,-0.9,8), cylY(0.09,0.015,M.steel,9.4,FL+1.84,-0.9,20), cylY(0.07,0.004,M.black,9.4,FL+0.016,-0.9,18));
  addPart(g,'bath',[0.9,1.7,-1.2]);})();

/* ---- depurazione e serbatoi nel ponte-ala ---- */
(function(){const g=new T.Group(), by=1.30;
  const tank=(x0,x1,z0,z1,h,m,lbl)=>{const t=rbox(x1-x0,h,z1-z0,0.04,m,(x0+x1)/2,by+h/2+0.02,(z0+z1)/2); g.add(t); return t;};
  const potable=mat(0x6fb6c8,.3,.1,{transparent:true,opacity:.72}), black=mat(0x5a5f50,.5,.1,{transparent:true,opacity:.78}), grey=mat(0x9aa4a8,.4,.1,{transparent:true,opacity:.75});
  tank(5.0,6.6,0.4,1.3,0.23,potable);      // 300 L potabile
  tank(8.3,9.1,-1.35,-0.8,0.2,black);       // 80 L nere
  tank(8.3,9.1,0.45,1.0,0.2,grey);          // grigie
  // gruppo di osmosi inversa
  g.add(bx(6.9,8.0,by,by+0.3,-0.2,0.35,M.fcBody));
  [-0.1,0.07,0.24].forEach(z=>g.add(cylX(0.045,0.95,M.steel,7.45,by+0.38,z,18)));
  g.add(cylY(0.09,0.2,M.copper,6.9,by+0.1,0.5,16), cylY(0.09,0.2,M.black,6.9,by+0.1,0.75,16)); // pompa ad alta pressione e filtro
  // filtro a carboni attivi, UV, rimineralizzazione
  [[7.1,-0.7],[7.4,-0.7]].forEach(([x,z])=>g.add(cylY(0.07,0.25,M.white,x,by+0.15,z,18)));
  const uv=cylX(0.03,0.55,new T.MeshBasicMaterial({color:0xa98cff,toneMapped:false}),7.85,by+0.1,-0.7,12); g.add(uv); g.add(cylX(0.05,0.6,M.glass,7.85,by+0.1,-0.7,16));
  g.add(cylY(0.07,0.25,M.cyan,7.1,by+0.15,-1.0,18));
  // tubazioni: presa a mare (blu) dallo scafo, acqua potabile (azzurro) verso cucina e bagno
  g.add(tube([[7.2,by+0.2,0.2],[7.2,by+0.2,1.6],[7.2,0.7,1.85]],0.018,M.blue,24));
  g.add(tube([[6.6,by+0.12,0.85],[6.8,by+0.1,0.2],[6.9,by+0.2,0.0]],0.014,M.cyan,18));
  g.add(tube([[7.3,by+0.35,-1.0],[7.3,by+0.35,-1.35],[7.3,1.66,-1.35]],0.014,M.cyan,18));
  addPart(g,'water',[0,-2.3,0]);})();

/* ---- cockpit: vetro che continua la linea della carena, si apre in avanti ---- */
const CKX=15.55, CKY=1.70;
(function(){
  const hy=roofY(GX1,0), g=new T.Group(); g.position.set(GX1,hy,0); const inner=new T.Group(); inner.position.set(-GX1,-hy,0); g.add(inner);
  const gl=mesh(loft(band(K0,NR-K0),false),M.glass,0,0,0,{noShadow:true}); gl.userData.glass=true; inner.add(gl);
  const arc=i=>tube(RINGS[i].slice(K0,NR-K0+1).map(p=>[p.x,p.y,p.z]),0.017,M.carbonS,48);
  [iA,iA+6,iA+12,iB].forEach(i=>inner.add(arc(i)));
  const rail=(k,r,m)=>tube(RINGS.slice(iA,iB+1).map(q=>[q[k].x,q[k].y,q[k].z]),r,m,60);
  inner.add(rail(K0,0.022,M.alu), rail(NR-K0,0.022,M.alu), rail(NR/2,0.016,M.carbonS), rail(NR/2-5,0.012,M.carbonS), rail(NR/2+5,0.012,M.carbonS));
  [-0.4,0.4].forEach(z=>g.add(mesh(new T.CylinderGeometry(0.03,0.03,0.14,12).rotateX(PI/2),M.steel,0,-0.01,z,{noShadow:true})));
  A.anim=A.anim||{}; A.anim.canopy=g;
  addPart(g,'canopy',[0,3.4,0]);
})();

function seat(x,z,pilot){const g=new T.Group(), y=CKY+0.1;
  g.add(rbox(0.5,0.11,0.46,0.05,leather,x,y+0.08,z));
  const back=rbox(0.1,0.62,0.46,0.05,leather,x-0.24,y+0.4,z); back.rotation.z=0.36; g.add(back);
  const hr=rbox(0.09,0.2,0.26,0.04,seatAcc,x-0.37,y+0.82,z); hr.rotation.z=0.36; g.add(hr);
  [-0.25,0.25].forEach(s=>{const b=rbox(0.4,0.18,0.05,0.03,leather,x-0.02,y+0.22,z+s); g.add(b); const b2=rbox(0.08,0.46,0.05,0.03,leather,x-0.3,y+0.4,z+s); b2.rotation.z=0.36; g.add(b2);});
  g.add(bx(x-0.06,x+0.06,CKY,y,z-0.05,z+0.05,M.alu));
  // rotaie del sedile e cinture a 5 punti
  [-0.18,0.18].forEach(s=>g.add(bx(x-0.3,x+0.3,CKY+0.01,CKY+0.04,z+s-0.015,z+s+0.015,M.alu)));
  [-0.14,0.14].forEach(s=>{const b=box(0.02,0.62,0.05,seatAcc,x-0.17,y+0.45,z+s); b.rotation.z=0.36; g.add(b);});
  g.add(box(0.04,0.03,0.5,seatAcc,x+0.12,y+0.17,z), box(0.06,0.05,0.06,M.bronze,x+0.14,y+0.18,z));
  return g;}
(function(){const g=new T.Group(); [[16.4,0,1],[14.9,0.27,0],[14.9,-0.27,0]].forEach(([x,z,p])=>g.add(seat(x,z,p)));
  g.position.x=-SH; addPart(g,'seats',[0,2.4,0]);})();

/* ---- plancia a 180°: console bassa a ferro di cavallo che segue le pareti, sotto la linea del vetro ---- */
const hudC=document.createElement('canvas'); hudC.width=512; hudC.height=256; const hudT=new T.CanvasTexture(hudC); hudT.encoding=T.sRGBEncoding;
const mkTex=(w,h)=>{const c=document.createElement('canvas'); c.width=w; c.height=h; const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; t.anisotropy=4; return {c,t};};
const navS=mkTex(512,340), eneS=mkTex(512,340);
function drawNav(km){const c=navS.c.getContext('2d'),W=512,H=340; c.fillStyle='#05121a'; c.fillRect(0,0,W,H);
  c.fillStyle='#10303b'; c.fillRect(0,0,W,36); c.fillStyle='#8fd4e6'; c.font='600 21px "Space Grotesk",Inter,Arial,sans-serif'; c.textBaseline='middle'; c.textAlign='left'; c.fillText('RADAR · AIS',14,19); c.textAlign='right'; c.fillStyle='#e6b36e'; c.fillText('800 m',W-14,19); c.textAlign='left';
  const cx=W/2, cy=H/2+18; c.strokeStyle='#1c4b59'; c.lineWidth=1.5;
  [55,105,155].forEach(r=>{c.beginPath(); c.arc(cx,cy,r,0,6.2832); c.stroke();});
  c.beginPath(); c.moveTo(cx-165,cy); c.lineTo(cx+165,cy); c.moveTo(cx,cy-160); c.lineTo(cx,cy+160); c.stroke();
  const g=c.createRadialGradient(cx,cy,0,cx,cy,160); g.addColorStop(0,'rgba(80,220,190,.6)'); g.addColorStop(1,'rgba(80,220,190,0)'); c.fillStyle=g; c.beginPath(); c.moveTo(cx,cy); c.arc(cx,cy,160,-1.95,-1.3); c.closePath(); c.fill();
  c.fillStyle='#e6b36e'; [[cx+66,cy-92],[cx-102,cy-38],[cx+124,cy+34]].forEach(([x,y])=>{c.beginPath(); c.moveTo(x,y-7); c.lineTo(x+5,y+6); c.lineTo(x-5,y+6); c.closePath(); c.fill();});
  c.strokeStyle='#ffffff'; c.lineWidth=2; c.beginPath(); c.moveTo(cx,cy-14); c.lineTo(cx,cy-158); c.stroke();
  c.fillStyle='#ffffff'; c.beginPath(); c.moveTo(cx,cy-13); c.lineTo(cx+8,cy+10); c.lineTo(cx-8,cy+10); c.closePath(); c.fill();
  c.fillStyle='#8fd4e6'; c.font='500 19px Inter,Arial,sans-serif'; c.textBaseline='alphabetic'; c.fillText('PRUA 000°',14,H-14); c.textAlign='right'; c.fillText(Math.round(km)+' km/h',W-14,H-14); c.textAlign='left'; navS.t.needsUpdate=true;}
function drawEne(kw,src){const c=eneS.c.getContext('2d'),W=512,H=340; c.fillStyle='#05121a'; c.fillRect(0,0,W,H);
  c.fillStyle='#10303b'; c.fillRect(0,0,W,36); c.fillStyle='#8fd4e6'; c.font='600 21px "Space Grotesk",Inter,Arial,sans-serif'; c.textBaseline='middle'; c.fillText('ENERGIA',14,19); c.textAlign='right'; c.fillStyle='#e6b36e'; c.fillText(src,W-14,19); c.textAlign='left';
  const bar=(y,lab,v,col,txt)=>{c.fillStyle='#8fd4e6'; c.font='500 18px Inter,Arial,sans-serif'; c.textBaseline='alphabetic'; c.fillText(lab,18,y); c.textAlign='right'; c.fillStyle='#ffffff'; c.fillText(txt,W-18,y); c.textAlign='left'; c.fillStyle='#16313b'; c.fillRect(18,y+9,W-36,18); c.fillStyle=col; c.fillRect(18,y+9,(W-36)*v,18);};
  bar(82,'IDROGENO',.87,'#6fd0e6','87%'); bar(142,'BATTERIA',.94,'#e6b36e','94%'); bar(202,'POTENZA',Math.min(1,kw/2200),'#7ddc9b',Math.round(kw)+' kW');
  c.fillStyle='#8fd4e6'; c.font='500 17px Inter,Arial,sans-serif'; c.fillText('Autonomia  55 km/h: 181 km  ·  205 km/h: 59 km',18,H-16); eneS.t.needsUpdate=true;}
A.hudDraw=function(speed,label,sub,pwr){const c=hudC.getContext('2d'); c.fillStyle='#071014'; c.fillRect(0,0,512,256);
  c.fillStyle='#16313b'; c.fillRect(0,0,512,38); c.fillStyle='#8fd4e6'; c.font='600 22px "Space Grotesk",Inter,Arial,sans-serif'; c.textBaseline='middle'; c.textAlign='left'; c.fillText(label,16,20);
  c.textAlign='right'; c.fillStyle='#e6b36e'; c.fillText(sub,496,20); c.textAlign='left';
  const sp=String(Math.round(speed)); c.fillStyle='#ffffff'; c.font='700 112px "Space Grotesk",Inter,Arial,sans-serif'; c.textBaseline='alphabetic'; c.fillText(sp,20,170);
  const sw=c.measureText(sp).width; c.fillStyle='#8fd4e6'; c.font='500 28px Inter,Arial,sans-serif'; c.fillText('km/h',20+sw+12,170);
  c.fillStyle='#16313b'; c.fillRect(20,196,472,16); c.fillStyle='#e6b36e'; c.fillRect(20,196,472*clamp(pwr,0,1),16);
  c.fillStyle='#8fd4e6'; c.font='500 18px Inter,Arial,sans-serif'; c.fillText('POTENZA  '+Math.round(pwr*1100*2)+' kW',20,238);
  hudT.needsUpdate=true; drawNav(speed); drawEne(pwr*2200,sub);};
A.hudDraw(0,'ORMEGGIO','H₂ · batteria',0);
function legendTex(w,h,draw){const s=mkTex(w,h),c=s.c.getContext('2d'); c.clearRect(0,0,w,h); draw(c,w,h); s.t.needsUpdate=true; return s.t;}
const flatPlane=(w,d,tex,x,y,z)=>{const g=new T.PlaneGeometry(w,d); g.rotateX(-PI/2); g.rotateY(-PI/2); const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false})); m.position.set(x,y,z); m.renderOrder=2; return m;};
const cylZ=(r,len,m,x,y,z,seg)=>{const g=new T.CylinderGeometry(r,r,len,seg||16); g.rotateX(PI/2); return mesh(g,m,x,y,z);};

(function(){
  const DY=CKY+0.50, TH=0.11, Xs=15.75, Xf=17.69, XC=16.2, AXE=0.85, BZ=0.62, HEADX=16.3;
  const wallZ=(x,y)=>{x-=SH; const W=Wx(x),H=Hx(x),p=px(x),a=clamp((y-flr(x))/Math.max(H,1e-3),0,0.999); return W*Math.pow(1-Math.pow(a,p),1/p);};
  const zo=x=>wallZ(x,DY)-0.012;
  const dashM=mat(0x15181b,.68,.06), padM=mat(0x5b4631,.55,.05), glossM=mat(0x070d10,.08,.6), amber=new T.MeshBasicMaterial({color:0xe6a23c}), cyanM=new T.MeshBasicMaterial({color:0x3fb4cf});
  const gD=new T.Group(), gH=new T.Group();
  // piano della console: ferro di cavallo tra le pareti e il bordo interno ellittico
  const sh=new T.Shape(); sh.moveTo(Xs,-zo(Xs)); for(let x=Xs+0.05;x<Xf;x+=0.05)sh.lineTo(x,-zo(x)); sh.lineTo(Xf,-zo(Xf)); sh.lineTo(Xf,zo(Xf)); for(let x=Xf-0.05;x>Xs;x-=0.05)sh.lineTo(x,zo(x)); sh.lineTo(Xs,zo(Xs));
  sh.lineTo(Xs,BZ); sh.lineTo(XC,BZ); const NE=36; for(let i=1;i<NE;i++){const a=PI/2-i/NE*PI; sh.lineTo(XC+AXE*Math.cos(a),BZ*Math.sin(a));} sh.lineTo(XC,-BZ); sh.lineTo(Xs,-BZ); sh.lineTo(Xs,-zo(Xs));
  const sg=new T.ExtrudeGeometry(sh,{depth:TH-0.02,bevelEnabled:true,bevelSize:0.01,bevelThickness:0.01,bevelSegments:2,curveSegments:8}); sg.rotateX(-PI/2); sg.translate(0,DY-TH+0.01,0);
  gD.add(mesh(sg,dashM,0,0,0));
  // filo di bronzo lungo il bordo interno: sottolinea l'arco a 180°
  const edge=[[Xs+0.02,BZ],[Xs+0.2,BZ],[XC,BZ]]; for(let i=1;i<NE;i++){const a=PI/2-i/NE*PI; edge.push([XC+AXE*Math.cos(a),BZ*Math.sin(a)]);} edge.push([XC,-BZ],[Xs+0.2,-BZ],[Xs+0.02,-BZ]);
  gD.add(tube(edge.map(p=>[p[0],DY+0.004,p[1]]),0.0055,M.bronze,160));
  // poggiabraccia imbottiti
  [-1,1].forEach(s=>{const p=rbox(0.2,0.026,0.27,0.012,padM,15.87,DY+0.012,0.79*s); gD.add(p);});
  // quadro strumenti davanti al volante, schermi laterali inclinati verso il pilota
  const scr=(tex,w,h,x,y,z,tilt,isTex)=>{const g=new T.Group(); g.position.set(x,y,z); g.rotation.y=Math.atan2(HEADX-x,0-z); const t=new T.Group(); t.rotation.x=-tilt; g.add(t);
    t.add(rbox(w+0.028,h+0.028,0.022,0.01,M.black,0,0,0)); const s=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false})); s.position.z=0.0115; t.add(s); return g;};
  gD.add(rbox(0.17,0.075,0.46,0.03,dashM,17.17,DY+0.037,0));
  gD.add(scr(hudT,0.34,0.17,17.14,DY+0.125,0,0.55));
  [-1,1].forEach(s=>{ gD.add(rbox(0.1,0.04,0.2,0.016,dashM,17.3,DY+0.02,0.52*s)); gD.add(scr(s>0?eneS.t:navS.t,0.26,0.172,17.28,DY+0.115,0.52*s,0.5)); });
  // proiettore HUD incassato, bussola magnetica di riserva, bocchette di sbrinamento
  gD.add(box(0.17,0.006,0.07,glossM,17.42,DY+0.003,0)); gD.add(box(0.15,0.0012,0.05,cyanM,17.42,DY+0.0075,0));
  gD.add(cylY(0.034,0.012,M.alu,17.6,DY+0.006,0,24), sph(0.03,mat(0x10181c,.1,.5),17.6,DY+0.012,0,20,12), box(0.003,0.0016,0.03,amber,17.6,DY+0.0425,0));
  gD.add(box(0.026,0.004,0.92,M.black,17.655,DY+0.002,0));
  [-1,1].forEach(s=>{ gD.add(cylY(0.036,0.006,M.black,17.54,DY+0.003,0.3*s,24)); for(let k=-2;k<=2;k++)gD.add(box(0.06,0.003,0.004,M.alu,17.54,DY+0.0075,0.3*s+k*0.011)); });
  // poggiapiedi sotto la console
  gD.add(rbox(0.16,0.04,0.34,0.02,M.rubber,17.0,CKY+0.12,0).rotateZ(-0.5));
  gD.position.x=-SH; addPart(gD,'dash',[1.4,3.0,0]);

  /* ---- comandi di guida ---- */
  // volante a "yoke" aperto in alto: non copre la vista; sterzo elettrico, nessun collegamento meccanico
  const yaw=new T.Group(); yaw.position.set(16.8,DY+0.17,0); yaw.rotation.y=-PI/2; const tilt=new T.Group(); tilt.rotation.x=-0.42; yaw.add(tilt);
  const wheel=new T.Group(); tilt.add(wheel);
  wheel.add(tube([[-0.16,0.115,0],[-0.168,0.04,0],[-0.145,-0.045,0],[-0.09,-0.105,0],[0,-0.122,0],[0.09,-0.105,0],[0.145,-0.045,0],[0.168,0.04,0],[0.16,0.115,0]],0.0135,M.rubber,60));
  [-1,1].forEach(s=>{ wheel.add(cylY(0.0185,0.1,M.rubber,0.164*s,0.04,0,16), cylY(0.0095,0.012,s>0?M.green:M.red,0.163*s,0.1,0.0185,12).rotateX(PI/2)); });
  wheel.add(cylX(0.008,0.3,M.alu,0,0.0,0,12), rbox(0.11,0.068,0.028,0.02,M.black,0,0.0,0,0.002), box(0.074,0.038,0.002,cyanM,0,0.0,0.016));
  [-1,1].forEach(s=>wheel.add(rbox(0.028,0.1,0.006,0.012,M.bronze,0.1*s,-0.02,-0.032)));
  gH.add(yaw); gH.add(tube([[16.86,DY+0.1,0],[17.12,DY+0.03,0]],0.023,M.alu,6));
  // due manette lineari (una per elica) nella fessura del quadrante di destra, con tacca protetta per lo Sprint
  const QX0=15.98, QX1=16.66, thr=[];
  gH.add(box(QX1-QX0,0.006,0.27,M.alu,(QX0+QX1)/2,DY+0.003,0.79));
  [0.725,0.835].forEach((z,i)=>{ gH.add(box(0.6,0.0016,0.014,M.black,16.32,DY+0.0066,z));
    const l=new T.Group(); l.position.set(16.05,DY+0.007,z); const st=cylY(0.0075,0.11,M.steel,0,0.055,0,12); st.rotation.z=0.32; st.position.x=-0.018; l.add(st);
    l.add(rbox(0.032,0.058,0.036,0.013,M.rubber,-0.036,0.122,0).rotateZ(0.32)); l.add(box(0.034,0.006,0.038,i?M.copper:M.bronze,-0.036,0.098,0)); gH.add(l); thr.push(l); });
  gH.add(box(0.012,0.002,0.25,M.red,16.64,DY+0.0075,0.79));
  gH.add(flatPlane(0.1,0.11,legendTex(64,70,(c,w,h)=>{c.fillStyle='#d9dcdc'; c.font='600 13px Inter,Arial,sans-serif'; c.textAlign='center'; c.fillText('SPRINT',32,14);}),16.76,DY+0.0075,0.868));
  // comandi a destra: trim dei flap, protezione dello Sprint
  gH.add(box(0.12,0.004,0.19,M.black,16.82,DY+0.002,0.69));
  [0.64,0.72].forEach((z,i)=>{ const r=rbox(0.034,0.012,0.05,0.005,M.rubber,16.78,DY+0.012,z); r.rotation.z=i?0.2:-0.2; gH.add(r); gH.add(box(0.003,0.0012,0.03,M.led,16.78,DY+0.0185,z)); });
  [[16.86,0.64,M.ledG],[16.86,0.68,M.ledG],[16.86,0.72,amber],[16.86,0.76,M.ledR]].forEach(([x,z,m])=>gH.add(cylY(0.0075,0.01,M.black,x,DY+0.005,z,12), cylY(0.0055,0.0012,m,x,DY+0.0106,z,12)));
  gH.add(box(0.06,0.006,0.06,M.red,16.98,DY+0.003,0.57), cylY(0.015,0.012,M.red,16.98,DY+0.012,0.57,18));
  const guard=new T.Group(); guard.position.set(16.95,DY+0.006,0.57); guard.add(box(0.002,0.034,0.058,mat(0xe5b83a,.3,0,{transparent:true,opacity:.5}),0.0,0.017,0)); gH.add(guard);
  // joystick di manovra a sinistra (pod a bassa velocità), con soffietto di gomma, pulsante e trigger
  const joyBase=new T.Group(); joyBase.position.set(16.13,DY,-0.77); joyBase.add(cylY(0.052,0.008,M.alu,0,0.004,0,28), mesh(new T.CylinderGeometry(0.02,0.042,0.05,24),M.rubber,0,0.033,0)); gH.add(joyBase);
  const joy=new T.Group(); joy.position.y=0.055; joyBase.add(joy); joy.add(cylY(0.013,0.07,M.black,0,0.035,0,14));
  const cap=rbox(0.042,0.076,0.052,0.02,M.rubber,-0.004,0.108,0); cap.rotation.z=-0.18; joy.add(cap); joy.add(cylY(0.0075,0.006,M.red,0.02,0.125,0,12).rotateZ(PI/2), sph(0.0085,M.alu,-0.004,0.148,0,12,8));
  gH.add(flatPlane(0.16,0.09,legendTex(128,72,(c,w,h)=>{c.fillStyle='#d9dcdc'; c.font='600 12px Inter,Arial,sans-serif'; c.textAlign='center'; c.fillText('MANOVRA POD',64,14);}),16.24,DY+0.0075,-0.78));
  // selettore di modo a quattro posizioni (Ormeggio, Manovra, Crociera, Sprint) con scritte sul piano
  const KX=17.06, KZ=-0.33; const kn=new T.Group(); kn.position.set(KX,DY,KZ); gH.add(kn); kn.add(cylY(0.034,0.008,M.alu,0,0.004,0,28)); const kb=new T.Group(); kn.add(kb); kb.add(cylY(0.024,0.026,M.black,0,0.021,0,24), box(0.004,0.0016,0.024,amber,0.009,0.0348,0).rotateY(PI/2)); kb.children[1].position.set(0.01,0.035,0);
  const labs=['ORM','MAN','CRO','SPR']; gH.add(flatPlane(0.15,0.15,legendTex(128,128,(c,w,h)=>{c.fillStyle='#d9dcdc'; c.font='600 14px Inter,Arial,sans-serif'; c.textAlign='center'; labs.forEach((t,i)=>{const a=(i-1.5)*0.7; c.fillText(t,64+Math.sin(a)*52,64-Math.cos(a)*52+5);});}),KX,DY+0.0075,KZ));
  // pulsante di avviamento delle celle a combustibile con anello luminoso
  gH.add(cylY(0.03,0.01,M.alu,17.06,DY+0.005,0.33,28), cylY(0.021,0.016,mat(0x2a2f33,.4,.5),17.06,DY+0.012,0.33,24), mesh(new T.TorusGeometry(0.0235,0.0025,8,30).rotateX(PI/2),M.ledG,17.06,DY+0.0215,0.33));
  gH.add(flatPlane(0.1,0.04,legendTex(128,48,(c)=>{c.fillStyle='#d9dcdc'; c.font='600 14px Inter,Arial,sans-serif'; c.textAlign='center'; c.fillText('START H₂',64,20);}),17.13,DY+0.0075,0.33));
  // interruttori a levetta del lato sinistro, quelli critici con protezione rossa
  gH.add(box(0.1,0.004,0.37,M.black,16.84,DY+0.002,-0.68));
  ['NAV','FARI','SENT','TERG','VHF','ANC'].forEach((t,i)=>{ const z=-0.52-i*0.062; gH.add(cylY(0.0085,0.008,M.alu,16.86,DY+0.006,z,6)); const lv=cylY(0.0034,0.026,M.steel,16.86,DY+0.02,z,8); lv.rotation.z=-0.38; gH.add(lv, sph(0.0055,M.steel,16.869,DY+0.0325,z,8,6));
    if(i===2||i===5)gH.add(box(0.026,0.022,0.024,M.red,16.9,DY+0.012,z).translateX(0.012)); });
  gH.add(flatPlane(0.37,0.05,legendTex(256,48,(c,w,h)=>{c.fillStyle='#d9dcdc'; c.font='600 11px Inter,Arial,sans-serif'; c.textAlign='center'; ['NAV','FARI','SENT','TERG','VHF','ANC'].forEach((t,i)=>{const z=-0.52-i*0.062; c.fillText(t,((z+0.68)/0.37+0.5)*w,26);});}),16.795,DY+0.0075,-0.68));
  // radio VHF con microfono a cavo in culla
  gH.add(box(0.06,0.05,0.1,M.black,16.5,DY+0.025,-0.86)); const mic=rbox(0.034,0.15,0.048,0.016,M.black,16.488,DY+0.11,-0.86); mic.rotation.z=0.2; gH.add(mic, box(0.002,0.026,0.034,cyanM,16.476,DY+0.14,-0.86).rotateZ(0.2));
  const coil=[]; for(let k=0;k<=24;k++){const u=k/24; coil.push([16.5+u*0.3,DY+0.012+0.006*Math.sin(u*60),-0.86-0.018*Math.sin(u*14)-u*0.0]);} gH.add(tube([[16.5,DY+0.05,-0.86],...coil],0.0032,M.rubber,90));
  // cordino di arresto d'emergenza: attacco a destra del volante e cordino fino al sedile
  gH.add(cylY(0.014,0.014,M.red,17.03,DY+0.007,0.19,16)); gH.add(tube([[17.03,DY+0.012,0.19],[17.0,DY-0.07,0.22],[16.8,CKY+0.33,0.27],[16.58,CKY+0.28,0.27]],0.0032,M.red,40)); gH.add(box(0.05,0.012,0.03,M.red,16.57,CKY+0.275,0.27));
  // maniglia di sgancio del vetro: impugnatura a T giallo-nera dietro una protezione
  gH.add(box(0.07,0.02,0.1,M.yellow,17.52,DY+0.01,-0.56), cylY(0.0055,0.036,M.black,17.52,DY+0.038,-0.56,10), cylZ(0.0085,0.07,M.black,17.52,DY+0.058,-0.56,14));
  [0.04,-0.04].forEach(dz=>gH.add(box(0.02,0.008,0.006,M.black,17.52,DY+0.058,-0.56+dz*0.9)));
  gH.add(flatPlane(0.1,0.04,legendTex(128,48,(c)=>{c.fillStyle='#e5b83a'; c.font='600 13px Inter,Arial,sans-serif'; c.textAlign='center'; c.fillText('SGANCIO VETRO',64,20);}),17.6,DY+0.0075,-0.56));
  A.anim=A.anim||{}; A.anim.helm={thr,x0:16.05,x1:16.5,knob:kb,joy,wheel,guard};
  gH.position.x=-SH; addPart(gH,'helm',[1.0,3.7,0]);
})();

/* ---- cellula di sopravvivenza ---- */
(function(){const g=new T.Group(), r=0.017;
  const T3=(p)=>tube(p,r,M.carbonS,Math.max(20,p.length*14));
  const hoop=(x,hw,h)=>T3([[x,CKY+0.05,-hw],[x,CKY+h*0.6,-hw],[x,CKY+h*0.92,-hw*0.5],[x,CKY+h,0],[x,CKY+h*0.92,hw*0.5],[x,CKY+h*0.6,hw],[x,CKY+0.05,hw]]);
  g.add(hoop(14.28,0.56,1.05), hoop(15.5,0.62,1.2));
  [-1,1].forEach(s=>{
    g.add(T3([[14.28,CKY+0.3,0.56*s],[15.5,CKY+0.32,0.62*s],[16.4,CKY+0.3,0.6*s],[16.9,CKY+0.3,0.5*s]]));
    g.add(T3([[14.28,CKY+1.05*0.6,0.56*s],[15.5,CKY+1.2*0.6,0.62*s],[15.8,CKY+0.5,0.62*s]]));
    g.add(T3([[14.28,CKY+0.05,0.56*s],[15.5,CKY+0.62,0.62*s]]));
    g.add(T3([[15.5,CKY+0.05,0.62*s],[16.4,CKY+0.3,0.6*s]]));
  });
  g.add(T3([[14.28,CKY+1.05,0],[15.5,CKY+1.2,0],[16.4,CKY+1.14,0],[17.0,CKY+1.08,0],[17.55,CKY+0.96,0]]));
  // piastra di rinforzo sotto i sedili
  g.add(bx(14.1,16.9,CKY,CKY+0.03,-0.58,0.58,M.carbonS));
  // estintore (dotazione di sicurezza) e maniglia di sgancio
  g.add(cylX(0.045,0.28,M.red,14.5,CKY+0.1,0.5,14), box(0.12,0.03,0.05,M.yellow,15.35,CKY+0.95,0.62));
  g.position.x=-SH; addPart(g,'cage',[0,2.9,0]);})();
})();
