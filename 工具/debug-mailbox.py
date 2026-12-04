import json, re
p = r"D:\12412\作品库\Make Again\源码\pages\mailbox\assets.js"
txt = open(p, encoding="utf-8").read()
m = re.match(r"^module\.exports = (.*?);?\s*$", txt, re.S)
obj = json.loads(m.group(1))
# 找 str 类型的 key
strs = [k for k,v in obj.items() if isinstance(v,str)]
dicts = [k for k,v in obj.items() if isinstance(v,dict)]
print("dict keys:", dicts[:5])
print("str keys:", strs[:5])
# 看 b0 这种
print("\nb0 类型:", type(obj.get('b0')).__name__)
print("shellW 类型:", type(obj.get('shellW')).__name__)
