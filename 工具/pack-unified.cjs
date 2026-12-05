// 把三个包做成收藏主界面的「子界面」——外壳部分
//
// 收藏页（透明文件夹）
//   ├── 点信件 → 全屏打开【信箱】
//   ├── 点物品 → 全屏打开【照片墙】
//   ├── 点照片 → 全屏打开【照片墙】
//   └── 点记忆 → 全屏打开【时光相册】
//
// 实现：在外壳里加一个全屏 iframe 层，点卡片时把对应包写进去。
//
// 体积控制：三个包合起来 31MB，不能都内联。
// 做法是把它们放在同目录下的独立文件里，iframe 用 src 加载，浏览器按需取。
const fs = require('fs')
const path = require('path')

const SRC = path.resolve(__dirname, '../_inspect')
const OUT = path.resolve(__dirname, '../本地原型')

// ---------- 1. 把三个包复制到输出目录，并内联字体 ----------
fs.mkdirSync(OUT, { recursive: true })

// 字体：国内连不上 fonts.googleapis.com，会卡 12 秒再降级。
// 内联成 base64，断网也能用。
const fontCssPath = path.join(OUT, 'fonts/fonts.css')
const fontCss = fs.existsSync(fontCssPath) ? fs.readFileSync(fontCssPath, 'utf8') : ''

function inlineFonts(html) {
  if (!fontCss) return html
  let out = html
  out = out.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/g, '')
  out = out.replace(/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com"[^>]*>/g, '')
  out = out.replace(/<link href="https:\/\/fonts\.googleapis\.com[^"]*"[^>]*>/g, '')
  if (out.includes('</head>')) out = out.replace('</head>', `<style>\n${fontCss}\n</style>\n</head>`)
  return out
}

const copies = [
  ['z3/Make-Again-信箱.html', 'pkg-mailbox.html'],
  ['z1/照片墙/Make-Again-照片墙.html', 'pkg-wall.html'],
  ['z2/Make-Again-时光相册与时光小屋/Make-Again-时光相册.html', 'pkg-album.html']
]
for (const [from, to] of copies) {
  const src = path.join(SRC, from)
  const dst = path.join(OUT, to)
  const html = inlineFonts(fs.readFileSync(src, 'utf8'))
  fs.writeFileSync(dst, html, 'utf8')
  const left = (html.match(/fonts\.(googleapis|gstatic)\.com/g) || []).length
  console.log(`${to}: ${Math.round(Buffer.byteLength(html) / 1024 / 1024 * 10) / 10}MB  外链 ${left}`)
}

// ---------- 2. 外壳补丁 ----------
const patch = `
/* ===== 子界面：点开卡片时全屏打开对应的包 ===== */
(function () {
  // 三个包放在同目录下的独立文件里，iframe 用 src 加载
  const PKG = {
    mailbox: 'pkg-mailbox.html',
    wall: 'pkg-wall.html',
    album: 'pkg-album.html'
  };
  const TITLE = { mailbox: '信 箱', wall: '照 片 墙', album: '时 光 相 册' };

  let layer = null;
  function ensureLayer() {
    if (layer) return layer;
    layer = document.createElement('div');
    layer.id = 'maPkgLayer';
    layer.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#D9D2DF;display:none;flex-direction:column';
    layer.innerHTML =
      '<div style="flex:none;display:flex;align-items:center;gap:10px;padding:14px 16px;' +
      'background:rgba(217,210,223,.95);backdrop-filter:blur(12px);' +
      'border-bottom:1px solid rgba(74,61,88,.12)">' +
      '<button id="maPkgBack" style="border:1px solid rgba(74,61,88,.25);border-radius:999px;' +
      'background:rgba(255,255,255,.6);color:#4A3D58;font:inherit;font-size:13px;' +
      'padding:6px 16px 6px 10px;cursor:pointer">‹ 收藏</button>' +
      '<span id="maPkgTitle" style="font-size:12px;color:#7A6A89;letter-spacing:.2em"></span>' +
      '</div>' +
      '<iframe id="maPkgFrame" style="flex:1;border:0;width:100%;background:#D9D2DF"></iframe>';
    document.body.appendChild(layer);
    layer.querySelector('#maPkgBack').addEventListener('click', close);
    return layer;
  }

  function open(pkg) {
    const file = PKG[pkg];
    if (!file) return;
    const l = ensureLayer();
    l.querySelector('#maPkgTitle').textContent = TITLE[pkg] || '';
    const frame = l.querySelector('#maPkgFrame');
    // 先清空再设 src，避免上一次的残留
    frame.src = 'about:blank';
    setTimeout(function () {
      frame.src = file;
      l.style.display = 'flex';
    }, 30);
  }

  function close() {
    if (!layer) return;
    layer.querySelector('#maPkgFrame').src = 'about:blank';
    layer.style.display = 'none';
  }

  window.maOpenPkg = open;
  window.maClosePkg = close;
})();
`

// ---------- 3. 写进外壳 ----------
const shell = fs.readFileSync(path.join(SRC, 'z4/收藏-主界面.html'), 'utf8')
const lastScript = shell.lastIndexOf('</script>')
let result = lastScript > 0
  ? shell.slice(0, lastScript) + patch + '\n' + shell.slice(lastScript)
  : shell.replace('</body>', '<script>' + patch + '</script></body>')

// ---------- 4. 把内部页塞回 srcdoc ----------
const inner = fs.readFileSync(path.join(OUT, '收藏-融合版-内部.html'), 'utf8')
const escaped = inner
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')

const start = result.indexOf('srcdoc="')
const contentStart = start + 'srcdoc="'.length
const contentEnd = result.indexOf('"></iframe>', contentStart)

const final = result.slice(0, contentStart) + escaped + result.slice(contentEnd)

const outFile = path.join(OUT, '收藏-融合版.html')
fs.writeFileSync(outFile, final, 'utf8')
console.log(`\n外壳: ${Math.round(final.length / 1024)}KB（三个包独立文件，按需加载）`)
