import sys
from PIL import Image
p = sys.argv[1]
im = Image.open(p).convert("RGB")
w, h = im.size
# 扫描欢迎语区域，找孤立的深色小点（标点异常）
box = im.crop((0, int(h*0.25), w, int(h*0.75)))
px = box.load()
bw, bh = box.size
rows = []
for y in range(bh):
    cnt = 0
    for x in range(bw):
        r, g, b = px[x, y]
        if r < 120 and g < 120 and b < 130:
            cnt += 1
    rows.append((y, cnt))
dark = [r for r in rows if r[1] > 0]
print(f"图 {w}x{h}, 欢迎语区域 {bw}x{bh}")
if dark:
    ys = [d[0] for d in dark]
    print(f"有文字的纵向范围: {min(ys)}-{max(ys)}")
    # 找出「孤立行」：上下都空白但自己有一点像素
    isolated = []
    for i, (y, c) in enumerate(rows):
        if c == 0: continue
        above = sum(rows[j][1] for j in range(max(0,i-3), i))
        below = sum(rows[j][1] for j in range(i+1, min(len(rows), i+4)))
        if above == 0 and below == 0 and c <= 12:
            isolated.append((y, c))
    print(f"孤立像素行（可能是异常标点）: {len(isolated)}")
    for y, c in isolated[:10]:
        print(f"  y={y} 像素数={c}")
else:
    print("区域内没有深色像素")
