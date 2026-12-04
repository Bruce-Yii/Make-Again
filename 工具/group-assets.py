import json, re, os
base = r"D:\12412\作品库\Make Again\源码\pages"
for name in ["mailbox","wall","album"]:
    ap = os.path.join(base,name,"assets.js")
    txt = open(ap, encoding="utf-8").read()
    m = re.match(r"^module\.exports = (.*?);?\s*$", txt, re.S)
    obj = json.loads(m.group(1))
    # 分组看 key 前缀
    from collections import Counter
    pref = Counter()
    size = Counter()
    for k,v in obj.items():
        if not isinstance(v,str) or not v.startswith("data:image"): continue
        p = re.match(r"^([a-zA-Z_]+)", k)
        g = p.group(1) if p else "?"
        pref[g] += 1
        size[g] += len(v)
    print(f"\n{name}:")
    for g,c in pref.most_common(10):
        print(f"  {g}*: {c} 张, {size[g]//1024}KB")
