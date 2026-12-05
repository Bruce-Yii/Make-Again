const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-mailbox-touch'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }
  let pass = 0, fail = 0
  const check = (name, ok, detail) => {
    if (ok) { pass++; L('  ✅ ' + name + (detail ? ' — ' + detail : '')) }
    else { fail++; L('  ❌ ' + name + (detail ? ' — ' + detail : '')) }
  }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 200)))

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(16000)
  const frame = page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!frame) { L('no srcdoc'); await browser.close(); return }

  const clickT = async (w) => frame.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })

  // 真实触摸：CDP Input.dispatchTouchEvent
  const cdp = await page.createCDPSession()
  async function tap(x, y, holdMs = 80) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(holdMs)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  async function swipe(x1, y1, x2, y2, steps = 12, stepMs = 18) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] })
    for (let i = 1; i <= steps; i++) {
      const p = i / steps
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * p, y: y1 + (y2 - y1) * p, id: 1 }] })
      await sleep(stepMs)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(8000)
  await page.mouse.click(195, 500)
  await sleep(4500)

  const cards = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    return [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 }).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })
  })
  const t = cards[1] || cards[0]
  await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
  await sleep(9000)

  const state = () => frame.evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const d = fr.contentDocument
    const w = fr.contentWindow
    const vis = (sel) => { const el = d.querySelector(sel); if (!el) return 'missing'; const s = w.getComputedStyle(el); return (s.display === 'none' || s.visibility === 'hidden' || el.offsetWidth === 0) ? 'hidden' : 'visible' }
    const idx = (() => { const n = d.querySelector('#flipN'); return n ? n.textContent : '' })()
    return {
      home: vis('#home'), stack: vis('#stack'), read: vis('#read'),
      menu: vis('#menu'), sheet: vis('#sheet'), picker: vis('#picker'),
      backBtn: vis('#back'),
      flipIndex: idx,
      pileCount: d.querySelectorAll('#pile > *').length,
      curLetter: (() => { const c = d.querySelector('#pile .it.cur'); return c ? c.className : 'none' })(),
      text: d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 150)
    }
  })

  L('=== 第 1 层：进信箱 ===')
  const s1 = await state()
  L(JSON.stringify(s1, null, 1))
  check('停在邮筒首页', s1.home === 'visible' && s1.stack === 'hidden')
  await shot('01-home')

  // 触摸点邮筒
  const mbox = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#mbox').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(mbox.x, mbox.y)
  await sleep(3500)
  L('\n=== 第 2 层：触摸点邮筒 ===')
  const s2 = await state()
  L(JSON.stringify(s2, null, 1))
  check('开门进信封堆', s2.stack === 'visible' && s2.pileCount > 0, 'pile=' + s2.pileCount + ' 当前 ' + s2.flipIndex)
  await shot('02-stack')

  // 上滑翻到第 2 封
  L('\n=== 上滑翻信 ===')
  const before = s2.flipIndex
  await swipe(195, 520, 195, 300)
  await sleep(2000)
  const s2b = await state()
  L('翻信: ' + before + ' → ' + s2b.flipIndex)
  check('上滑能翻信', s2b.flipIndex !== before, before + ' → ' + s2b.flipIndex)
  await shot('03-flipped')

  // 触摸点最上面那封信
  L('\n=== 第 3 层：触摸点信 ===')
  const letter = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const items = [...d.querySelectorAll('#pile > *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20 })
    const cur = d.querySelector('#pile .it.cur') || items[items.length - 1]
    const r = cur.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), cls: cur.className }
  })
  L('点当前信: ' + JSON.stringify(letter))
  await tap(letter.x, letter.y)
  await sleep(4000)
  const s3 = await state()
  L(JSON.stringify(s3, null, 1))
  check('点信进读信层', s3.read === 'visible', 'read=' + s3.read + ' stack=' + s3.stack)
  await shot('04-read')

  // 逐层返回（触摸）
  L('\n=== 逐层返回 ===')
  let prev = JSON.stringify(s3)
  for (let i = 0; i < 6; i++) {
    const back = await frame.evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return null
      const d = fr.contentDocument
      const w = fr.contentWindow
      const b = d.querySelector('#back')
      if (!b) return { none: true }
      const s = w.getComputedStyle(b)
      const r = b.getBoundingClientRect()
      if (s.display === 'none' || r.width < 4) return { hidden: true }
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    if (!back) { L('  包已关闭'); break }
    if (back.none || back.hidden) { L('  第 ' + (i + 1) + ' 次：没有可见返回按钮'); break }
    await tap(back.x, back.y)
    await sleep(2200)
    const st = await state()
    const cur = JSON.stringify(st)
    L('  第 ' + (i + 1) + ' 次 → home=' + st.home + ' stack=' + st.stack + ' read=' + st.read + ' menu=' + st.menu + ' sheet=' + st.sheet)
    if (cur === prev) { L('  状态没变，停止'); break }
    prev = cur
    await shot('0' + (5 + i) + '-back' + (i + 1))
  }

  L('\n=== 错误 ===')
  L(errors.slice(0, 10).join('\n') || '(none)')
  L('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
