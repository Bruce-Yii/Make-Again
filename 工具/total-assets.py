import json, re, os
base = r"D:\12412\作品库\Make Again\源码\pages"
total = 0
for name in ["mailbox","wall","album"]:
    for fn in ["assets.js","scriptSource.js","style.js","body.js"]:
        p = os.path.join(base, name, fn)
        if not os.path.exists(p): continue
        sz = os.path.getsize(p)
        if fn in ("assets.js","scriptSource.js"):
            total += sz
            print(f"{name}/{fn}: {sz//1024//1024}MB")
print(f"\n素材总量: {total//1024//1024}MB")
