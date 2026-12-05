const fs = require('fs')
const path = require('path')

const base = 'D:/12412/作品库/Make Again/源码/components/shelf-panel'
const outDir = 'D:/12412/AppData/Local/Temp/ma-pkgs'
fs.mkdirSync(outDir, { recursive: true })

function decode(file) {
  const src = fs.readFileSync(path.join(base, file), 'utf8')
  const mi = src.indexOf('module.exports')
  const eq = src.indexOf('=', mi)
  const start = src.indexOf('"', eq)
  const end = src.lastIndexOf('"')
  return JSON.parse(src.slice(start, end + 1))
}

const report = []
for (const name of ['pkg-mailbox', 'pkg-wall', 'pkg-album']) {
  const html = decode(name + '.js')
  fs.writeFileSync(path.join(outDir, name + '.html'), html, 'utf8')
  const urls = [...new Set((html.match(/https?:\/\/[^"'\s)`\\]{0,80}/g) || []))]
  const r = {
    name,
    htmlLen: html.length,
    externalUrls: urls.slice(0, 12),
    longCang: (html.match(/Long Cang/g) || []).length,
    kaiti: (html.match(/Kaiti|KaiTi|楷体/g) || []).length,
    canvases: (html.match(/<canvas/g) || []).length,
    imgs: (html.match(/<img/g) || []).length,
    base64: (html.match(/data:image\//g) || []).length,
    base64Bytes: (html.match(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/g) || []).reduce((s, m) => s + m.length, 0),
    D9D2DF: (html.match(/D9D2DF/gi) || []).length,
    EDF1F9: (html.match(/EDF1F9/gi) || []).length,
    B69ACB: (html.match(/B69ACB/gi) || []).length,
    scripts: (html.match(/<script/g) || []).length,
    hasThree: /three|THREE/.test(html),
    hasMailbox: /信箱/.test(html),
    hasWall: /照片墙/.test(html),
    title: (html.match(/<title>([^<]*)<\/title>/) || [, ''])[1]
  }
  report.push(r)
}
console.log(JSON.stringify(report, null, 1))
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 1), 'utf8')
