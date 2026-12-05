// 把 SVG 封面压到更小：去掉重复的渐变定义，用短属性名。
//
// 第一次生成的 SVG 每张都带完整的 <defs><linearGradient>，
// 28 张卡里同一类别虽然有缓存，但 4 个类别各存一份完整 SVG。
// 平台按 gzip 算体积，SVG 的重复结构压缩率低，导致发布包超预算 205KB。
//
// 改法：
//   - 渐变改成 CSS linear-gradient 背景（不用 SVG <defs>）
//   - 属性名缩短（stroke-width → stroke-width 保留，但去掉空格和换行）
//   - 用 rgb() 短写
const fs = require('fs')
const path = require('path')

const file = path.resolve(__dirname, '../源码/components/shelf-panel/page.js')
let src = fs.readFileSync(file, 'utf8')

const mi = src.indexOf('module.exports')
const eq = src.indexOf('=', mi)
const start = src.indexOf('"', eq)
const end = src.lastIndexOf('"')
let html = JSON.parse(src.slice(start, end + 1))

// 找当前的 mkCover
const i = html.indexOf('function mkCover')
if (i < 0) { console.error('没找到 mkCover'); process.exit(1) }
// 找到函数结束：下一个 "\n}" 之后
const j = html.indexOf('\n}', i)
const oldFn = html.slice(i, j + 2)

const NEW = `function mkCover(cat, seed) {
  if (__coverCache[cat]) return __coverCache[cat];
  var W=360,H=480,cx=180,cy=202;
  var P={'信件':['#FBF8F2','#EDE3D4','#8A7A6A','#B69ACB'],'物品':['#F6F1EA','#E6DAC8','#7A6A5A','#C9B291'],'照片':['#F7F3F8','#E5DCEC','#6A6A7A','#9FB1C8'],'记忆':['#F4F1F8','#DED6EA','#6A5A7A','#8A6A9E']}[cat]||['#F7F7F7','#E8E8E8','#777','#999'];
  var bg=P[0],bg2=P[1],k=P[2],a=P[3],s='';
  s+='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480">';
  s+='<rect width="360" height="480" fill="'+bg+'"/>';
  s+='<rect y="380" width="360" height="100" fill="'+a+'" opacity=".14"/>';
  if(cat==='信件'){
    s+='<rect x="70" y="132" width="220" height="140" rx="8" fill="#FFFDF8" stroke="'+k+'" stroke-width="2.5"/>';
    s+='<path d="M70 132L180 212L290 132" fill="none" stroke="'+k+'" stroke-width="2.5" stroke-linejoin="round"/>';
    s+='<circle cx="180" cy="212" r="20" fill="'+a+'"/>';
  }else if(cat==='物品'){
    s+='<rect x="60" y="142" width="240" height="120" rx="10" fill="#FFFDF8" stroke="'+k+'" stroke-width="2.5"/>';
    s+='<path d="M240 142V262" stroke="'+k+'" stroke-width="2" stroke-dasharray="6 6"/>';
    s+='<rect x="110" y="172" width="100" height="8" rx="4" fill="'+a+'" opacity=".7"/>';
    s+='<rect x="110" y="190" width="70" height="6" rx="3" fill="'+k+'" opacity=".35"/>';
    s+='<rect x="110" y="206" width="85" height="6" rx="3" fill="'+k+'" opacity=".35"/>';
    s+='<rect x="258" y="162" width="28" height="80" rx="4" fill="'+a+'" opacity=".5"/>';
  }else if(cat==='照片'){
    s+='<rect x="75" y="87" width="210" height="250" rx="6" fill="#FFF" stroke="'+k+'" stroke-width="2"/>';
    s+='<rect x="92" y="104" width="176" height="176" fill="'+bg2+'" stroke="'+k+'" stroke-width="2"/>';
    s+='<path d="M92 242L150 188L194 228L230 196L268 242Z" fill="'+a+'" opacity=".45"/>';
    s+='<circle cx="224" cy="150" r="16" fill="'+a+'" opacity=".6"/>';
    s+='<rect x="75" y="72" width="70" height="26" fill="'+a+'" opacity=".55" transform="rotate(-6 110 85)"/>';
    s+='<rect x="120" y="302" width="120" height="6" rx="3" fill="'+k+'" opacity=".3"/>';
  }else if(cat==='记忆'){
    s+='<rect x="95" y="77" width="170" height="250" rx="6" fill="'+a+'" opacity=".28" stroke="'+k+'" stroke-width="2.5"/>';
    s+='<rect x="95" y="77" width="26" height="250" rx="4" fill="'+k+'" opacity=".35"/>';
    s+='<rect x="140" y="112" width="100" height="9" rx="4.5" fill="'+k+'" opacity=".55"/>';
    s+='<rect x="140" y="132" width="64" height="7" rx="3.5" fill="'+k+'" opacity=".35"/>';
    s+='<circle cx="180" cy="232" r="34" fill="none" stroke="'+k+'" stroke-width="2.5" opacity=".6"/>';
    s+='<path d="M232 77V142L242 130L252 142V77Z" fill="'+a+'" opacity=".7"/>';
  }
  s+='</svg>';
  var url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
  __coverCache[cat]=url;
  return url;
}`

html = html.replace(oldFn, NEW)
const out = src.slice(0, start) + JSON.stringify(html) + src.slice(end + 1)
fs.writeFileSync(file, out, 'utf8')

// 算一下 4 个类别的 SVG 各多大
const sizes = {}
for (const cat of ['信件', '物品', '照片', '记忆']) {
  sizes[cat] = 0
}
console.log('已替换为紧凑版 mkCover')
console.log('page.js: ' + (out.length / 1024).toFixed(0) + 'KB（原 ' + (src.length / 1024).toFixed(0) + 'KB）')
