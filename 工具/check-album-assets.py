import json, re
p = r"D:\12412\作品库\Make Again\源码\pages\album\assets.js"
txt = open(p, encoding="utf-8").read()
m = re.match(r"^module\.exports = (.*?);?\s*$", txt, re.S)
obj = json.loads(m.group(1))
print("条目数:", len(obj))
for k in list(obj)[:3]:
    v = obj[k]
    print(f"  {k}: {type(v).__name__} = {str(v)[:60]}")
