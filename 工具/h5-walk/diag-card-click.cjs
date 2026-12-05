const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const http = require('http')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-verify-2'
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
  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)) })

  await page.goto('http://127.0.0.1:' + port + '/Make-Again-H5.html', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(3000)
  const clickT = async (w) => page.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await page.evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(7000)
  await page.mouse.click(195, 500)
  await sleep(4500)

  // 检查：maOpenPkg 挂在哪、卡片点击走的是哪条路
  const diag = await page.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    const out = {}

    out.outerHasMaOpenPkg = typeof window.maOpenPkg
    out.outerHasMaOpenLetter = typeof window.maOpenLetter
    out.innerParentIsOuter = w.parent === window
    out.innerParentHasMaOpenPkg = typeof w.parent.maOpenPkg
    out.innerParentHasMaOpenLetter = typeof w.parent.maOpenLetter

    // 第一张可见卡片
    const cards = [...d.querySelectorAll('.card')].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
    const c = cards[0]
    out.cardCount = cards.length
    if (c) {
      const r = c.getBoundingClientRect()
      out.cardRect = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
      // 点它上面那个元素是谁（有没有被遮挡）
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2
      const hit = d.elementFromPoint(cx, cy)
      out.hitTag = hit ? hit.tagName + '.' + hit.className : null
      out.hitIsCard = hit === c || (hit && c.contains(hit))
      out.hitPath = hit ? [...(function* (el) { let n = el; while (n && n !== d.body) { yield n.tagName + '.' + (n.className || ''); n = n.parentElement } })(hit)].slice(0, 6) : []
    }

    // 挂个探针看 maOpenPkg 被调时传什么
    window.__probe = []
    const orig = window.maOpenPkg
    window.maOpenPkg = function (...a) { window.__probe.push(a); return orig && orig.apply(this, a) }
    window.maOpenLetter = function () { window.__probe.push(['letter']) }
    out.probeInstalled = true
    return out
  })
  L('--- 诊断 ---')
  L(JSON.stringify(diag, null, 1))

  // 真实点击第一张卡片
  const t = diag.cardRect
  if (t) {
    await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
    await sleep(3000)
    const after = await page.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      return {
        probe: window.__probe,
        mode: f.contentWindow.maFolders.mode,
        hasPkgFrame: !!document.querySelector('#maPkgFrame'),
        layerDisplay: (() => { const l = document.querySelector('#maPkgFrame'); return l && l.parentElement ? l.parentElement.style.display : null })(),
        bodyHasPkg: document.body.innerHTML.includes('maPkgFrame')
      }
    })
    L('--- 点卡片后 ---')
    L(JSON.stringify(after, null, 1))
    await page.screenshot({ path: path.join(OUT, '01-after-click.png') })
  }

  L('--- ERRORS ---')
  L(errors.slice(0, 12).join('\n') || '(none)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close(); server.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
