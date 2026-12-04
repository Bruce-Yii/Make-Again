// 把 3/4/5 三个包的内容，填进最新包的「收藏-主界面」
//
// 做法：原包在 MA_CARDS 的 return 里暴露四个切片方法，
// 我们直接把那段 return 换成返回真实内容。
// 比在外部打补丁可靠——MA_CARDS 是块级作用域，外部改不到。
const fs = require('fs')
const path = require('path')

const SRC = path.resolve(__dirname, '../_inspect')
const OUT = path.resolve(__dirname, '../本地原型')

// ---------- 1. 信箱的 5 封信 ----------
function readMailbox() {
  const html = fs.readFileSync(path.join(SRC, 'z3/Make-Again-信箱.html'), 'utf8')
  const m = html.match(/if\(!st\.inbox\)st\.inbox=(\[[\s\S]*?\]);/)
  if (!m) return []
  try {
    const list = eval('(' + m[1] + ')')
    return list.map(l => ({ from: l.from, to: l.to, date: l.date, body: l.body }))
  } catch (e) { return [] }
}

// ---------- 2. 照片墙的 37 项（Puppeteer 抓的实际数据） ----------
const WALL_ITEMS = [
  { k: 'paper', title: '伊丽莎白' },
  { k: 'paper', title: '紫藤花开' },
  { k: 'paper', title: '海边列车' },
  { k: 'paper', title: '月亮在海上' },
  { k: 'paper', title: '压花卡' },
  { k: 'photo', title: '初雪' },
  { k: 'paper', title: '贝壳邮票' },
  { k: 'photo', title: '小麦岛的落日' },
  { k: 'photo', title: '跨年夜' },
  { k: 'photo', title: '银河' },
  { k: 'obj', title: '老房子的钥匙' },
  { k: 'photo', title: '雾里的湖' },
  { k: 'photo', title: '粉月亮' },
  { k: 'photo', title: '四季' },
  { k: 'photo', title: '热气球' }
]

// ---------- 3. 时光相册的 7 本书 ----------
function readAlbum() {
  const html = fs.readFileSync(path.join(SRC, 'z2/Make-Again-时光相册与时光小屋/源码/album/template.html'), 'utf8')
  const m = html.match(/const BOOKS=\[([\s\S]*?)\];/)
  if (!m) return []
  const books = []
  const re = /\{id:'(\w+)',kind:'(\w+)',(?:en:'([^']*)',)?name:'([^']*)',sub:'([^']*)',days:'([^']*)'/g
  let mm
  while ((mm = re.exec(m[1])) !== null) {
    books.push({ id: mm[1], kind: mm[2], en: mm[3] || '', name: mm[4], sub: mm[5], days: mm[6] })
  }
  return books
}

const letters = readMailbox()
const books = readAlbum()
const photos = WALL_ITEMS.filter(x => x.k === 'photo')
const keepsakes = WALL_ITEMS.filter(x => x.k === 'obj' || x.k === 'paper')

console.log(`信件 ${letters.length} 封 / 物品 ${keepsakes.length} 件 / 照片 ${photos.length} 张 / 记忆 ${books.length} 段`)

// ---------- 4. 构造替换后的 return 语句 ----------
const letterArr = letters.map(l => ({
  title: l.from,
  desc: (l.body || '').split('\n').filter(Boolean)[0] || '',
  cat: '信件',
  loc: l.to,
  time: l.date
}))

const itemArr = keepsakes.map(k => ({
  title: k.title,
  desc: k.k === 'obj' ? '物件' : '纸片',
  cat: '物品',
  loc: '',
  time: ''
}))

const photoArr = photos.map(p => ({
  title: p.title,
  desc: '',
  cat: '照片',
  loc: '',
  time: ''
}))

const memoryArr = books.map(b => ({
  title: b.name,
  desc: b.sub,
  cat: '记忆',
  loc: b.days,
  time: ''
}))

// 原包的 letters 返回 [null, ...] —— 第一个 null 会被 mk() 过滤掉，
// 然后 buildData 再插入「主创的信」。这里保持同样结构。
const newReturn = `return {
    letters: () => [null, ...${JSON.stringify(letterArr)}],
    items: () => ${JSON.stringify(itemArr)},
    photos: () => ${JSON.stringify(photoArr)},
    memories: () => ${JSON.stringify(memoryArr)}
  }`

// ---------- 5. 替换 ----------
let folderApp = fs.readFileSync(path.join(SRC, 'z4/源代码/scripts/folder-app.html'), 'utf8')

const oldReturn = 'return { letters: () => [null, ...L.slice(0, 3)], items: () => L.slice(3, 7), photos: () => L.slice(7, 11), memories: () => L.slice(11, 15) }'

if (!folderApp.includes(oldReturn)) {
  console.error('找不到原来的 return 语句，无法替换')
  process.exit(1)
}

folderApp = folderApp.replace(oldReturn, newReturn)

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, '收藏-融合版-内部.html'), folderApp, 'utf8')
console.log(`内部页: ${Math.round(folderApp.length / 1024)}KB`)
console.log('已替换 MA_CARDS 的 return')
