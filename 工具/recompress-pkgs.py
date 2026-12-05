"""从备份包重新压图：130px/q22 → 300px/q50。

之前压到 MAX_SIDE=130、quality=22，但信箱邮筒显示 300px、信封 335px，
放大 2.3-2.6 倍所以模糊。现在压到 300px / q50。

用法：
  python recompress-pkgs.py <目标字节上限>   # 试算，不写文件
  python recompress-pkgs.py --write          # 实际写入
"""
import re
import os
import sys
import base64
import io
from PIL import Image

BASE = r"D:\12412\作品库\Make Again\本地原型\pkgs-backup"
OUT = r"D:\12412\作品库\Make Again\本地原型\recompress"

# 300px：信箱邮筒 300px、信封 335px，300 是清晰度和体积的平衡点
MAX_SIDE = 300
QUALITY = 50
SKIP_UNDER = 4 * 1024

# QMuse 发布预算 9.93MB。H5 里的非图片部分约 5.4MB（外壳 + 运行时 + 收藏页）。
BUDGET = 9934464
NON_IMG = 5400000


def compress_uri(uri, max_side, quality):
    m = re.match(r"data:image/(\w+);base64,(.+)$", uri, re.S)
    if not m:
        return uri, False, 0
    try:
        raw = base64.b64decode(m.group(2))
    except Exception:
        return uri, False, 0
    if len(raw) < SKIP_UNDER:
        return uri, False, 0
    try:
        im = Image.open(io.BytesIO(raw))
        im.load()
    except Exception:
        return uri, False, 0

    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA" if has_alpha else "RGB")

    w, h = im.size
    s = min(1.0, max_side / max(w, h))
    if s < 1.0:
        im = im.resize((max(1, int(w * s)), max(1, int(h * s))), Image.LANCZOS)

    buf = io.BytesIO()
    im.save(buf, format="WEBP", quality=quality, method=4)
    out = buf.getvalue()
    if len(out) >= len(raw):
        return uri, False, 0
    return "data:image/webp;base64," + base64.b64encode(out).decode(), True, len(out)


def run(max_side, quality, write=False):
    os.makedirs(OUT, exist_ok=True)
    total = 0
    report = []
    for name in ("pkg-mailbox.html", "pkg-wall.html", "pkg-album.html"):
        p = os.path.join(BASE, name)
        if not os.path.exists(p):
            print(f"{name}: 备份不存在")
            continue
        html = open(p, encoding="utf-8").read()
        before = len(html)
        cnt = [0]
        saved = [0]

        def repl(m):
            new, ok, nb = compress_uri(m.group(0), max_side, quality)
            if ok:
                cnt[0] += 1
                saved[0] += nb
                return new
            return m.group(0)

        html = re.sub(r"data:image/[a-z+]+;base64,[A-Za-z0-9+/=]{100,}", repl, html)
        if write:
            open(os.path.join(OUT, name), "w", encoding="utf-8").write(html)
        total += len(html)
        report.append((name, cnt[0], before, len(html)))
        print(f"{name}: {cnt[0]} 张  {before//1024}KB → {len(html)//1024}KB")

    print(f"\n三个包合计: {total//1024}KB ({total/1024/1024:.2f}MB)")
    print(f"加非图片部分 {NON_IMG//1024}KB ≈ {(total+NON_IMG)/1024/1024:.2f}MB")
    print(f"预算 {BUDGET/1024/1024:.2f}MB  →  {'✅ 还能放' if total+NON_IMG < BUDGET else '❌ 超了'}")
    return total


if __name__ == "__main__":
    if "--write" in sys.argv:
        print("=== 写入模式 ===")
        run(MAX_SIDE, QUALITY, write=True)
    else:
        print(f"=== 试算：MAX_SIDE={MAX_SIDE} QUALITY={QUALITY} ===")
        run(MAX_SIDE, QUALITY, write=False)
        print("\n--- 对比几档 ---")
        for ms, q in [(200, 40), (240, 45), (300, 50), (340, 55)]:
            print(f"\n[MAX_SIDE={ms} QUALITY={q}]")
            run(ms, q, write=False)
