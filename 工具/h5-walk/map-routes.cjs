// 把源码里真实存在的页面/组件/包全列出来，不凭印象。
const fs = require('fs')
const path = require('path')

const ROOT = 'D:/12412/作品库/Make Again/源码'

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'))

console.log('=== app.json 注册的页面（顺序即路由） ===')
app.pages.forEach((p, i) => console.log('  ' + (i + 1) + '. ' + p))

console.log('\n=== 全局组件 ===')
Object.entries(app.usingComponents).forEach(([tag, loc]) => console.log('  ' + tag + '  →  ' + loc))

console.log('\n=== 每个页面的 wxml 里出现的组件和绑定事件 ===')
for (const route of app.pages) {
  const f = path.join(ROOT, route + '.wxml')
  if (!fs.existsSync(f)) { console.log('\n[' + route + '] 没有 wxml'); continue }
  const wxml = fs.readFileSync(f, 'utf8')
  const tags = [...new Set([...wxml.matchAll(/<([a-z][\w-]*)/g)].map((m) => m[1]))]
    .filter((t) => !['view', 'text', 'image', 'scroll-view', 'block', 'button', 'input', 'textarea'].includes(t))
  const binds = [...new Set([...wxml.matchAll(/bind:?([a-zA-Z]+)=/g)].map((m) => m[1]))]
  const navs = [...new Set([...wxml.matchAll(/(?:url|navigateTo|redirectTo|reLaunch|switchTab)[^\n]{0,80}/g)].map((m) => m[0].trim().slice(0, 80)))]
  const conds = [...new Set([...wxml.matchAll(/wx:(?:if|elif)="\{\{([^}]{0,50})/g)].map((m) => m[1]))]
  console.log('\n[' + route + ']  ' + wxml.split('\n').length + ' 行')
  console.log('  组件: ' + (tags.join(', ') || '(只有原生标签)'))
  console.log('  事件: ' + (binds.join(', ') || '(无)'))
  if (conds.length) console.log('  条件分支: ' + conds.join(' | ').slice(0, 400))
  if (navs.length) console.log('  跳转: ' + navs.join(' ; ').slice(0, 400))
}

console.log('\n=== 所有 .js 里的导航调用（真实跳转关系） ===')
const allJs = walk(ROOT).filter((f) => f.endsWith('.js') && !f.includes('node_modules'))
const navMap = {}
for (const f of allJs) {
  const src = fs.readFileSync(f, 'utf8')
  const rel = path.relative(ROOT, f).replace(/\\/g, '/')
  const hits = [...src.matchAll(/wx\.(navigateTo|redirectTo|reLaunch|switchTab|navigateBack)\s*\(\s*\{?\s*(?:url:\s*)?['"`]([^'"`]{0,80})/g)]
  if (hits.length) {
    navMap[rel] = [...new Set(hits.map((m) => m[1] + ' ' + (m[2] || '')))]
  }
}
Object.entries(navMap).forEach(([f, list]) => {
  console.log('\n  ' + f)
  list.forEach((n) => console.log('    → ' + n))
})

console.log('\n=== 组件目录 ===')
const comps = fs.readdirSync(path.join(ROOT, 'components'), { withFileTypes: true }).filter((e) => e.isDirectory())
for (const c of comps) {
  const files = fs.readdirSync(path.join(ROOT, 'components', c.name))
  console.log('  ' + c.name + ': ' + files.join(', '))
}

console.log('\n=== 各页面目录里的 .js 模块（排除构建产物） ===')
for (const route of app.pages) {
  const dir = path.dirname(path.join(ROOT, route))
  if (!fs.existsSync(dir)) continue
  const js = fs.readdirSync(dir).filter((n) => n.endsWith('.js') && !['assets.js', 'script.js', '_src.html'].includes(n))
  if (js.length > 1) console.log('  ' + path.dirname(route) + ': ' + js.join(', '))
}
