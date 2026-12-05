const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-mailbox-hit'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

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

  // 点邮筒
  const mbox = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const el = d.querySelector('#mbox')
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
  })
  await page.mouse.click(mbox.x + mbox.w / 2, mbox.y + mbox.h / 2)
  await sleep(3500)
  await shot('01-stack')

  // 关键：命中测试。信封堆中心点、最上面那封信中心点、被谁挡住
  const hit = await frame.evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const d = fr.contentDocument
    const w = fr.contentWindow
    const out = {}

    // 所有 #app 直接子元素的几何 + 是否可点
    out.layers = [...d.querySelectorAll('#app > *')].map((el) => {
      const r = el.getBoundingClientRect()
      const s = w.getComputedStyle(el)
      return {
        id: el.id || el.className,
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        display: s.display,
        visibility: s.visibility,
        opacity: s.opacity,
        zIndex: s.zIndex,
        pointerEvents: s.pointerEvents,
        position: s.position
      }
    })

    // 信封堆里的 5 封信
    const items = [...d.querySelectorAll('#pile > *')]
    out.pile = items.map((el) => {
      const r = el.getBoundingClientRect()
      const s = w.getComputedStyle(el)
      return {
        cls: el.className,
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        zIndex: s.zIndex,
        opacity: s.opacity,
        pointerEvents: s.pointerEvents,
        transform: s.transform.slice(0, 50)
      }
    })

    // 命中测试：在最上面那封信的中心点，谁在上面
    const top = items[items.length - 1]
    if (top) {
      const r = top.getBoundingClientRect()
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2
      const at = d.elementFromPoint(cx, cy)
      out.hitAtTopLetter = {
        point: { x: Math.round(cx), y: Math.round(cy) },
        element: at ? (at.id || at.className || at.tagName) : null,
        isLetter: at === top || top.contains(at),
        path: at ? (() => { const p = []; let n = at; while (n && n !== d.body) { p.push((n.id ? '#' + n.id : '') + (n.className ? '.' + String(n.className).split(/\s+/).join('.') : '') || n.tagName); n = n.parentElement } return p.slice(0, 7) })() : []
      }
    }

    // 返回按钮的命中测试
    const back = d.querySelector('#back')
    if (back) {
      const r = back.getBoundingClientRect()
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2
      const at = d.elementFromPoint(cx, cy)
      out.hitAtBack = {
        point: { x: Math.round(cx), y: Math.round(cy) },
        element: at ? (at.id || at.className || at.tagName) : null,
        isBack: at === back || back.contains(at),
        path: at ? (() => { const p = []; let n = at; while (n && n !== d.body) { p.push((n.id ? '#' + n.id : '') + (n.className ? '.' + String(n.className).split(/\s+/).join('.') : '') || n.tagName); n = n.parentElement } return p.slice(0, 7) })() : []
      }
    }

    return out
  })
  L('=== 图层 ===')
  hit.layers.forEach((l) => L('  ' + JSON.stringify(l)))
  L('\n=== 信封堆 5 封 ===')
  hit.pile.forEach((p) => L('  ' + JSON.stringify(p)))
  L('\n=== 命中测试：最上面那封信 ===')
  L(JSON.stringify(hit.hitAtTopLetter, null, 1))
  L('\n=== 命中测试：返回按钮 ===')
  L(JSON.stringify(hit.hitAtBack, null, 1))

  L('\n=== 错误 ===')
  L(errors.slice(0, 10).join('\n') || '(none)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
