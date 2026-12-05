const fs = require('fs')
const mb = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html', 'utf8')

// 找 tip() 函数怎么建元素
let i = mb.indexOf('function tip')
if (i < 0) i = mb.indexOf('const tip')
if (i < 0) i = mb.indexOf('tip=')
console.log('=== tip() 定义 ===')
console.log(mb.slice(Math.max(0, i - 100), i + 700).replace(/\s+/g, ' '))

// 找「沿虚线撕开」出现的上下文
console.log('\n\n=== 「撕开」文案上下文 ===')
let k = -1
while ((k = mb.indexOf('撕', k + 1)) >= 0) {
  const seg = mb.slice(Math.max(0, k - 260), k + 120).replace(/\s+/g, ' ')
  if (/虚线|撕开/.test(seg)) console.log('\n@' + k + ': ' + seg)
  if (k > 700000) break
}

// 读信层的返回：closeLetter 被谁调
console.log('\n\n=== #back 的 onclick ===')
const b = mb.indexOf("$('#back').onclick")
console.log(mb.slice(b - 100, b + 400).replace(/\s+/g, ' '))

// setBar 怎么建按钮
console.log('\n\n=== setBar ===')
const sb = mb.indexOf('function setBar')
console.log(mb.slice(sb, sb + 600).replace(/\s+/g, ' '))

// hideRead
console.log('\n\n=== hideRead ===')
const hr = mb.indexOf('function hideRead')
if (hr >= 0) console.log(mb.slice(hr, hr + 900).replace(/\s+/g, ' '))
