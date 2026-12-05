import re, os
BASE = r"D:\12412\作品库\Make Again\h5-qmuse\public"
for name in ("pkg-mailbox.html","pkg-wall.html","pkg-album.html"):
    p = os.path.join(BASE, name)
    if not os.path.exists(p): continue
    t = open(p, encoding="utf-8").read()
    before = len(t)
    # 去掉 @font-face 里的 base64 字体（Long Cang）
    # 字体降级到系统楷体：--hand 的第一个就是 Long Cang，去掉后会落到 Kaiti SC
    n = len(re.findall(r'@font-face\{[^}]*Long Cang[^}]*\}', t))
    t = re.sub(r'@font-face\{[^}]*Long Cang[^}]*\}', '', t)
    # 也去掉内联的 <style> 里的字体块
    t = re.sub(r'@font-face\s*\{[^}]*font-family:\s*[\'"]Long Cang[\'"][^}]*\}', '', t)
    open(p,"w",encoding="utf-8").write(t)
    print(f"{name}: 去掉 {n} 个 @font-face  {before//1024}KB → {len(t)//1024}KB")

total = sum(os.path.getsize(os.path.join(BASE,f)) for f in ("pkg-mailbox.html","pkg-wall.html","pkg-album.html") if os.path.exists(os.path.join(BASE,f)))
print(f"\n三个包合计: {total//1024//1024}MB")
