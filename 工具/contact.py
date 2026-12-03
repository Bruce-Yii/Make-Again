import os
from PIL import Image, ImageDraw
d = r"D:\12412\作品库\Make Again\提交材料\飞书来件"
files = [f for f in sorted(os.listdir(d)) if f.lower().endswith(".png") and os.path.getsize(os.path.join(d,f)) < 400000]
thumb_w, thumb_h = 300, 649
cols, rows = 3, 2
sheet = Image.new("RGB", (cols*thumb_w + (cols+1)*10, rows*thumb_h + (rows+1)*10 + 30*rows), "white")
dr = ImageDraw.Draw(sheet)
for idx, f in enumerate(files[:6]):
    im = Image.open(os.path.join(d, f)).convert("RGB").resize((thumb_w, thumb_h))
    c, r = idx % cols, idx // cols
    x = 10 + c*(thumb_w+10); y = 10 + r*(thumb_h+40)
    sheet.paste(im, (x, y))
    dr.text((x+4, y+thumb_h+4), f"{idx+1}. {f[:8]}", fill="black")
out = r"D:\12412\作品库\Make Again\工具\contact-sheet.png"
sheet.save(out)
print("saved", out, sheet.size, "files:", [f[:8] for f in files[:6]])
