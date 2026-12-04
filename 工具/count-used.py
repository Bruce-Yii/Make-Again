import json, re, os
base = r"D:\12412\作品库\Make Again\源码\pages"
# 看每个包实际引用多少张图
for name in ["mailbox","wall","album"]:
    # 从 body.js 和 script.js 里找引用的 key
    used = set()
    for fn in ("body.js","script.js"):
        p = os.path.join(base,name,fn)
        if not os.path.exists(p): continue
        t = open(p, encoding="utf-8").read()
        used |= set(re.findall(r"%%(b\d+)%%", t))
        used |= set(re.findall(r"A\[['\"]([a-zA-Z0-9_\-]+)['\"]\]", t))
        used |= set(re.findall(r"['\"]([a-zA-Z0-9_\-]{2,20})['\"]\s*:", t))
    ap = os.path.join(base,name,"assets.js")
    txt = open(ap, encoding="utf-8").read()
    m = re.match(r"^module\.exports = (.*?);?\s*$", txt, re.S)
    obj = json.loads(m.group(1))
    have = set(obj.keys())
    print(f"{name}: assets {len(have)} 个, 代码里引用 {len(used & have)} 个")
