#!/usr/bin/env node
/**
 * 修「收藏页卡片 0×0」阻塞。
 *
 * 根因：mk() 生成卡片数据时没给宽高比 a，layoutGrid() 用 ph.a 算尺寸
 * 得到 NaN，赋给 style.width 被浏览器丢弃，卡片全部 0×0，点不到，
 * 三个包因此进不去。
 *
 * 顺带把「主创的信」也走同一条兜底，避免以后再有卡片漏 a。
 *
 * 幂等：已经带 a 的不再改。
 */
const fs = require('fs')
const path = require('path')

const file = path.resolve(__dirname, '../源码/components/shelf-panel/page.js')
let src = fs.readFileSync(file, 'utf8')

const OLD = 'const mk=list=>list.filter(Boolean).map(d=>({id:++UID,...d,src:d.src||mkCover(d.cat,d.idx||0)}));'
const NEW = 'const mk=list=>list.filter(Boolean).map(d=>({id:++UID,a:d.a||0.75,...d,src:d.src||mkCover(d.cat,d.idx||0)}));'

if (src.includes(NEW)) {
  console.log('已是修复状态，跳过')
  process.exit(0)
}
if (!src.includes(OLD)) {
  console.error('没找到 mk() 定义，page.js 结构可能变了，需要人工确认')
  process.exit(1)
}

src = src.replace(OLD, NEW)
fs.writeFileSync(file, src, 'utf8')
console.log('已修：mk() 补上默认宽高比 a=0.75')
