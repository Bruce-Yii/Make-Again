import re, os
p = r"D:\12412\作品库\Make Again\h5-qmuse\public\pkg-album.html"
t = open(p, encoding="utf-8").read()
print(f"总: {len(t)//1024}KB")
i = t.find('const WALL_B64="')
if i < 0:
    print("没有 WALL_B64 定义")
else:
    j = t.find('"', i + 18)
    print(f"WALL_B64 长度: {j-i}")
# 检查所有 B64 变量
for m in re.finditer(r'const (\w+_B64)="([^"]{0,100})', t):
    print(f"  {m.group(1)}: 前 100 字符 = {m.group(2)[:50]}")
