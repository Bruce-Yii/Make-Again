// 把三个包的 body 生成成模块。
// 关键：不要用 JSON.stringify —— 那会把每个 " 转义成 \"，体积翻倍。
// 用「把字符串切成数组再 join」的方式，避免任何转义膨胀。
const fs = require('fs')
const path = require('path')

const BASE = path.resolve(__dirname, '../源码/pages')

for (const name of ['mailbox', 'wall', 'album']) {
  const dir = path.join(BASE, name)
  const bodyFile = path.join(dir, 'part-body.html')
  if (!fs.existsSync(bodyFile)) { console.log(name + ': 缺 part-body.html'); continue }

  let html = fs.readFileSync(bodyFile, 'utf8')

  // 把 data URI 抽出来（避免 base64 混在结构里）
  const list = []
  html = html.replace(/data:(image\/[a-z+]+);(?:charset=utf-8;)?base64,([A-Za-z0-9+/=]{100,})/g, (m, mime, data) => {
    const key = 'b' + list.length
    list.push({ key, mime, data })
    return '%%' + key + '%%'
  })

  // 合并进 assets.js
  const assetFile = path.join(dir, 'assets.js')
  let existing = {}
  if (fs.existsSync(assetFile)) {
    const t = fs.readFileSync(assetFile, 'utf8')
    const m = t.match(/^module\.exports = (.*?);?\s*$/s)
    if (m) { try { existing = JSON.parse(m[1]) } catch (_) {} }
  }
  for (const item of list) existing[item.key] = `data:${item.mime};base64,${item.data}`
  fs.writeFileSync(assetFile, 'module.exports = ' + JSON.stringify(existing) + '\n', 'utf8')

  // 生成 body.js：用数组 join，不产生转义
  // 每行一个元素，读起来也方便
  const lines = html.split('\n')
  const arr = lines.map(l => JSON.stringify(l)).join(',\n')
  const out = `// ${name} 的结构（从单文件包拆出，data URI 已外置到 assets.js）
const assets = require('./assets')
const raw = [
${arr}
].join('\\n')
module.exports = raw.replace(/%%(b\\d+)%%/g, (m, k) => assets[k] || m)
`
  fs.writeFileSync(path.join(dir, 'body.js'), out, 'utf8')

  const size = fs.statSync(path.join(dir, 'body.js')).size
  console.log(`${name}: body.js ${Math.round(size/1024)}KB  外置 ${list.length} 项`)
}
