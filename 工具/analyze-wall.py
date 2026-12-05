import re, os
p = r"D:\12412\作品库\Make Again\h5-qmuse\public\pkg-wall.html"
t = open(p, encoding="utf-8").read()
total = len(t)
img = sum(len(m) for m in re.findall(r'data:image/[^"\')\s]{100,}', t))
font = sum(len(m) for m in re.findall(r'data:font/[^"\')\s]{100,}', t))
print(f"总: {total//1024}KB")
print(f"  图片: {img//1024}KB")
print(f"  字体: {font//1024}KB")
print(f"  其它: {(total-img-font)//1024}KB")
# 其它部分最长的
other = re.sub(r'data:(image|font)/[^"\')\s]{100,}', '', t)
big = sorted(re.findall(r'[^\n]{3000,}', other), key=len, reverse=True)[:2]
for b in big:
    print(f"  长片段 {len(b)}: {b[:80]}")
