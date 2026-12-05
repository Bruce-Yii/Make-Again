const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-tear-detail'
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
  page.on('pageerror', (e) => events.push('PAGEERR ' + String(e).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error' || /QMuse|Block/i.test(m.text())) events.push('CONSOLE ' + m.text().slice(0, 200)) })

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(22000)
  const reFrame = () => page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!reFrame()) { L('no srcdoc'); await browser.close(); return }

  const clickT = async (w) => reFrame().evaluate((w) => {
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

  // 在包内挂钩子，记录 tear 的 finish 走没走、setBar 有没有被调
  await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const d = fr.contentDocument
    window.__trace = []
    // 观察 #bar 的变化
    const bar = d.querySelector('#bar')
    if (bar) {
      new fr.contentWindow.MutationObserver(() => {
        window.__trace.push('bar 变化: ' + bar.innerText.replace(/\s+/g, ' ').trim())
      }).observe(bar, { childList: true, subtree: true, characterData: true })
    }
    // 观察 #read 的 class
    const rd = d.querySelector('#read')
    if (rd) {
      new fr.contentWindow.MutationObserver(() => {
        window.__trace.push('read class: ' + rd.className)
      }).observe(rd, { attributes: true, attributeFilter: ['class'] })
    }
    // 观察 .paper 出现/消失
    const R = d.querySelector('#read')
    if (R) {
      new fr.contentWindow.MutationObserver((list) => {
        list.forEach((m) => {
          m.addedNodes.forEach((n) => { if (n.nodeType === 1) window.__trace.push('+ ' + (n.className || n.tagName)) })
          m.removedNodes.forEach((n) => { if (n.nodeType === 1) window.__trace.push('- ' + (n.className || n.tagName)) })
        })
      }).observe(R, { childList: true })
    }
  })

  L('=== 点 tab 撕开 ===')
  const tab = await reFrame().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const tb = d.querySelector('.tab')
    const r = tb.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(tab.x, tab.y)

  for (let i = 1; i <= 12; i++) {
    await sleep(2500)
    const st = await reFrame().evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return { gone: true }
      const d = fr.contentDocument
      return {
        trace: window.__trace.slice(-6),
        traceCount: window.__trace.length,
        readOn: d.querySelector('#read') ? d.querySelector('#read').classList.contains('on') : null,
        readCls: d.querySelector('#read') ? d.querySelector('#read').className : '',
        bar: (d.querySelector('#bar') || {}).innerText || '',
        bodyLen: (() => { const b = d.querySelector('.paper .body'); return b ? (b.textContent || '').length : -1 })(),
        paper: !!d.querySelector('.paper'),
        stripDisplay: (() => { const s = d.querySelector('.strip'); return s ? s.style.display : 'gone' })(),
        fly: !!d.querySelector('.fly')
      }
    })
    L('  t=' + (i * 2.5).toFixed(1) + 's ' + JSON.stringify(st))
    if (i === 4) await shot('01-mid')
  }
  await shot('02-end')

  L('\n=== 完整 trace ===')
  const full = await reFrame().evaluate(() => window.__trace || [])
  L(full.join('\n'))

  L('\n=== 事件 ===')
  L(events.join('\n') || '(无)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
