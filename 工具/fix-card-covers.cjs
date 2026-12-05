// 给收藏页的卡片画真实封面，替换原来的纯色渐变。
//
// 原来 mkCover() 画的是 360x480 的纯色渐变（物品 #F6F1EA→#E6DAC8 等），
// 卡片显示 172x229 —— 27 张卡看起来全是白板，必须点进去才看到内容。
// 而且每张卡都现场 canvas + toDataURL('image/jpeg', 0.7)，
// 28 次 360x480 导出同步阻塞主线程，手机上收藏页要卡几秒。
//
// 改成：按类别画有内容的 SVG 封面（票根 / 拍立得 / 书脊 / 信封），
// 直接内联成 data:image/svg+xml，不占 canvas、不用解码 JPEG。
// 同一类别只画一次并缓存，28 张卡只画 4 次。
const fs = require('fs')
const path = require('path')

const file = path.resolve(__dirname, '../源码/components/shelf-panel/page.js')
let src = fs.readFileSync(file, 'utf8')

// page.js 是 module.exports = "..." 的形式，要先解码再改
const mi = src.indexOf('module.exports')
const eq = src.indexOf('=', mi)
const start = src.indexOf('"', eq)
const end = src.lastIndexOf('"')
let html = JSON.parse(src.slice(start, end + 1))

const OLD = `function mkCover(cat, seed) {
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
}`

const NEW = `// 卡片封面：按类别画有内容的 SVG，内联成 data URI。
// 不用 canvas + toDataURL：28 张卡就是 28 次 360x480 导出，
// 同步阻塞主线程，手机上收藏页要卡几秒。
// SVG 是矢量，缩到 172x229 不糊；同一类别只生成一次。
var __coverCache = {};
function mkCover(cat, seed) {
  if (__coverCache[cat]) return __coverCache[cat];
  var W = 360, H = 480;
  var P = {
    '信件': { bg: ['#FBF8F2', '#EDE3D4'], ink: '#8A7A6A', acc: '#B69ACB' },
    '物品': { bg: ['#F6F1EA', '#E6DAC8'], ink: '#7A6A5A', acc: '#C9B291' },
    '照片': { bg: ['#F7F3F8', '#E5DCEC'], ink: '#6A6A7A', acc: '#9FB1C8' },
    '记忆': { bg: ['#F4F1F8', '#DED6EA'], ink: '#6A5A7A', acc: '#8A6A9E' }
  }[cat] || { bg: ['#F7F7F7', '#E8E8E8'], ink: '#777777', acc: '#999999' };
  var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">';
  s += '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">';
  s += '<stop offset="0" stop-color="' + P.bg[0] + '"/><stop offset="1" stop-color="' + P.bg[1] + '"/>';
  s += '</linearGradient></defs>';
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#g)"/>';
  var cx = W / 2, cy = H * 0.42;
  if (cat === '信件') {
    // 信封：信封体 + 封口折线 + 火漆
    s += '<rect x="' + (cx - 110) + '" y="' + (cy - 70) + '" width="220" height="140" rx="8" fill="#FFFDF8" stroke="' + P.ink + '" stroke-width="2.5"/>';
    s += '<path d="M' + (cx - 110) + ' ' + (cy - 70) + ' L' + cx + ' ' + (cy + 10) + ' L' + (cx + 110) + ' ' + (cy - 70) + '" fill="none" stroke="' + P.ink + '" stroke-width="2.5" stroke-linejoin="round"/>';
    s += '<circle cx="' + cx + '" cy="' + (cy + 10) + '" r="20" fill="' + P.acc + '"/>';
    s += '<circle cx="' + cx + '" cy="' + (cy + 10) + '" r="20" fill="none" stroke="#FFF" stroke-width="1.5" opacity=".5"/>';
  } else if (cat === '物品') {
    // 票根：带齿孔的票面 + 虚线副券
    s += '<rect x="' + (cx - 120) + '" y="' + (cy - 60) + '" width="240" height="120" rx="10" fill="#FFFDF8" stroke="' + P.ink + '" stroke-width="2.5"/>';
    s += '<path d="M' + (cx + 60) + ' ' + (cy - 60) + ' L' + (cx + 60) + ' ' + (cy + 60) + '" stroke="' + P.ink + '" stroke-width="2" stroke-dasharray="6 6"/>';
    for (var i = 0; i < 5; i++) {
      s += '<circle cx="' + (cx - 100) + '" cy="' + (cy - 36 + i * 18) + '" r="5" fill="' + P.bg[1] + '" stroke="' + P.ink + '" stroke-width="1.5"/>';
    }
    s += '<rect x="' + (cx - 70) + '" y="' + (cy - 30) + '" width="100" height="8" rx="4" fill="' + P.acc + '" opacity=".7"/>';
    s += '<rect x="' + (cx - 70) + '" y="' + (cy - 12) + '" width="70" height="6" rx="3" fill="' + P.ink + '" opacity=".35"/>';
    s += '<rect x="' + (cx - 70) + '" y="' + (cy + 4) + '" width="85" height="6" rx="3" fill="' + P.ink + '" opacity=".35"/>';
    s += '<rect x="' + (cx + 78) + '" y="' + (cy - 40) + '" width="28" height="80" rx="4" fill="' + P.acc + '" opacity=".5"/>';
  } else if (cat === '照片') {
    // 拍立得：白边相纸 + 取景框 + 胶带
    s += '<rect x="' + (cx - 105) + '" y="' + (cy - 115) + '" width="210" height="250" rx="6" fill="#FFFFFF" stroke="' + P.ink + '" stroke-width="2" opacity=".95"/>';
    s += '<rect x="' + (cx - 88) + '" y="' + (cy - 98) + '" width="176" height="176" fill="' + P.bg[1] + '" stroke="' + P.ink + '" stroke-width="2"/>';
    s += '<path d="M' + (cx - 88) + ' ' + (cy + 40) + ' L' + (cx - 30) + ' ' + (cy - 14) + ' L' + (cx + 14) + ' ' + (cy + 26) + ' L' + (cx + 50) + ' ' + (cy - 6) + ' L' + (cx + 88) + ' ' + (cy + 40) + ' Z" fill="' + P.acc + '" opacity=".45"/>';
    s += '<circle cx="' + (cx + 44) + '" cy="' + (cy - 52) + '" r="16" fill="' + P.acc + '" opacity=".6"/>';
    s += '<rect x="' + (cx - 105) + '" y="' + (cy - 130) + '" width="70" height="26" fill="' + P.acc + '" opacity=".55" transform="rotate(-6 ' + cx + ' ' + (cy - 117) + ')"/>';
    s += '<rect x="' + (cx - 60) + '" y="' + (cy + 100) + '" width="120" height="6" rx="3" fill="' + P.ink + '" opacity=".3"/>';
  } else if (cat === '记忆') {
    // 书：书脊 + 封面 + 书签带
    s += '<rect x="' + (cx - 85) + '" y="' + (cy - 125) + '" width="170" height="250" rx="6" fill="' + P.acc + '" opacity=".28" stroke="' + P.ink + '" stroke-width="2.5"/>';
    s += '<rect x="' + (cx - 85) + '" y="' + (cy - 125) + '" width="26" height="250" rx="4" fill="' + P.ink + '" opacity=".35"/>';
    s += '<rect x="' + (cx - 40) + '" y="' + (cy - 90) + '" width="100" height="9" rx="4.5" fill="' + P.ink + '" opacity=".55"/>';
    s += '<rect x="' + (cx - 40) + '" y="' + (cy - 70) + '" width="64" height="7" rx="3.5" fill="' + P.ink + '" opacity=".35"/>';
    s += '<circle cx="' + cx + '" cy="' + (cy + 30) + '" r="34" fill="none" stroke="' + P.ink + '" stroke-width="2.5" opacity=".6"/>';
    s += '<path d="M' + (cx - 20) + ' ' + (cy + 30) + ' L' + cx + ' ' + (cy + 12) + ' L' + (cx + 20) + ' ' + (cy + 30) + '" fill="none" stroke="' + P.ink + '" stroke-width="2.5" opacity=".6"/>';
    s += '<path d="M' + (cx + 52) + ' ' + (cy - 125) + ' L' + (cx + 52) + ' ' + (cy - 60) + ' L' + (cx + 62) + ' ' + (cy - 72) + ' L' + (cx + 72) + ' ' + (cy - 60) + ' L' + (cx + 72) + ' ' + (cy - 125) + ' Z" fill="' + P.acc + '" opacity=".7"/>';
  }
  // 底部标题条
  s += '<rect x="0" y="' + (H - 100) + '" width="' + W + '" height="100" fill="' + P.acc + '" opacity=".14"/>';
  s += '</svg>';
  var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  __coverCache[cat] = url;
  return url;
}`

if (!html.includes(OLD)) {
  console.error('没找到 mkCover 原文，page.js 可能已改过')
  process.exit(1)
}
html = html.replace(OLD, NEW)

// 写回 module.exports 形式
const out = src.slice(0, start) + JSON.stringify(html) + src.slice(end + 1)
fs.writeFileSync(file, out, 'utf8')
console.log('已替换 mkCover：纯色渐变 → 按类别画 SVG（信封/票根/拍立得/书）')
console.log('page.js 大小: ' + (out.length / 1024).toFixed(0) + 'KB')
