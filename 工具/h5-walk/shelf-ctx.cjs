const fs = require('fs')
const html = fs.readFileSync(process.argv[2], 'utf8')
function ctx(needle, before = 600, after = 900, label = '') {
  const i = html.indexOf(needle)
  console.log('\n========== ' + (label || needle) + ' ==========')
  if (i < 0) { console.log('(not found)'); return }
  console.log(html.slice(Math.max(0, i - before), i + after))
}
ctx("addEventListener('click'", 700, 700, 'click binding')
ctx("className='card'", 300, 900, 'card element')
ctx("mkCover", 200, 600, 'mkCover')
ctx('MA_CARDS', 100, 2500, 'MA_CARDS')
