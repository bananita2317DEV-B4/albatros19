/* ===== Interfaccia: camera, stati, selezione, spaccato, esploso, etichette ===== */
(function(){
const A=window.AL; if(!A||!A.scene)return;
const {T,$,$$,PI,clamp,lerp,V,renderer,scene,camera,pose,boat,PARTS,LAYERS,LAYER_DEF,M,shellMats,stage,canvas}=A;
const W=A.world, anim=A.anim, INFO=A.INFO;
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=(n,d)=>{ const s=Number(n).toLocaleString('it-IT',{minimumFractionDigits:d||0,maximumFractionDigits:d||0,useGrouping:false}); const [i,f]=s.split(','); return i.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(f?','+f:''); };
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const S={mode:'moor',canopyOpen:true,xray:false,dims:false,labels:false,water:true,exp:0,sel:null,iso:false,spin:false,view:'persp'};

/* ---------- misure del modello e dati ---------- */
const mastUp=anim.mast, canopy=anim.canopy;
function measure(){
  const m0=mastUp.position.y, c0=canopy.rotation.z; mastUp.position.y=-1.5; canopy.rotation.z=0;
  anim.pods.forEach(p=>p.lift.userData.y0=p.lift.position.y); anim.pods.forEach(p=>p.lift.position.y=0.55);
  boat.updateMatrixWorld(true);
  const b=new T.Box3(); PARTS.forEach(p=>{ if(['mast'].includes(p.id))return; b.expandByObject(p.group); });
  mastUp.position.y=m0; canopy.rotation.z=c0; anim.pods.forEach(p=>p.lift.position.y=p.lift.userData.y0);
  return b;}
// stato iniziale per la misura (a riposo, pod ritratti)
anim.pods.forEach(p=>p.lift.position.y=0.55);
const BB=measure();
const mass=PARTS.reduce((s,p)=>s+p.mass,0)+A.EXTRA.reduce((s,p)=>s+p.mass,0);
const lcg=(PARTS.reduce((s,p)=>s+p.mass*p.x,0)+A.EXTRA.reduce((s,p)=>s+p.mass*p.x,0))/mass;
let tris=0; boat.traverse(o=>{ if(o.isMesh&&o.geometry){const g=o.geometry; tris+=(g.index?g.index.count:g.attributes.position.count)/3;} });
A.DATA={length:BB.max.x-BB.min.x,beam:BB.max.z-BB.min.z,height:BB.max.y,mass,lcg,tris};

/* ---------- camera ---------- */
const cam={az:35*PI/180,el:20*PI/180,r:36,t:V(9.5,1.4,0)}; let tw=null;
function place(){ const c=Math.cos(cam.el); camera.position.set(cam.t.x+cam.r*c*Math.cos(cam.az),cam.t.y+cam.r*Math.sin(cam.el),cam.t.z+cam.r*c*Math.sin(cam.az)); camera.lookAt(cam.t); }
function size(){const w=stage.clientWidth||800,h=stage.clientHeight||500; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();}
function fit(view){ // distanza per inquadrare la barca con il campo visivo attuale
  const asp=camera.aspect, vt=Math.tan(camera.fov*PI/360), ht=vt*asp;
  const need=(hw,hh,depth)=>Math.max(hw/ht,hh/vt)+depth;
  if(view==='side') return need(10.6,3.4,3.5);
  if(view==='top') return need(10.6,3.4,2);
  if(view==='front'||view==='rear') return need(3.2,2.9,9.5);
  return need(10.8,4.6,3.2)*1.02;}
const VIEWS={persp:{az:35,el:20,t:[9.5,1.5,0]},side:{az:90,el:2,t:[9.5,1.7,0]},top:{az:90,el:89,t:[9.5,1.0,0]},front:{az:0,el:3,t:[9.5,1.9,0]},rear:{az:180,el:3,t:[9.5,1.9,0]}};
function norm(a){while(a>PI)a-=2*PI; while(a<-PI)a+=2*PI; return a;}
function go(to,dur){ const from={az:cam.az,el:cam.el,r:cam.r,t:cam.t.clone()}; to.az=from.az+norm(to.az-from.az);
  if(reduce||dur===0){cam.az=to.az;cam.el=to.el;cam.r=to.r;cam.t.copy(to.t);tw=null;return;}
  tw={t0:performance.now(),dur:dur||800,from,to};}
function setView(v){ const d=VIEWS[v]; if(!d)return; S.view=v; $$('#viewbar [data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));
  go({az:d.az*PI/180,el:d.el*PI/180,r:fit(v),t:V(...d.t)}); }
function userMoved(){ tw=null; if(S.view){S.view=null; $$('#viewbar [data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));} }

/* ---------- ingressi: trascinamento, rotella, tocco, tastiera ---------- */
stage.tabIndex=0; stage.setAttribute('role','application');
const ptr=new Map(); let drag=null, pinch=null;
canvas.addEventListener('contextmenu',e=>e.preventDefault());
stage.addEventListener('pointerdown',e=>{ if(e.target.closest('.chip,.readout'))return; stage.setPointerCapture(e.pointerId); ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
  drag={x:e.clientX,y:e.clientY,moved:0,pan:e.button===2||e.shiftKey,id:e.pointerId,start:{x:e.clientX,y:e.clientY}}; stage.classList.add('drag'); hideTip();
  if(ptr.size===2){const [a,b]=[...ptr.values()]; pinch={d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};} });
stage.addEventListener('pointermove',e=>{
  if(ptr.has(e.pointerId))ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&ptr.size>=2){const [a,b]=[...ptr.values()]; const d=Math.hypot(a.x-b.x,a.y-b.y), mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
    cam.r=clamp(cam.r*pinch.d/Math.max(d,1),3,90); panBy(mx-pinch.mx,my-pinch.my); pinch={d,mx,my}; userMoved(); drag&&(drag.moved=99); return;}
  if(drag&&e.pointerId===drag.id){ const dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.x=e.clientX; drag.y=e.clientY; drag.moved+=Math.abs(dx)+Math.abs(dy);
    if(drag.moved>4){ userMoved(); if(drag.pan)panBy(dx,dy); else{cam.az-=dx*0.006; cam.el=clamp(cam.el+dy*0.006,-0.2,1.553);} } return; }
  hover(e); });
function panBy(dx,dy){ const h=stage.clientHeight||500, k=2*cam.r*Math.tan(camera.fov*PI/360)/h; const r=V(),u=V(); camera.updateMatrixWorld(); r.setFromMatrixColumn(camera.matrixWorld,0); u.setFromMatrixColumn(camera.matrixWorld,1);
  cam.t.addScaledVector(r,-dx*k).addScaledVector(u,dy*k); cam.t.x=clamp(cam.t.x,-4,24); cam.t.y=clamp(cam.t.y,-3,8); cam.t.z=clamp(cam.t.z,-8,8); }
const endPtr=e=>{ const was=drag&&e.pointerId===drag.id; ptr.delete(e.pointerId); if(ptr.size<2)pinch=null;
  if(was){ const moved=drag.moved; drag=null; stage.classList.remove('drag'); if(moved<=4&&e.type==='pointerup'&&!e.target.closest('.chip,.readout')){ const r=canvas.getBoundingClientRect(); pick(e.clientX-r.left,e.clientY-r.top,true); } } };
stage.addEventListener('pointerup',endPtr); stage.addEventListener('pointercancel',endPtr);
stage.addEventListener('pointerleave',()=>hideTip());
stage.addEventListener('wheel',e=>{ e.preventDefault(); userMoved(); cam.r=clamp(cam.r*Math.exp(e.deltaY*0.0012),3,90); },{passive:false});
stage.addEventListener('dblclick',e=>{ if(e.target.closest('.chip,.readout'))return; setView('persp'); });
stage.addEventListener('keydown',e=>{ const k=e.key; let h=true;
  if(k==='ArrowLeft')cam.az+=0.08; else if(k==='ArrowRight')cam.az-=0.08; else if(k==='ArrowUp')cam.el=clamp(cam.el+0.06,-0.2,1.553); else if(k==='ArrowDown')cam.el=clamp(cam.el-0.06,-0.2,1.553);
  else if(k==='+'||k==='=')cam.r=clamp(cam.r*0.9,3,90); else if(k==='-'||k==='_')cam.r=clamp(cam.r/0.9,3,90); else if(k==='Escape')select(null); else h=false;
  if(h){e.preventDefault(); userMoved();} });
$$('#viewbar [data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
$('#b-spin').addEventListener('click',e=>{ S.spin=!S.spin; e.currentTarget.setAttribute('aria-pressed',String(S.spin)); });

/* ---------- selezione e indicazioni a comparsa ---------- */
const pickables=[]; PARTS.forEach(p=>p.group.traverse(o=>{ if(o.isMesh&&!o.userData.nopick)pickables.push({o,p}); }));
const ray=new T.Raycaster(), ndc=new T.Vector2(), tip=$('#tip');
function vis(o){ while(o&&o!==scene){ if(!o.visible)return false; o=o.parent; } return true; }
function pickAt(x,y){ const w=canvas.clientWidth,h=canvas.clientHeight; ndc.set(x/w*2-1,-(y/h)*2+1); ray.setFromCamera(ndc,camera);
  const list=[]; for(const it of pickables){ const o=it.o; if(S.xray&&(o.userData.shell||o.userData.xhide))continue; if(!vis(o))continue; list.push(o); }
  const hits=ray.intersectObjects(list,false); let glass=null;
  for(const h of hits){ if(h.object.userData.glass){ glass=glass||h; continue; } return partOf(h.object); }
  return glass?partOf(glass.object):null; }
function partOf(o){ while(o){ if(o.userData&&o.userData.meta)return o.userData.meta; o=o.parent; } return null; }
let hoverPart=null, hoverRaf=0;
function hover(e){ if(hoverRaf)return; hoverRaf=requestAnimationFrame(()=>{ hoverRaf=0; if(drag)return; const r=canvas.getBoundingClientRect(); const x=e.clientX-r.left,y=e.clientY-r.top;
  const p=pickAt(x,y); hoverPart=p; stage.style.cursor=p?'pointer':''; if(p){ tip.textContent=p.name+' · '+fmt(p.mass)+' kg'; tip.style.left=x+'px'; tip.style.top=y+'px'; tip.classList.add('on'); } else hideTip(); }); }
function hideTip(){ tip.classList.remove('on'); }
function pick(x,y,fromClick){ const p=pickAt(x,y); if(p)select(p,false); else if(fromClick)select(null); }

const selBox=new T.Box3Helper(new T.Box3(),0xe2a766); selBox.material.depthTest=false; selBox.material.transparent=true; selBox.renderOrder=20; selBox.visible=false; scene.add(selBox);
const ghostCache=new Map(), saved=new Map();
function ghostOf(m){ let g=ghostCache.get(m); if(!g){ g=m.clone(); g.transparent=true; g.opacity=Math.min(m.opacity==null?1:m.opacity,0.09); g.depthWrite=false; if(g.map)g.map=null; g.envMapIntensity=.3; if(g.clearcoat!=null)g.clearcoat=0; ghostCache.set(m,g);} return g; }
function applyGhost(){ PARTS.forEach(p=>p.group.traverse(o=>{ if(!o.isMesh)return;
  if(S.iso&&S.sel&&p!==S.sel){ if(!saved.has(o)){saved.set(o,o.material); o.material=ghostOf(o.material);} } else if(saved.has(o)){ o.material=saved.get(o); saved.delete(o); } })); }
const HIDDEN_IDS=['motor_s','motor_p','fc_s','fc_p','h2_s','h2_p','bat_s','bat_p','pod_s','pod_p','cables','water','bed','galley','bath','lounge','gear_s','gear_p'];

function select(p,frame){ S.sel=p; if(!p){ S.iso=false; selBox.visible=false; } else { selBox.visible=true; if(HIDDEN_IDS.includes(p.id)&&!S.xray&&!S.iso)setXray(true,true); if(!LAYERS[p.layer].on)setLayer(p.layer,true); }
  applyGhost(); renderCard(); markList(); if(p&&frame)frameOn(p); }
function frameOn(p){ boat.updateMatrixWorld(true); const b=new T.Box3().setFromObject(p.group); if(b.isEmpty())return; const c=b.getCenter(V()), s=b.getSize(V()); const rad=Math.max(s.length()*0.5,0.4);
  const r=clamp(rad/Math.tan(camera.fov*PI/360)*1.35+1.5,3.5,70); S.view=null; $$('#viewbar [data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));
  go({az:cam.az,el:Math.max(cam.el,0.28),r,t:c}); }

/* ---------- scheda del componente ---------- */
const card=$('#card');
function renderCard(){ const p=S.sel; card.textContent='';
  if(!p){ card.className='card empty'; card.textContent='Tocca un componente nel modello, o scegline uno dall\'elenco, per vedere massa, posizione e specifiche.'; return; }
  card.className='card'; const el=(t,c,x)=>{const e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e;};
  card.append(el('h3',0,p.name), el('span','tag',LAYERS[p.layer].name), el('p',0,p.desc));
  const dl=el('dl'); const row=(k,v)=>{dl.append(el('dt',0,k),el('dd',0,v));};
  row('Massa',fmt(p.mass)+' kg'); row('Posizione',fmt(p.x,1)+' m dalla poppa'); (p.specs||[]).forEach(([k,v])=>row(k,v)); card.append(dl);
  const bar=el('div'); bar.style.cssText='display:flex;gap:6px;margin-top:12px;flex-wrap:wrap';
  const b1=el('button','chip','Inquadra'); b1.onclick=()=>frameOn(p);
  const b2=el('button','chip',S.iso?'Mostra tutto':'Isola'); b2.setAttribute('aria-pressed',String(S.iso)); b2.onclick=()=>{ S.iso=!S.iso; applyGhost(); renderCard(); };
  const b3=el('button','chip','Deseleziona'); b3.onclick=()=>select(null); bar.append(b1,b2,b3);
  if(p.id==='canopy'){ const op=S.canopyOpen&&!locked(); const b4=el('button','chip',op?'Chiudi il vetro':'Apri il vetro'); b4.disabled=locked(); b4.title=locked()?'Bloccato sopra i 40 km/h':''; b4.onclick=()=>setCanopy(!S.canopyOpen); bar.prepend(b4); }
  card.append(bar); }

/* ---------- livelli ed elenco componenti ---------- */
function setLayer(k,on){ LAYERS[k].on=on; LAYERS[k].groups.forEach(g=>g.visible=on); const i=$('#ly-'+k); if(i)i.checked=on; if(!on&&S.sel&&S.sel.layer===k)select(null); }
(function(){ const box=$('#layers'); LAYER_DEF.forEach(([k,name,col])=>{ const l=document.createElement('label'); const i=document.createElement('input'); i.type='checkbox'; i.checked=true; i.id='ly-'+k;
  const sw=document.createElement('i'); sw.style.cssText='width:9px;height:9px;border-radius:50%;flex:none;background:'+col+';box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)'; const sp=document.createElement('span'); sp.textContent=name;
  i.addEventListener('change',()=>setLayer(k,i.checked)); l.append(i,sw,sp); box.append(l); });
  const by={}; PARTS.forEach(p=>(by[p.layer]=by[p.layer]||[]).push(p)); const list=$('#parts');
  LAYER_DEF.forEach(([k,name])=>{ const arr=by[k]; if(!arr)return; const d=document.createElement('details'); const sm=document.createElement('summary'); const n=document.createElement('span'); n.textContent=name;
    const em=document.createElement('em'); em.textContent=fmt(arr.reduce((s,p)=>s+p.mass,0))+' kg'; sm.append(n,em); d.append(sm); const ul=document.createElement('ul');
    arr.forEach(p=>{ const li=document.createElement('li'); const b=document.createElement('button'); b.type='button'; b.dataset.id=p.id; const t=document.createElement('b'); t.style.fontWeight='500'; t.textContent=p.name;
      const m=document.createElement('span'); m.textContent=fmt(p.mass)+' kg'; b.append(t,m); b.addEventListener('click',()=>select(p,true)); li.append(b); ul.append(li); }); d.append(ul); list.append(d); });
  const ex=A.EXTRA[0]; const note=document.createElement('p'); note.className='note'; note.textContent='Non rappresentati in 3D: '+ex.name.toLowerCase()+' ('+fmt(ex.mass)+' kg), compresi nei totali.'; list.append(note); })();
function markList(){ $$('#parts button').forEach(b=>{ const on=S.sel&&b.dataset.id===S.sel.id; if(on){b.setAttribute('aria-current','true'); const d=b.closest('details'); if(d)d.open=true;} else b.removeAttribute('aria-current'); }); }

/* ---------- spaccato, acqua, esploso ---------- */
const xhide=[], frames=[]; boat.traverse(o=>{ if(o.userData.xhide)xhide.push(o); if(o.userData.frames){frames.push(o);o.visible=false;} });
const XO=new Map([[M.hull,.16],[M.deck,.2],[M.carbon,.2],[M.wing,.2],[M.shell,.12],[M.solar,.3]]);
function setXray(on,silent){ S.xray=on; $('#t-xray').checked=on;
  shellMats.forEach(m=>{ const b=A.shellBase.get(m); if(on){ m.transparent=true; m.opacity=XO.get(m)||.16; m.depthWrite=false; } else { m.transparent=b.t; m.opacity=b.o; m.depthWrite=b.dw; } m.needsUpdate=true; });
  xhide.forEach(o=>o.visible=!on); frames.forEach(o=>o.visible=on); }
function setExplode(v){ S.exp=v; $('#v-exp').textContent=Math.round(v*100)+'%'; $('#r-exp').value=Math.round(v*100);
  PARTS.forEach(p=>p.group.position.copy(p.home).addScaledVector(p.exp,v)); if(v>0.001&&!S.xray){} }
function setWater(on){ S.water=on; W.water.visible=on; W.far.visible=on; W.wakes.visible=on; }
$('#t-xray').addEventListener('change',e=>setXray(e.target.checked));
$('#t-water').addEventListener('change',e=>setWater(e.target.checked));
$('#r-exp').addEventListener('input',e=>setExplode(+e.target.value/100));

/* ---------- misure e etichette ---------- */
const dimG=new T.Group(); dimG.visible=false; scene.add(dimG);
const dimMat=new T.LineBasicMaterial({color:0xe2a766,depthTest:false,transparent:true}); const dimLab=[];
function dimLine(a,b,tick,text){ const d=b.clone().sub(a).normalize(), pts=[a,b,a.clone().addScaledVector(tick,0.5),a.clone().addScaledVector(tick,-0.5),b.clone().addScaledVector(tick,0.5),b.clone().addScaledVector(tick,-0.5)];
  const g=new T.BufferGeometry().setFromPoints([a,b,pts[2],pts[3],pts[4],pts[5]]); g.setIndex([0,1,2,3,4,5]); const l=new T.LineSegments(g,dimMat); l.renderOrder=30; dimG.add(l);
  const lab=document.createElement('div'); lab.className='lab dim'; lab.textContent=text; lab.hidden=true; $('#labels').append(lab); dimLab.push({lab,p:a.clone().add(b).multiplyScalar(.5)}); }
(function(){ const D=A.DATA, wl=0.6;
  dimLine(V(0.03,wl,3.35),V(19,wl,3.35),V(0,0,0.5),fmt(D.length,1)+' m');
  dimLine(V(-1.3,wl,-2.425),V(-1.3,wl,2.425),V(0.5,0,0),fmt(D.beam,2)+' m');
  dimLine(V(15.55,0,-3.2),V(15.55,D.height,-3.2),V(0,0,0.5),fmt(D.height,1)+' m');
  const g=new T.BufferGeometry().setFromPoints([V(15.55,D.height,-3.2),V(15.55,D.height,0)]); const gl=new T.Line(g,new T.LineDashedMaterial({color:0xe2a766,dashSize:.15,gapSize:.1,depthTest:false,transparent:true,opacity:.7})); gl.computeLineDistances(); gl.renderOrder=30; dimG.add(gl); })();
$('#t-dims').addEventListener('change',e=>{ S.dims=e.target.checked; dimG.visible=S.dims; if(!S.dims)dimLab.forEach(d=>d.lab.hidden=true); });
const sysLab=[];
const LABEL_IDS=['hull_s','wing','shell','solar','canopy','bed','galley','bath','lounge','water','motor_s','prop_s','ctl_s','pod_s','fc_s','h2_s','bat_s','cables','mast','lidar','dash','seats'];
$('#t-lab').addEventListener('change',e=>{ S.labels=e.target.checked; if(S.labels&&!sysLab.length){ boat.updateMatrixWorld(true);
  LABEL_IDS.forEach(id=>{ const p=PARTS.find(q=>q.id===id); if(!p)return; const b=new T.Box3().setFromObject(p.group); const c=boat.worldToLocal(b.getCenter(V())).sub(p.group.position.clone().sub(p.home));
    const lab=document.createElement('div'); lab.className='lab'; lab.textContent=p.name.replace(/\s*\((dritta|sinistra)\)/,''); lab.hidden=true; $('#labels').append(lab); sysLab.push({p,lab,c0:c}); }); }
  if(!S.labels)sysLab.forEach(s=>s.lab.hidden=true); });

/* ---------- stati di navigazione ---------- */
const MODES={
  moor:{km:0,kw:0,src:'—',lift:0,pitch:0,pods:1,mast:1,ic:0,flap:0,wake:0,flow:0,prop:0,podProp:0,calm:1,
    label:'ORMEGGIO',sub:'pannelli solari',note:'Ferma all\'ormeggio. Albero radar alzato, pod abbassati per le manovre. I pannelli solari ricaricano le batterie.'},
  slow:{km:8,kw:11,src:'Pod · batteria',lift:0,pitch:0,pods:1,mast:1,ic:0,flap:0,wake:.2,flow:1.2,prop:0,podProp:16,calm:1,
    label:'BASSA VELOCITÀ',sub:'pod 30 kW',note:'8 km/h con i due pod orientabili a 360°: la barca gira su se stessa e si accosta di lato. Le eliche principali sono ferme.'},
  cruise:{km:55,kw:382,src:'Celle a combustibile',lift:.16,pitch:1.2,pods:0,mast:0,ic:.3,flap:.12,wake:.55,flow:6,prop:14,podProp:0,calm:.8,
    label:'CROCIERA VELOCE',sub:'celle H₂',note:'55 km/h solo con le celle a combustibile, senza scaricare le batterie: 181 km. Pod e albero radar sono ritratti.'},
  sprint:{km:205,kw:1853,src:'Celle + batterie',lift:.45,pitch:2.4,pods:0,mast:0,ic:1,flap:.34,wake:.95,flow:12,prop:38,podProp:0,calm:.5,
    label:'SPRINT',sub:'celle + batterie',note:'205 km/h per circa 17 minuti (59 km): il ponte-ala porta il 39% del peso, gli interceptor scendono e i flap lavorano. Eliche di superficie in presa.'}};
const cur={lift:0,pitch:0,pods:1,mast:1,canopy:1,ic:0,flap:0,wake:0,flow:0,prop:0,podProp:0,calm:1,km:0,kw:0,knob:-1.05,joy:0,guard:0};
const readS=$('#r-speed'), readP=$('#r-power'), readSrc=$('#r-src');
function locked(){ return S.mode==='cruise'||S.mode==='sprint'; }
function canopyGoal(){ return (!locked()&&S.canopyOpen)?1:0; }
function syncCanopy(){ const lk=locked(), op=S.canopyOpen&&!lk;
  $$('#canopy-seg [data-canopy]').forEach(b=>{ b.disabled=lk; b.setAttribute('aria-pressed',String(b.dataset.canopy==='open'?op:!op)); });
  $('#canopy-note').textContent=lk?'Bloccato: sopra i 40 km/h il vetro resta chiuso con un fermo meccanico.':(op?'Il vetro è sollevato dal lato posteriore, con la cerniera sul davanti: si sale e si scende dal cockpit.':'Il vetro è chiuso. Si può aprire sotto i 40 km/h.');
  if(S.sel&&S.sel.id==='canopy')renderCard(); }
function setCanopy(open){ if(locked())return; S.canopyOpen=!!open; syncCanopy(); if(reduce)cur.canopy=canopyGoal(); }
function setMode(k){ if(!MODES[k])return; S.mode=k; S.canopyOpen=(k==='moor'); const m=MODES[k]; $$('#modes [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===k)));
  $('#mode-note').textContent=m.note; readP.textContent=m.kw?fmt(m.kw)+' kW':'—'; readSrc.textContent=m.src; A.hudDraw(m.km,m.label,m.sub,m.kw/2200); if(reduce){Object.assign(cur,m); cur.canopy=canopyGoal();} syncCanopy(); }
$$('#canopy-seg [data-canopy]').forEach(b=>b.addEventListener('click',()=>setCanopy(b.dataset.canopy==='open')));
$$('#modes [data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));

/* ---------- ciclo di animazione ---------- */
const tmp=V(), PODD=-0.32, PODR=0.55; let last=performance.now(), tAcc=0, frame=0, flow=0;
anim.pods.forEach(p=>p.lift.position.y=PODD);
function approach(k,g,dt,rate){ cur[k]+=(g-cur[k])*(1-Math.exp(-dt*(rate||3))); }
function tick(now){ requestAnimationFrame(tick); const dt=Math.min(0.05,(now-last)/1000); last=now; tAcc+=dt; frame++;
  const m=MODES[S.mode];
  if(tw){ const k=clamp((now-tw.t0)/tw.dur,0,1), e=ease(k); cam.az=lerp(tw.from.az,tw.to.az,e); cam.el=lerp(tw.from.el,tw.to.el,e); cam.r=lerp(tw.from.r,tw.to.r,e); cam.t.lerpVectors(tw.from.t,tw.to.t,e); if(k>=1)tw=null; }
  if(S.spin&&!drag&&!tw)cam.az+=dt*0.22;
  ['lift','pitch','pods','mast','ic','flap','wake','calm','km','kw'].forEach(k=>approach(k,m[k]===undefined?cur[k]:m[k],dt,k==='km'||k==='kw'?2.2:2.6));
  approach('canopy',canopyGoal(),dt,2.6);
  cur.prop+=(m.prop-cur.prop)*(1-Math.exp(-dt*1.6)); cur.podProp+=(m.podProp-cur.podProp)*(1-Math.exp(-dt*2)); cur.flow+=(m.flow-cur.flow)*(1-Math.exp(-dt*1.2));
  // assetto: sollevamento e beccheggio attorno al baricentro
  pose.position.set(7.8,cur.lift+(reduce?0:Math.sin(tAcc*0.9)*0.012*(1-cur.lift*1.6)),0); boat.position.set(-7.8,0,0); pose.rotation.z=cur.pitch*PI/180+(reduce?0:Math.sin(tAcc*0.7+1)*0.002); pose.rotation.x=reduce?0:Math.sin(tAcc*0.6)*0.0035*(1-cur.lift);
  anim.props.forEach(p=>p.rotation.x+=cur.prop*dt); anim.podProps.forEach(p=>p.rotation.x+=cur.podProp*dt);
  anim.pods.forEach((p,i)=>{ p.lift.position.y=lerp(PODR,PODD,clamp(cur.pods,0,1)); p.az.rotation.y=S.mode==='slow'?Math.sin(tAcc*0.55+i*0.8)*0.9:p.az.rotation.y*(1-Math.min(1,dt*2.5)); });
  anim.rudders.forEach(r=>r.rotation.y=S.mode==='slow'?Math.sin(tAcc*0.8)*0.3:r.rotation.y*(1-Math.min(1,dt*3)));
  anim.interceptors.forEach(i=>i.position.y=lerp(0.2,0.04,clamp(cur.ic,0,1)));
  anim.flaps.forEach(f=>f.rotation.z=cur.flap);
  mastUp.position.y=lerp(-1.5,0,clamp(cur.mast,0,1)); mastUp.visible=cur.mast>0.02; if(anim.radar)anim.radar.rotation.y+=dt*(cur.mast>0.9?3:0);
  canopy.rotation.z=-0.30*cur.canopy;
  // comandi di guida: manette, selettore di modo, joystick, volante e protezione dello Sprint seguono lo stato
  const hm=anim.helm; if(hm){ const f=Math.pow(clamp(cur.kw/1853,0,1),0.6), xx=lerp(hm.x0,hm.x1,f); hm.thr.forEach(l=>l.position.x=xx);
    const mi=['moor','slow','cruise','sprint'].indexOf(S.mode); cur.knob+=((mi-1.5)*0.7-cur.knob)*(1-Math.exp(-dt*6)); hm.knob.rotation.y=-cur.knob;
    cur.joy+=((S.mode==='slow'?1:0)-cur.joy)*(1-Math.exp(-dt*4)); hm.joy.rotation.set(cur.joy*0.12*Math.sin(tAcc*0.55+0.8),cur.joy*0.5*Math.sin(tAcc*0.55),cur.joy*0.12*Math.cos(tAcc*0.55));
    hm.wheel.rotation.z=-(anim.rudders[0]?anim.rudders[0].rotation.y:0)*3;
    cur.guard+=((S.mode==='sprint'?1:0)-cur.guard)*(1-Math.exp(-dt*5)); hm.guard.rotation.z=-1.3*cur.guard; }
  // acqua e scia
  flow+=dt*cur.flow; W.updateWater(dt,reduce?0:cur.calm,flow); W.wakeMat.uniforms.opacity.value=cur.wake; W.wakeMat.uniforms.off.value.x+=dt*cur.flow*0.09;
  if(S.mode!=='moor'||Math.abs(cur.km)>0.5){ readS.textContent=Math.round(cur.km); } else readS.textContent=Math.round(cur.km);
  place();
  if(S.sel&&selBox.visible){ boat.updateMatrixWorld(true); selBox.box.setFromObject(S.sel.group); }
  renderer.render(scene,camera);
  labels(); }

function toScreen(v,w,h){ tmp.copy(v).project(camera); return {x:(tmp.x*.5+.5)*w,y:(-tmp.y*.5+.5)*h,z:tmp.z}; }
function labels(){ if(!S.dims&&!S.labels)return; const w=stage.clientWidth,h=stage.clientHeight;
  if(S.dims)dimLab.forEach(d=>{ const s=toScreen(d.p,w,h); d.lab.hidden=s.z>1; d.lab.style.left=s.x+'px'; d.lab.style.top=s.y+'px'; });
  if(S.labels){ const placed=[]; sysLab.forEach(s=>{ const on=LAYERS[s.p.layer].on; let ok=on; let sx=0,sy=0;
    if(ok){ const v=s.c0.clone().add(s.p.group.position).sub(s.p.home); boat.localToWorld(v); const q=toScreen(v,w,h); sx=q.x; sy=q.y; ok=q.z<1&&sx>0&&sx<w&&sy>0&&sy<h;
      if(ok){ const r={x:sx-50,y:sy-9,w:s.lab.offsetWidth||100,h:18}; for(const o of placed){ if(r.x<o.x+o.w&&r.x+r.w>o.x&&r.y<o.y+o.h&&r.y+r.h>o.y){ok=false;break;} } if(ok)placed.push({x:sx-(s.lab.offsetWidth||100)/2,y:sy-9,w:s.lab.offsetWidth||100,h:18}); } }
    s.lab.hidden=!ok; if(ok){ s.lab.style.left=sx+'px'; s.lab.style.top=sy+'px'; } }); } }

/* ---------- dati del modello ---------- */
(function(){ const D=A.DATA, f=$('#facts'); const rows=[['Lunghezza',fmt(D.length,1)+' m'],['Larghezza',fmt(D.beam,2)+' m'],['Altezza massima',fmt(D.height,1)+' m'],['Pescaggio a riposo','0,57 m'],
  ['Massa totale',fmt(D.mass)+' kg'],['Baricentro',fmt(D.lcg,1)+' m dalla poppa'],['Tetto solare',fmt(A.solar.area,1)+' m²'],['Componenti',String(PARTS.length)],['Triangoli',fmt(Math.round(D.tris/1000))+' mila']];
  rows.forEach(([k,v])=>{ const dt=document.createElement('dt'); dt.textContent=k; const dd=document.createElement('dd'); dd.textContent=v; f.append(dt,dd); }); })();

/* ---------- avvio ---------- */
new ResizeObserver(()=>{ size(); if(S.view&&!tw){ const d=VIEWS[S.view]; cam.r=fit(S.view); } }).observe(stage);
A.applyTheme(); size(); cam.r=fit('persp'); setMode('moor'); setExplode(0); setXray(false); renderCard();
Object.assign(cur,MODES.moor); readS.textContent='0';
function settle(){ Object.assign(cur,MODES[S.mode]); cur.canopy=canopyGoal(); if(tw){ const t=tw.to; cam.az=t.az; cam.el=t.el; cam.r=t.r; cam.t.copy(t.t); tw=null; } }
window.__albatros={settle,setView,setMode,setCanopy,setXray,setExplode,select:id=>select(PARTS.find(p=>p.id===id)||null,true),layer:setLayer,state:S,cam,data:A.DATA,
  parts:PARTS.map(p=>p.id),setWater,measure:()=>A.DATA};
requestAnimationFrame(t=>{ last=t; tick(t); });
})();
