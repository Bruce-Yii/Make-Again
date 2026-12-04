// 把融合后的收藏页塞回外壳，生成可直接打开的完整 HTML
const fs = require('fs')
const path = require('path')

const SRC = path.resolve(__dirname, '../_inspect')
const OUT = path.resolve(__dirname, '../本地原型')

const shell = fs.readFileSync(path.join(SRC, 'z4/收藏-主界面.html'), 'utf8')
const inner = fs.readFileSync(path.join(OUT, '收藏-融合版-内部.html'), 'utf8')

// 外壳里 srcdoc="..." 装的是 folder-app.html 的全部内容，HTML 实体转义过
// 找到 srcdoc 的起止，整体替换成新的（转义后的）内容
const start = shell.indexOf('srcdoc="')
if (start < 0) { console.error('找不到 srcdoc'); process.exit(1) }
const contentStart = start + 'srcdoc="'.length
const contentEnd = shell.indexOf('"></iframe>', contentStart)
if (contentEnd < 0) { console.error('找不到 srcdoc 结束'); process.exit(1) }

// 转义：& 先处理，然后是 " < >
const escaped = inner
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')

const result = shell.slice(0, contentStart) + escaped + shell.slice(contentEnd)

const outFile = path.join(OUT, '收藏-融合版.html')
fs.writeFileSync(outFile, result, 'utf8')
console.log(`已生成: ${outFile}`)
console.log(`大小: ${Math.round(result.length / 1024)}KB`)
console.log(`内部页: ${Math.round(inner.length / 1024)}KB`)
console.log(`原外壳: ${Math.round(shell.length / 1024)}KB`)
