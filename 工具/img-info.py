import os, sys
from PIL import Image
d = r"D:\12412\作品库\Make Again\提交材料\飞书来件"
for f in sorted(os.listdir(d)):
    if not f.lower().endswith(".png"): continue
    p = os.path.join(d, f)
    with Image.open(p) as im:
        w, h = im.size
        print(f"{f[:8]}  {w}x{h}  ratio={w/h:.3f}  {os.path.getsize(p)/1024:.0f}KB")
