"""把三个包的图片压到能放进 QMuse 预算。

三个包合计 26MB，QMuse 预算 9.47MB。
图片占 12MB，压到 300px / webp q40 能降到 3MB 左右。
"""
import re
import os
import base64
import io
from PIL import Image

BASE = r"D:\12412\作品库\Make Again\本地原型"
MAX_SIDE = 160
QUALITY = 26
SKIP_UNDER = 8 * 1024


def compress_uri(uri):
    m = re.match(r"data:image/(\w+);base64,(.+)$", uri, re.S)
    if not m:
        return uri, False
    try:
        raw = base64.b64decode(m.group(2))
    except Exception:
        return uri, False
    if len(raw) < SKIP_UNDER:
        return uri, False
    try:
        im = Image.open(io.BytesIO(raw))
        im.load()
    except Exception:
        return uri, False

    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA" if has_alpha else "RGB")

    w, h = im.size
    s = min(1.0, MAX_SIDE / max(w, h))
    if s < 1.0:
        im = im.resize((max(1, int(w * s)), max(1, int(h * s))), Image.LANCZOS)

    buf = io.BytesIO()
    im.save(buf, format="WEBP", quality=QUALITY, method=4)
    out = buf.getvalue()
    if len(out) >= len(raw):
        return uri, False
    return "data:image/webp;base64," + base64.b64encode(out).decode(), True


for name in ("pkg-mailbox.html", "pkg-wall.html", "pkg-album.html"):
    p = os.path.join(BASE, name)
    if not os.path.exists(p):
        print(f"{name}: 不存在")
        continue
    html = open(p, encoding="utf-8").read()
    before = len(html)
    count = 0

    def repl(m):
        global count
        uri = m.group(0)
        new, ok = compress_uri(uri)
        if ok:
            count += 1
            return new
        return uri

    # 只替换图片 data URI，不碰字体
    html = re.sub(r"data:image/[a-z+]+;base64,[A-Za-z0-9+/=]{100,}", repl, html)

    open(p, "w", encoding="utf-8").write(html)
    after = len(html)
    print(f"{name}: {count} 张压缩  {before//1024//1024}MB → {after//1024//1024}MB")

total = sum(os.path.getsize(os.path.join(BASE, f)) for f in
            ("pkg-mailbox.html", "pkg-wall.html", "pkg-album.html") if os.path.exists(os.path.join(BASE, f)))
print(f"\n三个包合计: {total//1024//1024}MB")



