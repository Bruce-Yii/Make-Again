const fs = require('fs')
const html = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html', 'utf8')

// 找所有绑到 #back 的地方
console.log('=== 所有引用 back 的位置 ===')
let i = -1
let n = 0
while ((i = html.indexOf('back', i + 1)) >= 0) {
  const seg = html.slice(Math.max(0, i - 60), i + 160)
  if (/\$\('#back'\)|getElementById\('back'\)|#back\b/.test(seg)) {
    n++
    console.log('\n--- #' + n + ' @' + i + ' ---')
    console.log(seg.replace(/\s+/g, ' '))
  }
  if (n > 20) break
}

console.log('\n\n=== view 变量（当前层） ===')
const vs = [...html.matchAll(/\bview\s*=\s*['"]([a-z]+)['"]/g)].map((m) => m[1])
console.log('view 赋值: ' + [...new Set(vs)].join(', '))

console.log('\n=== 所有 view 判断 ===')
const vchecks = [...new Set([...html.matchAll(/view\s*(?:===|!==|==|!=)\s*['"]([a-z]+)['"]/g)].map((m) => m[0]))]
console.log(vchecks.join('\n'))

console.log('\n=== 读信层的收起/返回 ===')
for (const kw of ['closeLetter', 'backToStack', 'closePaper', 'foldPaper', 'backStack', 'R.classList']) {
  const idx = html.indexOf(kw)
  if (idx >= 0) {
    console.log('\n--- ' + kw + ' @' + idx + ' ---')
    console.log(html.slice(Math.max(0, idx - 200), idx + 700).replace(/\s+/g, ' '))
  }
}
