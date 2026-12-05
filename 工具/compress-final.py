import re, os, base64, io
from PIL import Image

BASE = r"D:\12412\作品库\Make Again\h5-qmuse\public"
MAX_SIDE = 130
QUALITY = 22

def compress_uri(uri):
    m = re.match(r"data:image/(\w+);base64,(.+)$", uri, re.S)
    if not m: return uri, False
    try: raw = base64.b64decode(m.group(2))
    except: return uri, False
    if len(raw) < 6*1024: return uri, False
    try:
        im = Image.open(io.BytesIO(raw)); im.load()
    except: return uri, False
    if im.mode not in ("RGB","RGBA"):
        im = im.convert("RGBA" if (im.mode in ("RGBA","LA") or "transparency" in im.info) else "RGB")
    w,h = im.size
    s = min(1.0, MAX_SIDE/max(w,h))
    if s < 1.0: im = im.resize((max(1,int(w*s)), max(1,int(h*s))), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, format="WEBP", quality=QUALITY, method=6)
    out = buf.getvalue()
    if len(out) >= len(raw): return uri, False
    return "data:image/webp;base64," + base64.b64encode(out).decode(), True

for name in ("pkg-mailbox.html","pkg-wall.html","pkg-album.html"):
    p = os.path.join(BASE, name)
    if not os.path.exists(p): continue
    html = open(p, encoding="utf-8").read()
    before = len(html)
    cnt = [0]
    def repl(m):
        new, ok = compress_uri(m.group(0))
        if ok: cnt[0] += 1; return new
        return m.group(0)
    html = re.sub(r"data:image/[a-z+]+;base64,[A-Za-z0-9+/=]{100,}", repl, html)
    open(p,"w",encoding="utf-8").write(html)
    print(f"{name}: {cnt[0]} 张  {before//1024}KB → {len(html)//1024}KB")

total = sum(os.path.getsize(os.path.join(BASE,f)) for f in ("pkg-mailbox.html","pkg-wall.html","pkg-album.html") if os.path.exists(os.path.join(BASE,f)))
print(f"\n三个包合计: {total//1024//1024}MB")
