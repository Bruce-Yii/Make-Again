const fs = require('fs')
const html = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-live-check/shelf.html', 'utf8')

// mkCover 是现画 canvas 再 toDataURL——28 张卡片就是 28 次 canvas 导出
const i = html.indexOf('function mkCover')
console.log('=== mkCover 全文 ===')
console.log(html.slice(i, i + 1400))

console.log('\n\n=== buildData 里怎么调 mkCover ===')
const j = html.indexOf('function buildData')
console.log(html.slice(j, j + 900))

// 卡片封面是 data URL，img 要解码
console.log('\n\n=== 卡片 img 的 src 从哪来 ===')
const k = html.indexOf("el.innerHTML=`<div class=\"csh\"")
console.log(html.slice(Math.max(0, k - 300), k + 400))

// 统计 mkCover 产生的 data URL 大小
const covers = [...html.matchAll(/data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,}/g)].map((m) => m[0].length)
console.log('\n\n=== data URL 数量与大小 ===')
console.log('数量: ' + covers.length)
console.log('总字节: ' + covers.reduce((a, b) => a + b, 0))
console.log('平均: ' + Math.round(covers.reduce((a, b) => a + b, 0) / Math.max(1, covers.length)))
