const fs = require('fs')

function decode(file) {
  const src = fs.readFileSync(file, 'utf8')
  const mi = src.indexOf('module.exports')
  const eq = src.indexOf('=', mi)
  const start = src.indexOf('"', eq)
  const end = src.lastIndexOf('"')
  return JSON.parse(src.slice(start, end + 1))
}

const cur = decode('D:/12412/作品库/Make Again/源码/components/shelf-panel/pkg-mailbox.js')
const bak = fs.readFileSync('D:/12412/作品库/Make Again/本地原型/pkgs-backup/pkg-mailbox.html', 'utf8')

// 把 base64 和字体都换成占位符，再比对结构
const norm = (h) => h
  .replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g, '<IMG>')
  .replace(/data:font\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g, '<FONT>')
  .replace(/@font-face\s*\{[^}]*\}/g, '')
  .replace(/\s+/g, ' ')

const a = norm(cur)
const b = norm(bak)
console.log('当前(规范化): ' + a.length)
console.log('备份(规范化): ' + b.length)

// 关键功能标记对比
const marks = [
  'maOpenPkg', 'maOpenLetter', 'localStorage', 'maPost3',
  'tear(', 'openLetter', 'closeLetter', 'setBar', 'typeIn',
  'busy', 'showRead', 'hideRead', 'clearRead', 'openStack', 'closeStack',
  '#back', '#mbox', '#stack', '#read', '#bar', '#menu', '#sheet', '#picker',
  'buildBox', 'curlRig', 'seals', 'papers', 'petalsInit', 'buildSealOpts',
  'tint(', 'GEO', 'STAMPS', 'FLS', 'SLOTS', 'POOLS', 'DECO_SETS', 'ATT_OPTS',
  'Long Cang', 'Cormorant', 'Kaiti'
]
console.log('\n=== 关键标记出现次数（当前 / 备份） ===')
marks.forEach((m) => {
  const ca = (a.split(m).length - 1)
  const cb = (b.split(m).length - 1)
  const flag = ca === cb ? '' : (ca < cb ? '  ← 当前少 ' + (cb - ca) : '  ← 当前多 ' + (ca - cb))
  console.log('  ' + m.padEnd(18) + String(ca).padStart(4) + ' / ' + String(cb).padStart(4) + flag)
})

// 结构差异：找出当前版有但备份没有的片段
console.log('\n=== 当前版独有的片段（可能是之前的手工修改） ===')
const curOnly = []
for (const m of ['maOpenPkg', 'maOpenLetter', 'strip-embedded', 'window.maFolders']) {
  if (a.includes(m) && !b.includes(m)) curOnly.push(m)
}
console.log(curOnly.length ? curOnly.join(', ') : '(无)')

console.log('\n=== 备份版独有的片段 ===')
const bakOnly = []
for (const m of ['MAILBOX_B64', 'mailbox', '信箱']) {
  if (b.includes(m) && !a.includes(m)) bakOnly.push(m)
}
console.log(bakOnly.length ? bakOnly.join(', ') : '(无)')
