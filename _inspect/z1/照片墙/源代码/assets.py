import json,base64,io,sys
from PIL import Image
C='/home/claude/mac/cuts/'
pick={'pol0':('photo-00',420),'pol1':('photo-01',420),'pol2':('photo-02',420),'pol3':('photo-03',420),
'tkP':('photo-04',360),'tkB':('photo-05',360),'tkC':('photo-06',360),'tkR':('photo-07',360),
'pressed':('photo-08',360),'postcard':('photo-09',440),'grid':('photo-10',300),'gingham':('photo-11',300),
'sepia':('keep-00',360),'heart':('keep-01',220),'stars':('keep-02',220),'ticketW':('keep-03',300),'starB':('keep-04',220),
'key':('keep-05',260),'forget':('keep-06',240),'lace':('keep-07',300),'washi':('keep-08',300),'daisy':('keep-09',240),
'locket':('keep-10',240),'butterfly':('keep-11',280),'bowL':('keep-12',260),
'st0':('stamp-00',260),'st1':('stamp-01',260),'st2':('stamp-02',260),'st3':('stamp-03',260),'st4':('stamp-04',260),'st5':('stamp-05',260),'st6':('stamp-06',260),'st7':('stamp-07',260),
'wis':('flora-00',300),'ivy':('flora-01',260),'rose':('flora-02',260),'leaf':('flora-03',240),'pansy':('flora-04',240),'petal':('flora-05',220),'rosemary':('flora-06',240),'ring':('flora-09',220),'plate':('flora-10',300),'violetB':('flora-11',240),
'envC':('env-02',480),'envO':('env-00',480),'flapT':('env-03',480),
'seal0':('seal-00',160),'seal1':('seal-01',160),'seal4':('seal-04',160),'seal7':('seal-07',160),'twineBow':('seal-08',240),'ribbon':('seal-09',240),
'wbox':('wbox-01',300)}
out={}
for k,(f,s) in pick.items():
  im=Image.open(C+f+'.png').convert('RGBA');im.thumbnail((s*2,s*2),Image.LANCZOS)
  b=io.BytesIO();im.save(b,'WEBP',quality=86,method=6)
  out[k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
  out[k+'_r']=round(im.height/im.width,4)
json.dump(out,open('assets.json','w'))
print(sum(len(v) for v in out.values() if isinstance(v,str))//1024,'KB')
