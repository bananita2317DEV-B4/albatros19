/* ---------- utilità ---------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const NS='http://www.w3.org/2000/svg';
function h(tag,attrs,...kids){
  const e=document.createElement(tag);
  if(attrs)for(const k in attrs){ const v=attrs[k]; if(v==null||v===false)continue; if(k==='class')e.className=v; else if(k==='html')e.innerHTML=v; else if(k.startsWith('on'))e.addEventListener(k.slice(2),v); else e.setAttribute(k,v===true?'':v); }
  kids.flat().forEach(c=>{ if(c==null||c===false)return; e.append(c.nodeType?c:document.createTextNode(c)); });
  return e;
}
function sv(tag,attrs,...kids){
  const e=document.createElementNS(NS,tag);
  if(attrs)for(const k in attrs){ const v=attrs[k]; if(v==null)continue; if(k==='class')e.setAttribute('class',v); else if(k==='text')e.textContent=v; else e.setAttribute(k,v); }
  kids.flat().forEach(c=>{ if(c)e.append(c); });
  return e;
}
const it=new Intl.NumberFormat('it-IT',{maximumFractionDigits:0});
function fmt(n,d=0){ if(!isFinite(n))return '—'; return n.toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'}); }
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function hm(hours){ const m=Math.round(hours*60); if(m<60)return m+' min'; const hh=Math.floor(m/60),mm=m%60; if(hh>=48)return fmt(hours/24,1)+' giorni'; return hh+' h'+(mm?(' '+String(mm).padStart(2,'0')+' min'):''); }
function hmH(hours){ const m=Math.round(hours*60); if(m<60)return m+'<small>min</small>'; const hh=Math.floor(m/60),mm=m%60; if(hh>=48)return fmt(hours/24,1)+'<small>giorni</small>'; return hh+'<small>h</small>'+(mm?(' '+String(mm).padStart(2,'0')+'<small>min</small>'):''); }
function mmss(s){ s=Math.max(0,Math.floor(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
function setOuts(el,list){
  el.replaceChildren(...list.map(o=>h('div',{class:'out'+(o.hl?' hl':'')},h('b',{html:o.v+(o.u?'<small>'+o.u+'</small>':'')}),h('span',null,o.l))));
}
function tbl(el,head,rows,opts={}){
  const r=opts.right||[], nw=opts.nw||[];
  el.replaceChildren(
    h('thead',null,h('tr',null,head.map((t,i)=>h('th',{class:(r.includes(i)?'r':'')+(nw.includes(i)?' nw':'')},t)))),
    h('tbody',null,rows.map(row=>h('tr',null,row.map((c,i)=>{ const td=h('td',{class:(r.includes(i)?'r':'')+(nw.includes(i)?' nw':''),'data-l':head[i]}); if(c&&c.nodeType)td.append(c); else td.innerHTML=c; return td; }))))
  );
  el.classList.toggle('stk',!!opts.stack);
}
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove('on'),2200); }

/* ---------- interpolazione monotona (Fritsch-Carlson) ---------- */
function pchip(xs,ys){
  const n=xs.length, d=[], m=new Array(n);
  for(let i=0;i<n-1;i++)d[i]=(ys[i+1]-ys[i])/(xs[i+1]-xs[i]);
  m[0]=d[0]; m[n-1]=d[n-2];
  for(let i=1;i<n-1;i++) m[i]=(d[i-1]*d[i]<=0)?0:(d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){
    if(d[i]===0){m[i]=m[i+1]=0;continue;}
    const a=m[i]/d[i], b=m[i+1]/d[i], s=a*a+b*b;
    if(s>9){ const t=3/Math.sqrt(s); m[i]=t*a*d[i]; m[i+1]=t*b*d[i]; }
  }
  return x=>{
    if(x<=xs[0])return ys[0]; if(x>=xs[n-1])return ys[n-1];
    let i=0; while(x>xs[i+1])i++;
    const dx=xs[i+1]-xs[i], t=(x-xs[i])/dx, t2=t*t, t3=t2*t;
    return (2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*dx*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*dx*m[i+1];
  };
}
/* potenza elettrica richiesta, kW. Punti dichiarati dal progetto: 5, 8, 55, 80, 205 km/h; gli altri sono stime */
const P_PTS=[[0,0],[5,2],[8,10.51],[20,90],[40,270],[55,382],[80,570],[120,940],[160,1350],[205,1853]];
const Pkw=pchip(P_PTS.map(p=>p[0]),P_PTS.map(p=>p[1]));
function perf(v){
  const P=Math.max(0.001,Pkw(v));
  const fc=Math.min(P,K.FC), bat=Math.max(0,P-K.FC);
  const t=P<=K.FC?K.ETOT/P:Math.min(K.ETOT/P,K.EBAT/bat);
  let src; if(v<=8)src='Pod · batteria'; else if(v<=20)src='Pod, celle e batterie'; else if(P<=K.FC)src='Celle a combustibile'; else src='Celle + batterie';
  return {v,P,fc,bat,t,km:v*t,kwhkm:P/v,src};
}
const solarDay=m=>SOLAR_H[m]*K.KWP*K.SYS;

/* ---------- grafico XY ---------- */
function chartXY(el,o){
  const W=620,H=300,L=52,R=16,T=14,B=40, iw=W-L-R, ih=H-T-B;
  const X=x=>L+(x-o.x0)/(o.x1-o.x0)*iw, Y=y=>T+ih-(y-o.y0)/(o.y1-o.y0)*ih;
  const s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':o.label});
  o.yt.forEach(t=>{ s.append(sv('line',{class:t===o.y0?'ax':'gl',x1:L,x2:W-R,y1:Y(t),y2:Y(t)}),sv('text',{x:L-8,y:Y(t)+4,'text-anchor':'end',text:fmt(t)})); });
  o.xt.forEach(t=>{ s.append(sv('line',{class:'ax',x1:X(t),x2:X(t),y1:T+ih,y2:T+ih+4}),sv('text',{x:X(t),y:H-20,'text-anchor':'middle',text:fmt(t)})); });
  s.append(sv('text',{x:L+iw/2,y:H-3,'text-anchor':'middle',text:o.xl}));
  const pts=o.pts.map(p=>[X(p[0]),Y(p[1])]);
  s.append(sv('path',{class:'ar',d:'M'+pts.map(p=>p.join(',')).join('L')+`L${X(o.pts[o.pts.length-1][0])},${Y(o.y0)}L${X(o.pts[0][0])},${Y(o.y0)}Z`}));
  s.append(sv('path',{class:'ln',d:'M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')}));
  (o.marks||[]).forEach(m=>{ s.append(sv('circle',{class:'mk',cx:X(m[0]),cy:Y(m[1]),r:5}),sv('text',{class:'tx2',x:X(m[0])+(m[3]||0),y:Y(m[1])-10,'text-anchor':m[4]||'middle',text:m[2]})); });
  if(o.hline){ s.append(sv('line',{class:'ref',x1:L,x2:W-R,y1:Y(o.hline[0]),y2:Y(o.hline[0]),stroke:'var(--bronze)','stroke-dasharray':'5 4','stroke-width':1.4}),sv('text',{x:W-R-4,y:Y(o.hline[0])-6,'text-anchor':'end',text:o.hline[1],style:'fill:var(--bronze)'})); }
  const cur=sv('line',{class:'cur',y1:T,y2:T+ih,x1:-9,x2:-9}), dot=sv('circle',{class:'mk',r:6,cx:-9,cy:-9});
  s.append(cur,dot);
  el.replaceChildren(s);
  return v=>{ const y=o.f(v); cur.setAttribute('x1',X(v)); cur.setAttribute('x2',X(v)); dot.setAttribute('cx',X(v)); dot.setAttribute('cy',Y(clamp(y,o.y0,o.y1))); };
}

/* ---------- tavole quotate ---------- */
const DRW={
  side:{img:'side_moor',pxm:113.70,sx:1200,sy:675,X0:9.5,Y0:1.9,name:'Profilo',tav:'A1',view:'Fiancata'},
  top:{img:'top',pxm:113.70,sx:1200,sy:675,X0:9.5,Z0:0,name:'Pianta',tav:'A2',view:'Dall’alto'},
  front:{img:'front',pxm:189.6,sx:1200,sy:675,Y0:2.3,name:'Prua',tav:'A3',view:'Da prua'},
  rear:{img:'rear',pxm:189.6,sx:1200,sy:675,Y0:2.3,name:'Poppa',tav:'A4',view:'Da poppa'}
};
let MAN={};
const U=50; // unità SVG per metro

function drawingSVG(view,opt){
  const D=DRW[view];
  const sprint=view==='side'&&!!opt.sprint;
  let imgName=D.img;
  if(view==='side'){ if(opt.xray)imgName='side_xray'; else if(opt.sprint)imgName='side_sprint'; }
  const m=MAN[imgName]||MAN[D.img];
  const px=D.pxm, ow=m.ow, oh=m.oh, cx=m.cx, cy=m.cy;
  // geometria in metri: x orizzontale della vista (a), y verticale (b, verso l'alto)
  let aMin,aMax,bMin,bMax, toA, toB;
  if(view==='side'){ aMin=-1.6;aMax=23.4;bMin=-2.3;bMax=6.9; }
  else if(view==='top'){ aMin=-2.6;aMax=23.0;bMin=-4.7;bMax=3.9; }
  else { aMin=-5.4;aMax=5.4;bMin=-2.7;bMax=6.3; }
  const Wd=(aMax-aMin)*U, Hd=(bMax-bMin)*U;
  const ax=a=>(a-aMin)*U, by=b=>(bMax-b)*U;
  const s=sv('svg',{viewBox:`0 0 ${Wd} ${Hd}`,role:'img','aria-label':'Tavola '+D.tav+', '+D.name+', con quote in metri'});
  const defs=sv('defs',null,
    sv('marker',{id:'ar-'+view,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto-start-reverse'},sv('path',{d:'M0,1 L10,5 L0,9 z',fill:'var(--stage-bronze)'})));
  s.append(defs);
  // griglia da 1 m
  const g=sv('g');
  let a0,a1,b0,b1;
  if(view==='side'){ a0=0;a1=19;b0=0;b1=6; } else if(view==='top'){ a0=0;a1=19;b0=-3;b1=3; } else { a0=-4;a1=4;b0=0;b1=6; }
  const bNum=bMin+0.4;
  for(let a=a0;a<=a1;a++){ g.append(sv('line',{class:'grid-line',x1:ax(a),x2:ax(a),y1:by(b1+0.25),y2:by(bNum+0.3)}));
    g.append(sv('text',{class:'grid-tx',x:ax(a),y:by(bNum),'text-anchor':'middle',text:(view==='side'||view==='top')?String(a):(a===0?'0':String(Math.abs(a)))})); }
  g.append(sv('text',{class:'grid-tx',x:ax(a1)+22,y:by(bNum),text:view==='side'||view==='top'?'m da poppa':'m'}));
  for(let b=b0;b<=b1;b++){ g.append(sv('line',{class:'grid-line',x1:ax(a0-0.25),x2:ax(a1+0.25),y1:by(b),y2:by(b)})); g.append(sv('text',{class:'grid-tx',x:ax(a0-(view==='front'||view==='rear'?0.7:0.25))-6,y:by(b)+4,'text-anchor':'end',text:(view==='top')?String(Math.abs(b)):String(b)})); }
  s.append(g);
  // immagine
  let aL,aT,aW,aH;
  if(view==='side'){ aL=D.X0+(cx-D.sx)/px; aW=ow/px; const yT=D.Y0+(D.sy-cy)/px; aT=yT; aH=oh/px; }
  else if(view==='top'){ aL=D.X0+(cx-D.sx)/px; aW=ow/px; aT=-((cy-D.sy)/px); aH=oh/px; /* b = -Z verso l'alto = +Z in basso */ aT=-( (cy-D.sy)/px ); }
  else { const zL=(cx-D.sx)/px; const zR=zL+ow/px; if(view==='front'){ aL=-zR; } else { aL=zL; } aW=ow/px; aT=D.Y0+(D.sy-cy)/px; aH=oh/px; }
  // per la pianta: b verso l'alto = -Z; l'immagine ha il bordo alto a Z=(cy-sy)/px, cioè b=-(cy-sy)/px
  s.append(sv('image',{href:'img/'+imgName+'.webp',x:ax(aL),y:by(aT),width:aW*U,height:aH*U,preserveAspectRatio:'none'}));
  const gD=sv('g'); const gR=sv('g');
  const dimH=(x1,x2,b,txt,off=-12,anchorY)=>{
    const y=by(b); gD.append(sv('line',{class:'dim-line',x1:ax(x1),x2:ax(x2),y1:y,y2:y,'marker-start':`url(#ar-${view})`,'marker-end':`url(#ar-${view})`}));
    gD.append(sv('text',{class:'dim-tx',x:(ax(x1)+ax(x2))/2,y:y+off,'text-anchor':'middle',text:txt}));
  };
  const ext=(x,b1,b2)=>gD.append(sv('line',{class:'dim-line',x1:ax(x),x2:ax(x),y1:by(b1),y2:by(b2),'stroke-opacity':.55,'stroke-dasharray':'3 3'}));
  const dimV=(a,b1,b2,txt,side=1)=>{
    const x=ax(a); gD.append(sv('line',{class:'dim-line',x1:x,x2:x,y1:by(b1),y2:by(b2),'marker-start':`url(#ar-${view})`,'marker-end':`url(#ar-${view})`}));
    const t=sv('text',{class:'dim-tx',x:x+side*9,y:(by(b1)+by(b2))/2,'text-anchor':side>0?'start':'end',text:txt}); gD.append(t);
  };
  const extH=(b,a1,a2)=>gD.append(sv('line',{class:'dim-line',x1:ax(a1),x2:ax(a2),y1:by(b),y2:by(b),'stroke-opacity':.55,'stroke-dasharray':'3 3'}));
  if(opt.dims){
    if(view==='side'){
      ext(0,-0.1,-1.0); ext(19,-0.1,-1.0); dimH(0,19,-0.95,'Lunghezza fuori tutto 19,0 m',19);
      if(!sprint){ extH(0,19.1,20.7); extH(3.7,19.1,20.2); extH(4.96,5.6,21.8);
        dimV(20.0,0,3.7,'3,7 m',1); dimV(21.6,0,4.96,'4,96 m',1); }
      ext(4.3,5.2,6.0); ext(9.7,5.2,6.0); dimH(4.3,9.7,5.85,'Modulo abitativo 5,4 m',-8);
      ext(14.0,3.9,6.0); ext(17.2,3.9,6.0); dimH(14.0,17.2,5.85,'Cockpit 3,2 m',-8);
      ext(3,3.0,6.65); ext(18,3.0,6.65); dimH(3,18,6.5,'Ponte-ala circa 15 m (3 – 18 m da poppa)',-8);
    } else if(view==='top'){
      ext(0,2.7,3.55); ext(19,2.7,3.55); dimH(0,19,3.4,'19,0 m',-8);
      extH(-2.425,19.1,20.7); extH(2.425,19.1,20.7); dimV(20.4,-2.425,2.425,'4,85 m',1);
      extH(-1.85,-0.4,-1.35); extH(1.85,-0.4,-1.35); dimV(-1.0,-1.85,1.85,'3,7 m',-1);
      ext(4.3,-3.5,-2.6); ext(9.7,-3.5,-2.6); dimH(4.3,9.7,-3.4,'Modulo 5,4 m',-8);
      ext(14.0,-3.5,-2.6); ext(17.2,-3.5,-2.6); dimH(14.0,17.2,-3.4,'Cockpit 3,2 m',-8);
      gD.append(sv('text',{class:'dim-tx',x:ax(1.5),y:by(-2.9),text:'dritta',style:'fill:var(--stage-mute)!important;font-size:12px'}),sv('text',{class:'dim-tx',x:ax(1.5),y:by(3.0)+4,text:'sinistra',style:'fill:var(--stage-mute)!important;font-size:12px'}));
    } else {
      const sg=view==='front'?-1:1; // dritta a sinistra in vista da prua
      const zx=z=>sg*z;
      ext(zx(-2.425),-0.1,-1.55); ext(zx(2.425),-0.1,-1.55); dimH(zx(-2.425),zx(2.425),-1.45,'Larghezza 4,85 m',19);
      ext(zx(-1.85),0.9,-0.9); ext(zx(1.85),0.9,-0.9); dimH(zx(-1.85),zx(1.85),-0.8,'Interasse 3,7 m',-8);
      extH(3.7,-3.2,-0.3); dimV(-3.2,0,3.7,'3,7 m',-1);
      extH(4.96,0.1,3.3); dimV(3.3,0,4.96,'4,96 m',1);
      gD.append(sv('text',{class:'dim-tx',x:ax(-5.2),y:by(5.5),style:'fill:var(--stage-mute)!important;font-size:12px',text:view==='front'?'dritta':'sinistra'}),sv('text',{class:'dim-tx',x:ax(5.2),y:by(5.5),'text-anchor':'end',style:'fill:var(--stage-mute)!important;font-size:12px',text:view==='front'?'sinistra':'dritta'}));
    }
  }
  if(opt.refs){
    const wl=0.57;
    if(view==='side'||view==='front'||view==='rear'){
      const x1=view==='side'?-1.5:-5.1, x2=view==='side'?22.4:5.1;
      gR.append(sv('line',{class:'ref-line',x1:ax(x1),x2:ax(x2),y1:by(wl),y2:by(wl)}),sv('text',{class:'ref-tx',x:ax(x1)+4,y:by(wl)-5,text:'+0,57 m'}));
    }
    if((view==='side'||view==='top')&&!sprint){
      const yT=view==='side'?by(-0.3):by(3.05), yB=view==='side'?by(5.2):by(-3.05);
      gR.append(sv('line',{class:'ref-line',x1:ax(7.78),x2:ax(7.78),y1:view==='side'?by(5.2):by(-3.05),y2:view==='side'?by(-0.3):by(3.05)}));
      const cyb=view==='side'?by(0.95):by(0);
      gR.append(sv('circle',{cx:ax(7.78),cy:cyb,r:9,fill:'none',stroke:'var(--stage-sea)','stroke-width':1.6}),sv('path',{d:`M${ax(7.78)-9},${cyb}H${ax(7.78)+9}M${ax(7.78)},${cyb-9}V${cyb+9}`,stroke:'var(--stage-sea)','stroke-width':1.2,fill:'none'}));
      gR.append(sv('text',{class:'ref-tx',x:ax(7.78)+13,y:view==='side'?by(5.2)-6:by(3.0)+2,text:'baricentro 7,78 m'}));
      [5.3,10.2].forEach(x=>{ if(view==='side'){ gR.append(sv('path',{d:`M${ax(x)},${by(0)}v14`,stroke:'var(--stage-sea)','stroke-width':1.6}),sv('text',{class:'ref-tx',x:ax(x),y:by(0)+28,'text-anchor':'middle',text:'gradino '+String(x).replace('.',',')})); } });
      if(view==='side'){ gR.append(sv('path',{d:`M${ax(13)},${by(0.1)}v-0`,stroke:'none'})); }
    }
  }
  s.append(gR,gD);
  if(view==='front'||view==='rear'){ s.style.minWidth='0'; s.style.width='min(100%,640px)'; s.style.margin='0 auto'; }
  return s;
}

/* ---------- disposizione lungo la barca ---------- */
function layoutDiagram(el){
  const W=1100,H=300, L=50, sc=(W-2*L)/19, X=x=>L+x*sc;
  const s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Disposizione dei gruppi lungo i 19 metri della barca'});
  s.setAttribute('style','min-width:820px;width:100%;height:auto;display:block');
  for(let i=0;i<=19;i++){ s.append(sv('line',{class:'grid-line',x1:X(i),x2:X(i),y1:36,y2:H-30}),sv('text',{class:'grid-tx',x:X(i),y:26,'text-anchor':'middle',text:String(i)})); }
  s.append(sv('text',{class:'grid-tx',x:X(19)+8,y:26,text:'m',style:'font-size:12px'}));
  const lane=(y,x1,x2,txt,fill,stroke,tc)=>{ s.append(sv('rect',{x:X(x1),y,width:(x2-x1)*sc,height:30,rx:2,fill,stroke:stroke||fill,'stroke-width':1.2}),sv('text',{x:X(x1)+9,y:y+20,style:`font-size:13.5px;font-family:var(--f-body);font-weight:600;fill:${tc||'#fff'}`,text:txt})); };
  lane(46,0,19,'Scafi, doppio gradino a 5,3 e 10,2 m','rgba(150,190,205,.16)','rgba(150,190,205,.5)','var(--stage-ink)');
  lane(84,3,18,'Ponte-ala (circa 15 m, 55 m²)','rgba(229,173,108,.20)','rgba(229,173,108,.7)','var(--stage-ink)');
  lane(122,4.3,9.7,'Modulo abitativo','#2a8aa3','#58cbe2');
  lane(122,14,17.2,'Cockpit','#a8692a','#e5ad6c');
  lane(160,4,11,'Celle · idrogeno · batterie · acqua','rgba(88,203,226,.22)','rgba(88,203,226,.7)','var(--stage-ink)');
  lane(198,0,3,'Motori, eliche','rgba(255,255,255,.12)','rgba(255,255,255,.45)','var(--stage-ink)');
  const mk=(x,y,txt,anchor)=>{ s.append(sv('path',{d:`M${X(x)},${y}v14`,stroke:'var(--stage-bronze)','stroke-width':2}),sv('text',{x:X(x),y:y+30,'text-anchor':anchor||'middle',style:'font-size:12px;fill:var(--stage-bronze)',text:txt})); };
  mk(13,198,'pod di bassa velocità 13 m'); mk(5.6,198,'albero radar 5,6 m'); mk(17.4,198,'radar e LiDAR 17,4 m','middle');
  s.append(sv('line',{class:'ref-line',x1:X(7.78),x2:X(7.78),y1:36,y2:H-30}),sv('text',{class:'ref-tx',x:X(7.78)+6,y:H-14,text:'baricentro 7,78 m'}));
  el.replaceChildren(s);
}

/* ---------- schema dell'energia ---------- */
function flowDiagram(el){
  const s=sv('svg',{viewBox:'0 0 900 360',role:'img','aria-label':'Schema dei flussi di energia'});
  const N=(id,x,y,w,hh,t1,t2,modes)=>{
    const g=sv('g',{class:'node',id:'n-'+id,'data-modes':modes});
    g.append(sv('rect',{x,y,width:w,height:hh,rx:3}),sv('text',{x:x+12,y:y+hh/2-3,text:t1,style:'font-weight:650'}),sv('text',{class:'t2',x:x+12,y:y+hh/2+15,text:t2}));
    return g; };
  const E=(id,d,modes)=>sv('path',{class:'edge',id:'e-'+id,d,'data-modes':modes});
  const edges=[
    E('sun','M190,50 H530 V100','moor slow cruise'),
    E('h2','M190,150 H240','slow cruise sprint'),
    E('fc','M400,150 H470','slow cruise sprint'),
    E('bat','M400,250 H430 V190 H470','moor slow sprint'),
    E('mot','M590,150 H640','cruise sprint'),
    E('pod','M590,185 H615 V250 H640','slow'),
    E('hab','M590,115 H615 V50 H640','moor slow cruise'),
    E('prop','M790,150 H806','cruise sprint')
  ];
  s.append(...edges);
  s.append(
    N('sun',14,22,176,56,'Pannelli solari','circa 30 m² · 6,6 kWp','moor slow cruise'),
    N('h2',14,122,176,56,'Idrogeno','50 kg · 700 bar','slow cruise sprint'),
    N('fc',240,122,160,56,'Celle PEM','400 kW (385 netti)','slow cruise sprint'),
    N('bat',230,222,170,56,'Batterie','514 kWh · 2,8 C in sprint','moor slow sprint'),
    N('bus',470,100,120,130,'Bus','alta tensione','moor slow cruise sprint'),
    N('hab',640,22,150,56,'Alloggio e servizi','9,9 kWh al giorno','moor slow cruise'),
    N('mot',640,122,150,56,'Inverter e motori','2 × 1,1 MW','cruise sprint'),
    N('pod',640,222,150,56,'Pod','2 × 30 kW · 360°','slow'),
    N('prop',806,122,88,56,'Eliche','superficie','cruise sprint')
  );
  s.append(sv('text',{class:'t2',x:20,y:340,text:'Le linee in bronzo sono i percorsi attivi nell’andatura scelta.'}));
  el.replaceChildren(s);
  return mode=>{ $$('[data-modes]',s).forEach(n=>{ const on=n.dataset.modes.split(' ').includes(mode); n.classList.toggle('on',on); }); };
}

function h2Cycle(el){
  const s=sv('svg',{viewBox:'0 0 1000 270',role:'img','aria-label':'Ciclo dell’idrogeno verde'});
  const steps=[['Sole e vento','fonti rinnovabili'],['Elettrolisi','acqua → H₂ + O₂'],['Idrogeno verde','prodotto a terra'],['Serbatoi','700 bar a bordo'],['Celle PEM','produce elettricità'],['Acqua','unico scarico']];
  const w=156,gap=10,x0=7,y=56;
  steps.forEach((t,i)=>{ const x=x0+i*(w+gap);
    s.append(sv('g',{class:'node on'},sv('rect',{x,y,width:w,height:72,rx:3}),sv('text',{x:x+10,y:y+30,text:t[0],style:'font-weight:650;font-size:13px'}),sv('text',{class:'t2',x:x+10,y:y+50,text:t[1]})));
    if(i<steps.length-1) s.append(sv('path',{class:'edge on',d:`M${x+w},${y+36} H${x+w+gap}`}));
  });
  s.append(sv('path',{class:'edge',d:'M'+(x0+5*(w+gap)+w/2)+',128 V215 H'+(x0+1*(w+gap)+w/2)+' V128',style:'stroke-dasharray:6 6'}));
  s.append(sv('text',{class:'t2',x:500,y:240,'text-anchor':'middle',text:'L’acqua che esce dalle celle può tornare all’elettrolisi: il ciclo si chiude a terra.'}));
  s.append(sv('text',{class:'t2',x:x0,y:30,text:'A TERRA'}),sv('text',{class:'t2',x:x0+3*(w+gap),y:30,text:'A BORDO'}));
  el.replaceChildren(s);
}
