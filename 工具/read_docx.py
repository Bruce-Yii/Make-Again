"""把 bug 文档的内容按结构打印出来（段落 + 表格 + 图片数量）。"""
import sys
from docx import Document

path = sys.argv[1]
doc = Document(path)

print(f"段落数: {len(doc.paragraphs)}  表格数: {len(doc.tables)}")
print("=" * 60)
for i, p in enumerate(doc.paragraphs):
    text = p.text.strip()
    if not text:
        continue
    style = p.style.name if p.style is not None else ""
    prefix = f"[{style}]" if style and style != "Normal" else ""
    print(f"{i:03d} {prefix} {text}")

for ti, table in enumerate(doc.tables):
    print(f"\n--- 表格 {ti + 1}（{len(table.rows)} 行 × {len(table.columns)} 列）---")
    for row in table.rows:
        cells = [c.text.strip().replace("\n", " / ") for c in row.cells]
        print(" | ".join(cells))
