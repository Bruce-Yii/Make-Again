import base64,io,json
from PIL import Image
C='/home/claude/mac/cuts/';I='/home/claude/mac/Make-Again-Complete/02-Individual-PNG/'
spec={
 'shellW':(C+'wbox-00.png',600),'doorW':(C+'wbox-01.png',430),'shellC':(C+'cbox-00.png',480),'doorC':(C+'cbox-01.png',400),
 'pocket':(I+'envelope-pocket.png',560),'flap':(I+'envelope-flap.png',560),'flapIn':(C+'env-03.png',560),
 'paper0':(I+'letter-paper.png',520),'paper1':(C+'env-04.png',520),'paper2':(C+'env-05.png',520),'paper3':(C+'env-06.png',520),'paper4':(C+'env-07.png',520),
 **{f'seal{i}':(C+f'seal-0{i}.png',220) for i in range(8)},
 **{f'shard{i}':(C+f'seal-1{i}.png',140) for i in range(4)},
 'twine':(C+'seal-08.png',260),'ribbon':(C+'seal-09.png',260),
 **{f'stamp{i}':(C+f'stamp-0{i}.png',200) for i in range(8)},
 'flower':(I+'dried-pink-flower.png',200),'lavender':(I+'pressed-lavender.png',150),'butterfly':(I+'paper-butterfly.png',260),'watch':(I+'pocket-watch.png',200),'polaroid':(I+'instant-photo.png',260),
 'sepia':(C+'keep-00.png',240),'heart':(C+'keep-01.png',200),'stars':(C+'keep-02.png',200),'ticketW':(C+'keep-03.png',260),'key':(C+'keep-05.png',150),'forget':(C+'keep-06.png',200),
 'lace':(C+'keep-07.png',300),'washi':(C+'keep-08.png',280),'daisy':(C+'keep-09.png',180),'locket':(C+'keep-10.png',150),'bow':(C+'keep-12.png',220),
 'pol0':(C+'photo-00.png',260),'pol1':(C+'photo-01.png',260),'pol2':(C+'photo-02.png',260),'pol3':(C+'photo-03.png',260),
 'tk0':(C+'photo-04.png',280),'tk1':(C+'photo-05.png',280),'tk2':(C+'photo-06.png',280),'tk3':(C+'photo-07.png',280),
 'card':(C+'photo-08.png',230),'postcard':(C+'photo-09.png',280),'note':(C+'photo-10.png',260),'gingham':(C+'photo-11.png',260),
 'wisteria':(C+'flora-00.png',220),'rose':(C+'flora-02.png',200),'pansy':(C+'flora-04.png',200),'rosemary':(C+'flora-06.png',180),'violet':(C+'flora-11.png',200),
}
out={};total=0
for k,(p,w) in spec.items():
    im=Image.open(p).convert('RGBA');s=min(1,w/im.size[0]*2/2);
    if im.size[0]>w: im=im.resize((w,round(im.size[1]*w/im.size[0])),Image.LANCZOS)
    b=io.BytesIO();im.save(b,'WEBP',quality=84,method=6);d=b.getvalue();total+=len(d)
    out[k]={'s':'data:image/webp;base64,'+base64.b64encode(d).decode(),'w':im.size[0],'h':im.size[1]}
open('assets.json','w').write(json.dumps(out));print('total KB',total//1024,len(out))
