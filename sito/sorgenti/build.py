import os,sys
SP=os.path.dirname(os.path.abspath(__file__))
S=os.path.join(SP,'src'); O=os.path.join(SP,'site')
r=lambda n:open(os.path.join(S,n),encoding='utf-8').read()
views=''.join(r(n) for n in ['v_home.html','v_progetto.html','v_altre.html'])
script='\n'.join(r(n) for n in ['data.js','lib.js','views.js','app.js'])
body=r('shell_top.html')+views+r('shell_bot.html')+'<script>\n'+script+'\n</script>\n'
main=r('head.html')+'<style>\n'+r('style.css')+'\n</style>\n'+body
open(os.path.join(O,'index.html'),'w',encoding='utf-8').write(main)
# copia di prova con lo scheletro che l'Artifact aggiunge
test=('<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
 '<style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style>\n'
 +main+'</body></html>')
open(os.path.join(O,'test.html'),'w',encoding='utf-8').write(test)
print('index.html',len(main),'bytes')
