import json
p = r"D:\12412\作品库\Make Again\_inspect\z2\Make-Again-时光相册与时光小屋\源码\album\assets.json"
obj = json.load(open(p, encoding="utf-8"))
print("条目数:", len(obj))
for k in list(obj)[:5]:
    v = obj[k]
    if isinstance(v, dict):
        print(f"  {k}: dict keys={list(v.keys())}, s={str(v.get('s'))[:50]}")
    else:
        print(f"  {k}: {type(v).__name__} = {str(v)[:60]}")
