const fs = require('fs')
const mb = fs.readFileSync('D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html', 'utf8')
const css = [...mb.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')

console.log('=== 全部 z-index 声明（按值排序） ===')
const zs = [...css.matchAll(/([^{}]+)\{[^}]*z-index:\s*(-?\d+)/g)].map((m) => ({ sel: m[1].trim().split('\n').pop().trim(), z: +m[2] }))
zs.sort((a, b) => b.z - a.z)
zs.forEach((x) => console.log('  ' + String(x.z).padStart(4) + '  ' + x.sel))

console.log('\n=== #rbg 规则 ===')
const rbg = css.match(/(?:^|\}|\n)\s*#rbg\s*\{[^}]*\}/g)
console.log(rbg ? rbg.join('\n') : '(none)')

console.log('\n=== .top 规则（顶栏） ===')
const top = css.match(/(?:^|\}|\n)\s*\.top\s*\{[^}]*\}/g)
console.log(top ? top.join('\n') : '(none)')

console.log('\n=== .foot 规则 ===')
const foot = css.match(/(?:^|\}|\n)\s*\.foot\s*\{[^}]*\}/g)
console.log(foot ? foot.join('\n') : '(none)')

console.log('\n=== .ibtn / #back 规则 ===')
const ibtn = css.match(/(?:^|\}|\n)\s*(?:\.ibtn|#back)[^{]*\{[^}]*\}/g)
console.log(ibtn ? ibtn.join('\n').slice(0, 800) : '(none)')

console.log('\n=== #read.on / #stack.on 相关 ===')
const ons = css.match(/[^{}]*\.on\s*\{[^}]*\}/g)
console.log(ons ? ons.join('\n').slice(0, 900) : '(none)')
