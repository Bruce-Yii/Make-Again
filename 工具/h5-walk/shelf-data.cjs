const fs = require('fs')
const html = fs.readFileSync(process.argv[2], 'utf8')

// 找 MA_CARDS 的 return 语句
const i = html.indexOf('const MA_CARDS')
const j = html.indexOf('return {', i)
console.log('MA_CARDS at', i, 'return at', j)
const seg = html.slice(j, j + 20000)
// 逐条找 title / a / src 字段
const items = []
const re = /"title":\s*"([^"]{0,40})"/g
let m
while ((m = re.exec(seg)) !== null) items.push(m[1])
console.log('titles found:', items.length, items.slice(0, 30))

// 统计 a 字段
console.log('count of `"a":` in MA_CARDS segment:', (seg.match(/"a":/g) || []).length)
console.log('count of `"src":` in segment:', (seg.match(/"src":/g) || []).length)

// 打印 return 之后不含 base64 的骨架：把长字符串截断
const skeleton = seg.replace(/(data:image\/[a-z]+;base64,)[A-Za-z0-9+/=]{40,}/g, '$1<B64>')
console.log('\n--- MA_CARDS return skeleton (first 6000) ---')
console.log(skeleton.slice(0, 6000))
