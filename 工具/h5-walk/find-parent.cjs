const fs = require('fs')
const mb = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html', 'utf8')

function ctx(needle, before, after, label) {
  let i = -1
  const hits = []
  while ((i = mb.indexOf(needle, i + 1)) >= 0) {
    hits.push(i)
  }
  console.log('\n=== ' + (label || needle) + ' (' + hits.length + ' 处) ===')
  hits.forEach((h, k) => {
    console.log('\n[' + (k + 1) + '] @' + h + ':')
    console.log(mb.slice(Math.max(0, h - before), h + after).replace(/\s+/g, ' '))
  })
}

ctx('parent.', 300, 300)
ctx('top.', 250, 250)
ctx('scrollTo', 250, 250)
ctx('localStorage', 200, 300)
ctx('getComputedStyle', 200, 250)
