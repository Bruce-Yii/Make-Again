const fs = require('fs')
const path = require('path')

const src = process.argv[2]
const out = process.argv[3]
let html = fs.readFileSync(src, 'utf8')

// 根因验证：在 mk() 里给每张卡片补默认宽高比 a
const before = "const mk=list=>list.filter(Boolean).map(d=>({id:++UID,...d,src:d.src||mkCover(d.cat,d.idx||0)}));"
const after = "const mk=list=>list.filter(Boolean).map(d=>({id:++UID,a:d.a||0.75,...d,src:d.src||mkCover(d.cat,d.idx||0)}));"

if (!html.includes(before)) {
  console.error('PATCH TARGET NOT FOUND')
  process.exit(1)
}
html = html.replace(before, after)
fs.writeFileSync(out, html, 'utf8')
console.log('patched ->', out, 'len', html.length)
