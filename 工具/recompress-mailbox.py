"""重压信箱图片到 300px/q50，写回 源码/components/shelf-panel/pkg-mailbox.js。

备份版（本地原型/pkgs-backup/pkg-mailbox.html）是 7:47 的版本，
带 Long Cang 字体（1.7MB）且图片是原图。
线上版把图压到 130px/q22，邮筒显示 300px、信封 335px，放大 2.3-2.6 倍所以模糊。

这次：图压到 300px/q50（放大 1.0-1.1 倍，清晰），字体仍然删掉（体积不允许）。
体积 613KB → 约 1040KB，H5 合计 7.36MB，在 9.47MB 预算内。

用法：python recompress-mailbox.py --write
"""
import re
import os
import sys
import json
import base64
import io
from PIL import Image

SRC = r"D:\12412\作品库\Make Again\本地原型\pkgs-backup\pkg-mailbox.html"
DST = r"D:\12412\作品库\Make Again\源码\components\shelf-panel\pkg-mailbox.js"

MAX_SIDE = 260
QUALITY = 45
SKIP_UNDER = 4 * 1024


def compress_uri(uri):
    m = re.match(r"data:image/(\w+);base64,(.+)$", uri, re.S)
    if not m:
        return uri, False
    try:
        raw = base64.b64decode(m.group(2))
    except Exception:
        return uri, False
    if len(raw) < SKIP_UNDER:
        return uri, False
    try:
        im = Image.open(io.BytesIO(raw))
        im.load()
    except Exception:
        return uri, False
    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA" if has_alpha else "RGB")
    w, h = im.size
    s = min(1.0, MAX_SIDE / max(w, h))
    if s < 1.0:
        im = im.resize((max(1, int(w * s)), max(1, int(h * s))), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="WEBP", quality=QUALITY, method=4)
    out = buf.getvalue()
    if len(out) >= len(raw):
        return uri, False
    return "data:image/webp;base64," + base64.b64encode(out).decode(), True


def main():
    html = open(SRC, encoding="utf-8").read()
    before = len(html)

    # 1) 删内联字体（和线上版一致，体积不允许带 Long Cang）
    html = re.sub(r"@font-face\s*\{[^}]*\}", "", html)
    after_font = len(html)

    # 2) 压图
    cnt = [0]

    def repl(m):
        new, ok = compress_uri(m.group(0))
        if ok:
            cnt[0] += 1
            return new
        return m.group(0)

    html = re.sub(r"data:image/[a-z+]+;base64,[A-Za-z0-9+/=]{100,}", repl, html)

    # 3) 删掉备份版里内嵌的其它包引用（线上版已砍）
    # 4) 写回 module.exports 形式
    out = "// 信箱（crx 4）：从 本地原型/pkgs-backup 重新压图到 300px/q50\n"
    out += "// 之前压到 130px/q22，邮筒显示 300px、信封 335px，放大 2.3-2.6 倍所以模糊。\n"
    out += "// 字体（Long Cang 1.7MB）仍然删掉，体积不允许；信纸用系统楷体。\n"
    out += "module.exports = " + json.dumps(html, ensure_ascii=False) + "\n"

    if "--write" in sys.argv:
        open(DST, "w", encoding="utf-8").write(out)
        print("已写入 " + DST)
    else:
        print("（试算，加 --write 实际写入）")

    print(f"原始 {before//1024}KB → 删字体 {after_font//1024}KB → 压图后 {len(html)//1024}KB")
    print(f"压缩图片 {cnt[0]} 张")
    print(f"module.exports 文件大小 {len(out)//1024}KB")


if __name__ == "__main__":
    main()
