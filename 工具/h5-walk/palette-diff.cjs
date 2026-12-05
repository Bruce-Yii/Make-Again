const fs = require('fs')
const path = require('path')
const dir = 'D:/12412/AppData/Local/Temp/ma-pkgs'
const shelf = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-live-check/shelf.html', 'utf8')

// 收集配色：统计出现频次最高的十六进制色值
function palette(html, label) {
  const hex = (html.match(/#[0-9a-fA-F]{6}\b/g) || []).map((h) => h.toUpperCase())
  const count = {}
  hex.forEach((h) => { count[h] = (count[h] || 0) + 1 })
  const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 14)
  console.log('\n=== ' + label + ' 配色 Top 14 ===')
  top.forEach(([h, n]) => console.log('  ' + h + '  ×' + n))
}

function fonts(html, label) {
  const fams = [...new Set((html.match(/font-family:\s*[^;}]{0,120}/g) || []).map((s) => s.replace(/\s+/g, ' ').trim()))]
  console.log('\n=== ' + label + ' font-family 声明 ===')
  fams.slice(0, 12).forEach((f) => console.log('  ' + f))
  const vars = (html.match(/--(?:hand|serif|song|ink|ink2|box|tray|bg1|bg2)\s*:\s*[^;}]{0,90}/g) || [])
  console.log('  --- 变量 ---')
  ;[...new Set(vars)].forEach((v) => console.log('  ' + v.replace(/\s+/g, ' ')))
}

palette(shelf, '收藏页（容器）')
fonts(shelf, '收藏页（容器）')
for (const n of ['pkg-mailbox', 'pkg-wall', 'pkg-album']) {
  const h = fs.readFileSync(path.join(dir, n + '.html'), 'utf8')
  palette(h, n)
  fonts(h, n)
}
