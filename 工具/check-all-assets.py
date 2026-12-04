import json, re, os
# 三个包各自 assets 的原始结构
for name, path in [
    ("mailbox", r"D:\12412\作品库\Make Again\_inspect\z3\源代码\assets.json"),
    ("wall",    r"D:\12412\作品库\Make Again\_inspect\z1\照片墙\源代码\assets.json"),
    ("album",   r"D:\12412\作品库\Make Again\_inspect\z2\Make-Again-时光相册与时光小屋\源码\album\assets.json"),
]:
    obj = json.load(open(path, encoding="utf-8"))
    kinds = {}
    for k, v in obj.items():
        t = type(v).__name__
        if isinstance(v, dict):
            t = "dict(" + ",".join(sorted(v.keys())) + ")"
        kinds[t] = kinds.get(t, 0) + 1
    print(f"\n{name}: {len(obj)} 项")
    for t, c in kinds.items():
        print(f"  {t}: {c}")
    # 举一个例子
    for k, v in list(obj.items())[:2]:
        print(f"  例 {k}: {str(v)[:90]}")
