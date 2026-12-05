const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2]
const SHELF = process.argv[3]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  // shelf 的 HTML 里有 </script>，不能内联进外层 <script>。改成独立 js 文件。
  const shelfHtml = fs.readFileSync(SHELF, 'utf8')
  fs.writeFileSync(path.join(OUT, 'shelf-data.js'), 'window.__SHELF__ = ' + JSON.stringify(shelfHtml) + ';', 'utf8')
  fs.writeFileSync(path.join(OUT, 'shell.html'), `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0">
<div id="host" style="position:fixed;inset:0"></div>
<script src="shelf-data.js"></script>
<script>
var frame = document.createElement('iframe');
frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#EDF1F9';
document.getElementById('host').appendChild(frame);
var doc = frame.contentWindow.document;
doc.open(); doc.write(window.__SHELF__); doc.close();
window.__opened = null;
window.maOpenPkg = function (pkg, idx) { window.__opened = { pkg: pkg, idx: idx }; };
window.maOpenLetter = function () { window.__opened = { letter: true }; };
</script>
</body></html>`, 'utf8')

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)) })

  await page.goto('file:///' + path.join(OUT, 'shell.html').replace(/\\/g, '/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(5000)

  const before = await page.evaluate(() => {
    const f = document.querySelector('#host iframe')
    const d = f.contentDocument
    const cards = [...d.querySelectorAll('.card')]
    return {
      mode: f.contentWindow.maFolders ? f.contentWindow.maFolders.mode : 'no-maFolders',
      total: cards.length,
      vis: cards.filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 }).length
    }
  })
  L('--- 打开前 --- ' + JSON.stringify(before))

  await page.mouse.click(195, 500)
  await sleep(4500)
  await page.screenshot({ path: path.join(OUT, '01-open.png') })

  const afterOpen = await page.evaluate(() => {
    const f = document.querySelector('#host iframe')
    const d = f.contentDocument
    const cards = [...d.querySelectorAll('.card')]
    const vis = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
    return {
      mode: f.contentWindow.maFolders ? f.contentWindow.maFolders.mode : '?',
      innerH: d.querySelector('.page .inner').style.height,
      total: cards.length,
      vis: vis.length,
      rects: vis.slice(0, 8).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })
    }
  })
  L('--- 打开文件夹后 --- ' + JSON.stringify(afterOpen))

  if (afterOpen.vis > 0) {
    const t = afterOpen.rects.find((r) => r.y > 80 && r.y < 700) || afterOpen.rects[0]
    await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
    await sleep(3000)
    L('--- 点卡片后 maOpenPkg 收到: ' + JSON.stringify(await page.evaluate(() => window.__opened)))
    await page.screenshot({ path: path.join(OUT, '02-card.png') })
  }

  L('--- ERRORS ---')
  L(errors.slice(0, 10).join('\n') || '(none)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
