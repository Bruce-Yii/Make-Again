const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2] || 'https://b1sdclst20lx.app.qmuse.pub'
const OUT = process.argv[3] || 'D:\\12412\\AppData\\Local\\Temp\\ma-live-check3'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)) })

  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(16000)

  const frame = page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!frame) { L('no srcdoc'); await browser.close(); return }

  const clickT = async (w) =>
    frame.evaluate((w) => {
      const els = [...document.querySelectorAll('*')].filter(
        (el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8
      )
      if (els.length) { els[els.length - 1].click(); return true }
      return false
    }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await frame.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3200)
  await clickT('以后慢慢聊'); await sleep(1500)
  await clickT('先进去'); await sleep(5000)
  await clickT('收藏'); await sleep(7000)

  // 在 shelf iframe 内部点：直接派发 pointer 事件序列（真实用户是 touch，headless 的 mouse 可能不被 carousel 接收）
  const info = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    const out = {}
    out.mode0 = (typeof w.mode !== 'undefined') ? w.mode : 'n/a'
    const front = d.querySelector('.page .front')
    const r = front.getBoundingClientRect()
    out.front = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    out.carouselExists = !!d.querySelector('#carousel') || !!d.querySelector('[id*=carousel]')
    out.ids = [...d.querySelectorAll('[id]')].map((e) => e.id).slice(0, 30)
    return out
  })
  L('--- SHELF INFO --- ' + JSON.stringify(info))
  await shot('01-home')

  // 用 pointer 事件点 front
  const fired = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    const front = d.querySelector('.page .front')
    const r = front.getBoundingClientRect()
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2
    const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 1, pointerType: 'touch', isPrimary: true }
    // carousel 的 pointerdown 在 carousel 元素上监听，所以事件要冒泡到它
    front.dispatchEvent(new w.PointerEvent('pointerdown', opts))
    w.dispatchEvent(new w.PointerEvent('pointerup', opts))
    return { cx: Math.round(cx), cy: Math.round(cy) }
  })
  L('--- DISPATCHED pointerdown/up at ' + JSON.stringify(fired))
  await sleep(3500)
  await shot('02-after-pointer')

  const after = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    const cards = [...d.querySelectorAll('.card')]
    const vis = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
    return {
      mode: (typeof w.mode !== 'undefined') ? w.mode : 'n/a',
      visCards: vis.length,
      rects: vis.slice(0, 6).map((c) => {
        const r = c.getBoundingClientRect()
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
      }),
      text: d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 300)
    }
  })
  L('--- AFTER POINTER --- ' + JSON.stringify(after))

  // 若打开了，点第一张可见卡片
  if (after.visCards > 0) {
    const t = after.rects[0]
    const r = await frame.evaluate((t) => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const w = f.contentWindow
      const d = f.contentDocument
      const cards = [...d.querySelectorAll('.card')].filter((c) => { const rr = c.getBoundingClientRect(); return rr.width > 4 && rr.height > 4 })
      const c = cards[0]
      const rr = c.getBoundingClientRect()
      const opts = { bubbles: true, cancelable: true, clientX: rr.x + rr.width / 2, clientY: rr.y + rr.height / 2, pointerId: 2, pointerType: 'touch', isPrimary: true }
      c.dispatchEvent(new w.PointerEvent('pointerdown', opts))
      c.dispatchEvent(new w.PointerEvent('pointerup', opts))
      c.click()
      return { clicked: true, rect: { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.width), h: Math.round(rr.height) } }
    }, t)
    L('--- CLICK CARD --- ' + JSON.stringify(r))
    await sleep(10000)
    await shot('03-pkg')
    const layer = await frame.evaluate(() => {
      const fr2 = document.querySelector('#maPkgFrame')
      if (!fr2) return { found: false }
      const d = fr2.contentDocument
      return {
        found: true,
        title: (document.querySelector('#maPkgTitle') || {}).textContent,
        rect: (() => { const r = fr2.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } })(),
        text: d && d.body ? d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 400) : '(no doc)',
        imgs: d ? d.querySelectorAll('img').length : -1,
        canvases: d ? d.querySelectorAll('canvas').length : -1
      }
    })
    L('--- PKG --- ' + JSON.stringify(layer))
  }

  L('--- ERRORS ---')
  L(errors.slice(0, 15).join('\n') || '(none)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
