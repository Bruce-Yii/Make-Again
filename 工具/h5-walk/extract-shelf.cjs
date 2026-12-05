const fs = require('fs')
const src = fs.readFileSync(process.argv[2], 'utf8')

// page.js 形如：
//   // 注释
//   module.exports = "<!DOCTYPE html>...";
const marker = 'module.exports'
const mi = src.indexOf(marker)
if (mi < 0) { console.error('no module.exports'); process.exit(1) }
const eq = src.indexOf('=', mi)
const start = src.indexOf('"', eq)
const end = src.lastIndexOf('"')
const literal = src.slice(start, end + 1)
const html = JSON.parse(literal)

fs.writeFileSync(process.argv[3], html, 'utf8')
console.log('decoded html length:', html.length)
console.log('starts with:', JSON.stringify(html.slice(0, 60)))
console.log('has <script>:', html.includes('<script>'))
console.log('has maOpenPkg:', html.includes('maOpenPkg'))
console.log('mk has a:', /const mk=list=>[^\n]*\ba:/.test(html))
console.log('mk line:', (html.match(/const mk=list=>[^\n]*/) || ['?'])[0])
