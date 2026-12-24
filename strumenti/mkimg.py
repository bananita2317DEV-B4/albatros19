from PIL import Image
import json, os
R='rend/'; O='site/img/'
os.makedirs(O,exist_ok=True)
spec={ # name:(maxw, quality)
 'hero':(2000,84),'hero_moor':(1500,84),'side_moor':(2000,86),'side_sprint':(2000,86),'side_xray':(2000,86),'top':(2000,86),
 'front':(1000,86),'rear':(1000,86),'cockpit':(1500,84),'interior':(1600,84),'xray':(1700,84),'exploded':(1100,84),'powertrain':(1500,84),
 'mode_moor':(1300,84),'mode_slow':(1300,84),'mode_cruise':(1300,84),'mode_sprint':(1300,84)}
man={}
for n,(mw,q) in spec.items():
    im=Image.open(R+n+'.png').convert('RGBA')
    bb=im.split()[3].point(lambda v:255 if v>8 else 0).getbbox()
    pad=6
    bb=(max(0,bb[0]-pad),max(0,bb[1]-pad),min(im.width,bb[2]+pad),min(im.height,bb[3]+pad))
    c=im.crop(bb)
    ow=c.width
    if c.width>mw:
        c=c.resize((mw,round(c.height*mw/c.width)),Image.LANCZOS)
    c.save(O+n+'.webp','WEBP',quality=q,method=6)
    man[n]={'cx':bb[0],'cy':bb[1],'w':c.width,'h':c.height,'ow':ow,'oh':bb[3]-bb[1],'kb':round(os.path.getsize(O+n+'.webp')/1024)}
    print(n,man[n])
json.dump(man,open('site/data/img_manifest.json','w'),indent=1)
