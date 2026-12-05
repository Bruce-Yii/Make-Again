const fs = require('fs')
const path = require('path')
const dir = 'D:/12412/AppData/Local/Temp/ma-pkgs'

// QMuse 拦的是 AlipayJSBridge JSAPI。信箱撕封条时可能调了什么。
// 候选：localStorage 写入、history、window.open、navigator、devicePixelRatio、alert/confirm
for (const name of ['pkg-mailbox', 'pkg-wall', 'pkg-album']) {
  const html = fs.readFileSync(path.join(dir, name + '.html'), 'utf8')
  console.log('\n########## ' + name + ' ##########')
  const probes = {
    'localStorage.setItem': /localStorage\.setItem/g,
    'localStorage.getItem': /localStorage\.getItem/g,
    'localStorage.removeItem': /localStorage\.removeItem/g,
    'history.pushState': /history\.(pushState|replaceState)/g,
    'location.': /location\.(href|assign|replace|reload)/g,
    'window.open': /window\.open/g,
    'alert/confirm/prompt': /\b(alert|confirm|prompt)\s*\(/g,
    'navigator.': /navigator\.[a-zA-Z]+/g,
    'document.cookie': /document\.cookie/g,
    'fetch(': /\bfetch\s*\(/g,
    'XMLHttpRequest': /XMLHttpRequest/g,
    'postMessage': /postMessage/g,
    'parent.': /\bparent\./g,
    'top.': /\btop\./g,
    'self.': /\bself\./g,
    'window.parent': /window\.parent/g,
    'importScripts': /importScripts/g,
    'new Worker': /new Worker/g,
    'matchMedia': /matchMedia/g,
    'getComputedStyle': /getComputedStyle/g,
    'requestFullscreen': /requestFullscreen/g,
    'scrollTo': /scrollTo/g,
    'vibrate': /vibrate/g,
    'share': /\.share\s*\(/g,
    'clipboard': /clipboard/g
  }
  for (const [label, re] of Object.entries(probes)) {
    const m = html.match(re)
    if (m && m.length) {
      const uniq = [...new Set(m.map((x) => x.trim()))]
      console.log('  ' + label + ': ' + m.length + '  [' + uniq.slice(0, 6).join(', ') + ']')
    }
  }
}

// 重点：撕封条 tear() 函数里做了什么
console.log('\n\n########## 信箱 tear() 全文 ##########')
const mb = fs.readFileSync(path.join(dir, 'pkg-mailbox.html'), 'utf8')
let i = mb.indexOf('function tear')
if (i < 0) i = mb.indexOf('tear=')
if (i < 0) i = mb.indexOf('const tear')
console.log(mb.slice(Math.max(0, i - 200), i + 2200).replace(/\s+/g, ' '))

console.log('\n\n########## 撕封条时的 save() ##########')
const si = mb.indexOf('function save')
console.log(mb.slice(si, si + 500).replace(/\s+/g, ' '))

console.log('\n\n########## openLetter 全文 ##########')
const oi = mb.indexOf('async function openLetter')
console.log(mb.slice(oi, oi + 2600).replace(/\s+/g, ' '))
