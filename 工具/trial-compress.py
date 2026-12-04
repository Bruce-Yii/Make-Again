import json, re, os, base64, io
from PIL import Image
base = r"D:\12412\作品库\Make Again\源码\pages"

def trial(name, maxside, q):
    p = os.path.join(base, name, "assets.js")
    txt = open(p, encoding="utf-8").read()
    m = re.match(r"^module\.exports = (.*?);?\s*$", txt, re.S)
    obj = json.loads(m.group(1))
    total = 0
    for k, v in obj.items():
        if not isinstance(v, str) or not v.startswith("data:image"): continue
        try:
            raw = base64.b64decode(v.split(",",1)[1])
            im = Image.open(io.BytesIO(raw))
            im.load()
        except Exception:
            total += len(v); continue
        if im.mode not in ("RGB","RGBA"):
            im = im.convert("RGBA" if "A" in im.mode or "transparency" in im.info else "RGB")
        w,h = im.size
        s = min(1.0, maxside/max(w,h))
        if s < 1.0:
            im = im.resize((max(1,int(w*s)), max(1,int(h*s))), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, format="WEBP", quality=q, method=4)
        out = buf.getvalue()
        total += len("data:image/webp;base64,") + len(base64.b64encode(out))
    return total

for ms, q in [(480,50),(420,46),(360,42)]:
    tot = 0
    for n in ("mailbox","wall","album"):
        tot += trial(n, ms, q)
    print(f"maxside={ms} q={q}: 总 {tot//1024//1024}MB")
