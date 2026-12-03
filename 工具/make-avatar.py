from PIL import Image, ImageDraw
img = Image.new("RGB", (240, 240), (246, 205, 220))
d = ImageDraw.Draw(img)
d.ellipse((70, 60, 170, 160), fill=(120, 100, 140))
d.rectangle((70, 170, 170, 220), fill=(120, 100, 140))
img.save(r"D:\12412\作品库\Make Again\工具\avatar.png")
print("ok")
