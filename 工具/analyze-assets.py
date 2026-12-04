import json, re, os
base = r"D:\12412\作品库\Make Again\源码\pages"
for name in ["mailbox","wall","album"]:
    p = os.path.join(base, name, "assets.js")
    if not os.path.exists(p): continue
    txt = open(p, encoding="utf-8").read()
    m = re.match(r"^module\.exports = (.*?);?\s*$", txt, re.S)
    obj = json.loads(m.group(1))
    sizes = []
    for k, v in obj.items():
        if isinstance(v, str) and v.startswith("data:image"):
            sizes.append((len(v), k))
    sizes.sort(reverse=True)
    total = sum(s for s,_ in sizes)
    print(f"\n{name}: {len(sizes)} 张, 共 {total//1024//1024}MB")
    print("  最大 5 张:")
    for s,k in sizes[:5]:
        print(f"    {k}: {s//1024}KB")
    big = [s for s,_ in sizes if s > 100*1024]
    print(f"  >100KB 的有 {len(big)} 张, 共 {sum(big)//1024//1024}MB")
