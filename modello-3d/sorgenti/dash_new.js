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
  const wallZ=(x,y)=>{const W=Wx(x),H=Hx(x),p=px(x),a=clamp((y-flr(x))/Math.max(H,1e-3),0,0.999); return W*Math.pow(1-Math.pow(a,p),1/p);};
  const zo=x=>wallZ(x,DY)-0.012;
  const dashM=mat(0x1b1e21,.62,.08), padM=mat(0x5b4631,.55,.05), glossM=mat(0x070d10,.08,.6), amber=new T.MeshBasicMaterial({color:0xe6a23c}), cyanM=new T.MeshBasicMaterial({color:0x3fb4cf});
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
  addPart(gD,'dash',[1.4,3.0,0]);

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
  gH.add(flatPlane(0.1,0.22,legendTex(64,128,(c,w,h)=>{c.fillStyle='#d9dcdc'; c.font='600 13px Inter,Arial,sans-serif'; c.textAlign='center'; c.fillText('POTENZA',32,16); c.fillText('SPRINT',32,h-8);}),16.7,DY+0.0075,0.79));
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
  gH.add(flatPlane(0.16,0.09,legendTex(128,72,(c,w,h)=>{c.fillStyle='#d9dcdc'; c.font='600 12px Inter,Arial,sans-serif'; c.textAlign='center'; c.fillText('MANOVRA POD',64,14);}),16.13,DY+0.0075,-0.67));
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
  gH.add(flatPlane(0.05,0.37,legendTex(48,256,(c,w,h)=>{c.translate(w/2,h/2); c.rotate(PI/2); c.fillStyle='#d9dcdc'; c.font='600 11px Inter,Arial,sans-serif'; c.textAlign='center'; ['ANC','VHF','TERG','SENT','FARI','NAV'].forEach((t,i)=>c.fillText(t,(i-2.5)*37,4));}),16.795,DY+0.0075,-0.68));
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
  addPart(gH,'helm',[1.0,3.7,0]);
})();
