const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const http = require('http')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-verify-1'
const ROOT = process.argv[3] || 'D:\\12412\\作品库\\Make Again\\源码'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp' }

// 和线上壳一样的做法：把开关注入 iframe 内部（平台会给 localStorage 加命名空间前缀）
const DEMO_INJECT = '<script>window.__MA_DEMO__=true</script>'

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
        res.writeHead(200, {
          'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        })
        if (name.endsWith('.html')) {
          const html = data.toString('utf8').replace('<body>', '<body>' + DEMO_INJECT)
          return res.end(html)
        }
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
  let pass = 0, fail = 0
  const check = (name, ok, detail) => {
    if (ok) { pass++; L('  ✅ ' + name + (detail ? ' — ' + detail : '')) }
    else { fail++; L('  ❌ ' + name + (detail ? ' — ' + detail : '')) }
  }

  const { server, port } = await startServer()
  const URL_ = 'http://127.0.0.1:' + port + '/Make-Again-H5.html'
  L('本地服务（demo 模式）: ' + URL_)

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 160)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 160)) })

  await page.goto(URL_, { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(3000)

  const txt = async (n = 400) =>
    (await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim())).slice(0, n)
  const clickT = async (w) =>
    page.evaluate((w) => {
      const els = [...document.querySelectorAll('*')].filter(
        (el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8
      )
      if (els.length) { els[els.length - 1].click(); return true }
      return false
    }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })

  L('=== 落地页 ===')
  L(await txt(200))

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)

  L('=== 聊天页 ===')
  L(await txt(300))
  check('进入聊天页', (await txt(400)).includes('陪伴'))

  await clickT('收藏')
  await sleep(7000)

  const info = await page.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    if (!f) return null
    const d = f.contentDocument
    return {
      mode: f.contentWindow.maFolders ? f.contentWindow.maFolders.mode : '?',
      titles: [...d.querySelectorAll('.ptitle')].map((t) => t.textContent),
      total: d.querySelectorAll('.card').length
    }
  })
  check('收藏页 iframe 存在', !!info, info ? JSON.stringify(info) : '')
  if (!info) {
    L('errors: ' + errors.join('\n'))
    L('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')
    fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
    await browser.close(); server.close(); return
  }
  await shot('02-shelf-home')

  await page.mouse.click(195, 500)
  await sleep(4500)
  const opened = await page.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const cards = [...d.querySelectorAll('.card')]
    const vis = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
    return {
      mode: f.contentWindow.maFolders.mode,
      innerH: d.querySelector('.page .inner').style.height,
      total: cards.length,
      vis: vis.length,
      rects: vis.slice(0, 8).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })
    }
  })
  check('文件夹能打开', opened.mode === 'open', 'mode=' + opened.mode)
  check('卡片可见（核心修复）', opened.vis > 0, opened.vis + ' / ' + opened.total + '，innerH=' + opened.innerH)
  check('卡片尺寸正常', opened.rects.length > 0 && opened.rects[0].w > 100, opened.rects[0] ? JSON.stringify(opened.rects[0]) : '无')
  await shot('03-folder-open')

  if (opened.vis > 0) {
    const t = opened.rects.find((r) => r.y > 80 && r.y < 700) || opened.rects[0]
    await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
    await sleep(10000)
    const pkg = await page.evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return { found: false }
      const d = fr.contentDocument
      return {
        found: true,
        title: (document.querySelector('#maPkgTitle') || {}).textContent,
        rect: (() => { const r = fr.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } })(),
        text: d && d.body ? d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 200) : '(no doc)',
        canvases: d ? d.querySelectorAll('canvas').length : -1,
        imgs: d ? d.querySelectorAll('img').length : -1,
        hasTabbar: d ? !!d.querySelector('.tb') : false,
        tabbarText: d && d.querySelector('.tb') ? d.querySelector('.tb').innerText.replace(/\s+/g, ' ').trim() : ''
      }
    })
    check('点卡片打开了包', pkg.found, pkg.found ? 'title=' + pkg.title + ' rect=' + JSON.stringify(pkg.rect) : '')
    if (pkg.found) {
      check('包内容渲染出来', pkg.text.length > 5 || pkg.canvases > 0, 'text=' + pkg.text.slice(0, 50).replace(/\n/g, '|') + ' canvas=' + pkg.canvases + ' img=' + pkg.imgs)
      check('无小程序底部 tab（外壳残留）', !pkg.hasTabbar, pkg.hasTabbar ? '仍有: ' + pkg.tabbarText : '')
    }
    await shot('04-pkg-open')

    const back = await page.evaluate(() => {
      const b = document.querySelector('#maPkgBack')
      if (!b) return null
      const r = b.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    })
    if (back) {
      await page.mouse.click(back.x + back.w / 2, back.y + back.h / 2)
      await sleep(2500)
      const afterBack = await page.evaluate(() => {
        const f = document.querySelector('[data-pkg="shelf"] iframe')
        return { mode: f.contentWindow.maFolders.mode }
      })
      check('点返回回到收藏', afterBack.mode === 'open', 'mode=' + afterBack.mode)
      await shot('05-back')
    }
  }

  L('\n=== 错误 ===')
  L(errors.slice(0, 12).join('\n') || '(none)')
  L('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
  server.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
