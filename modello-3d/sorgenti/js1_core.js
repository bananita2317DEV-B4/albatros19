/* ===== Albatros 19 · modello 3D · nucleo =====
   Unità: metri. X = avanti (poppa 0, prua 19), Y = su (chiglia 0), Z = dritta (+) / sinistra (-). */
(function(){
'use strict';
const T=THREE, $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const PI=Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const V=(x,y,z)=>new T.Vector3(x,y,z);

/* ---------- renderer, scena, luci ---------- */
const stage=$('#stage'), canvas=$('#gl');
let renderer;
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
}catch(e){ $('#nogl').style.display='grid'; return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.outputEncoding=T.sRGBEncoding;
renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0;
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(38,1,0.2,900);
const sunL=new T.DirectionalLight(0xfff3e0,2.1);
sunL.position.set(-14,26,18); sunL.castShadow=true;
sunL.shadow.mapSize.set(2048,2048);
Object.assign(sunL.shadow.camera,{left:-16,right:16,top:12,bottom:-12,near:5,far:80});
sunL.shadow.bias=-0.0004; sunL.shadow.normalBias=0.02;
sunL.target.position.set(9.5,1,0);
scene.add(sunL,sunL.target);
const hemi=new T.HemisphereLight(0xdfeaf2,0x24424f,0.55); scene.add(hemi);

/* ---------- tema: cielo, nebbia, riflessi ---------- */
const sky=new T.Mesh(new T.SphereGeometry(500,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new T.Color()},hor:{value:new T.Color()}},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top;uniform vec3 hor;varying vec3 vP;void main(){float h=clamp(vP.y*1.6,0.,1.);gl_FragColor=vec4(mix(hor,top,pow(h,.7)),1.);}'
}));
sky.renderOrder=-10; scene.add(sky);
const envScene=new T.Scene();
const envSky=sky.clone(); envSky.material=sky.material.clone(); envScene.add(envSky);
[[0,60,0,90,30],[-60,30,40,40,20],[60,18,-50,50,20]].forEach(([x,y,z,w,h],i)=>{
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:i?0xffffff:0xfff4e6,side:T.DoubleSide}));
  p.material.color.multiplyScalar(i?1.6:2.4); p.position.set(x,y,z); p.lookAt(0,0,0); envScene.add(p);
});
const pmrem=new T.PMREMGenerator(renderer);
let envRT=null;
function cssColor(name){return new T.Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim()||'#888');}
function applyTheme(){
  const top=cssColor('--sky-top'), hor=cssColor('--sky-hor'), wat=cssColor('--water');
  sky.material.uniforms.top.value.copy(top); sky.material.uniforms.hor.value.copy(hor);
  envSky.material.uniforms.top.value.copy(top); envSky.material.uniforms.hor.value.copy(hor);
  if(envRT) envRT.dispose();
  envRT=pmrem.fromScene(envScene,0.02); scene.environment=envRT.texture;
  scene.fog=new T.Fog(hor.clone(),90,420);
  if(window.__waterMat) window.__waterMat.color.copy(wat);
  const dark=(window.matchMedia('(prefers-color-scheme: dark)').matches&&document.documentElement.dataset.theme!=='light')||document.documentElement.dataset.theme==='dark';
  sunL.intensity=dark?1.5:2.1; hemi.intensity=dark?.4:.55; renderer.toneMappingExposure=dark?0.92:1.0;
}
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

/* ---------- texture procedurali ---------- */
function canvasTex(w,h,draw,repeat){
  const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; t.anisotropy=8;
  if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;} return t;
}
const texCarbon=canvasTex(128,128,(g,w,h)=>{
  g.fillStyle='#15181b'; g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=16)for(let x=0;x<w;x+=16){
    const a=((x+y)/16)%2===0; g.fillStyle=a?'#23282d':'#101316'; g.fillRect(x,y,16,16);
    g.strokeStyle=a?'#31383e':'#1a1f23'; g.lineWidth=1.2;
    for(let k=0;k<16;k+=4){g.beginPath(); if(a){g.moveTo(x+k,y);g.lineTo(x+k,y+16);}else{g.moveTo(x,y+k);g.lineTo(x+16,y+k);} g.stroke();}
  }},true);
const texSolar=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#0b1626'; g.fillRect(0,0,w,h);
  const n=5, s=w/n;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=i*s+4,y=j*s+4; const gr=g.createLinearGradient(x,y,x+s-8,y+s-8);
    gr.addColorStop(0,'#16315a'); gr.addColorStop(1,'#0e2244'); g.fillStyle=gr; g.fillRect(x,y,s-8,s-8);
    g.strokeStyle='rgba(176,196,220,.55)'; g.lineWidth=1.2;
    for(let b=1;b<4;b++){g.beginPath();g.moveTo(x+b*(s-8)/4,y);g.lineTo(x+b*(s-8)/4,y+s-8);g.stroke();}
    g.strokeStyle='rgba(120,150,190,.25)'; g.lineWidth=.6;
    for(let f=1;f<14;f++){g.beginPath();g.moveTo(x,y+f*(s-8)/14);g.lineTo(x+s-8,y+f*(s-8)/14);g.stroke();}
  }},true);
const texBatt=canvasTex(256,128,(g,w,h)=>{
  g.fillStyle='#1d3b4a'; g.fillRect(0,0,w,h);
  g.strokeStyle='#2d5d73'; g.lineWidth=2;
  for(let i=1;i<8;i++){g.beginPath();g.moveTo(i*w/8,0);g.lineTo(i*w/8,h);g.stroke();}
  for(let j=1;j<4;j++){g.beginPath();g.moveTo(0,j*h/4);g.lineTo(w,j*h/4);g.stroke();}
  g.fillStyle='#e5b83a'; g.fillRect(6,6,38,12); g.fillStyle='#10202a'; g.font='bold 10px sans-serif'; g.fillText('HV 1500 V',9,16);
});
const texWood=canvasTex(128,128,(g,w,h)=>{
  g.fillStyle='#cdb48c'; g.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=9){g.fillStyle=i%18?'rgba(150,115,70,.18)':'rgba(255,255,255,.12)'; g.fillRect(i,0,4,h);}
  g.strokeStyle='rgba(110,80,45,.5)'; g.lineWidth=1; for(let i=0;i<w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();}},true);
const texCork=canvasTex(128,128,(g,w,h)=>{
  g.fillStyle='#b98f5e'; g.fillRect(0,0,w,h);
  for(let i=0;i<900;i++){g.fillStyle=`rgba(${70+Math.random()*60|0},${45+Math.random()*40|0},20,${.1+Math.random()*.25})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3);}},true);

/* ---------- materiali ---------- */
const Mat=(c,r,m,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},o||{}));
const MP=(c,r,m,o)=>new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:r,metalness:m},o||{}));
const M={
  hull:MP(0xf3f1ea,.26,.04,{clearcoat:.7,clearcoatRoughness:.12,side:T.DoubleSide}),
  deck:Mat(0x2c3136,.5,.25,{side:T.DoubleSide}),
  carbon:Mat(0xffffff,.42,.3,{map:texCarbon,side:T.DoubleSide}), carbonS:Mat(0xffffff,.42,.3,{map:texCarbon,side:T.DoubleSide}),
  wing:Mat(0x24292d,.45,.3,{side:T.DoubleSide}),
  shell:MP(0xf1efe8,.3,.04,{clearcoat:.55,clearcoatRoughness:.14,side:T.DoubleSide}),
  solar:Mat(0xffffff,.3,.55,{map:texSolar}),
  glass:MP(0x8fc4d6,.04,.1,{transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide}),
  winDark:MP(0x0d1a22,.08,.5,{transparent:true,opacity:.78,side:T.DoubleSide}),
  bronze:Mat(0xb4783a,.34,.9), steel:Mat(0xc9ced2,.3,.9), alu:Mat(0x9ea6ad,.4,.8), black:Mat(0x14171a,.6,.2),
  rubber:Mat(0x101214,.85,0), white:Mat(0xeeeeea,.5,0), linen:Mat(0xe7e1d3,.9,0),
  cork:Mat(0xffffff,.85,0,{map:texCork}), wood:Mat(0xffffff,.6,0,{map:texWood}),
  oak:Mat(0xd8c09a,.6,0), counter:Mat(0xd9dcdc,.35,.1), tile:Mat(0xe9efef,.3,.05),
  copper:Mat(0xc7733a,.3,.95), orange:Mat(0xe8731c,.5,.2), blue:Mat(0x2e7fc2,.45,.2), cyan:Mat(0x4fb7c9,.4,.2),
  yellow:Mat(0xe5b83a,.5,.1), red:Mat(0xc43b36,.5,.1), green:Mat(0x2f9a63,.5,.1),
  batt:Mat(0xffffff,.55,.2,{map:texBatt}), tank:Mat(0x252a2e,.38,.35,{map:texCarbon}),
  fcBody:Mat(0x3a4148,.45,.5), plate:Mat(0xb98f55,.3,.85),
  water:MP(0x7cd1e6,.05,0,{transparent:true,opacity:.42,depthWrite:false}),
  grey:MP(0x8d969c,.15,0,{transparent:true,opacity:.5,depthWrite:false}),
  led:new T.MeshBasicMaterial({color:0xfff2d2}), ledR:new T.MeshBasicMaterial({color:0xff3b30}), ledG:new T.MeshBasicMaterial({color:0x30e070}),
  hlCue:new T.MeshBasicMaterial({color:0xffffff})
};
const shellMats=[M.hull,M.deck,M.carbon,M.wing,M.shell,M.solar]; // diventano trasparenti nello spaccato
const shellBase=new Map(shellMats.map(m=>[m,{t:m.transparent,o:m.opacity,dw:m.depthWrite}]));

/* ---------- funzioni geometriche ---------- */
function mesh(geo,mat,x,y,z,o){const m=new T.Mesh(geo,mat); m.position.set(x||0,y||0,z||0); m.castShadow=!(o&&o.noShadow); m.receiveShadow=true; return m;}
function box(w,h,d,mat,x,y,z){return mesh(new T.BoxGeometry(w,h,d),mat,x,y,z);}
function cylX(r,len,mat,x,y,z,seg){const g=new T.CylinderGeometry(r,r,len,seg||28); g.rotateZ(PI/2); return mesh(g,mat,x,y,z);}
function cylY(r,h,mat,x,y,z,seg){return mesh(new T.CylinderGeometry(r,r,h,seg||28),mat,x,y,z);}
function sph(r,mat,x,y,z,ws,hs){return mesh(new T.SphereGeometry(r,ws||20,hs||14),mat,x,y,z);}
function capsuleX(r,len,mat,x,y,z){ // cilindro con calotte emisferiche (serbatoi)
  const pts=[]; const n=10; for(let i=0;i<=n;i++){const a=i/n*PI/2; pts.push(new T.Vector2(Math.sin(a)*r,-len/2-Math.cos(a)*r+r*0));}
  const half=[]; for(let i=0;i<=n;i++){const a=i/n*PI/2; half.push(new T.Vector2(Math.cos(a)*r,len/2+Math.sin(a)*r));}
  const prof=[new T.Vector2(0,-len/2-r)]; for(let i=1;i<=n;i++){const a=i/n*PI/2; prof.push(new T.Vector2(Math.sin(a)*r,-len/2-Math.cos(a)*r));}
  prof.push(new T.Vector2(r,len/2)); for(let i=1;i<=n;i++){const a=i/n*PI/2; prof.push(new T.Vector2(Math.cos(a)*r,len/2+Math.sin(a)*r));}
  const g=new T.LatheGeometry(prof,28); g.rotateZ(-PI/2); return mesh(g,mat,x,y,z);
}
function rrect(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2; s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r); s.lineTo(x+w,y+h-r); s.quadraticCurveTo(x+w,y+h,x+w-r,y+h); s.lineTo(x+r,y+h); s.quadraticCurveTo(x,y+h,x,y+h-r); s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y); return s;}
function rbox(w,h,d,r,mat,x,y,z,bev){ // scatola con spigoli arrotondati: w=x, h=y, d=z
  const g=new T.ExtrudeGeometry(rrect(w,h,Math.min(r,w/2-1e-3,h/2-1e-3)),{depth:d,bevelEnabled:!!bev,bevelSize:bev||0,bevelThickness:bev||0,bevelSegments:2,curveSegments:6});
  g.translate(0,0,-d/2); return mesh(g,mat,x,y,z);
}
function tube(pts,r,mat,seg){const c=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])),false,'catmullrom',0.15); return mesh(new T.TubeGeometry(c,seg||Math.max(8,pts.length*10),r,8,false),mat,0,0,0,{noShadow:true});}
function loft(rings,closed){
  const n=rings[0].length, m=rings.length, pos=[], idx=[];
  for(const r of rings)for(const p of r)pos.push(p.x,p.y,p.z);
  for(let i=0;i<m-1;i++)for(let j=0;j<n;j++){const j2=(j+1)%n; if(!closed&&j2===0)continue;
    const a=i*n+j,b=i*n+j2,c=(i+1)*n+j,d=(i+1)*n+j2; idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function fan(ring,center,flip){ // tappo piano
  const pos=[center.x,center.y,center.z]; ring.forEach(p=>pos.push(p.x,p.y,p.z)); const idx=[], n=ring.length;
  for(let i=0;i<n;i++){const a=1+i,b=1+(i+1)%n; flip?idx.push(0,b,a):idx.push(0,a,b);}
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function smoothInterp(pts,x){ // interpolazione dolce su punti [x,y]
  if(x<=pts[0][0])return pts[0][1]; for(let i=1;i<pts.length;i++){ if(x<=pts[i][0]){const t=(x-pts[i-1][0])/(pts[i][0]-pts[i-1][0]); const s=t*t*(3-2*t); return lerp(pts[i-1][1],pts[i][1],s);} } return pts[pts.length-1][1];
}

/* ---------- registro dei componenti ---------- */
const boat=new T.Group();         // telaio della barca
const pose=new T.Group(); pose.add(boat); scene.add(pose);
const PARTS=[], LAYERS={};
const LAYER_DEF=[
  ['scafi','Scafi','#e9e6dc'],['ponte','Ponte-ala','#4a5258'],['guscio','Guscio centrale','#d9d4c6'],['solare','Tetto solare','#274b86'],
  ['cockpit','Cockpit','#5ea6bf'],['interni','Interni','#c9a77a'],['acqua','Acqua e reflui','#4fb7c9'],['propulsione','Propulsione','#b4783a'],
  ['pod','Pod di bassa velocità','#8d969c'],['celle','Celle a combustibile','#c7733a'],['idrogeno','Idrogeno','#2e7fc2'],['batterie','Batterie','#e5b83a'],
  ['impianti','Cavi e tubazioni','#e8731c'],['dotazioni','Dotazioni','#2f9a63']
];
LAYER_DEF.forEach(l=>LAYERS[l[0]]={name:l[1],color:l[2],on:true,groups:[]});
function part(group,meta){
  group.userData.meta=meta; meta.group=group; meta.home=group.position.clone();
  meta.exp=V(...(meta.exp||[0,0,0])); boat.add(group); PARTS.push(meta); LAYERS[meta.layer].groups.push(group); return meta;
}
function shellFlag(m){m.userData.shell=true;return m;}

window.AL={T,$,$$,PI,clamp,lerp,sstep,V,renderer,scene,camera,sunL,pose,boat,PARTS,LAYERS,LAYER_DEF,M,shellMats,shellBase,
  mesh,box,cylX,cylY,sph,capsuleX,rrect,rbox,tube,loft,fan,smoothInterp,part,shellFlag,canvasTex,applyTheme,stage,canvas,
  tex:{carbon:texCarbon,solar:texSolar,batt:texBatt,wood:texWood,cork:texCork}};
})();
