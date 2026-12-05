import re, os
p = r"D:\12412\作品库\Make Again\本地原型\pkg-album.html"
t = open(p, encoding="utf-8").read()
total = len(t)
print(f"总: {total//1024//1024}MB")
b64img = sum(len(m) for m in re.findall(r'data:image/[^"\')\s]{200,}', t))
b64font = sum(len(m) for m in re.findall(r'data:font/[^"\')\s]{200,}', t))
print(f"  图片: {b64img//1024//1024}MB")
print(f"  字体: {b64font//1024//1024}MB")
print(f"  其它: {(total-b64img-b64font)//1024}KB")
# 看其它是什么
other = re.sub(r'data:(image|font)/[^"\')\s]{200,}', '', t)
print(f"\n其它部分最长片段:")
for m in sorted(re.findall(r'[^\n]{5000,}', other), key=len, reverse=True)[:3]:
    print(f"  {len(m)} 字符: {m[:100]}")
