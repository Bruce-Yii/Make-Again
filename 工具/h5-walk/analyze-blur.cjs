const fs = require('fs')
const html = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-live-check/shelf.html', 'utf8')

// 1. 卡片 img 的加载时机：有没有等 onload 才显示
console.log('=== 卡片的 img 相关 CSS ===')
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
for (const sel of ['.cclip img', '.cclip', '.card img', '.card']) {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = css.match(new RegExp('(?:^|\\}|\\n)\\s*' + esc + '\\s*\\{[^}]*\\}', 'g'))
  console.log('\n' + sel + ':')
  console.log(m ? m.join('\n').slice(0, 700) : '(none)')
}

// 2. 照片墙包里的图片尺寸：压缩到 130px 后放大多大
console.log('\n\n=== 三个包的图片尺寸 ===')
for (const name of ['pkg-mailbox', 'pkg-wall', 'pkg-album']) {
  const h = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/' + name + '.html', 'utf8')
  // 从 base64 头部读 JPEG 尺寸
  const imgs = [...h.matchAll(/data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)/g)]
  let total = 0
  const sizes = []
  imgs.forEach((m) => {
    const b64 = m[2]
    total += b64.length
    try {
      const buf = Buffer.from(b64.slice(0, 2000), 'base64')
      // JPEG SOF0/SOF2 标记
      if (m[1] === 'jpeg') {
        for (let i = 0; i < buf.length - 9; i++) {
          if (buf[i] === 0xFF && (buf[i + 1] === 0xC0 || buf[i + 1] === 0xC2)) {
            sizes.push(buf[i + 7] * 256 + buf[i + 8] + 'x' + (buf[i + 5] * 256 + buf[i + 6]))
            break
          }
        }
      }
    } catch (_) {}
  })
  console.log('\n' + name + ':')
  console.log('  图片数: ' + imgs.length + '  总 base64: ' + Math.round(total / 1024) + 'KB')
  console.log('  尺寸样本: ' + sizes.slice(0, 12).join(', '))
}

// 3. 信箱里图片怎么用（放大多少倍）
console.log('\n\n=== 信箱里图片的显示尺寸 ===')
const mb = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html', 'utf8')
const mbcss = [...mb.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
// 信封/信纸的宽度
for (const sel of ['.ev', '.paper', '.pimg', '.env', '.strip', '#mbox', '.shell']) {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = mbcss.match(new RegExp('(?:^|\\}|\\n)\\s*' + esc + '\\s*\\{[^}]*\\}', 'g'))
  if (m) console.log('\n' + sel + ':\n' + m.join('\n').slice(0, 500))
}
console.log('\n\n=== 信箱 #app 宽度规则 ===')
const app = mbcss.match(/#app\s*\{[^}]*\}/g)
console.log(app ? app.join('\n') : '(none)')

// 4. 我注入的 PKG_PATCH 有没有影响图片
console.log('\n\n=== 当前注入的补丁 ===')
const sp = fs.readFileSync('D:/12412/作品库/Make Again/源码/components/shelf-panel/shelf-panel.js', 'utf8')
const pt = sp.match(/const PKG_PATCH = `([\s\S]*?)`/)
console.log(pt ? pt[1] : '(none)')
