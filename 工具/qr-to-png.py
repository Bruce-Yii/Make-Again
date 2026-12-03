"""把 CLI 打印的半块字符二维码渲染成 PNG，方便直接扫码。"""
import sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
lines = [l.rstrip("\n") for l in open(src, encoding="utf-8") if any(c in l for c in "▀▄█")]

rows = []
for line in lines:
    upper, lower = [], []
    for ch in line:
        if ch == "█":
            upper.append(1); lower.append(1)
        elif ch == "▀":
            upper.append(1); lower.append(0)
        elif ch == "▄":
            upper.append(0); lower.append(1)
        else:
            upper.append(0); lower.append(0)
    rows.append(upper)
    rows.append(lower)

width = max(len(r) for r in rows)
rows = [r + [0] * (width - len(r)) for r in rows]

# 裁到真实内容（去掉多余空白边），再留 4 格静区
min_x, max_x, min_y, max_y = width, -1, len(rows), -1
for y, row in enumerate(rows):
    for x, v in enumerate(row):
        if v:
            min_x = min(min_x, x); max_x = max(max_x, x)
            min_y = min(min_y, y); max_y = max(max_y, y)

if max_x < 0:
    raise SystemExit("没有解析到二维码像素")

pad = 4
crop = [[rows[y][x] for x in range(min_x, max_x + 1)] for y in range(min_y, max_y + 1)]
w, h = len(crop[0]), len(crop)
total_w, total_h = w + pad * 2, h + pad * 2
scale = 10

img = Image.new("RGB", (total_w * scale, total_h * scale), "white")
px = img.load()
for y in range(h):
    for x in range(w):
        if crop[y][x]:
            for dy in range(scale):
                for dx in range(scale):
                    px[(x + pad) * scale + dx, (y + pad) * scale + dy] = (0, 0, 0)

img.save(dst)
print(f"二维码 {w}x{h} 模块 -> {img.size[0]}x{img.size[1]} px -> {dst}")
