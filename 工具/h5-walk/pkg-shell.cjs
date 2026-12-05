const fs = require('fs')
const path = require('path')
const dir = 'D:/12412/AppData/Local/Temp/ma-pkgs'

for (const name of ['pkg-mailbox', 'pkg-wall', 'pkg-album']) {
  const html = fs.readFileSync(path.join(dir, name + '.html'), 'utf8')
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
  console.log('\n########## ' + name + ' ##########')

  // #app 规则
  const appRule = css.match(/#app\s*\{[^}]*\}/g)
  console.log('#app 规则:', appRule ? appRule.join(' | ').slice(0, 600) : '(none)')

  // body 规则
  const bodyRule = css.match(/(?:^|\}|\n)\s*body\s*\{[^}]*\}/g)
  console.log('body 规则:', bodyRule ? bodyRule.join(' | ').slice(0, 400) : '(none)')

  // html 规则
  const htmlRule = css.match(/(?:^|\}|\n)\s*html\s*\{[^}]*\}/g)
  console.log('html 规则:', htmlRule ? htmlRule.join(' | ').slice(0, 400) : '(none)')

  // 底部 tab bar（照片墙的 .tb）
  const tbRule = css.match(/\.tb\s*\{[^}]*\}/g)
  if (tbRule) console.log('.tb 规则:', tbRule.join(' | ').slice(0, 400))
  const tbHtml = html.match(/<div class="tb">[\s\S]{0,900}/)
  if (tbHtml) console.log('.tb HTML:', tbHtml[0].replace(/\s+/g, ' ').slice(0, 700))

  // 顶栏
  for (const sel of ['.top', '.hd', '.hdr', '.mtop', '.htop']) {
    const r = css.match(new RegExp('\\' + sel + '\\s*\\{[^}]*\\}', 'g'))
    if (r) console.log(sel + ' 规则:', r.join(' | ').slice(0, 300))
  }

  // 是否有 media query
  const mq = (css.match(/@media[^{]*\{/g) || [])
  console.log('@media 数:', mq.length, mq.slice(0, 6).join(' '))

  // 根变量
  const rootRule = css.match(/:root\s*\{[^}]*\}/g)
  console.log(':root:', rootRule ? rootRule.join(' | ').slice(0, 500) : '(none)')
}
