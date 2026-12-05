const fs = require('fs')
const html = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html', 'utf8')

function show(label, needle, before, after, nth = 0) {
  let i = -1
  for (let k = 0; k <= nth; k++) i = html.indexOf(needle, i + 1)
  console.log('\n========== ' + label + ' ==========')
  if (i < 0) { console.log('(not found)'); return }
  console.log(html.slice(Math.max(0, i - before), i + after))
}

show('back 按钮 HTML', 'id="back"', 200, 300)
show('back 事件绑定', "$('#back')", 300, 1200)
show('back 事件绑定 2', "back.addEventListener", 300, 900)
show('back.onclick', "back.onclick", 300, 900)
show('back 变量', 'const back', 100, 500)
show('view 函数', 'function view', 100, 900)
show('closeRead / 收起信纸', 'closeRead', 300, 900)
show('goHome / 回首页', 'goHome', 200, 700)
show('#home 点击', "$('#home')", 300, 900)
show('#mbox 点击', "$('#mbox')", 300, 900)
show('openStack', 'function openStack', 100, 900)
