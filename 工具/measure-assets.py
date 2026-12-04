import json, re, base64, sys, os
base = r"D:\12412\作品库\Make Again\源码\pages"
for name in ["mailbox","wall","album"]:
    p = os.path.join(base, name, "assets.js")
    if not os.path.exists(p): continue
    txt = open(p, encoding="utf-8").read()
    txt = re.sub(r"^module\.exports = ", "", txt).rstrip().rstrip(";")
    try: obj = json.loads(txt)
    except Exception as e:
        print(name, "parse fail", e); continue
    total = 0; fmts = {}
    for k, v in obj.items():
        if not isinstance(v, str): continue
        m = re.match(r"data:image/(\w+);base64,", v)
        fmt = m.group(1) if m else "other"
        fmts[fmt] = fmts.get(fmt, 0) + 1
        total += len(v)
    print(f"{name}: {len(obj)} 项, {total//1024//1024}MB, 格式 {fmts}")
