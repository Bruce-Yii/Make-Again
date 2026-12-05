// 精确算出平台会怎么压缩，替掉 Vite 的估算。
//
// 平台报 10031150 字节，Vite 报 gzip 9787KB + CSS 74KB + index 6KB ≈ 9867KB。
// 差 164KB。平台的 APC_COMPRESSED_ARTIFACTS 用的是压缩后的产物，
// 可能是 gzip level 不同，或者它压的是整个包而不是逐文件。
//
// 这里用 zlib 逐文件 gzip（level 9）算一遍，看和平台差多少。
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const dist = 'D:/12412/作品库/Make Again/h5-qmuse/dist'
const LIMIT = 9934464
const RESERVE = 65536

const files = []
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else files.push(p)
  }
}
walk(dist)

let totalGz9 = 0
let totalGz6 = 0
let totalRaw = 0
const rows = []
for (const f of files) {
  const buf = fs.readFileSync(f)
  const gz9 = zlib.gzipSync(buf, { level: 9 }).length
  const gz6 = zlib.gzipSync(buf, { level: 6 }).length
  totalGz9 += gz9
  totalGz6 += gz6
  totalRaw += buf.length
  rows.push({ name: path.relative(dist, f), raw: buf.length, gz9, gz6 })
}
rows.sort((a, b) => b.gz9 - a.gz9)

console.log('=== dist 文件（按 gzip-9 排序） ===')
rows.forEach((r) => {
  console.log('  ' + r.name.padEnd(30) + ' raw ' + (r.raw / 1024).toFixed(0).padStart(7) + 'KB  gz9 ' + (r.gz9 / 1024).toFixed(0).padStart(7) + 'KB  gz6 ' + (r.gz6 / 1024).toFixed(0).padStart(7) + 'KB')
})

console.log('\n=== 合计 ===')
console.log('  原始:  ' + totalRaw + ' (' + (totalRaw / 1024 / 1024).toFixed(2) + 'MB)')
console.log('  gz9:   ' + totalGz9 + ' (' + (totalGz9 / 1024 / 1024).toFixed(2) + 'MB)')
console.log('  gz6:   ' + totalGz6 + ' (' + (totalGz6 / 1024 / 1024).toFixed(2) + 'MB)')
console.log('  预算:  ' + LIMIT + ' (含保留 ' + RESERVE + ')')
console.log('  平台报: 10031150')
console.log('\n  gz9 和平台差: ' + (10031150 - totalGz9))
console.log('  gz6 和平台差: ' + (10031150 - totalGz6))
console.log('  gz9 超预算: ' + (totalGz9 - LIMIT))
console.log('  需要再减: ' + (10031150 - LIMIT) + ' 字节 = ' + Math.ceil((10031150 - LIMIT) / 1024) + 'KB')
