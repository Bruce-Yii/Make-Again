import re, os
base = r"D:\12412\作品库\Make Again\本地原型"
for f in ["pkg-mailbox.html", "pkg-wall.html", "pkg-album.html"]:
    p = os.path.join(base, f)
    if not os.path.exists(p): continue
    t = open(p, encoding="utf-8").read()
    total = len(t)
    # base64 图片
    b64 = sum(len(m) for m in re.findall(r'data:image/[^"\')\s]{200,}', t))
    # 字体
    font = sum(len(m) for m in re.findall(r'data:font/[^"\')\s]{200,}', t))
    print(f"{f}: {total//1024//1024}MB  图片 {b64//1024//1024}MB  字体 {font//1024//1024}MB  其它 {(total-b64-font)//1024//1024}MB")
