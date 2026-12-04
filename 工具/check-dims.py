import json, re, os, base64, io
from PIL import Image
base = r"D:\12412\作品库\Make Again\源码\pages"
p = os.path.join(base, "album", "assets.js")
txt = open(p, encoding="utf-8").read()
m = re.match(r"^module\.exports = (.*?);?\s*$", txt, re.S)
obj = json.loads(m.group(1))
# 看几张图的尺寸
for k in ["y_cream-bunny","b218","y_mint-bear"]:
    v = obj.get(k)
    if not v: continue
    b64 = v.split(",",1)[1]
    raw = base64.b64decode(b64)
    im = Image.open(io.BytesIO(raw))
    print(f"{k}: {im.size} mode={im.mode} {len(raw)//1024}KB")
