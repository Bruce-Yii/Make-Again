// 挖主项目每一屏的可见文字和可点入口，形成导航清单。
const fs = require('fs')
const path = require('path')
const ROOT = 'D:/12412/作品库/Make Again/源码'

const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'))

function texts(wxml) {
  const out = []
  for (const m of wxml.matchAll(/>([^<>{}]{1,26})</g)) {
    const t = m[1].trim()
    if (t && !/^[\s\d.,:;·…—-]+$/.test(t)) out.push(t)
  }
  return [...new Set(out)]
}

for (const route of app.pages) {
  const f = path.join(ROOT, route + '.wxml')
  if (!fs.existsSync(f)) continue
  const wxml = fs.readFileSync(f, 'utf8')
  console.log('\n############ ' + route + ' ############')

  // wx:if / wx:elif 分支（每一屏）
  const conds = [...wxml.matchAll(/wx:(?:if|elif)="\{\{([^}]{0,60})\}\}"/g)].map((m) => m[1])
  console.log('分支: ' + (conds.join('  ||  ') || '(无)'))

  console.log('文字: ' + texts(wxml).slice(0, 70).join(' | '))

  // class 里的 data-* 动作
  const acts = [...new Set([...wxml.matchAll(/data-([a-z]+)="\{\{([^}]{0,40})\}\}"/g)].map((m) => m[1] + '=' + m[2]))]
  if (acts.length) console.log('data: ' + acts.slice(0, 30).join(' , '))

  // class 名（界面区块）
  const cls = [...new Set([...wxml.matchAll(/class="([^"{}]{2,60})"/g)].map((m) => m[1].split(/\s+/)[0]))]
  console.log('区块: ' + cls.slice(0, 40).join(', '))
}

// 组件里的分支
for (const comp of ['memories-panel', 'me-panel', 'ma-topbar', 'author-letter', 'shelf-panel']) {
  const f = path.join(ROOT, 'components', comp, comp + '.wxml')
  if (!fs.existsSync(f)) continue
  const wxml = fs.readFileSync(f, 'utf8')
  console.log('\n############ components/' + comp + ' ############')
  const conds = [...wxml.matchAll(/wx:(?:if|elif)="\{\{([^}]{0,60})\}\}"/g)].map((m) => m[1])
  console.log('分支: ' + (conds.join('  ||  ') || '(无)'))
  console.log('文字: ' + texts(wxml).slice(0, 60).join(' | '))
  const cls = [...new Set([...wxml.matchAll(/class="([^"{}]{2,60})"/g)].map((m) => m[1].split(/\s+/)[0]))]
  console.log('区块: ' + cls.slice(0, 30).join(', '))
}
