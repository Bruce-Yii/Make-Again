const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-tear-mode'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const events = []
  page.on('framedetached', (f) => events.push('DETACHED ' + (f.url() || '').slice(0, 40)))
  page.on('console', (m) => { if (/QMuse|Bridge|Block/i.test(m.text())) events.push('CONSOLE ' + m.text().slice(0, 150)) })

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(22000)
  const reFrame = () => page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!reFrame()) { L('no srcdoc'); await browser.close(); return }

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

  // 方式 1：在包 iframe 内部派发 click（撕拉条有 click 兜底）
  L('=== 方式 1：包内派发 click 到 .ev ===')
  events.length = 0
  const r1 = await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const d = fr.contentDocument
    const ev = d.querySelector('.fly .ev') || d.querySelector('.ev')
    if (!ev) return 'no .ev'
    ev.click()
    return 'clicked .ev'
  })
  L('  ' + r1)
  await sleep(6000)
  L('  事件: ' + (events.join(' | ') || '(无)'))
  if (reFrame()) {
    const st = await reFrame().evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return { gone: true }
      const d = fr.contentDocument
      return { paper: !!d.querySelector('#read .paper'), bar: (d.querySelector('#bar') || {}).innerText || '', tip: (() => { const t = [...d.querySelectorAll('#read *')].find((el) => /撕\s*开/.test(el.textContent || '') && el.children.length === 0); return t ? t.textContent.trim() : '' })() }
    })
    L('  包状态: ' + JSON.stringify(st))
  }
  await page.screenshot({ path: path.join(OUT, '01-inner-click.png') })

  // 方式 2：CDP 触摸点 tab（撕拉条上的小贴纸）
  L('\n=== 方式 2：CDP 触摸点 .tab ===')
  events.length = 0
  const tabPos = await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const d = fr.contentDocument
    const tab = d.querySelector('.tab')
    if (!tab) return null
    const r = tab.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) }
  })
  L('  tab: ' + JSON.stringify(tabPos))
  if (tabPos) {
    await tap(tabPos.x, tabPos.y)
    await sleep(6000)
    L('  事件: ' + (events.join(' | ') || '(无)'))
    if (reFrame()) {
      const st = await reFrame().evaluate(() => {
        const fr = document.querySelector('#maPkgFrame')
        if (!fr) return { gone: true }
        const d = fr.contentDocument
        return { paper: !!d.querySelector('#read .paper'), bar: (d.querySelector('#bar') || {}).innerText || '' }
      })
      L('  包状态: ' + JSON.stringify(st))
    }
  }
  await page.screenshot({ path: path.join(OUT, '02-tab-tap.png') })

  // 方式 3：CDP 拖拽（之前触发卸载的方式），看现在还会不会
  L('\n=== 方式 3：CDP 拖拽撕拉条 ===')
  events.length = 0
  const strip = await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const d = fr.contentDocument
    const s = d.querySelector('.strip')
    if (!s) return null
    const r = s.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y + r.height / 2), w: Math.round(r.width) }
  })
  L('  strip: ' + JSON.stringify(strip))
  if (strip) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: strip.x + 10, y: strip.y, id: 1 }] })
    for (let i = 1; i <= 20; i++) {
      const p = i / 20
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: strip.x + 10 + (strip.w - 15) * p, y: strip.y, id: 1 }] })
      await sleep(25)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await sleep(5000)
    L('  事件: ' + (events.join(' | ') || '(无)'))
    L('  srcdoc 还在: ' + (reFrame() ? '是' : '否'))
    if (reFrame()) {
      const st = await reFrame().evaluate(() => {
        const fr = document.querySelector('#maPkgFrame')
        if (!fr) return { gone: true }
        const d = fr.contentDocument
        return { paper: !!d.querySelector('#read .paper'), bar: (d.querySelector('#bar') || {}).innerText || '' }
      })
      L('  包状态: ' + JSON.stringify(st))
    }
  }
  await page.screenshot({ path: path.join(OUT, '03-drag.png') })

  L('\n=== 全部事件 ===')
  L(events.join('\n') || '(无)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
