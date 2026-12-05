const fs = require('fs')
const html = fs.readFileSync(process.argv[2], 'utf8')
function show(label, needle, before, after, nth = 0) {
  let i = -1
  for (let k = 0; k <= nth; k++) i = html.indexOf(needle, i + 1)
  console.log('\n========== ' + label + ' ==========')
  if (i < 0) { console.log('(not found)'); return }
  console.log(html.slice(Math.max(0, i - before), i + after))
}
show('measure full', 'function measure()', 0, 1400)
show('measure callers', 'measure()', 200, 300, 1)
show('resize listener', "addEventListener('resize'", 200, 400)
show('boot tail', 'measure();', 800, 1200)
show('layoutPages callers', 'layoutPages()', 300, 300)
