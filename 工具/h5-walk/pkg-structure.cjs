const fs = require('fs')
const path = require('path')
const dir = 'D:/12412/AppData/Local/Temp/ma-pkgs'

for (const name of ['pkg-mailbox', 'pkg-wall', 'pkg-album']) {
  const html = fs.readFileSync(path.join(dir, name + '.html'), 'utf8')
  console.log('\n\n############ ' + name + ' ############')

  // body 的顶层结构
  const bodyStart = html.indexOf('<body')
  const bodyTagEnd = html.indexOf('>', bodyStart) + 1
  const scriptStart = html.indexOf('<script', bodyTagEnd)
  const bodyHtml = html.slice(bodyTagEnd, scriptStart > 0 ? scriptStart : bodyTagEnd + 3000)
  console.log('--- BODY (前 2500 字符) ---')
  console.log(bodyHtml.slice(0, 2500))

  // 找 tab bar / 底部导航 / 状态栏
  const probes = ['tabbar', 'tab-bar', 'navbar', 'nav-bar', 'statusbar', 'status-bar', '首页', '聊天', '我的', '返回', 'back']
  for (const p of probes) {
    const n = (html.match(new RegExp(p, 'g')) || []).length
    if (n) console.log('  probe "' + p + '": ' + n)
  }

  // localStorage key
  const ls = [...new Set((html.match(/localStorage\.(?:getItem|setItem|removeItem)\(\s*['"]([^'"]+)['"]/g) || []))]
  console.log('--- localStorage 调用 ---')
  console.log(ls.slice(0, 20).join('\n') || '(none)')

  // script 顶层声明（前 40 个 const/let/function 名）
  const script = html.slice(scriptStart)
  const decls = [...script.matchAll(/(?:^|\n)\s*(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1])
  const uniq = [...new Set(decls)]
  console.log('--- 顶层声明 (' + uniq.length + ' 个) ---')
  console.log(uniq.slice(0, 60).join(', '))

  // style 里的 html/body 规则
  const styleBlocks = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1])
  const allCss = styleBlocks.join('\n')
  console.log('--- style 块数: ' + styleBlocks.length + '，CSS 长度: ' + allCss.length)
  const rootRules = [...allCss.matchAll(/(?:^|\}|\n)\s*(html|body|\*|:#?[a-z-]+)\s*\{[^}]*\}/g)].map((m) => m[0].trim().slice(0, 120))
  console.log('--- 根级 CSS 规则 ---')
  console.log(rootRules.slice(0, 12).join('\n'))
}
