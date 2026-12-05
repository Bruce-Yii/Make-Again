const fs = require('fs')
const html = fs.readFileSync(process.argv[2], 'utf8')
function show(label, needle, before, after, nth = 0) {
  let i = -1
  for (let k = 0; k <= nth; k++) i = html.indexOf(needle, i + 1)
  console.log('\n========== ' + label + ' ==========')
  if (i < 0) { console.log('(not found)'); return }
  console.log(html.slice(Math.max(0, i - before), i + after))
}
show('layoutGrid', 'function layoutGrid', 100, 1500)
show('layoutCards full', 'function layoutCards', 50, 2200)
show('restPose', 'function restPose', 50, 1400)
show('poseCard', 'function poseCard', 50, 900)
show('prepTrans', 'function prepTrans', 50, 900)
show('cardTick', 'function cardTick', 50, 1200)
show('renderPages', 'function renderPages', 50, 1400)
