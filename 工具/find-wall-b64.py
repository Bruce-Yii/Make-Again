import re, os
p = r"D:\12412\作品库\Make Again\本地原型\pkg-album.html"
t = open(p, encoding="utf-8").read()
# 找到 WALL_B64 的完整定义
i = t.find('const WALL_B64="')
if i < 0:
    print("没找到 WALL_B64")
else:
    j = t.find('"', i + len('const WALL_B64="'))
    print(f"WALL_B64 位置: {i}, 长度: {j-i}")
    print(f"占文件比例: {(j-i)/len(t)*100:.0f}%")
    # 看它后面是什么
    print(f"\n后面 200 字符: {t[j:j+200]}")
