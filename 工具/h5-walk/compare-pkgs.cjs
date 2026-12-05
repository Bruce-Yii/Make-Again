const fs = require('fs')

const cur = 'D:/12412/作品库/Make Again/源码/components/shelf-panel'
const bak = 'D:/12412/作品库/Make Again/本地原型/pkgs-backup'

function decode(file) {
  const src = fs.readFileSync(file, 'utf8')
  const mi = src.indexOf('module.exports')
  const eq = src.indexOf('=', mi)
  const start = src.indexOf('"', eq)
  const end = src.lastIndexOf('"')
  return JSON.parse(src.slice(start, end + 1))
}

for (const name of ['pkg-mailbox', 'pkg-wall', 'pkg-album']) {
  const curHtml = decode(cur + '/' + name + '.js')
  const bakPath = bak + '/' + name + '.html'
  if (!fs.existsSync(bakPath)) { console.log(name + ': backup 不存在'); continue }
  const bakHtml = fs.readFileSync(bakPath, 'utf8')

  const curImgs = [...curHtml.matchAll(/data:image\/(\w+);base64,([A-Za-z0-9+/=]+)/g)]
  const bakImgs = [...bakHtml.matchAll(/data:image\/(\w+);base64,([A-Za-z0-9+/=]+)/g)]

  const curBytes = curImgs.reduce((s, m) => s + m[2].length, 0)
  const bakBytes = bakImgs.reduce((s, m) => s + m[2].length, 0)

  // 统计格式
  const fmt = (list) => {
    const c = {}
    list.forEach((m) => { c[m[1]] = (c[m[1]] || 0) + 1 })
    return Object.entries(c).map(([k, v]) => k + ':' + v).join(' ')
  }

  console.log('\n=== ' + name + ' ===')
  console.log('  当前: ' + curHtml.length + ' 字符，图片 ' + curImgs.length + ' 张，base64 ' + Math.round(curBytes / 1024) + 'KB  [' + fmt(curImgs) + ']')
  console.log('  备份: ' + bakHtml.length + ' 字符，图片 ' + bakImgs.length + ' 张，base64 ' + Math.round(bakBytes / 1024) + 'KB  [' + fmt(bakImgs) + ']')
  console.log('  差异: 少了 ' + (bakImgs.length - curImgs.length) + ' 张图')

  // 备份里有没有内嵌的其它包（之前砍掉的）
  const hasMail = /信箱|mailbox/.test(bakHtml)
  const hasWall = /照片墙/.test(bakHtml)
  console.log('  备份含信箱引用: ' + hasMail + '  含照片墙引用: ' + hasWall)
}
