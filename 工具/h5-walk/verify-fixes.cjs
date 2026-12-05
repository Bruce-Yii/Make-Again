const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const http = require('http')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-verify-all'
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

const rows = []
function rec(group, item, ok, detail) {
  rows.push({ group, item, ok, detail: detail || '' })
  console.log((ok ? '  ✅ ' : '  ❌ ') + '[' + group + '] ' + item + (detail ? ' — ' + detail : ''))
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const { server, port } = await startServer()
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 160)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 160)) })

  await page.goto('http://127.0.0.1:' + port + '/Make-Again-H5.html', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(3000)

  const txt = async (n = 400) => (await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim())).slice(0, n)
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
  const touchDrag = async (x1, y1, x2, y2, steps = 14, stepMs = 22) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] })
    await sleep(40)
    for (let i = 1; i <= steps; i++) {
      const p = i / steps
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * p, y: y1 + (y2 - y1) * p, id: 1 }] })
      await sleep(stepMs)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await page.evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)

  // ===== 收藏页加载耗时 =====
  console.log('\n########## 收藏页加载 ##########')
  const t0 = Date.now()
  await clickT('收藏')
  let frameAt = null, cardsAt = null, decodedAt = null
  for (let i = 0; i < 120; i++) {
    await sleep(100)
    const s = await page.evaluate(() => {
      const host = document.querySelector('[data-pkg="shelf"]')
      if (!host) return { host: false }
      const f = host.querySelector('iframe')
      if (!f) return { host: true, frame: false }
      const d = f.contentDocument
      const imgs = [...d.querySelectorAll('.card img')]
      return { frame: true, cards: d.querySelectorAll('.card').length, imgs: imgs.length, decoded: imgs.filter((im) => im.complete && im.naturalWidth > 0).length, vis: [...d.querySelectorAll('.card')].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 }).length }
    })
    const el = Date.now() - t0
    if (s.frame && frameAt === null) { frameAt = el }
    if (s.frame && s.cards > 0 && cardsAt === null) { cardsAt = el }
    if (s.frame && s.imgs > 0 && s.decoded === s.imgs && decodedAt === null) { decodedAt = el; break }
  }
  rec('性能', 'iframe 创建', frameAt !== null, frameAt + 'ms')
  rec('性能', '卡片 DOM', cardsAt !== null, cardsAt + 'ms')
  rec('性能', '图片全部解码', decodedAt !== null, decodedAt + 'ms')
  rec('性能', '加载总耗时 < 2 秒', decodedAt !== null && decodedAt < 2000, decodedAt + 'ms')
  await shot('01-shelf')

  // ===== 四类封面内容 =====
  console.log('\n########## 卡片封面 ##########')
  const names = ['信件', '物品', '照片', '记忆']
  for (let i = 0; i < 4; i++) {
    const name = names[i]
    await page.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      if (f.contentWindow.maFolders.mode === 'open') f.contentWindow.maFolders.toBoard()
    })
    await sleep(2000)
    for (let g = 0; g < 8; g++) {
      const now = await page.evaluate(() => {
        const f = document.querySelector('[data-pkg="shelf"] iframe')
        const d = f.contentDocument
        const folds = [...d.querySelectorAll('#carousel .fold')]
        if (!folds.length) return -1
        let best = 0, bd = Infinity
        folds.forEach((el, k) => { const r = el.getBoundingClientRect(); const dx = Math.abs(r.x + r.width / 2 - 195); if (dx < bd) { bd = dx; best = k } })
        return best
      })
      if (now === i || now < 0) break
      await touchDrag(300, 500, 120, 500)
      await sleep(1600)
    }
    await page.mouse.click(195, 500)
    await sleep(5000)
    const cov = await page.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
      const cur = pages[0]
      if (!cur) return null
      const imgs = [...cur.querySelectorAll('.card img')]
      return {
        page: (cur.querySelector('.ptitle') || {}).textContent,
        n: imgs.length,
        svg: imgs.filter((im) => (im.src || '').startsWith('data:image/svg+xml')).length,
        decoded: imgs.filter((im) => im.complete && im.naturalWidth > 0).length,
        sample: imgs.slice(0, 3).map((im) => {
          const r = im.getBoundingClientRect()
          return { natural: im.naturalWidth + 'x' + im.naturalHeight, display: Math.round(r.width) + 'x' + Math.round(r.height), srcLen: (im.src || '').length, isSvg: (im.src || '').startsWith('data:image/svg') }
        })
      }
    })
    rec('封面', name + ' 全部是 SVG', cov && cov.svg === cov.n, cov ? cov.svg + '/' + cov.n + ' 张 SVG' : '没读到')
    rec('封面', name + ' 全部解码', cov && cov.decoded === cov.n, cov ? cov.decoded + '/' + cov.n : '')
    if (cov && cov.sample[0]) rec('封面', name + ' 矢量不糊', cov.sample[0].isSvg, 'natural=' + cov.sample[0].natural + ' display=' + cov.sample[0].display)
    await shot('02-cover-' + (i + 1))
  }

  // ===== 信箱清晰度 =====
  console.log('\n########## 信箱清晰度 ##########')
  await page.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    if (f.contentWindow.maFolders.mode === 'open') f.contentWindow.maFolders.toBoard()
  })
  await sleep(2500)
  for (let g = 0; g < 8; g++) {
    const now = await page.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const folds = [...d.querySelectorAll('#carousel .fold')]
      if (!folds.length) return -1
      let best = 0, bd = Infinity
      folds.forEach((el, k) => { const r = el.getBoundingClientRect(); const dx = Math.abs(r.x + r.width / 2 - 195); if (dx < bd) { bd = dx; best = k } })
      return best
    })
    if (now === 0 || now < 0) break
    await touchDrag(120, 500, 300, 500)
    await sleep(1600)
  }
  await page.mouse.click(195, 500)
  await sleep(5000)
  const lc = await page.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    const vis = [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 })
    return vis.slice(1, 3).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
  })
  if (lc.length) {
    await tap(lc[0].x, lc[0].y)
    await sleep(10000)
    const mb = await page.evaluate(() => {
      const p = document.querySelector('#maPkgFrame')
      if (!p) return null
      const d = p.contentDocument
      const w = p.contentWindow
      const imgs = [...d.querySelectorAll('img')].filter((im) => im.naturalWidth > 0)
      return {
        dpr: w.devicePixelRatio,
        imgs: imgs.slice(0, 10).map((im) => {
          const r = im.getBoundingClientRect()
          return { natural: im.naturalWidth + 'x' + im.naturalHeight, display: Math.round(r.width) + 'x' + Math.round(r.height), ratio: (im.naturalWidth / Math.max(1, r.width)).toFixed(2) }
        }),
        canvases: [...d.querySelectorAll('canvas')].map((c) => { const r = c.getBoundingClientRect(); return { w: c.width, h: c.height, display: Math.round(r.width) + 'x' + Math.round(r.height), ratio: (c.width / Math.max(1, r.width)).toFixed(2) } })
      }
    })
    if (mb) {
      const upscaled = mb.imgs.filter((x) => parseFloat(x.ratio) < 0.8)
      rec('信箱', '图片不放大超过 1.25 倍', upscaled.length === 0, mb.imgs.slice(0, 4).map((x) => x.natural + '→' + x.display + '(' + x.ratio + 'x)').join(' '))
      rec('信箱', 'canvas 分辨率足够', mb.canvases.every((c) => parseFloat(c.ratio) >= 0.8), mb.canvases.map((c) => c.w + 'x' + c.h + '→' + c.display + '(' + c.ratio + 'x)').join(' '))
    }
    await shot('03-mailbox')

    // 「收起」在打字动画期间
    console.log('\n########## 「收起」busy 锁 ##########')
    const mbox = await page.evaluate(() => {
      const d = document.querySelector('#maPkgFrame').contentDocument
      const r = d.querySelector('#mbox').getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    await tap(mbox.x, mbox.y); await sleep(3500)
    const letter = await page.evaluate(() => {
      const d = document.querySelector('#maPkgFrame').contentDocument
      const cur = d.querySelector('#pile .it.cur')
      const r = cur.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    await tap(letter.x, letter.y); await sleep(2500)
    const tab = await page.evaluate(() => {
      const d = document.querySelector('#maPkgFrame').contentDocument
      const tb = d.querySelector('.tab')
      if (!tb) return null
      const r = tb.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    if (tab) {
      await tap(tab.x, tab.y)
      // bar 一出现就点「收起」（不等打字结束）
      let bar = ''
      for (let k = 0; k < 20; k++) {
        await sleep(1500)
        bar = await page.evaluate(() => {
          const p = document.querySelector('#maPkgFrame')
          return p ? (p.contentDocument.querySelector('#bar') || {}).innerText || '' : ''
        })
        if (/收起/.test(bar)) break
      }
      const cb = await page.evaluate(() => {
        const d = document.querySelector('#maPkgFrame').contentDocument
        const b = [...d.querySelectorAll('#bar .pill')].find((x) => /收起/.test(x.textContent || ''))
        if (!b) return null
        const r = b.getBoundingClientRect()
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), typing: !!d.querySelector('.paper .body') && (d.querySelector('.paper .body').textContent || '').length < 40 }
      })
      rec('收起', '打字动画期间点「收起」', !!cb, cb ? '打字中=' + cb.typing : '没找到按钮')
      if (cb) {
        await tap(cb.x, cb.y)
        await sleep(3500)
        const after = await page.evaluate(() => {
          const d = document.querySelector('#maPkgFrame').contentDocument
          return { readOn: d.querySelector('#read').classList.contains('on'), paper: !!d.querySelector('.paper'), stackOn: d.querySelector('#stack').classList.contains('on') }
        })
        rec('收起', '立即收起（不等打字结束）', !after.readOn, 'readOn=' + after.readOn + ' paper=' + after.paper + ' stackOn=' + after.stackOn)
      }
    }
  }

  console.log('\n=== 错误 ===')
  console.log(errors.slice(0, 10).join('\n') || '(无)')
  const pass = rows.filter((r) => r.ok).length
  const fail = rows.filter((r) => !r.ok).length
  console.log('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')
  if (fail) rows.filter((r) => !r.ok).forEach((r) => console.log('  ❌ [' + r.group + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')))
  fs.writeFileSync(path.join(OUT, 'report.txt'), rows.map((r) => (r.ok ? 'PASS' : 'FAIL') + ' [' + r.group + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')).join('\n'), 'utf8')
  await browser.close(); server.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
