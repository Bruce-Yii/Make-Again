const fs = require('fs')
const mb = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html', 'utf8')
const css = [...mb.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')

for (const sel of ['#read', '#bar', '#stack', '#pile', '.pill', '#read .bar', '.bar']) {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp('(?:^|\\}|\\n)\\s*' + esc + '\\s*\\{[^}]*\\}', 'g')
  const m = css.match(re)
  console.log('\n' + sel + ':')
  console.log(m ? m.join('\n').slice(0, 900) : '(none)')
}

// #bar 的 HTML 位置
const bi = mb.indexOf('id="bar"')
console.log('\n\n#bar 的 HTML 上下文:')
console.log(mb.slice(Math.max(0, bi - 400), bi + 200).replace(/\s+/g, ' '))
