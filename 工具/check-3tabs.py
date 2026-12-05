from PIL import Image
import os
d = r"D:\12412\作品库\Make Again\截图实测\三页签2"
for f in sorted(os.listdir(d)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(d, f)).convert("RGB")
    w, h = im.size
    px = im.load()
    colors = {}
    for y in range(0, h, 20):
        for x in range(0, w, 20):
            colors[px[x,y]] = colors.get(px[x,y], 0) + 1
    top = sorted(colors.items(), key=lambda x: -x[1])[:2]
    print(f"{f}: {w}x{h} 主色 {[('#%02X%02X%02X' % c, n) for c, n in top]}")
