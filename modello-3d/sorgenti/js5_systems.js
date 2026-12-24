/* ===== Propulsione, energia, pod, impianti e dotazioni ===== */
(function(){
const A=window.AL, {T,V,PI,clamp,lerp,sstep,M,mesh,box,cylX,cylY,sph,capsuleX,rbox,tube,loft,fan,addPart,boat,scene}=A;
const {HZ}=A.GEO, {hbAt,ydAt}=A.hullY;
const mat=(c,r,m,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:r==null?.6:r,metalness:m||0},o||{}));
const bx=(x0,x1,y0,y1,z0,z1,m)=>box(x1-x0,y1-y0,z1-z0,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
const anim=A.anim=A.anim||{}; anim.props=[]; anim.rudders=[]; anim.interceptors=[]; anim.flaps=[]; anim.pods=[]; anim.podProps=[];
const finned=mat(0x4a525a,.5,.6), motorBlue=mat(0x2e5f86,.4,.55), copperM=M.copper;

/* ---- elica di superficie a 5 pale ---- */
function bladeGeo(R,rh,P,chordK){const NR=9,NC=7,rings=[];
  for(let i=0;i<=NR;i++){const t=i/NR, r=lerp(rh*0.95,R,t);
    const c=R*chordK*(0.45+0.55*Math.sin(PI*(0.08+0.84*t)))*(1-0.3*t*t), beta=Math.atan2(P,2*PI*r), th=0.085*c*(1-0.55*t);
    const sec=[]; for(let j=0;j<NC;j++){const s=j/(NC-1); sec.push([(s-0.5)*c,th*4*s*(1-s)]);}
    for(let j=1;j<NC-1;j++){const s=1-j/(NC-1); sec.push([(s-0.5)*c,-th*0.3*4*s*(1-s)]);}
    rings.push(sec.map(([u,v])=>V(-u*Math.sin(beta)+v*Math.cos(beta),r,u*Math.cos(beta)+v*Math.sin(beta))));}
  const g=loft(rings,true); return g;}
function makeProp(R,rh,P,n,chordK,hubLen){const g=new T.Group(), bg=bladeGeo(R,rh,P,chordK);
  for(let k=0;k<n;k++){const b=mesh(bg,M.bronze); b.rotation.x=k*2*PI/n; g.add(b);}
  g.add(cylX(rh,hubLen,M.bronze,0,0,0,24), sph(rh,M.bronze,-hubLen/2,0,0,18,12), cylX(rh*0.72,0.03,M.steel,hubLen/2+0.02,0,0,16));
  return g;}

function buildSide(k){
  const sg=k==='s'?1:-1, zc=sg*HZ, Z=z=>zc+sg*z;
  const out={};

  /* motore + inverter */
  { const g=new T.Group();
    g.add(cylX(0.27,1.0,motorBlue,2.0,0.5,zc,32));
    for(let i=0;i<9;i++)g.add(cylX(0.285,0.022,finned,1.6+i*0.1,0.5,zc,32));
    g.add(cylX(0.21,0.07,M.steel,2.54,0.5,zc,24), cylX(0.19,0.06,M.steel,1.46,0.5,zc,24));
    g.add(rbox(0.28,0.1,0.24,0.03,M.black,2.1,0.8,zc), box(0.1,0.02,0.1,M.orange,2.1,0.865,zc));
    g.add(bx(1.7,2.3,0.16,0.2,zc-0.26,zc+0.26,M.alu)); // piastra di base
    // inverter al carburo di silicio con alette
    g.add(rbox(0.5,0.4,0.7,0.04,M.fcBody,2.92,0.46,zc));
    for(let i=0;i<9;i++)g.add(bx(2.7+i*0.05,2.72+i*0.05,0.66,0.76,zc-0.32,zc+0.32,M.alu));
    g.add(bx(2.66,2.675,0.32,0.46,zc-0.2,zc+0.2,M.orange));
    [-0.15,0,0.15].forEach(dz=>g.add(tube([[2.66,0.5,zc+dz],[2.58,0.54,zc+dz*0.8],[2.5,0.55,zc+dz*0.5]],0.02,M.orange,10)));
    addPart(g,'motor_'+k,[-0.4,1.6,sg*1.9]); out.motor=g; }

  /* riduttore e asse */
  { const g=new T.Group();
    g.add(cylX(0.2,0.3,M.alu,1.3,0.43,zc,28), cylX(0.24,0.03,M.steel,1.47,0.43,zc,28), cylX(0.17,0.2,M.fcBody,1.2,0.4,zc,24));
    g.add(bx(1.1,1.5,0.17,0.24,zc-0.3,zc+0.3,M.alu));
    const shaft=tube([[1.12,0.4,zc],[0.82,0.3,zc],[0.5,0.19,zc]],0.045,M.steel,16); g.add(shaft);
    g.add(cylX(0.075,0.1,M.bronze,0.82,0.3,zc,16)); // tenuta allo specchio di poppa
    g.add(rbox(0.12,0.14,0.2,0.03,M.black,0.66,0.1,zc)); // cuscinetto reggispinta/staffa
    addPart(g,'gear_'+k,[-0.9,1.0,sg*1.9]); }

  /* elica di superficie (ruota) */
  { const g=new T.Group(), spin=makeProp(0.5,0.095,1.1,5,0.4,0.3); spin.position.set(0.4,0.18,zc); g.add(spin);
    anim.props.push(spin); addPart(g,'prop_'+k,[-1.6,0.5,sg*1.9]); }

  /* timone, interceptor, flap */
  { const g=new T.Group();
    const sh=new T.Shape(); sh.absellipse(0,0,0.12,0.026,0,PI*2,false);
    const rg=new T.ExtrudeGeometry(sh,{depth:1.0,bevelEnabled:false,curveSegments:20}); rg.rotateX(-PI/2); rg.translate(-0.08,-0.38,0);
    const rud=new T.Group(); rud.position.set(0.2,0,zc); rud.add(mesh(rg,M.steel), cylY(0.026,0.45,M.steel,0,0.82,0,12)); g.add(rud); anim.rudders.push(rud);
    g.add(tube([[0.2,0.95,zc],[0.5,0.96,zc],[0.83,0.95,zc]],0.03,M.alu,10));
    // interceptor: lama che scende sotto il fondo di poppa
    const ic=new T.Group(); ic.position.set(0.84,0.17,zc); ic.add(bx(-0.012,0.012,-0.1,0.1,-0.34,0.34,M.black)); ic.add(bx(-0.03,0.04,0.1,0.18,-0.34,0.34,M.alu)); g.add(ic); anim.interceptors.push(ic);
    // flap sul bordo di uscita del ponte-ala
    const fl=new T.Group(); fl.position.set(3.0,1.45,0); fl.add(box(0.5,0.04,0.72,M.carbonS,-0.25,0,sg*0.43), box(0.5,0.014,0.72,M.bronze,-0.25,-0.03,sg*0.43)); g.add(fl); anim.flaps.push(fl);
    g.add(cylX(0.016,0.78,M.steel,3.0,1.45,sg*0.43,10));
    addPart(g,'ctl_'+k,[-2.2,0.1,sg*1.9]); }

  /* pod di bassa velocità, ritraibile e orientabile */
  { const g=new T.Group(); g.position.set(13,0,zc);
    const open=new T.CylinderGeometry(0.42,0.42,1.25,32,1,true); const lin=mesh(open,mat(0x20262b,.55,.4,{side:T.DoubleSide}),0,0.875,0,{noShadow:true}); g.add(lin);
    g.add(mesh(new T.TorusGeometry(0.42,0.03,10,40).rotateX(PI/2),M.alu,0,0.255,0,{noShadow:true}), cylY(0.43,0.04,M.carbonS,0,1.52,0,32));
    g.add(cylY(0.2,0.22,M.fcBody,0,1.34,0,28), cylY(0.11,0.12,M.steel,0,1.1,0.0,20));
    const lift=new T.Group(); g.add(lift); const az=new T.Group(); lift.add(az);
    // gamba profilata, corpo del motore, ugello e elica a 4 pale
    const leg=rbox(0.32,0.95,0.1,0.05,M.alu,0,0.46,0); az.add(leg);
    az.add(capsuleX(0.11,0.34,M.fcBody,0.02,0,0), cylX(0.205,0.24,mat(0x2b3238,.4,.7,{side:T.DoubleSide}),-0.28,0,0,28));
    az.add(mesh(new T.TorusGeometry(0.205,0.018,8,30).rotateY(PI/2),M.alu,-0.4,0,0,{noShadow:true}));
    const pp=makeProp(0.19,0.04,0.25,4,0.55,0.12); pp.position.set(-0.26,0,0); az.add(pp);
    anim.pods.push({lift,az,sg}); anim.podProps.push(pp);
    lift.userData.dep=0; addPart(g,'pod_'+k,[0.2,-1.7,sg*1.9]); }

  /* celle a combustibile */
  { const g=new T.Group();
    g.add(rbox(1.3,0.7,0.8,0.05,M.fcBody,3.95,0.55,zc));
    for(let i=0;i<22;i++)g.add(bx(3.35+i*0.055,3.375+i*0.055,0.22,0.88,zc-0.405,zc+0.405,M.plate));
    g.add(rbox(0.06,0.74,0.84,0.02,M.steel,3.28,0.55,zc), rbox(0.06,0.74,0.84,0.02,M.steel,4.62,0.55,zc));
    g.add(cylX(0.1,0.34,M.alu,3.52,0.98,zc-0.18,18), cylX(0.09,0.3,M.white,3.9,0.98,zc+0.18,18)); // umidificatore e separatore d'acqua
    g.add(cylX(0.11,0.26,M.black,3.05,0.55,zc+0.25,24), sph(0.13,M.alu,3.15,0.55,zc+0.25,18,12)); // compressore d'aria
    g.add(cylX(0.06,0.16,M.cyan,4.05,0.3,zc-0.46,14)); // pompa del refrigerante
    g.add(tube([[3.28,0.4,zc],[2.3,0.34,zc-0.2],[1.4,0.3,zc-0.2],[0.88,0.28,zc-0.2]],0.03,M.cyan,22)); // scarico acqua verso poppa
    g.add(box(0.1,0.1,0.12,M.yellow,4.3,0.98,zc+0.3), box(0.12,0.02,0.07,M.led,4.3,1.04,zc+0.3)); // sensore H2 / spia
    g.add(rbox(0.3,0.04,0.7,0.02,M.orange,3.95,0.915,zc).rotateZ(0));
    addPart(g,'fc_'+k,[0,2.2,sg*1.9]); }

  /* serbatoi di idrogeno */
  { const g=new T.Group();
    [-0.27,0.27].forEach(dz=>{const z=zc+dz; g.add(capsuleX(0.25,0.9,M.tank,5.45,0.75,z));
      [5.0,5.45,5.9].forEach(x=>g.add(cylX(0.258,0.035,M.alu,x,0.75,z,28)));
      g.add(cylX(0.05,0.08,M.steel,4.7,0.75,z,12), cylX(0.03,0.12,M.steel,6.16,0.75,z,10), box(0.06,0.06,0.08,M.red,4.66,0.84,z));});
    g.add(tube([[4.72,0.75,zc-0.27],[4.66,0.75,zc],[4.66,0.75,zc+0.27]],0.018,M.blue,14), tube([[4.66,0.75,zc],[4.62,0.6,zc]],0.018,M.blue,6));
    g.add(tube([[6.16,0.75,zc+0.27*sg],[6.3,0.95,zc+0.27*sg],[6.6,1.25,zc+0.27*sg],[6.6,1.54,Z(0.3)-zc+zc]],0.016,M.blue,24)); // linea di rifornimento
    g.add(tube([[5.9,1.0,zc+0.28*sg],[5.9,1.3,zc+0.28*sg],[5.9,1.57,zc+0.28*sg]],0.016,M.blue,12)); // sfiato verso il ponte
    g.add(box(0.07,0.07,0.1,M.yellow,5.45,1.04,zc));
    addPart(g,'h2_'+k,[0.5,2.8,sg*1.9]); }

  /* batteria */
  { const g=new T.Group();
    [[6.2,7.12],[7.18,8.1]].forEach(([a,b])=>g.add(rbox(b-a,0.6,0.96,0.03,M.batt,(a+b)/2,0.66,zc)));
    g.add(bx(7.12,7.18,0.4,0.9,zc-0.44,zc+0.44,M.cyan));
    [6.5,6.9,7.4,7.8].forEach(x=>g.add(bx(x-0.012,x+0.012,0.34,0.97,zc-0.49,zc+0.49,M.alu)));
    g.add(rbox(0.16,0.14,0.2,0.03,M.orange,6.5,1.0,zc+0.2)); // BMS e contattori
    g.add(cylY(0.025,0.3,M.cyan,8.1,0.5,zc-0.3,10), cylX(0.02,0.6,M.cyan,8.06,0.34,zc,10));
    g.add(rbox(0.18,0.05,0.18,0.02,M.led,7.65,0.975,zc-0.25));
    addPart(g,'bat_'+k,[1.0,3.4,sg*1.9]); }
  return out;
}
buildSide('s'); buildSide('p');

/* ---- cavi e tubazioni ---- */
(function(){const g=new T.Group();
  [1,-1].forEach(sg=>{const zc=sg*HZ;
    g.add(tube([[6.25,0.96,zc+0.2],[6.25,1.18,zc+0.2],[4.6,1.18,zc+0.2],[3.1,1.18,zc+0.2],[2.95,0.9,zc+0.2],[2.95,0.72,zc+0.2]],0.026,M.orange,40));
    g.add(tube([[4.0,0.92,zc-0.2],[4.0,1.24,zc-0.2],[3.05,1.24,zc-0.2],[3.05,0.72,zc-0.2]],0.026,M.orange,26));
    g.add(tube([[8.1,0.9,zc+0.1],[8.5,1.22,zc+0.1],[12.7,1.22,zc+0.1],[13,1.45,zc+0.1]],0.024,M.orange,40)); // verso il pod
    g.add(tube([[2.2,0.3,zc+0.46],[3.2,0.28,zc+0.46],[7.0,0.28,zc+0.46],[9.4,0.24,zc+0.1]],0.017,M.cyan,40)); // raffreddamento
    g.add(tube([[2.2,0.3,zc+0.46],[2.2,0.48,zc+0.3]],0.017,M.cyan,8), tube([[7.0,0.28,zc+0.46],[7.0,0.36,zc+0.4]],0.017,M.cyan,8));
    g.add(bx(9.2,10.0,0.17,0.2,zc-0.14,zc+0.14,M.alu)); for(let i=0;i<8;i++)g.add(bx(9.22+i*0.1,9.235+i*0.1,0.14,0.17,zc-0.13,zc+0.13,M.alu)); // scambiatore a chiglia
  });
  // collegamento tra gli scafi dentro il ponte-ala, con scatola del bus DC
  g.add(tube([[3.6,1.2,HZ+0.2],[3.6,1.45,1.5],[3.6,1.45,0.2]],0.03,M.orange,22), tube([[3.6,1.45,-0.2],[3.6,1.45,-1.5],[3.6,1.2,-HZ-0.2]],0.03,M.orange,22));
  g.add(rbox(0.36,0.2,0.4,0.03,M.orange,3.6,1.45,0), box(0.2,0.02,0.2,M.led,3.6,1.56,0));
  g.add(tube([[3.6,1.45,0.2],[4.2,1.45,0.5],[4.5,1.45,0.9]],0.02,M.orange,14)); g.add(rbox(0.3,0.16,0.3,0.03,M.fcBody,4.5,1.45,1.1)); // convertitore per i servizi di bordo
  g.add(tube([[3.6,1.45,-0.2],[4.2,1.45,-0.5],[4.5,1.45,-0.9]],0.02,M.orange,14)); g.add(rbox(0.3,0.16,0.3,0.03,M.fcBody,4.5,1.45,-1.1)); // regolatore dei pannelli solari
  g.add(tube([[4.5,1.52,1.1],[4.9,1.62,1.35],[4.9,2.4,1.44]],0.018,M.orange,14));
  addPart(g,'cables',[0,-0.8,0]);})();

/* ---- antenne: albero retrattile a poppa del tetto + pinna fissa ---- */
(function(){const A_=A.shell, MX=5.4, FX=6.55; const g=new T.Group(), y0=A_.roofY(MX,0)+0.02; g.position.set(MX,y0,0); const dk=mat(0x14181c,.75,.05);
  g.add(mesh(new T.CylinderGeometry(0.16,0.16,0.03,24),dk,0,0.0,0,{noShadow:true}));
  const up=new T.Group(); g.add(up);
  up.add(cylY(0.04,0.6,M.alu,0,0.3,0,14), cylY(0.03,0.4,M.steel,0,0.8,0,12));
  const rot=new T.Group(); rot.position.set(0,1.1,0); rot.add(rbox(0.7,0.06,0.09,0.02,M.white,0,0,0), cylY(0.03,0.07,M.black,0,-0.04,0,10)); up.add(rot); anim.radar=rot;
  up.add(cylY(0.008,0.45,M.steel,0.12,1.0,0.12,6), sph(0.09,M.white,-0.1,0.86,-0.14,18,12), box(0.1,0.05,0.04,M.red,0,1.2,0.0));
  // pinna fissa bassa: GNSS, 4G/5G e VHF di riserva; profilo a pinna di squalo, inclinata all'indietro
  const fs=new T.Shape(); fs.moveTo(-0.30,0); fs.quadraticCurveTo(-0.10,0.03,0.07,0.155); fs.quadraticCurveTo(0.115,0.185,0.16,0.16); fs.lineTo(0.25,0);
  const fg=new T.ExtrudeGeometry(fs,{depth:0.05,bevelEnabled:true,bevelSize:0.008,bevelThickness:0.01,bevelSegments:2,curveSegments:10}); fg.translate(0,0,-0.025);
  const fin=mesh(fg,M.white,FX-MX,0.012,0,{}); g.add(fin);
  g.add(box(0.66,0.012,0.14,dk,FX-MX-0.02,0.006,0));
  anim.mast=up; addPart(g,'mast',[0,6,0]);})();

/* ---- sensori di prua ---- */
(function(){const S=A.shell, g=new T.Group();
  const x=17.25, y=S.roofY(x,0);
  g.add(cylY(0.07,0.05,M.black,x,y+0.02,0,24), cylY(0.055,0.08,mat(0x20262b,.15,.6),x,y+0.085,0,24), cylY(0.03,0.01,M.led,x,y+0.13,0,12));
  g.add(rbox(0.04,0.1,0.34,0.02,M.black,x+0.14,y+0.01,0));
  [-0.12,0.12].forEach(z=>g.add(sph(0.025,mat(0x0a1a28,.05,.8),x+0.18,y+0.03,z,10,8)));
  addPart(g,'lidar',[1.4,2.2,0]);})();

/* ---- luci di navigazione ---- */
(function(){const g=new T.Group(), h=A.hullY;
  [[1,M.ledG],[-1,M.ledR]].forEach(([sg,m])=>{const x=16.8, z=sg*(HZ+h.hbAt(x)*0.85); g.add(sph(0.055,m,x,ydAt(x)+0.07,z,12,8), cylY(0.035,0.08,M.black,x,ydAt(x)+0.02,z,10));});
  const S=A.shell, mx=12.8; g.add(cylY(0.012,0.2,M.steel,mx,S.roofY(mx,0)+0.1,0,8), sph(0.045,M.led,mx,S.roofY(mx,0)+0.22,0,12,8));
  [[1],[-1]].forEach(([sg])=>g.add(sph(0.04,M.led,0.83,1.28,sg*HZ,10,8)));
  addPart(g,'lights',[0,3.0,0]);})();
})();
