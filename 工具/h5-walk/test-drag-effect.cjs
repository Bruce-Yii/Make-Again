const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-drag-effect'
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
  const cdp = await page.createCDPSession()
  async function tap(x, y, holdMs = 80) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(holdMs)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  async function touchDrag(x1, y1, x2, y2, steps = 30, stepMs = 16) {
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

  // 在包内挂钩子：记录 tear 的 finish、busy 状态变化
  await F().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const d = fr.contentDocument
    window.__log = []
    // 观察 .fly 的 class 变化（tear 完成会加 torn）
    const fly = d.querySelector('.fly')
    if (fly) {
      new fr.contentWindow.MutationObserver(() => {
        window.__log.push('fly class: ' + fly.className)
      }).observe(fly, { attributes: true, attributeFilter: ['class'] })
    }
    // 观察 strip 的 display（撕完会 none）
    const st = d.querySelector('.strip')
    if (st) {
      new fr.contentWindow.MutationObserver(() => {
        window.__log.push('strip display: ' + (st.style.display || '(空)'))
      }).observe(st, { attributes: true, attributeFilter: ['style'] })
    }
    // 观察 bar
    const bar = d.querySelector('#bar')
    if (bar) {
      new fr.contentWindow.MutationObserver(() => {
        window.__log.push('bar: ' + bar.innerText.replace(/\s+/g, ' ').trim())
      }).observe(bar, { childList: true, subtree: true })
    }
  })

  const state = () => F().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return { gone: true }
    const d = fr.contentDocument
    return {
      readOn: d.querySelector('#read').classList.contains('on'),
      paper: !!d.querySelector('.paper'),
      stripDisplay: (() => { const s = d.querySelector('.strip'); return s ? (s.style.display || '(空)') : 'gone' })(),
      flyTorn: (() => { const f = d.querySelector('.fly'); return f ? f.classList.contains('torn') : null })(),
      bar: (d.querySelector('#bar') || {}).innerText || '',
      log: window.__log.slice(-8)
    }
  })

  L('=== A 组：先拖拽，再点 tab ===')
  const strip = await F().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const st = d.querySelector('.strip')
    if (!st) return null
    const r = st.getBoundingClientRect()
    return { x: Math.round(r.x + 10), y: Math.round(r.y + r.height / 2), w: Math.round(r.width) }
  })
  L('  拖拽撕拉条 ' + JSON.stringify(strip))
  await touchDrag(strip.x, strip.y, strip.x + strip.w - 15, strip.y)
  await sleep(2500)
  L('  拖拽后: ' + JSON.stringify(await state()))

  const tab = await F().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const tb = d.querySelector('.tab')
    if (!tb) return null
    const r = tb.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  L('  点 tab ' + JSON.stringify(tab))
  if (tab) await tap(tab.x, tab.y)
  for (let i = 1; i <= 12; i++) {
    await sleep(2000)
    const s = await state()
    L('  t=' + (i * 2) + 's ' + JSON.stringify(s))
    if (s.bar && /收起/.test(s.bar)) break
  }
  await sleep(6000)

  L('\n  完整 log:')
  const full = await F().evaluate(() => window.__log)
  L(full.join('\n'))

  L('\n=== 点「收起」 ===')
  const closeBtn = await F().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const d = fr.contentDocument
    const b = [...d.querySelectorAll('#bar .pill')].find((x) => /收起/.test(x.textContent || ''))
    if (!b) return null
    const r = b.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  L('  ' + JSON.stringify(closeBtn))
  if (closeBtn) {
    await F().evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      const d = fr.contentDocument
      const b = [...d.querySelectorAll('#bar .pill')].find((x) => /收起/.test(x.textContent || ''))
      window.__ev = []
      ;['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click'].forEach((n) => b.addEventListener(n, () => window.__ev.push(n), true))
    })
    await tap(closeBtn.x, closeBtn.y)
    await sleep(5000)
    const after = await F().evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      const d = fr.contentDocument
      return { ev: window.__ev, readOn: d.querySelector('#read').classList.contains('on'), stackOn: d.querySelector('#stack').classList.contains('on') }
    })
    L('  事件: ' + JSON.stringify(after.ev) + ' readOn=' + after.readOn + ' stackOn=' + after.stackOn)
  }

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
