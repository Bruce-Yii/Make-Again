// 把 Google Fonts 内联进三个包，去掉外链
// 原因：国内连不上 fonts.googleapis.com，会卡 12 秒然后降级成系统楷体。
const fs = require('fs')
const path = require('path')

const OUT = path.resolve(__dirname, '../本地原型')
const fontCss = fs.readFileSync(path.join(OUT, 'fonts/fonts.css'), 'utf8')
const inline = `<style>\n${fontCss}\n</style>`

for (const f of ['pkg-mailbox.html', 'pkg-wall.html', 'pkg-album.html']) {
  const p = path.join(OUT, f)
  if (!fs.existsSync(p)) { console.log(`${f} 不存在`); continue }

  let html = fs.readFileSync(p, 'utf8')
  const before = Buffer.byteLength(html)

  // 删掉 Google Fonts 的 preconnect 和 link
  html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/g, '')
  html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com"[^>]*>/g, '')
  html = html.replace(/<link href="https:\/\/fonts\.googleapis\.com[^"]*"[^>]*>/g, '')

  // 插到 </head> 前
  if (html.includes('</head>')) {
    html = html.replace('</head>', inline + '\n</head>')
  }

  fs.writeFileSync(p, html, 'utf8')
  const after = Buffer.byteLength(html)
  const left = (html.match(/fonts\.(googleapis|gstatic)\.com/g) || []).length
  console.log(`${f}: ${Math.round(before/1024/1024*10)/10}MB → ${Math.round(after/1024/1024*10)/10}MB  残留外链 ${left}`)
}
