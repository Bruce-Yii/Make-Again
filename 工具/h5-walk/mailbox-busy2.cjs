const fs = require('fs')
const mb = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html', 'utf8')

// openLetter 全文，重点看 tear() 之后 busy 怎么收
const oi = mb.indexOf('async function openLetter')
const seg = mb.slice(oi, oi + 4200)
console.log('=== openLetter 里 busy 的每次赋值 ===')
let i = -1
let n = 0
while ((i = seg.indexOf('busy', i + 1)) >= 0) {
  n++
  console.log('\n[' + n + '] @' + i + ': ' + seg.slice(Math.max(0, i - 180), i + 120).replace(/\s+/g, ' '))
}

// tear() 之后到信纸展开完成之间有没有 await 卡住的可能
console.log('\n\n=== openLetter 里所有 await ===')
const awaits = [...seg.matchAll(/await\s+([a-zA-Z_$][\w$.]*)\s*\(/g)].map((m) => m[1])
console.log(awaits.join(', '))

// 找 tween / curlRig 那些可能挂住的
console.log('\n\n=== openLetter 尾部（信纸展开完成） ===')
console.log(seg.slice(2600, 4200).replace(/\s+/g, ' '))
