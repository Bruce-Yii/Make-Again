// 把三个包内部的界面层级挖出来：顶层容器、每个容器里的可点元素、返回路径。
const fs = require('fs')
const path = require('path')
const dir = 'D:/12412/AppData/Local/Temp/ma-pkgs'

for (const name of ['pkg-mailbox', 'pkg-wall', 'pkg-album']) {
  const html = fs.readFileSync(path.join(dir, name + '.html'), 'utf8')
  console.log('\n\n################ ' + name + ' ################')

  // 顶层容器：#app 的直接子元素
  const bodyStart = html.indexOf('<body')
  const scriptStart = html.indexOf('<script', bodyStart)
  const body = html.slice(bodyStart, scriptStart)
  const appStart = body.indexOf('<div id="app"')
  const appInner = body.slice(appStart)

  console.log('--- #app 直接子元素 ---')
  // 粗略：匹配 <div id="x" class="y"> 顶层
  const topIds = [...appInner.matchAll(/<div\s+(?:id="([^"]+)")?\s*(?:class="([^"]+)")?[^>]*>/g)].slice(0, 40)
  const seen = new Set()
  topIds.forEach((m) => {
    const id = m[1] || ''
    const cls = m[2] || ''
    const key = id + '|' + cls
    if (seen.has(key)) return
    seen.add(key)
    if (id || cls) console.log('  ' + (id ? '#' + id : '') + (cls ? ' .' + cls.split(/\s+/).join('.') : ''))
  })

  // 所有 id（界面层级线索）
  const ids = [...new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))]
  console.log('\n--- 全部 id (' + ids.length + ' 个) ---')
  console.log('  ' + ids.join(', '))

  // 所有 data-a / data-v / data-k 这类动作标记
  const dataAttrs = {}
  for (const m of html.matchAll(/\bdata-([a-z]+)="([^"]{0,40})"/g)) {
    const k = m[1]
    dataAttrs[k] = dataAttrs[k] || new Set()
    dataAttrs[k].add(m[2])
  }
  console.log('\n--- data-* 动作/分类标记 ---')
  Object.entries(dataAttrs).forEach(([k, v]) => {
    const arr = [...v]
    console.log('  data-' + k + ' (' + arr.length + '): ' + arr.slice(0, 24).join(', '))
  })

  // 可见文字（按钮/标题），看有哪些入口
  const texts = [...new Set([...body.matchAll(/>([^<>{}]{2,18})</g)].map((m) => m[1].trim()).filter((t) => t && !/^[\s\d.,:;]+$/.test(t)))]
  console.log('\n--- body 里的可见文字 ---')
  console.log('  ' + texts.slice(0, 60).join(' | '))

  // 返回/关闭类元素
  const backs = [...new Set([...html.matchAll(/id="([^"]*(?:back|Back|close|Close|ret|home|shelf)[^"]*)"/g)].map((m) => m[1]))]
  console.log('\n--- 返回/关闭类 id ---')
  console.log('  ' + (backs.join(', ') || '(none)'))

  // 屏幕切换：搜 display:none / .show / .on 这类
  const showCls = [...new Set([...html.matchAll(/classList\.(?:add|remove|toggle)\('([a-zA-Z_-]{2,24})'/g)].map((m) => m[1]))]
  console.log('\n--- classList 切换的类（界面状态） ---')
  console.log('  ' + showCls.slice(0, 40).join(', '))

  // localStorage key（数据持久化）
  const ls = [...new Set([...html.matchAll(/localStorage\.(?:getItem|setItem|removeItem)\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1]))]
  console.log('\n--- localStorage key ---')
  console.log('  ' + (ls.join(', ') || '(none)'))
}
