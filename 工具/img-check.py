from PIL import Image
import sys
for name in ['g1-按下.png','g2-取消态.png','g3-松手后.png']:
    p = f"D:\\12412\\作品库\\Make Again\\截图实测\\gesture\\{name}"
    try:
        im = Image.open(p)
        print(f"{name}  {im.size[0]}x{im.size[1]}  {im.size[0]*im.size[1]*3//1024}KB")
    except Exception as e:
        print(f"{name}  {e}")
