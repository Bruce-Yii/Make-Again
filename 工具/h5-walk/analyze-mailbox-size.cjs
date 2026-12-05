const fs = require('fs')
const dir = 'D:/12412/AppData/Local/Temp/ma-pkgs'
const mb = fs.readFileSync(dir + '/pkg-mailbox.html', 'utf8')
const css = [...mb.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')

console.log('=== 信箱 #app 原始尺寸规则 ===')
console.log((css.match(/#app\s*\{[^}]*\}/g) || []).join('\n'))

console.log('\n=== 信箱 #app 的 media query ===')
const mq = [...css.matchAll(/@media[^{]*\{([\s\S]{0,400})/g)]
mq.forEach((m) => console.log('\n' + m[0].slice(0, 300)))

// 邮筒 shell 的实际绘制尺寸
console.log('\n\n=== buildBox 里 shell 的尺寸 ===')
const bb = mb.indexOf('function buildBox')
console.log(mb.slice(bb, bb + 1500).replace(/\s+/g, ' '))

// canvas 用在哪
console.log('\n\n=== 信箱里的 canvas ===')
const canv = [...mb.matchAll(/<canvas[^>]*>/g)].map((m) => m[0])
console.log(canv.join('\n') || '(HTML 里没有 canvas 标签)')
const createC = [...mb.matchAll(/createElement\('canvas'\)/g)].length
console.log('createElement(canvas) 次数: ' + createC)

// 图像资源的原始尺寸（从 A 数组的 s 字段读 base64 头）
console.log('\n\n=== 信箱图片资源的原始尺寸 ===')
const A = mb.indexOf('const A={')
if (A >= 0) {
  const seg = mb.slice(A, A + 60000)
  const keys = [...seg.matchAll(/(\w+):\s*\{[^}]*s:\s*'data:image\/(\w+);base64,/g)].map((m) => m[1] + ':' + m[2])
  console.log('资源: ' + keys.join(', '))
}
