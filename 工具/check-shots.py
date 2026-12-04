from PIL import Image
import os, glob
d = r"D:\12412\作品库\Make Again\截图实测\融合收藏6"
for f in sorted(glob.glob(os.path.join(d, "*.png"))):
    im = Image.open(f).convert("RGB")
    w, h = im.size
    # 采样中心区域，看有没有内容
    px = im.load()
    colors = {}
    for y in range(0, h, 20):
        for x in range(0, w, 20):
            c = px[x, y]
            colors[c] = colors.get(c, 0) + 1
    top = sorted(colors.items(), key=lambda x: -x[1])[:3]
    print(f"{os.path.basename(f)}: {w}x{h}, 主色 {[('#%02X%02X%02X' % c, n) for c, n in top]}")
