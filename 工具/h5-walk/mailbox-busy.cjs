const fs = require('fs')
const html = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html', 'utf8')

// 找 busy 的所有出现位置
console.log('=== busy 的所有赋值/判断 ===')
let i = -1
let n = 0
while ((i = html.indexOf('busy', i + 1)) >= 0) {
  const seg = html.slice(Math.max(0, i - 150), i + 180).replace(/\s+/g, ' ')
  n++
  console.log('\n[' + n + '] @' + i + ': ' + seg)
  if (n > 60) break
}

console.log('\n\n=== closeLetter 全文 ===')
const ci = html.indexOf('function closeLetter')
if (ci >= 0) console.log(html.slice(ci, ci + 1400).replace(/\s+/g, ' '))
else console.log('(not found as function closeLetter)')

console.log('\n\n=== 找 closeLetter 定义 ===')
let k = -1
while ((k = html.indexOf('closeLetter', k + 1)) >= 0) {
  console.log('\n@' + k + ': ' + html.slice(Math.max(0, k - 200), k + 200).replace(/\s+/g, ' '))
}
