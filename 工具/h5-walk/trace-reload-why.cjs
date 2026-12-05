const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\Local\Temp\\ma-reload-why'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const events = []
  page.on('framenavigated', (f) => events.push('[' + Date.now() % 100000 + '] navigated ' + (f.url() || '').slice(0, 40)))
  page.on('framedetached', (f) => events.push('[' + Date.now() % 100000 + '] detached ' + (f.url() || '').slice(0, 40)))
  page.on('pageerror', (e) => events.push('[' + Date.now() % 100000 + '] PAGEERR ' + String(e).slice(0, 120)))
  page.on('console', (m) => events.push('[' + Date.now() % 100000 + '] console.' + m.type() + ' ' + m.text().slice(0, 120)))

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(16000)
  let frame = page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!frame) { L('no srcdoc'); await browser.close(); return }

  const reFrame = () => { frame = page.frames().find((f) => f.url() === 'about:srcdoc'); return frame }
  const clickT = async (w) => reFrame().evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)

  const cdp = await page.createCDPSession()
  async function tap(x, y, holdMs = 80) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(holdMs)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  async function swipe(x1, y1, x2, y2, steps = 16, stepMs = 22) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] })
    for (let i = 1; i <= steps; i++) {
      const p = i / steps
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * p, y: y1 + (y2 - y1) * p, id: 1 }] })
      await sleep(stepMs)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await reFrame().evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(8000)
  await page.mouse.click(195, 500)
  await sleep(4500)
  const cards = await reFrame().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    return [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 }).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })
  })
  const t = cards[1] || cards[0]
  await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
  await sleep(9000)

  const mbox = await reFrame().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#mbox').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(mbox.x, mbox.y)
  await sleep(3500)
  const letter = await reFrame().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const cur = d.querySelector('#pile .it.cur')
    const r = cur.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(letter.x, letter.y)
  await sleep(2500)

  const strip = await reFrame().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const s = d.querySelector('.strip')
    if (!s) return null
    const r = s.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
  })
  L('撕拉条: ' + JSON.stringify(strip))
  L('拖拽前事件数: ' + events.length)

  // 实验 1：在包 iframe 内部派发触摸事件（不经过顶层页面）
  L('\n=== 实验 1：在包 iframe 内派发触摸 ===')
  events.length = 0
  const r1 = await reFrame().evaluate((strip) => {
    const fr = document.querySelector('#maPkgFrame')
    const w = fr.contentWindow
    const d = fr.contentDocument
    const s = d.querySelector('.strip')
    if (!s) return 'no strip'
    const rc = s.getBoundingClientRect()
    const y = rc.y + rc.height / 2
    const mk = (type, x) => new w.PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, pointerType: 'touch', isPrimary: true })
    s.dispatchEvent(mk('pointerdown', rc.x + 10))
    for (let i = 1; i <= 20; i++) {
      const p = i / 20
      s.dispatchEvent(mk('pointermove', rc.x + 10 + (rc.width - 15) * p))
    }
    s.dispatchEvent(mk('pointerup', rc.x + rc.width - 5))
    return 'dispatched on strip'
  }, strip)
  L('  ' + r1)
  await sleep(4000)
  L('  事件: ' + (events.length ? events.join(' | ') : '(无新事件)'))
  const st1 = await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return { gone: true }
    const d = fr.contentDocument
    return { paper: !!d.querySelector('#read .paper'), bar: (d.querySelector('#bar') || {}).innerText || '', tip: (() => { const t = [...d.querySelectorAll('#read *')].find((el) => /撕\s*开/.test(el.textContent || '') && el.children.length === 0); return t ? t.textContent.trim() : '' })() }
  })
  L('  包状态: ' + JSON.stringify(st1))
  await page.screenshot({ path: path.join(OUT, '01-inner-dispatch.png') })

  // 实验 2：用 CDP 顶层触摸（真实用户路径）
  L('\n=== 实验 2：CDP 顶层触摸 ===')
  events.length = 0
  const strip2 = await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const s = fr.contentDocument.querySelector('.strip')
    if (!s) return null
    const r = s.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
  })
  L('  撕拉条: ' + JSON.stringify(strip2))
  if (strip2) {
    await swipe(strip2.x + 10, strip2.y + strip2.h / 2, strip2.x + strip2.w - 5, strip2.y + strip2.h / 2, 20, 25)
    await sleep(4000)
    L('  事件: ' + (events.length ? events.join(' | ') : '(无新事件)'))
    const ok = reFrame()
    L('  srcdoc frame 还在吗: ' + (ok ? '是' : '否'))
    if (ok) {
      const st2 = await ok.evaluate(() => {
        const fr = document.querySelector('#maPkgFrame')
        if (!fr) return { gone: true }
        const d = fr.contentDocument
        return { paper: !!d.querySelector('#read .paper'), bar: (d.querySelector('#bar') || {}).innerText || '' }
      })
      L('  包状态: ' + JSON.stringify(st2))
    }
  }
  await page.screenshot({ path: path.join(OUT, '02-cdp-touch.png') })

  L('\n=== 全部事件 ===')
  L(events.join('\n'))
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
