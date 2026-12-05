"""去掉 pkg-wall.html 里内嵌的信箱（MAILBOX_B64，2.4MB）。

照片墙里有一个「信箱」入口，它把整个信箱 HTML 用 base64 内嵌了。
但我们已经有独立的 pkg-mailbox.html，不需要再存一份。

改法：把 base64 内嵌改成 iframe 指向 pkg-mailbox.html。
"""
import re
import os

BASE = r"D:\12412\作品库\Make Again\h5-qmuse\public"
p = os.path.join(BASE, "pkg-wall.html")

t = open(p, encoding="utf-8").read()
before = len(t)

marker = 'const MAILBOX_B64="'
i = t.find(marker)
if i < 0:
    print("没找到 MAILBOX_B64，可能已经处理过")
    raise SystemExit

j = t.find('"', i + len(marker))
if j < 0:
    print("MAILBOX_B64 没有结束引号")
    raise SystemExit

t = t[:i] + 'const MAILBOX_B64=""' + t[j + 1:]

# 把用 base64 喂 iframe 的写法，改成指向独立文件
old = '''const bin=atob(MAILBOX_B64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);fr.srcdoc=new TextDecoder().decode(u)'''
new = '''fr.src="pkg-mailbox.html"'''

if old in t:
    t = t.replace(old, new)
    print("已改成 iframe src")
else:
    m = re.search(r'const bin=atob\(MAILBOX_B64\)[^;]*;[^;]*;[^;]*;', t)
    if m:
        t = t[:m.start()] + new + t[m.end():]
        print("用正则替换了")
    else:
        print("警告：没找到加载逻辑")

open(p, "w", encoding="utf-8").write(t)
print(f"pkg-wall.html: {before//1024}KB → {len(t)//1024}KB")

# 顺便看看其它包还有没有内嵌
for f in ("pkg-mailbox.html", "pkg-album.html"):
    fp = os.path.join(BASE, f)
    if not os.path.exists(fp): continue
    c = open(fp, encoding="utf-8").read()
    for name in ("MAILBOX_B64", "WALL_B64", "ALBUM_B64"):
        n = c.count(name)
        if n:
            print(f"  {f} 里还有 {name}: {n} 处")
