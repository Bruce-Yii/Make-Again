const fs = require('fs')
const html = fs.readFileSync(process.argv[2], 'utf8')
function show(label, needle, before, after, nth = 0) {
  let i = -1
  for (let k = 0; k <= nth; k++) i = html.indexOf(needle, i + 1)
  console.log('\n========== ' + label + ' ==========')
  if (i < 0) { console.log('(not found)'); return }
  console.log(html.slice(Math.max(0, i - before), i + after))
}
show('pointerup handler', "addEventListener('pointerup'", 100, 1800)
show('renderTrans', 'function renderTrans', 100, 1400)
show('onCenterFolder use', 'onCenterFolder', 400, 200, 1)
show('G() geometry', 'function G()', 100, 1400)
show('initial mode', "mode='home'", 400, 400)
show('mode decl', 'mode=', 300, 300, 0)
show('boot / init at end', 'renderPages(', 300, 600)
