import json, re, os
base = r"D:\12412\作品库\Make Again\源码\pages"
for name in ["mailbox","wall","album"]:
    p = os.path.join(base, name, "assets.js")
    txt = open(p, encoding="utf-8").read()
    m = re.match(r"^module\.exports = (.*?);?\s*$", txt, re.S)
    obj = json.loads(m.group(1))
    kinds = {}
    for k,v in obj.items():
        t = "dict" if isinstance(v, dict) else type(v).__name__
        kinds[t] = kinds.get(t,0)+1
    print(f"{name}: {kinds}")
