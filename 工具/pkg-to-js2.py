import os, json
base = r"D:\12412\作品库\Make Again\h5-qmuse\public"
out_dir = r"D:\12412\作品库\Make Again\源码\components\shelf-panel"
for name, out in [("pkg-mailbox.html","pkg-mailbox.js"),("pkg-wall.html","pkg-wall.js"),("pkg-album.html","pkg-album.js")]:
    src = os.path.join(base, name)
    if not os.path.exists(src): continue
    t = open(src, encoding="utf-8").read()
    js = "module.exports = " + json.dumps(t, ensure_ascii=False) + "\n"
    open(os.path.join(out_dir, out), "w", encoding="utf-8").write(js)
    print(f"{name} → {out}  {len(js)//1024}KB")
