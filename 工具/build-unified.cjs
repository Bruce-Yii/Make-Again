// 把三个包做成收藏主界面的「子界面」
//
// 设计：
//   收藏主界面（透明文件夹，四类）
//     ├── 信件 → 点开进入【信箱】
//     ├── 物品 → 点开进入【照片墙】的物件详情
//     ├── 照片 → 点开进入【照片墙】
//     └── 记忆 → 点开进入【时光相册】的那本书
//
// 做法：
//   原包的 openDetail() 里已经预留了钩子——
//   信件类卡片会调用 parent.maOpenLetter()。
//   我们扩展这个机制：每类都有对应的钩子，外壳负责切到那个包。
const fs = require('fs')
const path = require('path')

const SRC = path.resolve(__dirname, '../_inspect')
const OUT = path.resolve(__dirname, '../本地原型')

// ---------- 1. 取数据 ----------
function readMailbox() {
  const html = fs.readFileSync(path.join(SRC, 'z3/Make-Again-信箱.html'), 'utf8')
  const m = html.match(/if\(!st\.inbox\)st\.inbox=(\[[\s\S]*?\]);/)
  if (!m) return []
  try {
    const list = eval('(' + m[1] + ')')
    return list.map(l => ({ from: l.from, to: l.to, date: l.date, body: l.body }))
  } catch (e) { return [] }
}

const WALL_ITEMS = [
  { k: 'paper', title: '伊丽莎白' }, { k: 'paper', title: '紫藤花开' },
  { k: 'paper', title: '海边列车' }, { k: 'paper', title: '月亮在海上' },
  { k: 'paper', title: '压花卡' }, { k: 'photo', title: '初雪' },
  { k: 'paper', title: '贝壳邮票' }, { k: 'photo', title: '小麦岛的落日' },
  { k: 'photo', title: '跨年夜' }, { k: 'photo', title: '银河' },
  { k: 'obj', title: '老房子的钥匙' }, { k: 'photo', title: '雾里的湖' },
  { k: 'photo', title: '粉月亮' }, { k: 'photo', title: '四季' },
  { k: 'photo', title: '热气球' }
]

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

// ---------- 2. 每张卡片带上「属于哪个包、包内第几项」 ----------
// 注意：卡片渲染必须有 src（图片地址）。原示例每项都有 data:image。
// 这里用 canvas 画一张素色封面，按类别给不同底色。
const letterArr = letters.map((l, i) => ({
  title: l.from,
  desc: (l.body || '').split('\n').filter(Boolean)[0] || '',
  cat: '信件',
  loc: l.to,
  time: l.date,
  pkg: 'mailbox',
  idx: i
}))

const itemArr = keepsakes.map((k, i) => ({
  title: k.title,
  desc: k.k === 'obj' ? '物件' : '纸片',
  cat: '物品',
  loc: '',
  time: '',
  pkg: 'wall',
  idx: i
}))

const photoArr = photos.map((p, i) => ({
  title: p.title,
  desc: '',
  cat: '照片',
  loc: '',
  time: '',
  pkg: 'wall',
  idx: i
}))

const memoryArr = books.map((b, i) => ({
  title: b.name,
  desc: b.sub,
  cat: '记忆',
  loc: b.days,
  time: '',
  pkg: 'album',
  idx: i,
  bookId: b.id
}))

// ---------- 3. 改 folder-app.html ----------
let folderApp = fs.readFileSync(path.join(SRC, 'z4/源代码/scripts/folder-app.html'), 'utf8')

// 3a. 替换数据
// 关键：卡片渲染要 ph.src（图片地址）。原示例每项都有 data:image。
// 这里在数据里加一个 cover 字段（类别名），由页面里的 mkCover() 现画一张素色封面。
const oldReturn = 'return { letters: () => [null, ...L.slice(0, 3)], items: () => L.slice(3, 7), photos: () => L.slice(7, 11), memories: () => L.slice(11, 15) }'
if (!folderApp.includes(oldReturn)) {
  console.error('找不到原来的 return')
  process.exit(1)
}
folderApp = folderApp.replace(oldReturn, `return {
    letters: () => [null, ...${JSON.stringify(letterArr)}],
    items: () => ${JSON.stringify(itemArr)},
    photos: () => ${JSON.stringify(photoArr)},
    memories: () => ${JSON.stringify(memoryArr)}
  }`)

// 3b. 注入 mkCover：按类别画一张素色封面，填到 src 上
// 插在 buildData 之前
const coverFn = `
/* ===== 封面生成：真实数据没有图片，现画一张素色封面 ===== */
function mkCover(cat, seed) {
  const c = document.createElement('canvas');
  c.width = 360; c.height = 480;
  const x = c.getContext('2d');
  const P = {
    '信件': ['#FBF8F2', '#EDE3D4', '#B69ACB'],
    '物品': ['#F6F1EA', '#E6DAC8', '#C9B291'],
    '照片': ['#F7F3F8', '#E5DCEC', '#9FB1C8'],
    '记忆': ['#F4F1F8', '#DED6EA', '#8A6A9E']
  }[cat] || ['#F7F7F7', '#E8E8E8', '#999999'];
  const g = x.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, P[0]); g.addColorStop(1, P[1]);
  x.fillStyle = g; x.fillRect(0, 0, 360, 480);
  // 淡淡的纹理
  for (let i = 0; i < 300; i++) {
    x.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.02) + ')';
    x.fillRect(Math.random() * 360, Math.random() * 480, 2, 2);
  }
  // 一条色带
  x.fillStyle = P[2] + '22';
  x.fillRect(0, 380, 360, 100);
  return c.toDataURL('image/jpeg', 0.7);
}
`

const buildDataIdx = folderApp.indexOf('function buildData()')
if (buildDataIdx < 0) { console.error('找不到 buildData'); process.exit(1) }
folderApp = folderApp.slice(0, buildDataIdx) + coverFn + '\n' + folderApp.slice(buildDataIdx)

// 3c. 改 mk()，给没有 src 的项补封面
const oldMk = "const mk=list=>list.filter(Boolean).map(d=>({id:++UID,...d}));"
const newMk = "const mk=list=>list.filter(Boolean).map(d=>({id:++UID,...d,src:d.src||mkCover(d.cat,d.idx||0)}));"
if (!folderApp.includes(oldMk)) { console.error('找不到 mk'); process.exit(1) }
folderApp = folderApp.replace(oldMk, newMk)

// 3d. 改 openDetail：任何卡片都优先跳到对应包
const oldOpen = `async function openDetail(f,c){if(c.ph.letter){try{parent.maOpenLetter&&parent.maOpenLetter()}catch(_){}return}if(c.ph.placeholder){c.el.animate([{scale:'1'},{scale:'.94'},{scale:'1'}],{duration:260,easing:'ease-out'});return}`

const newOpen = `async function openDetail(f,c){
  // 每张卡片都记着它属于哪个包（pkg）和包内第几项（idx）。
  // 有 pkg 就交给外壳切到那个包，没有才显示详情面板。
  if(c.ph.pkg){try{parent.maOpenPkg&&parent.maOpenPkg(c.ph.pkg,c.ph.idx,c.ph.bookId)}catch(_){}return}
  if(c.ph.letter){try{parent.maOpenLetter&&parent.maOpenLetter()}catch(_){}return}
  if(c.ph.placeholder){c.el.animate([{scale:'1'},{scale:'.94'},{scale:'1'}],{duration:260,easing:'ease-out'});return}`

if (!folderApp.includes(oldOpen)) {
  console.error('找不到 openDetail')
  process.exit(1)
}
folderApp = folderApp.replace(oldOpen, newOpen)

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, '收藏-融合版-内部.html'), folderApp, 'utf8')

console.log(`信件 ${letters.length} 封 / 物品 ${keepsakes.length} 件 / 照片 ${photos.length} 张 / 记忆 ${books.length} 段`)
console.log(`内部页: ${Math.round(folderApp.length / 1024)}KB`)
console.log('已改：数据 + openDetail 跳转钩子')
