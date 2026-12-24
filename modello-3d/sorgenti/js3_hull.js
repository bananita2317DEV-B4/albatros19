/* ===== Scafi, ponte-ala, acqua e scia ===== */
(function(){
const A=window.AL, {T,V,PI,clamp,lerp,sstep,M,mesh,box,cylX,cylY,sph,rbox,tube,loft,fan,smoothInterp,addPart,boat,scene}=A;
const HB=0.5675, XT=0.8, XB=19, ST1=5.3, ST2=10.2, HZ=1.85, WL=0.57;
A.GEO={HB,XT,XB,ST1,ST2,HZ,WL};

function hbAt(x){let h=HB; if(x<2.2)h=lerp(0.55,HB,sstep(XT,2.2,x));
  if(x>13.8){const t=clamp((x-13.8)/(XB-13.8),0,1); h=HB*Math.pow(Math.max(0,1-Math.pow(t,2.3)),0.55);} return h;}
function ykAt(x,side){let y=0;
  if(x>ST1||(x===ST1&&side>0))y+=0.14; if(x>ST2||(x===ST2&&side>0))y+=0.10;
  if(x>15.3){const t=clamp((x-15.3)/(XB-15.3),0,1); y+=0.81*Math.pow(t,2.4);} return y;}
const ydAt=x=>smoothInterp([[XT,1.62],[4,1.57],[9,1.50],[14,1.58],[17,1.62],[XB,1.40]],x);
const drAt=x=>(x<10?lerp(12,19,(x-XT)/(10-XT)):lerp(19,48,sstep(10,XB,x)))*PI/180;
A.hullY={ykAt,ydAt,hbAt};

function hullRing(x,side){
  const hb=Math.max(hbAt(x),0.004), yk=ykAt(x,side), yd=Math.max(ydAt(x),yk+0.15);
  const yc=Math.min(yk+hb*Math.tan(drAt(x)),yk+0.6*(yd-yk));
  const H=[];
  for(let k=0;k<=6;k++){const u=k/6; H.push([hb*u,yk+(yc-yk)*Math.pow(u,1.12)]);}
  H.push([hb*1.012,yc+0.04]);
  for(let v=1;v<=4;v++){const w=v/4; H.push([hb*1.012,yc+0.04+(yd-yc-0.04)*w]);}
  for(const w of [0.75,0.5,0.25,0])H.push([hb*1.012*w,yd+0.045*(1-w*w)*Math.min(1,hb/0.3)]);
  const ring=H.map(p=>V(x,p[1],p[0]));
  for(let i=14;i>=1;i--)ring.push(V(x,H[i][1],-H[i][0]));
  return ring;
}
const LOW=[19,20,21,22,23,24,25,26,27,28,29,0,1,2,3,4,5,6,7,8,9,10,11], DECK=[11,12,13,14,15,16,17,18,19];
function span(a,b,n,cosine){const r=[]; for(let i=0;i<=n;i++){let t=i/n; if(cosine)t=1-Math.cos(t*PI/2); r.push(lerp(a,b,t));} return r;}
function ringsFor(xs,sa,sb){return xs.map((x,i)=>hullRing(x,i===0?sa:(i===xs.length-1?sb:0)));}
const segA=ringsFor(span(XT,ST1,10),0,-1), segB=ringsFor(span(ST1,ST2,10),1,-1);
const segC=ringsFor(span(ST2,13.8,6).concat(span(13.8,XB,26,true).slice(1)),1,0);
const sub=(rings,idx)=>rings.map(r=>idx.map(i=>r[i]));
const wall=(x,sa,sb)=>[hullRing(x,sa),hullRing(x,sb)];
const lowGeos=[loft(sub(segA,LOW)),loft(sub(wall(ST1,-1,1),LOW)),loft(sub(segB,LOW)),loft(sub(wall(ST2,-1,1),LOW)),loft(sub(segC,LOW))];
const allRings=segA.concat(segB,segC);
const deckGeo=loft(sub(allRings,DECK));
const sternRing=hullRing(XT,0);
const sternGeo=fan(sternRing,V(XT,(ykAt(XT,0)+ydAt(XT))/2,0));

// ordinate (linee) visibili nello spaccato
function frames(){
  const g=new T.Group(); const mat=new T.LineBasicMaterial({color:0x6d7a82,transparent:true,opacity:.55});
  [1.2,2.6,3.9,5.1,6.6,8.1,9.6,11.0,12.4,13.8,15.0,16.1,17.0].forEach(x=>{
    const r=hullRing(x,x>ST1&&x<ST2?1:(x>ST2?1:0)); g.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(r),mat));});
  // correnti longitudinali
  [[0,'keel'],[9,''],[13,''],[18,''],[24,''],[28,'']].forEach(([i])=>{
    const pts=allRings.filter((_,k)=>k%2===0).map(r=>r[i]); g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),mat));});
  return g;
}
const framesProto=frames();

function cleat(x,z,s){const g=new T.Group();
  g.add(box(.2,.03,.07,M.bronze,0,.015,0)); [-.08,.08].forEach(dx=>g.add(cylY(.018,.07,M.bronze,dx,.06,0,10)));
  g.add(box(.2,.025,.04,M.bronze,0,.1,0)); g.position.set(x,0,z); g.rotation.y=0; return g;}
function hatch(x,w,d){const g=new T.Group(); g.add(rbox(w,0.035,d,0.04,M.carbon,0,0,0)); g.rotation.x=PI/2;
  const h=new T.Group(); const p=rbox(w,d,0.035,0.05,M.carbon,0,0,0); h.add(p); const hd=box(.12,.015,.02,M.bronze,0,0,0.02); hd.rotation.x=0; h.add(hd); return h;}

function buildHull(k){
  const sgn=k==='s'?1:-1, g=new T.Group(); g.position.set(0,0,sgn*HZ); const acc=new T.Group(); acc.position.copy(g.position);
  lowGeos.forEach(geo=>{const m=mesh(geo,M.hull); m.userData.shell=true; g.add(m);});
  const dk=mesh(deckGeo,M.deck); dk.userData.shell=true; g.add(dk);
  const st=mesh(sternGeo,M.hull); st.userData.shell=true; g.add(st);
  const fr=framesProto.clone(); fr.userData.frames=true; g.add(fr);
  // accessori di coperta (altezza di coperta ricavata dal profilo)
  const dkY=x=>ydAt(x)+0.045;
  const place=(o,x,z,rot)=>{o.position.set(x,dkY(x)+(o.userData.lift||0),z); if(rot)o.rotation.y=rot; g.add(o);};
  // boccaporti di servizio
  [[2.5,.5,.34],[3.9,1.3,.36],[5.6,.9,.4],[7.1,.55,.36],[8.9,.55,.36],[10.3,.5,.34]].forEach(([x,w,d])=>{
    const h=new T.Group(); h.add(rbox(w,d,0.03,0.05,M.carbonS,0,0,0)); h.rotation.x=-PI/2; const hd=box(.1,.012,.02,M.bronze,0,0,0); hd.position.set(0,0,.02); h.add(hd);
    h.position.set(x,dkY(x)+0.012,0); h.children.forEach(c=>{c.castShadow=true}); acc.add(h);});
  // prese d'aria per le celle (griglia a lamelle)
  const gr=new T.Group(); gr.add(box(1.2,0.02,0.36,M.black,0,0,0)); for(let i=0;i<9;i++)gr.add(box(1.1,0.03,0.018,M.alu,0,0.015,-0.15+i*0.0375));
  gr.position.set(4.0,dkY(4.0)+0.012,0); acc.add(gr);
  // presa d'aria del motore a poppa
  const sc=new T.Group(); sc.add(rbox(0.55,0.2,0.34,0.07,M.fcBody,0,0.1,0)); sc.add(box(.5,.01,.3,M.black,0.04,0.12,0)); sc.position.set(1.9,dkY(1.9),0); acc.add(sc);
  // sfiato idrogeno
  const vt=new T.Group(); vt.add(cylY(.02,.75,M.steel,0,.375,0,10)); vt.add(cylY(.04,.03,M.bronze,0,.76,0,12)); vt.position.set(5.9,dkY(5.9),sgn*0.28); acc.add(vt);
  // gallocce sul bordo
  [[1.8,.6],[6.6,.6],[11.8,.58],[16.0,.5]].forEach(([x,z])=>{const c=cleat(x,0,0); c.position.set(x,dkY(x)-0.03,sgn*(hbAt(x)*0.98)*0.92); acc.add(c);});
  // bocchettone di rifornimento idrogeno
  { const fl=new T.Group(); fl.add(cylY(0.07,0.02,M.bronze,0,0.01,0,20), cylY(0.04,0.03,M.steel,0,0.03,0,16), cylY(0.015,0.04,M.red,0,0.06,0.0,8)); fl.position.set(6.6,dkY(6.6),sgn*0.3); acc.add(fl); }
  // marchio sul fianco esterno
  const dec=A.canvasTex(1024,200,(c,w,h)=>{c.clearRect(0,0,w,h); c.font='700 118px "Space Grotesk",Inter,Arial,sans-serif'; c.fillStyle='#b4783a'; c.textBaseline='middle';
    c.textAlign='left'; const t='ALBATROS'; let x=10; for(const ch of t){c.fillText(ch,x,h/2); x+=c.measureText(ch).width+16;}
    c.fillStyle='#2c3136'; c.fillText('19',x+12,h/2);});
  const dm=new T.Mesh(new T.PlaneGeometry(3.6,0.7),new T.MeshBasicMaterial({map:dec,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false}));
  dm.position.set(11.6,1.05,sgn*(HB*1.016)); dm.rotation.y=sgn>0?0:PI; g.add(dm);
  // fascia di bronzo sulla linea di galleggiamento
  const stripe=[]; for(let x=XT+0.2;x<=17.4;x+=0.4){const r=hullRing(x,1); stripe.push(V(x,0.66,r[8].z*0.975)); }
  const sm=tube(stripe.map(p=>[p.x,p.y,p.z]),0.012,M.bronze,60); g.add(sm);
  return [g,acc];
}
const [hs,accS]=buildHull('s'), [hp,ap]=buildHull('p');
addPart(hs,'hull_s',[0,0,1.9]); addPart(hp,'hull_p',[0,0,-1.9]);
const hatchG=new T.Group(); hatchG.add(accS,ap); addPart(hatchG,'hatch',[0,2.6,0]);

/* ---------- ponte-ala ---------- */
(function(){
  const W=1.95, X0=3.0, X1=18.3, Y0=1.24, TH=0.42;
  const s=new T.Shape(), r=1.6;
  s.moveTo(X0+r,-W); s.lineTo(X1-r,-W); s.quadraticCurveTo(X1,-W,X1,-W+r); s.lineTo(X1,W-r); s.quadraticCurveTo(X1,W,X1-r,W);
  s.lineTo(X0+r,W); s.quadraticCurveTo(X0,W,X0,W-r); s.lineTo(X0,-W+r); s.quadraticCurveTo(X0,-W,X0+r,-W);
  const geo=new T.ExtrudeGeometry(s,{depth:TH-0.06,bevelEnabled:true,bevelSize:0.03,bevelThickness:0.03,bevelSegments:2,curveSegments:10});
  geo.rotateX(-PI/2); geo.translate(0,Y0+0.03,0);
  A.tex.carbon.repeat.set(3,3);
  const wg=new T.Group(); const wm=mesh(geo,M.carbon); wm.userData.shell=true; wg.add(wm); A.wingMesh=wm;
  // correnti sotto il ponte-ala
  [-0.75,0,0.75].forEach(z=>{const st=box(11.2,0.05,0.06,M.deck,8.8,Y0-0.02,z); wg.add(st);});
  // longheroni e centine interne (si vedono solo nello spaccato)
  const ribMat=new T.LineBasicMaterial({color:0x7b8890,transparent:true,opacity:.5});
  for(let x=3.8;x<=14.2;x+=0.8){const pts=[V(x,Y0+.04,-1.2),V(x,Y0+.04,1.2),V(x,Y0+TH-.04,1.2),V(x,Y0+TH-.04,-1.2)]; const l=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),ribMat); l.userData.frames=true; wg.add(l);}
  addPart(wg,'wing',[0,-1.0,0]);
  A.GEO.wing={Y0,TH,top:Y0+TH,X0,X1:18.8,W};
})();

/* ---------- acqua e scia (fuori dal gruppo "barca") ---------- */
const waterMat=new T.MeshStandardMaterial({color:0x2b7189,roughness:.22,metalness:.0,transparent:true,opacity:.95,envMapIntensity:.3});
window.__waterMat=waterMat;
const NX=150,NZ=70, wGeo=new T.PlaneGeometry(90,40,NX,NZ); wGeo.rotateX(-PI/2);
const water=new T.Mesh(wGeo,waterMat); water.position.set(9.5,WL,0); water.receiveShadow=true; scene.add(water);
const far=new T.Mesh(new T.PlaneGeometry(1800,1800),waterMat); far.rotation.x=-PI/2; far.position.set(9.5,WL-0.03,0); scene.add(far);
const wp=wGeo.attributes.position, base=wp.array.slice();
let wavePh=0;
function updateWater(dt,calm,flow){
  wavePh+=dt; const t=wavePh, arr=wp.array;
  for(let i=0;i<wp.count;i++){
    const x=base[i*3], z=base[i*3+2];
    const edge=Math.min(1,(45-Math.abs(x))/10,(20-Math.abs(z))/6);
    const xf=x+flow;
    const y=(Math.sin(xf*.55+z*.3+t*1.1)*.5+Math.sin(xf*.23-z*.5+t*.7)*.8+Math.sin(xf*1.4+z*1.1+t*1.9)*.18)*0.045*calm*Math.max(0,edge);
    arr[i*3+1]=y;
  }
  wp.needsUpdate=true;
}
function foamTex(){return A.canvasTex(256,256,(c,w,h)=>{
  c.clearRect(0,0,w,h);
  for(let i=0;i<420;i++){const x=Math.random()*w,y=Math.random()*h,r=2+Math.random()*9; const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(255,255,255,'+(.25+Math.random()*.5)+')'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);}
},true);}
const foam=foamTex(); foam.wrapS=foam.wrapT=T.RepeatWrapping;
const wakeMat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{map:{value:foam},opacity:{value:0},off:{value:new T.Vector2(0,0)}},
  vertexShader:'attribute float aU;attribute float aV;varying vec2 vUv;varying float vU;varying float vV;void main(){vUv=uv;vU=aU;vV=aV;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D map;uniform float opacity;uniform vec2 off;varying vec2 vUv;varying float vU;varying float vV;void main(){vec4 t=texture2D(map,vUv+off);float a=t.a*opacity*smoothstep(0.0,0.5,vU)*(1.0-smoothstep(0.35,1.0,abs(vV)));gl_FragColor=vec4(vec3(1.0),a);}'});
const wakes=new T.Group(); scene.add(wakes);
function wakeStrip(z,w0,w1,len,x0){ // striscia che si allarga dietro la poppa; x decresce verso poppa
  const g=new T.PlaneGeometry(len,1,24,1); const p=g.attributes.position, uv=g.attributes.uv, aU=[], aV=[];
  for(let i=0;i<p.count;i++){const u=(p.getX(i)+len/2)/len; const w=lerp(w1,w0,u); aU.push(u); aV.push(p.getY(i)*2); p.setY(i,p.getY(i)*w); uv.setXY(i,u*len*0.35,uv.getY(i)*w*0.35);}
  g.setAttribute('aU',new T.Float32BufferAttribute(aU,1)); g.setAttribute('aV',new T.Float32BufferAttribute(aV,1));
  g.rotateX(-PI/2); const m=new T.Mesh(g,wakeMat); m.position.set(x0-len/2,WL+0.012,z); return m;}
wakes.add(wakeStrip(HZ,1.1,3.2,26,XT-0.1), wakeStrip(-HZ,1.1,3.2,26,XT-0.1), wakeStrip(0,2.2,4.6,18,XT-0.2));
// schizzi lungo il fianco in planata
wakes.add(wakeStrip(HZ+0.7,0.12,0.9,7,6.0), wakeStrip(-HZ-0.7,0.12,0.9,7,6.0), wakeStrip(HZ-0.7,0.12,0.9,7,6.0), wakeStrip(-HZ+0.7,0.12,0.9,7,6.0));
A.world={water,far,wakes,wakeMat,foam,updateWater};
})();
