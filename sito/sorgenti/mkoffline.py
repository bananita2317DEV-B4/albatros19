import os,re,base64,mimetypes,json
SP=os.path.dirname(os.path.abspath(__file__)); S=os.path.join(SP,'site')
rd=lambda p:open(os.path.join(S,p),encoding='utf-8').read()
three=open(os.path.join(SP,'vendor/node_modules/three/build/three.min.js'),encoding='utf-8').read()
assert '</script' not in three

# --- sotto-pagine autonome ---
model=rd('model.html'); game=rd('game.html')
tag='<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
assert model.count(tag)==1 and game.count(tag)==1
inl='<script>'+three+'</script>'
model=model.replace(tag,inl)
alb=rd('albatros.json')
old="await fetch('albatros.json').then(r=>r.json())"
assert game.count(old)==1
game=game.replace(old,"JSON.parse(document.getElementById('albatros-data').textContent)")
assert '</script' not in alb
game=game.replace(tag,inl+'\n<script type="application/json" id="albatros-data">'+alb+'</script>')
assert 'albatros-data' in game and 'cdnjs' not in game and 'cdnjs' not in model

# --- pagina principale ---
html=rd('index.html')
def sub(old,new,n=1):
    global html
    assert html.count(old)==n,(old,html.count(old))
    html=html.replace(old,new)
sub("href:'img/'+imgName+'.webp'","href:asset('img/'+imgName+'.webp')")
sub("src:'img/'+s.img+'.jpg'","src:asset('img/'+s.img+'.jpg')")
sub("i.src='img/'+m.img+'.webp'","i.src=asset('img/'+m.img+'.webp')")
sub("img.src='img/'+m.img+'.webp'","img.src=asset('img/'+m.img+'.webp')")
sub("img.getAttribute('src')==='img/'+m.img+'.webp'","img.getAttribute('src')===asset('img/'+m.img+'.webp')")
sub("src:'img/'+c[3]+'.jpg'","src:asset('img/'+c[3]+'.jpg')")
sub("f.src=f.dataset.src;","f.srcdoc=assetText(f.dataset.src);")
sub("f.src='about:blank';","f.srcdoc='';")
# immagini statiche e video
html,nimg=re.subn(r'\bsrc="(img/[^"]+)"',r'data-vfs="\1"',html); print('img statiche',nimg)
sub('poster="img/poster.jpg"','data-vfs-poster="img/poster.jpg"')
sub('<source src="video.mp4" type="video/mp4">','')

# --- magazzino dei file ---
assets={}
def add(p,data,mime): assets[p]=(base64.b64encode(data).decode(),mime)
for root,_,fs in os.walk(os.path.join(S,'img')):
    for f in fs:
        p='img/'+f; m=mimetypes.guess_type(f)[0] or 'application/octet-stream'
        add(p,open(os.path.join(root,f),'rb').read(),m)
for f in ('parts.json','img_manifest.json'):
    add('data/'+f,open(os.path.join(S,'data',f),'rb').read(),'application/json')
add('model.html',model.encode('utf-8'),'text/html')
add('game.html',game.encode('utf-8'),'text/html')
add('video.mp4',open(os.path.join(S,'video.mp4'),'rb').read(),'video/mp4')
used=sorted(set(re.findall(r'img/[A-Za-z0-9_]+\.(?:webp|jpg)',html)))
store=''.join('<script type="text/plain" class="vfs" data-p="%s" data-m="%s">%s</script>\n'%(p,m,b) for p,(b,m) in sorted(assets.items()))

prelude='''<script>
/* File autonomo: tutti i file del sito sono incorporati qui sotto e si aprono anche con doppio clic, senza internet. */
(function(){
  const V=new Map(); document.querySelectorAll('script.vfs').forEach(s=>V.set(s.dataset.p,s));
  const cache=new Map();
  window.asset=function(p){
    const s=V.get(p); if(!s)return p;
    if(!cache.has(p))cache.set(p,'data:'+s.dataset.m+';base64,'+s.textContent);
    return cache.get(p);
  };
  window.assetText=function(p){
    const s=V.get(p); if(!s)return '';
    const bin=atob(s.textContent), u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(u8);
  };
  const vb=new Map();
  window.assetBlobUrl=function(p){
    if(vb.has(p))return vb.get(p);
    const s=V.get(p), bin=atob(s.textContent), u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
    const u=URL.createObjectURL(new Blob([u8],{type:s.dataset.m})); vb.set(p,u); return u;
  };
  const f0=window.fetch;
  window.fetch=function(u){ const p=String(u); if(p.indexOf('data/')===0&&V.has(p))return Promise.resolve(new Response(window.assetText(p),{status:200,headers:{'Content-Type':'application/json'}})); return f0.apply(this,arguments); };
  document.querySelectorAll('img[data-vfs]').forEach(i=>{ i.src=window.asset(i.dataset.vfs); });
  const v=document.getElementById('vid');
  if(v){
    v.poster=window.asset(v.dataset.vfsPoster);
    const go=()=>{ if(location.hash==='#video'&&!v.dataset.ok){ v.dataset.ok='1'; v.src=window.assetBlobUrl('video.mp4'); } };
    addEventListener('hashchange',go); go();
  }
})();
</script>
'''
head=('<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
 '<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style>\n')
# lo script principale parte dopo il magazzino e la parte iniziale
idx=html.rindex('<script>\n')
out=head+html[:idx]+store+prelude+html[idx:]+'</body></html>'
op=os.path.join(SP,'Albatros19-sito.html')
open(op,'w',encoding='utf-8').write(out)
print('size MB',round(os.path.getsize(op)/1048576,2),'| immagini referenziate:',len(used))
missing=[u for u in used if u not in assets]; print('mancanti',missing)
