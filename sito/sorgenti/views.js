/* ---------- viste: ogni INIT parte alla prima apertura ---------- */
const INIT={}, SHOW={}, HIDE={};
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
let MODEL_QUEUE=[], MODEL_READY=false;

const PLAN_MODES=[[8,'Bassa velocità · 8 km/h'],[55,'Crociera veloce · 55 km/h'],[80,'Planata veloce · 80 km/h'],[205,'Sprint · 205 km/h']];
const GROUPS=[
  {k:'k1',n:'Struttura',layers:['scafi','ponte','guscio','solare']},
  {k:'k2',n:'Alloggio',layers:['cockpit','interni','acqua']},
  {k:'k3',n:'Propulsione',layers:['propulsione','pod']},
  {k:'k4',n:'Energia',layers:['celle','idrogeno','batterie']},
  {k:'k5',n:'Impianti e dotazioni',layers:['impianti','dotazioni']}
];
const PEOPLE={k:'k6',n:'Persone e bagaglio',mass:520};
const groupOf=layer=>GROUPS.find(g=>g.layers.includes(layer))||GROUPS[0];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

function modelCall(...args){
  const f=$('#emb-model iframe');
  if(MODEL_READY&&f&&f.contentWindow){ f.contentWindow.postMessage({albatrosCall:args},'*'); }
  else MODEL_QUEUE.push(args);
}
function flushModel(){
  const f=$('#emb-model iframe'); if(!f||!f.contentWindow)return;
  MODEL_QUEUE.splice(0).forEach(a=>f.contentWindow.postMessage({albatrosCall:a},'*'));
}
function openInModel(id){ MODEL_QUEUE=[['select',id]]; if(location.hash==='#modello'){ flushModel(); } else location.hash='#modello'; }

function hbars(el,rows,max,fmtv,cls){
  el.replaceChildren(...rows.map(r=>h('div',{class:'hbar'},
    h('span',{class:'nm',title:r[0]},r[0]),
    h('span',{class:'tr'},h('i',{class:cls||null,style:'width:'+(r[1]/max*100).toFixed(1)+'%'})),
    h('span',{class:'v'},fmtv(r[1])))));
}
function meter(lv){ return h('span',{class:'meter',role:'img','aria-label':'Impegno '+lv+' su 5'},[1,2,3,4,5].map(i=>h('i',{class:i<=lv?'on':null}))); }
function seaCard(link){
  return s=>h(link?'a':'div',{class:'seacard',href:link?'#gioco':null},
    h('img',{src:'img/'+s.img+'.jpg',width:1280,height:720,alt:'Il gioco Traversata in mare '+s.n.toLowerCase(),loading:'lazy'}),
    h('div',null,h('h3',null,s.n),h('small',null,s.s),h('p',null,s.d),meter(s.lv)));
}
function countTo(el,to){
  const from=+el.dataset.v||0; el.dataset.v=to; cancelAnimationFrame(el._raf);
  if(RM||from===to){ el.textContent=fmt(to); return; }
  const t0=performance.now(), d=650;
  const step=t=>{ const p=Math.min(1,(t-t0)/d), e=1-Math.pow(1-p,3); el.textContent=fmt(from+(to-from)*e); if(p<1)el._raf=requestAnimationFrame(step); };
  el._raf=requestAnimationFrame(step);
}

/* ---------- home ---------- */
INIT.home=()=>{
  $('#home-modes').replaceChildren(...MODES.map(m=>h('a',{class:'mcard',href:'#prestazioni'},
    h('b',{html:fmt(m.km)+'<small>km/h</small>'}),h('h3',{style:'font-size:1.02rem'},m.lab),h('span',null,m.src))));
  $('#home-seas').replaceChildren(...SEAS.map(seaCard(true)));
};

/* ---------- progetto ---------- */
function drawing(){
  const el=$('#drawing'); if(!MAN.side_moor){ el.textContent='Le tavole non sono disponibili: manca il file delle misure.'; return; }
  const st={view:'side',dims:true,refs:true,state:'moor'};
  const STATES=[['moor','Ormeggio'],['sprint','Sprint'],['xray','Radiografia']];
  const segV=h('div',{class:'seg',role:'group','aria-label':'Vista'},['side','top','front','rear'].map(v=>
    h('button',{type:'button','data-v':v,'aria-pressed':String(v===st.view),onclick:()=>{ st.view=v; draw(); }},DRW[v].name)));
  const segS=h('div',{class:'seg',role:'group','aria-label':'Stato della barca'},STATES.map(([k,l])=>
    h('button',{type:'button','data-s':k,'aria-pressed':String(k===st.state),onclick:()=>{ st.state=k; draw(); }},l)));
  const chD=h('input',{type:'checkbox',id:'dr-dims',checked:true,onchange:e=>{ st.dims=e.target.checked; draw(); }});
  const chR=h('input',{type:'checkbox',id:'dr-refs',checked:true,onchange:e=>{ st.refs=e.target.checked; draw(); }});
  const box=h('div',{class:'drawing-scroll',id:'dr-box'});
  const tb=h('div',{class:'titleblock'},
    h('div',null,h('b',null,'Tavola'),h('span',{id:'tb-tav'})),h('div',null,h('b',null,'Vista'),h('span',{id:'tb-view'})),
    h('div',null,h('b',null,'Stato'),h('span',{id:'tb-state'})),h('div',null,h('b',null,'Unità'),h('span',null,'m')));
  el.replaceChildren(h('div',{class:'sheet'},
    h('div',{class:'sheet-bar'},h('div',{class:'tg'},segV,segS),h('div',{class:'tg'},
      h('label',{class:'chk',for:'dr-dims'},chD,'Quote'),h('label',{class:'chk',for:'dr-refs'},chR,'Riferimenti'))),
    box,tb),h('p',{class:'note',id:'dr-note',style:'margin:10px 0 0;max-width:80ch'}));
  const NOTES={side:'Linea azzurra tratteggiata: galleggiamento, a +0,57 m dalla chiglia. Il mirino è il baricentro, a 7,78 m da poppa.',
    sprint:'In sprint lo scafo si solleva di 0,45 m e si inclina di 2,4°: restano solo le quote lungo la barca, perché quelle verticali valgono a riposo.',
    top:'Il mirino è il baricentro, a 7,78 m da poppa. In pianta la dritta è in basso e la sinistra in alto.',
    fr:'Le misure partono dall’asse della barca. Linea azzurra tratteggiata: galleggiamento, a +0,57 m dalla chiglia.'};
  function draw(){
    const side=st.view==='side';
    box.replaceChildren(drawingSVG(st.view,{dims:st.dims,refs:st.refs,sprint:side&&st.state==='sprint',xray:side&&st.state==='xray'}));
    $$('button',segV).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===st.view)));
    $$('button',segS).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===st.state)));
    segS.hidden=!side;
    $('#dr-note').textContent=side?(st.state==='sprint'?NOTES.sprint:NOTES.side):(st.view==='top'?NOTES.top:NOTES.fr);
    $('#tb-tav').textContent=DRW[st.view].tav; $('#tb-view').textContent=DRW[st.view].view;
    $('#tb-state').textContent=side?STATES.find(s=>s[0]===st.state)[1]:'Ormeggio';
  }
  draw();
}

function buildToc(){
  const toc=$('#toc'), secs=$$('.doc-sec[data-toc]'); if(!toc||!secs.length)return;
  secs.forEach((s,i)=>toc.append(h('button',{type:'button','data-t':s.id,'aria-current':String(i===0),
    onclick:()=>s.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})},(i+1)+'. '+s.dataset.toc)));
  let tick=false, cur=null;
  const upd=()=>{
    tick=false; if(!toc.getClientRects().length)return;
    let on=secs[0]; for(const s of secs){ if(s.getBoundingClientRect().top<=130)on=s; else break; }
    if(on===cur)return; cur=on;
    $$('button',toc).forEach(b=>{ const a=b.dataset.t===on.id; b.setAttribute('aria-current',String(a)); if(a&&toc.scrollWidth>toc.clientWidth)toc.scrollLeft=b.offsetLeft-toc.clientWidth/2+b.clientWidth/2; });
  };
  addEventListener('scroll',()=>{ if(!tick){ tick=true; requestAnimationFrame(upd); } },{passive:true});
  addEventListener('hashchange',()=>setTimeout(upd,60));
  upd();
}

INIT.progetto=()=>{
  tbl($('#t-req'),['Requisito','Come è soddisfatto','Esito'],REQ.map(r=>[r[0],r[1],'<span class="pill '+r[2]+'">'+(r[2]==='ok'?'Soddisfatto':'Con limite')+'</span>']),{stack:true});
  $('#kv-dati').replaceChildren(...DATI.flatMap(r=>[h('dt',null,r[0]),h('dd',null,r[1])]));
  drawing();
  layoutDiagram($('#layout-diagram'));
  const upd=flowDiagram($('#flow')), fm=$('#flow-modes');
  fm.replaceChildren(...MODES.map(m=>h('button',{type:'button','data-k':m.k,'aria-pressed':String(m.k==='cruise'),onclick:()=>{
    $$('button',fm).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===m.k))); upd(m.k); }},m.lab)));
  upd('cruise');
  tbl($('#t-prop'),['Componente','Dati','Massa'],PROP,{right:[2],nw:[2]});
  tbl($('#t-modes'),['Modalità','Velocità','Sorgente','Potenza','Autonomia','Con riserva 20%'],MODES_T,{nw:[0,1,3,5],stack:true});
  tbl($('#t-hab'),['Funzione','Dotazione'],HAB);
  hbars($('#load-bars'),LOAD,3.5,v=>fmt(v,1)+' kWh');
  tbl($('#t-mat'),['Parte','Materiale','Perché'],MAT,{stack:true});
  hbars($('#mass-bars'),MASS.map(r=>[r[0],r[1]]),3430,v=>fmt(v)+' kg');
  // sensibilità
  const ts=$('#t-sens');
  tbl(ts,['L/D','Elica 0,60','Elica 0,65','Elica 0,70'],SENS.map(r=>[fmt(r[0],1),...r.slice(1).map(v=>String(v))]));
  $$('tbody tr',ts).forEach((tr,ri)=>$$('td',tr).forEach((td,ci)=>{
    if(ci===0){ td.style.fontWeight='650'; return; }
    td.className=SENS[ri][ci]>=205?'good':'bad'; if(SENS[ri][0]===6&&ci===3)td.classList.add('base');
  }));
  $('#next-steps').replaceChildren(...NEXT.map((n,i)=>h('li',null,h('span',{class:'lab'},'Passo '+(i+1)),h('b',null,n[0]),h('span',null,n[1]))));
  $('#sources').replaceChildren(...SOURCES.map(s=>h('li',null,h('a',{href:s[2],target:'_blank',rel:'noopener noreferrer',style:'color:var(--sea)'},s[0]),' · '+s[1])));
  // raggio di virata
  const tIn=$('#tr-in');
  const tr=()=>{ const v=+tIn.value, ms=v/3.6, r=ms*ms/(0.3*9.81), t=Math.PI/2*r/ms;
    $('#tr-v').textContent=v; $('#tr-r').innerHTML=fmt(r)+'<small>m</small>'; $('#tr-d').innerHTML=fmt(2*r)+'<small>m</small>';
    $('#tr-l').innerHTML=fmt(r/K.L,1)+'<small>×</small>'; $('#tr-t').innerHTML=fmt(t)+'<small>s</small>'; };
  tIn.addEventListener('input',tr); tr();
  buildToc();
};

/* ---------- componenti ---------- */
INIT.componenti=async()=>{
  const list=$('#p-list'), box=$('#p-detail'), home=box.parentNode;
  let D;
  try{ D=await (await fetch('data/parts.json')).json(); }
  catch(e){ list.textContent='Il catalogo non si carica: riprova tra poco.'; return; }
  const parts=D.parts, mq=matchMedia('(max-width:980px)');
  const st={q:'',g:'all',s:'x',sel:mq.matches?null:(parts.find(p=>p.id==='fc')||parts[0]).id};
  const tot=K.WEIGHT_KG;
  // barra dei gruppi
  const gm=GROUPS.map(g=>({...g,kg:parts.filter(p=>g.layers.includes(p.layer)).reduce((a,p)=>a+p.mass,0)})).concat([{...PEOPLE,kg:PEOPLE.mass}]);
  $('#group-bar').replaceChildren(...gm.map(g=>h('div',{class:g.k,style:'width:'+(g.kg/tot*100).toFixed(2)+'%',title:g.n+': '+fmt(g.kg)+' kg'},g.kg/tot<0.07?'':g.n)));
  $('#group-legend').replaceChildren(...gm.map(g=>h('span',null,h('i',{style:'background:var(--'+g.k+')'}),g.n+' · '+fmt(g.kg)+' kg · '+fmt(g.kg/tot*100)+'%')));
  // filtri
  const chips=$('#p-chips');
  const chipDefs=[['all','Tutti ('+parts.length+')'],...GROUPS.map(g=>[g.n,g.n+' ('+parts.filter(p=>g.layers.includes(p.layer)).length+')'])];
  chips.replaceChildren(...chipDefs.map(([k,l])=>h('button',{type:'button',class:'chip','data-g':k,'aria-pressed':String(k===st.g),onclick:()=>{ st.g=k; render(); }},l)));
  $('#p-q').addEventListener('input',e=>{ st.q=e.target.value; render(); });
  $$('#p-sort button').forEach(b=>b.addEventListener('click',()=>{ st.s=b.dataset.s; render(); }));
  const stem=w=>w.length>4?w.replace(/[aeio]$/,''):w;
  function match(p){
    if(st.g!=='all'&&groupOf(p.layer).n!==st.g)return false;
    const words=st.q.toLowerCase().split(/\s+/).filter(Boolean); if(!words.length)return true;
    const hay=(p.name+' '+p.ln+' '+p.desc+' '+p.id+' '+p.specs.map(s=>s[0]+' '+s[1]).join(' ')).toLowerCase();
    return words.every(w=>hay.includes(stem(w)));
  }
  function render(){
    const L=parts.filter(match);
    if(st.s==='x')L.sort((a,b)=>a.x-b.x||b.mass-a.mass); else if(st.s==='m')L.sort((a,b)=>b.mass-a.mass||a.x-b.x); else L.sort((a,b)=>a.name.localeCompare(b.name,'it'));
    $$('button',chips).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g===st.g)));
    $$('#p-sort button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===st.s)));
    $('#p-count').textContent=L.length+' di '+parts.length+' componenti · '+fmt(L.reduce((a,p)=>a+p.mass,0))+' kg';
    home.append(box);
    if(mq.matches&&!L.some(p=>p.id===st.sel))st.sel=null;
    if(!L.length){ list.replaceChildren(h('p',{class:'note',style:'padding:18px 4px'},'Nessun componente corrisponde. Prova con un’altra parola o con “Tutti”.')); }
    else list.replaceChildren(...L.map(p=>h('button',{type:'button',class:'prow','aria-pressed':String(p.id===st.sel),'data-id':p.id,onclick:()=>choose(p.id)},
      h('span',{class:'nm'},p.name),h('span',{class:'ms'},fmt(p.mass)+' kg'),
      h('span',{class:'ly'},p.ln+' · '+fmt(p.x,1)+' m da poppa'),
      h('span',{class:'mini'},h('i',{style:'left:'+(p.x/K.L*100).toFixed(1)+'%'})))));
    detail();
  }
  function detail(){
    const p=parts.find(x=>x.id===st.sel);
    if(!p){ box.hidden=mq.matches; box.replaceChildren(h('div',{class:'ph'},'Scegli un componente dalla lista per vedere la scheda.')); return; }
    box.hidden=false;
    box.replaceChildren(
      h('div',{class:'hd'},h('span',{class:'lab',style:'color:var(--bronze)'},p.ln),h('h3',null,p.name),
        h('span',{class:'note'},fmt(p.mass)+' kg · '+fmt(p.x,1)+' m da poppa · '+fmt(p.mass/tot*100,1)+'% della massa totale')),
      h('div',{class:'bd'},h('p',{style:'margin:0;color:var(--ink2)'},p.desc),
        h('dl',{class:'kv'},p.specs.flatMap(s=>[h('dt',null,s[0]),h('dd',null,s[1])])),
        h('div',null,h('button',{type:'button',class:'btn sm',onclick:()=>openInModel(p.id)},'Vedi nel modello 3D'))));
    const row=$('.prow[data-id="'+p.id+'"]',list);
    if(mq.matches&&row)row.after(box); else home.append(box);
  }
  function choose(id){
    st.sel=st.sel===id&&mq.matches?null:id; $$('.prow',list).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===st.sel))); detail();
    if(mq.matches&&st.sel)box.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});
  }
  mq.addEventListener('change',render);
  render();
};

/* ---------- prestazioni ---------- */
INIT.prestazioni=()=>{
  MODES.forEach(m=>{ const i=new Image(); i.src='img/'+m.img+'.webp'; });
  const seg=$('#m-seg'), img=$('#m-img');
  function modeOuts(m){
    if(m.k==='moor')return [{l:'Potenza di propulsione',v:'0',u:'kW'},{l:'Alloggio sulle sole batterie',v:'43',u:'giorni',hl:true},
      {l:'Ricarica solare, da dicembre a luglio',v:fmt(solarDay(11),1)+'–'+fmt(solarDay(6),1),u:'kWh/giorno'},{l:'Pod',v:'giù'}];
    const num=s=>s.replace(/ (km)$/,'<small>$1</small>');
    return [{l:'Potenza',v:fmt(m.kw),u:'kW'},{l:'Autonomia con tutta l’energia',v:num(m.rng),hl:true},{l:'Con riserva del 20%',v:num(m.res)},{l:'Tenuta',v:m.dur}];
  }
  function setMode(k){
    const m=MODES.find(x=>x.k===k);
    $$('button',seg).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)));
    countTo($('#m-km'),m.km);
    $('#m-src').textContent=m.src; $('#m-note').textContent=m.note;
    setOuts($('#m-outs'),modeOuts(m));
    const apply=()=>{ img.src='img/'+m.img+'.webp'; img.width=m.w; img.height=m.h; img.alt=m.alt; img.onload=()=>{ img.style.opacity=1; }; setTimeout(()=>{ img.style.opacity=1; },700); };
    if(RM||!img.getAttribute('src')||img.getAttribute('src')==='img/'+m.img+'.webp'){ apply(); } else { img.style.opacity=0; setTimeout(apply,180); }
  }
  seg.replaceChildren(...MODES.map(m=>h('button',{type:'button','data-k':m.k,'aria-pressed':'false',onclick:()=>setMode(m.k)},m.lab)));
  $('#m-km').dataset.v='0'; setMode('cruise');

  // calcolatore velocità
  const sIn=$('#s-in'), sRes=$('#s-res');
  const pts=[]; for(let v=0;v<=205;v+=5)pts.push([v,Pkw(v)]);
  const cPow=chartXY($('#ch-power'),{x0:0,x1:205,y0:0,y1:2000,xt:[0,50,100,150,200],yt:[0,500,1000,1500,2000],xl:'Velocità (km/h)',label:'Potenza richiesta in funzione della velocità',
    pts,f:Pkw,marks:[[8,10.5,'8 km/h',6,'start'],[55,382,'55'],[205,1853,'205',-8,'end']],hline:[K.FC,'celle a combustibile 385 kW']});
  const rp=[]; for(let v=8;v<=205;v+=3)rp.push([v,perf(v).km]); rp.push([205,perf(205).km]);
  const cRng=chartXY($('#ch-range'),{x0:8,x1:205,y0:0,y1:1000,xt:[50,100,150,200],yt:[0,250,500,750,1000],xl:'Velocità (km/h)',label:'Autonomia in funzione della velocità',
    pts:rp,f:v=>perf(v).km,marks:[[8,perf(8).km,fmt(perf(8).km),8,'start'],[55,perf(55).km,fmt(perf(55).km)],[205,perf(205).km,fmt(perf(205).km),-8,'end']]});
  function sUpd(){
    const v=+sIn.value, r=perf(v), f=sRes.checked?0.8:1;
    $('#s-v').textContent=v; $('#s-kn').textContent=fmt(v/1.852);
    setOuts($('#s-outs'),[{l:'Potenza richiesta',v:fmt(r.P),u:'kW'},{l:'Autonomia'+(sRes.checked?' con riserva':''),v:fmt(r.km*f),u:'km',hl:true},
      {l:'Tempo di navigazione',v:hmH(r.t*f)},{l:'Consumo',v:fmt(r.kwhkm,1),u:'kWh/km'},{l:'Dalle celle',v:fmt(r.fc),u:'kW'},{l:'Dalla batteria',v:fmt(r.bat),u:'kW'}]);
    let msg=r.src+'. ';
    if(r.bat>0&&K.EBAT/r.bat<K.ETOT/r.P) msg+='La batteria copre '+fmt(r.bat)+' kW oltre i '+fmt(K.FC)+' kW delle celle e si svuota in '+hm(K.EBAT/r.bat)+': è il limite dell’autonomia.';
    else msg+='Il limite è l’energia totale a bordo, '+fmt(K.ETOT)+' kWh.';
    $('#s-src').textContent=msg; cPow(v); cRng(v);
  }
  sIn.addEventListener('input',sUpd); sRes.addEventListener('change',sUpd); sUpd();

  // pianificatore
  const tMode=$('#t-mode'); tMode.replaceChildren(...PLAN_MODES.map(([v,l])=>h('option',{value:v,selected:v===55},l)));
  function tUpd(){
    const D=+$('#t-din').value, v=+tMode.value, r=perf(v), use=r.km*0.8, legs=Math.max(1,Math.ceil(D/use)), stops=legs-1;
    const time=D/v, E=r.P*time, h2=E*(r.fc/r.P)/K.H2KWH;
    $('#t-d').textContent=fmt(D);
    setOuts($('#t-outs'),[{l:'Tempo di navigazione',v:hmH(time)},{l:'Soste di rifornimento',v:String(stops),hl:true},{l:'Energia consumata',v:fmt(E),u:'kWh'},
      {l:'Idrogeno consumato',v:fmt(h2),u:'kg'},{l:'Un pieno dura, con riserva',v:fmt(use),u:'km'}]);
    $('#t-msg').textContent=stops===0?'La tratta sta in un solo pieno, con la riserva del 20% intatta.'
      :'Servono '+stops+(stops===1?' sosta':' soste')+' di rifornimento. L’idrogeno a 700 bar si trova solo in porti attrezzati: controlla la rotta prima di partire.'
        +(v>=150?' In sprint un pieno dura meno di 20 minuti: questa andatura è pensata per tratti brevi.':'');
  }
  $('#t-din').addEventListener('input',tUpd); tMode.addEventListener('change',tUpd); tUpd();
  tbl($('#t-cmp'),['Imbarcazione','Velocità','Propulsione','Nota'],CMP,{stack:true});
};

/* ---------- modello ---------- */
INIT.modello=()=>{
  const box=$('#model-quick');
  const VIEW=[['persp','Prospettiva'],['side','Fianco'],['top','Pianta'],['front','Prua'],['rear','Poppa']];
  const grp=(label,kids)=>h('div',{class:'seg',role:'group','aria-label':label},kids);
  const vb=VIEW.map(([k,l])=>h('button',{type:'button','data-k':k,'aria-pressed':String(k==='persp'),onclick:()=>{ vb.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k))); modelCall('setView',k); }},l));
  const mb=MODES.map(m=>h('button',{type:'button','data-k':m.k,'aria-pressed':String(m.k==='moor'),onclick:()=>{
    mb.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===m.k))); modelCall('setMode',m.k); tg.canopy.state(m.k==='moor'); }},m.lab));
  const tg={};
  const toggle=(id,label,on,off)=>{ const b=h('button',{type:'button',class:'chip','aria-pressed':'false',onclick:()=>{ const v=b.getAttribute('aria-pressed')!=='true'; b.setAttribute('aria-pressed',String(v)); modelCall(...(v?on:off)); }},label);
    tg[id]=b; b.state=v=>b.setAttribute('aria-pressed',String(v)); return b; };
  box.replaceChildren(grp('Vista',vb),grp('Andatura',mb),toggle('xray','Spaccato',['setXray',true],['setXray',false]),toggle('exp','Esploso',['setExplode',1],['setExplode',0]),toggle('canopy','Vetro aperto',['setCanopy',true],['setCanopy',false]));
  box.style.alignItems='center';
  box.dataset.ready='1';
  SHOW.modello=()=>{ vb.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k==='persp'))); mb.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k==='moor')));
    tg.xray.state(false); tg.exp.state(false); tg.canopy.state(true); };
};

/* ---------- gioco ---------- */
INIT.gioco=()=>{ $('#game-seas').replaceChildren(...SEAS.map(seaCard(false))); };

/* ---------- video ---------- */
INIT.video=()=>{
  const vid=$('#vid'), box=$('#chapters');
  box.replaceChildren(...CHAPS.map((c,i)=>h('button',{type:'button',class:'chap','data-i':i,'aria-current':String(i===0),onclick:()=>{
      vid.currentTime=c[0]+0.05; const p=vid.play(); if(p&&p.catch)p.catch(()=>{}); }},
    h('img',{src:'img/'+c[3]+'.jpg',width:640,height:360,alt:'',loading:'lazy'}),
    h('div',null,h('b',null,c[1]),h('span',null,c[2])),h('time',null,mmss(c[0])))));
  vid.addEventListener('timeupdate',()=>{
    const t=vid.currentTime; let k=0; CHAPS.forEach((c,i)=>{ if(t>=c[0]-0.01)k=i; });
    $$('.chap',box).forEach((b,i)=>b.setAttribute('aria-current',String(i===k)));
  });
  HIDE.video=()=>{ try{ vid.pause(); }catch(_){} };
};

/* ---------- sostenibilità ---------- */
function solarChart(el){
  const W=620,H=300,L=40,R=14,T=18,B=34, iw=W-L-R, ih=H-T-B, ymax=35, Y=y=>T+ih-y/ymax*ih, bw=iw/12;
  const s=sv('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Produzione solare media di ogni mese in kWh al giorno, confrontata con il carico abitativo di 9,9 kWh'});
  [0,10,20,30].forEach(t=>s.append(sv('line',{class:t?'gl':'ax',x1:L,x2:W-R,y1:Y(t),y2:Y(t)}),sv('text',{x:L-8,y:Y(t)+4,'text-anchor':'end',text:String(t)})));
  for(let m=0;m<12;m++){
    const v=solarDay(m), x=L+m*bw+bw*.15;
    s.append(sv('rect',{class:'sb'+(v<K.LOAD?' lo':''),x,y:Y(v),width:bw*.7,height:Y(0)-Y(v)}),
      sv('text',{x:x+bw*.35,y:(K.LOAD-v>0&&K.LOAD-v<2.4)?Y(v)+13:Y(v)-5,'text-anchor':'middle',style:'font-size:10px',text:fmt(v,1)}),
      sv('text',{x:x+bw*.35,y:H-14,'text-anchor':'middle',text:MON3[m]}));
  }
  s.append(sv('line',{class:'ln2',x1:L,x2:W-R,y1:Y(K.LOAD),y2:Y(K.LOAD)}));
  el.replaceChildren(s);
}
INIT.sostenibilita=()=>{
  h2Cycle($('#h2cycle'));
  // CO2
  const cm=$('#c-mode'); cm.replaceChildren(...PLAN_MODES.map(([v,l])=>h('option',{value:v,selected:v===55},l)));
  function cUpd(){
    const D=+$('#c-din').value, v=+cm.value, eta=+$('#c-ein').value/100, r=perf(v);
    const E=r.P*D/v, litres=E*K.ETA_EL/eta/9.95, co2=litres*2.68, h2=E*(r.fc/r.P)/K.H2KWH;
    $('#c-d').textContent=fmt(D); $('#c-e').textContent=fmt(eta*100);
    setOuts($('#c-outs'),[{l:'Gasolio di una barca equivalente',v:fmt(litres),u:'L'},{l:'CO₂ evitata allo scarico',v:fmt(co2),u:'kg',hl:true},
      {l:'CO₂ di Albatros 19 allo scarico',v:'0',u:'kg'},{l:'Energia usata da Albatros 19',v:fmt(E),u:'kWh'},{l:'Idrogeno consumato',v:fmt(h2),u:'kg'}]);
    $('#c-msg').textContent='Per '+fmt(D)+' km una barca a gasolio con motore al '+fmt(eta*100)+'% brucerebbe circa '+fmt(litres)+' L ed emetterebbe circa '+fmt(co2)+' kg di CO₂. Albatros 19 non emette CO₂ allo scarico, a patto che l’idrogeno sia verde.';
  }
  $('#c-din').addEventListener('input',cUpd); $('#c-ein').addEventListener('input',cUpd); cm.addEventListener('change',cUpd); cUpd();
  // sole
  solarChart($('#ch-solar'));
  const ok=MONTHS.map((_,m)=>solarDay(m)>=K.LOAD), n=ok.filter(Boolean).length, first=ok.indexOf(true), last=ok.lastIndexOf(true);
  const worst=SOLAR_H.indexOf(Math.min(...SOLAR_H));
  $('#solar-msg').textContent='Il tetto copre il carico di '+fmt(K.LOAD,1)+' kWh al giorno in '+n+' mesi su 12 ('+MONTHS[first]+'–'+MONTHS[last]+'). In '+MONTHS[worst]+' ne produce '+fmt(solarDay(worst),1)+', il '+fmt(solarDay(worst)/K.LOAD*100)+'% del necessario. I dati mensili sono un’ipotesi per il Mediterraneo.';
  // ormeggio
  const wm=$('#w-m'); wm.replaceChildren(h('option',{value:-1,selected:true},'Nessuno (notte o cielo coperto)'),...MONTHS.map((m,i)=>h('option',{value:i},cap(m)+' · '+fmt(solarDay(i),1)+' kWh al giorno')));
  function wUpd(){
    const p=+$('#w-pin').value, c=+$('#w-cin').value/100, m=+wm.value, load=6.1+1.267*p, sol=m<0?0:solarDay(m), net=load-sol, E=K.EBAT*c;
    $('#w-p').textContent=p; $('#w-c').textContent=fmt(c*100);
    setOuts($('#w-outs'),[{l:'Carico abitativo',v:fmt(load,1),u:'kWh/giorno'},{l:'Produzione solare',v:fmt(sol,1),u:'kWh/giorno'},
      net>0?{l:'Autonomia in ormeggio',v:fmt(E/net),u:'giorni',hl:true}:{l:'Autonomia in ormeggio (il tetto copre il carico)',v:'Senza limite',hl:true},
      {l:'Dissalatore acceso',v:hmH(p*40/60),u:'al giorno'},{l:'Il serbatoio da 300 L basta per',v:fmt(300/(40*p),1),u:'giorni'}]);
  }
  ['#w-pin','#w-cin'].forEach(s=>$(s).addEventListener('input',wUpd)); wm.addEventListener('change',wUpd); wUpd();
  tbl($('#t-mat2'),['Parte','Materiale','Perché'],MAT,{stack:true});
};

/* ---------- info ---------- */
INIT.info=()=>{
  $('#faq').replaceChildren(...FAQ.map((f,i)=>h('details',{class:'faq',open:i===0},h('summary',null,f[0]),h('div',{class:'ans'},h('p',{style:'margin:0'},f[1])))));
  $('#status-steps').replaceChildren(...STATUS.map(s=>h('li',{class:s[3]?'done':null},h('span',{class:'lab'},s[0]),h('b',null,s[1]),h('span',null,s[2]))));
  $('#gloss').replaceChildren(...GLOSS.map(g=>h('div',null,h('dt',null,g[0]),h('dd',null,g[1]))));
  tbl($('#t-log'),['Revisione','Contenuto'],LOG);
};
