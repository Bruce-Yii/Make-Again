const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const http = require('http')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-mailbox-sharp'
const ROOT = 'D:\\12412\\作品库\\Make Again\\源码'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const DEMO_INJECT = '<script>window.__MA_DEMO__=true</script>'
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp' }

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1')
      let name = decodeURIComponent(url.pathname)
      if (name === '/' || name === '') name = '/Make-Again-H5.html'
      const file = path.join(ROOT, name)
      if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('forbidden') }
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); return res.end('not found') }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' })
        if (name.endsWith('.html')) return res.end(data.toString('utf8').replace('<body>', '<body>' + DEMO_INJECT))
        res.end(data)
      })
    })
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }))
  })
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }
  const { server, port } = await startServer()
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  await page.goto('http://127.0.0.1:' + port + '/Make-Again-H5.html', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(3000)
  const clickT = async (w) => page.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })
  const cdp = await page.createCDPSession()
  const tap = async (x, y, hold = 80) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(hold)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await page.evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(7000)
  await page.mouse.click(195, 500); await sleep(5000)

  const cards = await page.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    return [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 }).slice(1, 3).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
  })
  await tap(cards[0].x, cards[0].y)
  await sleep(10000)
  await shot('01-mailbox-home')

  // 邮筒首页：逐个 img 看放大倍数
  L('=== 邮筒首页的图片 ===')
  const home = await page.evaluate(() => {
    const p = document.querySelector('#maPkgFrame')
    const d = p.contentDocument
    return [...d.querySelectorAll('img')].map((im) => {
      const r = im.getBoundingClientRect()
      const cs = p.contentWindow.getComputedStyle(im)
      return {
        natural: im.naturalWidth + 'x' + im.naturalHeight,
        display: Math.round(r.width) + 'x' + Math.round(r.height),
        ratio: (im.naturalWidth / Math.max(1, r.width)).toFixed(2),
        cls: im.className || im.parentElement.className,
        parent: im.parentElement.className || im.parentElement.id,
        visible: r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none'
      }
    })
  })
  home.forEach((x) => L('  ' + (x.visible ? '可见' : '隐藏') + ' ' + x.natural + ' → ' + x.display + ' (' + x.ratio + 'x)  ' + x.parent))
  const bad = home.filter((x) => x.visible && parseFloat(x.ratio) < 0.75)
  L('\n可见且放大的: ' + bad.length + ' 个')
  bad.forEach((x) => L('  ' + JSON.stringify(x)))

  // 开门进信封堆
  const mbox = await page.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#mbox').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(mbox.x, mbox.y); await sleep(3500)
  await shot('02-stack')
  L('\n=== 信封堆的图片 ===')
  const stack = await page.evaluate(() => {
    const p = document.querySelector('#maPkgFrame')
    const d = p.contentDocument
    return [...d.querySelectorAll('#stack img, #pile img')].slice(0, 12).map((im) => {
      const r = im.getBoundingClientRect()
      return { natural: im.naturalWidth + 'x' + im.naturalHeight, display: Math.round(r.width) + 'x' + Math.round(r.height), ratio: (im.naturalWidth / Math.max(1, r.width)).toFixed(2), cls: im.className || im.parentElement.className }
    })
  })
  stack.forEach((x) => L('  ' + x.natural + ' → ' + x.display + ' (' + x.ratio + 'x)  ' + x.cls))

  // 点信 → 读信
  const letter = await page.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const cur = d.querySelector('#pile .it.cur')
    const r = cur.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(letter.x, letter.y); await sleep(3000)
  await shot('03-tear')
  L('\n=== 撕封条时的图片 ===')
  const tear = await page.evaluate(() => {
    const p = document.querySelector('#maPkgFrame')
    const d = p.contentDocument
    return [...d.querySelectorAll('#read img, .fly img')].slice(0, 12).map((im) => {
      const r = im.getBoundingClientRect()
      return { natural: im.naturalWidth + 'x' + im.naturalHeight, display: Math.round(r.width) + 'x' + Math.round(r.height), ratio: (im.naturalWidth / Math.max(1, r.width)).toFixed(2), cls: im.className || im.parentElement.className }
    })
  })
  tear.forEach((x) => L('  ' + x.natural + ' → ' + x.display + ' (' + x.ratio + 'x)  ' + x.cls))

  // 撕开看信纸
  const tab = await page.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const tb = d.querySelector('.tab')
    if (!tb) return null
    const r = tb.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (tab) { await tap(tab.x, tab.y); await sleep(22000) }
  await shot('04-paper')
  L('\n=== 信纸展开后的图片 ===')
  const paper = await page.evaluate(() => {
    const p = document.querySelector('#maPkgFrame')
    const d = p.contentDocument
    return [...d.querySelectorAll('#read img, .paper img')].slice(0, 12).map((im) => {
      const r = im.getBoundingClientRect()
      return { natural: im.naturalWidth + 'x' + im.naturalHeight, display: Math.round(r.width) + 'x' + Math.round(r.height), ratio: (im.naturalWidth / Math.max(1, r.width)).toFixed(2), cls: im.className || im.parentElement.className }
    })
  })
  paper.forEach((x) => L('  ' + x.natural + ' → ' + x.display + ' (' + x.ratio + 'x)  ' + x.cls))

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close(); server.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
