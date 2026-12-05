const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-close-btn'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(22000)
  const F = () => page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!F()) { L('no srcdoc'); await browser.close(); return }

  const clickT = async (w) => F().evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })
  const cdp = await page.createCDPSession()
  async function tap(x, y, holdMs = 80) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(holdMs)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await F().evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(8000)
  await page.mouse.click(195, 500)
  await sleep(4500)
  const cards = await F().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    return [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 }).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })
  })
  const t = cards[1] || cards[0]
  await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
  await sleep(9000)

  const mbox = await F().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#mbox').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(mbox.x, mbox.y)
  await sleep(3500)
  const letter = await F().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const cur = d.querySelector('#pile .it.cur')
    const r = cur.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(letter.x, letter.y)
  await sleep(2500)
  const tab = await F().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const tb = d.querySelector('.tab')
    const r = tb.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(tab.x, tab.y)

  // 等 bar 出现
  for (let i = 0; i < 14; i++) {
    await sleep(2000)
    const has = await F().evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return false
      return /收起/.test((fr.contentDocument.querySelector('#bar') || {}).innerText || '')
    })
    if (has) break
  }

  // 诊断「收起」按钮：位置、被谁挡、绑的是什么
  const diag = await F().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const d = fr.contentDocument
    const w = fr.contentWindow
    const b = [...d.querySelectorAll('#bar .pill, #bar button')].find((x) => /收起/.test(x.textContent || ''))
    if (!b) return { none: true }
    const r = b.getBoundingClientRect()
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2
    const at = d.elementFromPoint(cx, cy)
    return {
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      tag: b.tagName,
      cls: b.className,
      hasOnclick: typeof b.onclick === 'function',
      hitElement: at ? (at.id || at.className || at.tagName) : null,
      hitIsSelf: at === b || b.contains(at),
      hitPath: at ? (() => { const p = []; let n = at; while (n && n !== d.body) { p.push((n.id ? '#' + n.id : '') + (n.className ? '.' + String(n.className).split(/\s+/).join('.') : '') || n.tagName); n = n.parentElement } return p.slice(0, 6) })() : [],
      barRect: (() => { const bb = d.querySelector('#bar'); if (!bb) return null; const rr = bb.getBoundingClientRect(); return { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.width), h: Math.round(rr.height) } })(),
      readRect: (() => { const rd = d.querySelector('#read'); if (!rd) return null; const rr = rd.getBoundingClientRect(); return { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.width), h: Math.round(rr.height) } })(),
      viewportH: w.innerHeight
    }
  })
  L('=== 「收起」按钮诊断 ===')
  L(JSON.stringify(diag, null, 1))
  await shot('01-before-close')

  if (!diag.none) {
    // 试 1：JS 直接 click
    L('\n=== 试 1：JS click() ===')
    const r1 = await F().evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      const d = fr.contentDocument
      const b = [...d.querySelectorAll('#bar .pill, #bar button')].find((x) => /收起/.test(x.textContent || ''))
      b.click()
      return 'clicked'
    })
    L('  ' + r1)
    await sleep(3500)
    const st1 = await F().evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return { gone: true }
      const d = fr.contentDocument
      return { readOn: d.querySelector('#read').classList.contains('on'), stackOn: d.querySelector('#stack').classList.contains('on'), bar: (d.querySelector('#bar') || {}).innerText || '' }
    })
    L('  状态: ' + JSON.stringify(st1))
    await shot('02-after-js-click')

    // 试 2：触摸点（如果 JS click 也不行）
    if (st1.readOn) {
      L('\n=== 试 2：触摸点 ===')
      await tap(diag.rect.x + diag.rect.w / 2, diag.rect.y + diag.rect.h / 2)
      await sleep(3500)
      const st2 = await F().evaluate(() => {
        const fr = document.querySelector('#maPkgFrame')
        if (!fr) return { gone: true }
        const d = fr.contentDocument
        return { readOn: d.querySelector('#read').classList.contains('on'), stackOn: d.querySelector('#stack').classList.contains('on') }
      })
      L('  状态: ' + JSON.stringify(st2))
    }
  }

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
