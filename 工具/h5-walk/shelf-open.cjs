const fs = require('fs')
const html = fs.readFileSync(process.argv[2], 'utf8')

function show(label, needle, before, after, nth = 0) {
  let i = -1
  for (let k = 0; k <= nth; k++) i = html.indexOf(needle, i + 1)
  console.log('\n========== ' + label + ' ==========')
  if (i < 0) { console.log('(not found)'); return }
  console.log(html.slice(Math.max(0, i - before), i + after))
}

show('openFolder', 'function openFolder', 200, 1600)
show('closeFolder', 'function closeFolder', 100, 900)
show('mode= assignment / mode variable', 'let mode', 300, 400)
show('wireScroll', 'function wireScroll', 100, 1500)
show('pointerdown handler', "addEventListener('pointerdown'", 300, 700)
show('pressDown', 'function pressDown', 100, 700)
show('cards visible style / .card css', '.card{', 100, 700)
show('inner clip css', '.inner{', 200, 500)
show('scroller css', '.scroller{', 100, 400)
