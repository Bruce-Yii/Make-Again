const fs = require('fs')
const html = fs.readFileSync(process.argv[2], 'utf8')
function show(label, needle, before, after, nth = 0) {
  let i = -1
  for (let k = 0; k <= nth; k++) i = html.indexOf(needle, i + 1)
  console.log('\n========== ' + label + ' ==========')
  if (i < 0) { console.log('(not found)'); return }
  console.log(html.slice(Math.max(0, i - before), i + after))
}
show('mk definition', 'function mk', 100, 1500)
show('mk usage', 'photos:mk(', 300, 500)
show('applyEdits / build folders', 'let folders', 200, 900)
show('card() cover fn tail', 'function card(kind', 200, 2200)
show('boot: buildPages call', 'buildPages()', 600, 400)
