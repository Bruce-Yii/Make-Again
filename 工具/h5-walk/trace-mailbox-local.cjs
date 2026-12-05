const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-mailbox-local'
const PKG = process.argv[3] || 'D:/12412/AppData/Local/Temp/ma-pkgs/pkg-mailbox.html'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const pkgHtml = fs.readFileSync(PKG, 'utf8')

  // 包壳：和线上 shelf-panel 一样 doc.write 进 iframe
  const shell = `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#F4F1FA">
<div id="host" style="position:fixed;inset:0"></div>
<script src="pkg-data.js"></script>
<script>
var frame = document.createElement('iframe');
frame.id = 'maPkgFrame';
frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#F4F1FA';
document.getElementById('host').appendChild(frame);
var doc = frame.contentWindow.document;
doc.open(); doc.write(window.__PKG__); doc.close();
</script>
</body></html>`

  fs.writeFileSync(path.join(OUT, 'pkg-data.js'), 'window.__PKG__ = ' + JSON.stringify(pkgHtml) + ';', 'utf8')
  fs.writeFileSync(path.join(OUT, 'shell.html'), shell, 'utf8')

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)) })

  await page.goto('file:///' + path.join(OUT, 'shell.html').replace(/\\/g, '/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(4000)

  const cdp = await page.createCDPSession()
  async function tap(x, y, holdMs = 80) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(holdMs)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  const state = () => page.evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const d = fr.contentDocument
    const w = fr.contentWindow
    const vis = (sel) => { const el = d.querySelector(sel); if (!el) return 'missing'; const s = w.getComputedStyle(el); return (s.display === 'none' || s.visibility === 'hidden' || el.offsetWidth === 0) ? 'hidden' : 'visible' }
    return {
      home: vis('#home'), stack: vis('#stack'),
      readOn: d.querySelector('#read').classList.contains('on'),
      readCls: d.querySelector('#read').className,
      paper: !!d.querySelector('.paper'),
      bodyLen: (() => { const b = d.querySelector('.paper .body'); return b ? (b.textContent || '').length : -1 })(),
      bar: (d.querySelector('#bar') || {}).innerText || '',
      fly: !!d.querySelector('.fly'),
      tip: (() => { const t = d.querySelector('.tip'); return t ? t.textContent : '' })(),
      flip: (d.querySelector('#flipN') || {}).textContent || ''
    }
  })

  L('=== 初始 ===')
  L(JSON.stringify(await state()))

  // 点邮筒
  const mbox = await page.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#mbox').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(mbox.x, mbox.y)
  await sleep(3500)
  L('\n=== 点邮筒后 ===')
  L(JSON.stringify(await state()))

  // 点当前信
  const letter = await page.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const cur = d.querySelector('#pile .it.cur')
    const r = cur.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(letter.x, letter.y)
  await sleep(2500)
  L('\n=== 点信后 ===')
  L(JSON.stringify(await state()))
  await page.screenshot({ path: path.join(OUT, '01-tear-wait.png') })

  // 点 tab 撕开
  const tab = await page.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const tb = d.querySelector('.tab')
    if (!tb) return null
    const r = tb.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  L('\ntab: ' + JSON.stringify(tab))
  if (tab) {
    await tap(tab.x, tab.y)
    for (let i = 1; i <= 10; i++) {
      await sleep(2500)
      const st = await state()
      L('  t=' + (i * 2.5).toFixed(1) + 's ' + JSON.stringify(st))
      if (i === 4) await page.screenshot({ path: path.join(OUT, '02-mid.png') })
    }
  }
  await page.screenshot({ path: path.join(OUT, '03-end.png') })

  L('\n=== 错误 ===')
  L(errors.join('\n') || '(无)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
