"""去掉 pkg-album.html 里内嵌的照片墙（WALL_B64，6.7MB）。

时光相册里有一个「照片墙」入口，它把整个照片墙 HTML 用 base64 内嵌了。
但我们已经有独立的 pkg-wall.html，不需要再存一份。

改法：把 base64 内嵌改成 iframe 指向 pkg-wall.html。
"""
import re
import os

BASE = r"D:\12412\作品库\Make Again\本地原型"
p = os.path.join(BASE, "pkg-album.html")

t = open(p, encoding="utf-8").read()
before = len(t)

marker = 'const WALL_B64="'
i = t.find(marker)
if i < 0:
    print("没找到 WALL_B64，可能已经处理过")
    raise SystemExit

j = t.find('"', i + len(marker))
if j < 0:
    print("WALL_B64 没有结束引号")
    raise SystemExit

# 把整段 base64 换成空字符串
t = t[:i] + 'const WALL_B64=""' + t[j + 1:]

# 把用 base64 喂 iframe 的写法，改成指向独立文件
old_load = '''const bin=atob(WALL_B64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);extF.srcdoc=new TextDecoder().decode(u)'''
new_load = '''extF.src="pkg-wall.html"'''

if old_load in t:
    t = t.replace(old_load, new_load)
    print("已改成 iframe src")
else:
    # 找找别的写法
    m = re.search(r'const bin=atob\(WALL_B64\)[^;]*;[^;]*;[^;]*;', t)
    if m:
        t = t[:m.start()] + new_load + t[m.end():]
        print("用正则替换了")
    else:
        print("警告：没找到加载逻辑，只清空了 base64")

open(p, "w", encoding="utf-8").write(t)
after = len(t)
print(f"pkg-album.html: {before//1024//1024}MB → {after//1024//1024}MB")

total = sum(os.path.getsize(os.path.join(BASE, f)) for f in
            ("pkg-mailbox.html", "pkg-wall.html", "pkg-album.html")
            if os.path.exists(os.path.join(BASE, f)))
print(f"三个包合计: {total//1024//1024}MB")
