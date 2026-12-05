const fs = require('fs')
const h = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-live-check/shelf.html', 'utf8')
const css = [...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')

console.log('=== 收藏页 CSS 长度: ' + css.length + ' ===')

const sels = ['html,body', 'html', 'body', '#stage', '#phone', '#phone.full', '.panel', '.front', '.back', '.fold', '#carousel', '#pages', '.page', '.card', '.cclip', '.ptitle', '.ctitle']
for (const sel of sels) {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp('(?:^|\\}|\\n)\\s*' + esc + '\\s*\\{[^}]*\\}', 'g')
  const m = css.match(re)
  if (m) console.log('\n' + sel + ':\n  ' + m.join('\n  ').slice(0, 700))
}

console.log('\n=== 收藏页里出现的浅色背景候选 ===')
const bgs = [...new Set((css.match(/background(?:-color)?:\s*[^;}]{0,90}/g) || []).map((s) => s.replace(/\s+/g, ' ').trim()))]
bgs.filter((b) => /#|rgb|gradient/.test(b)).slice(0, 40).forEach((b) => console.log('  ' + b))

console.log('\n=== #phone 的完整样式（决定容器底色） ===')
const phoneIdx = css.indexOf('#phone{')
console.log(css.slice(phoneIdx, phoneIdx + 900))
