const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-back-wait'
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

  // 点 tab 撕开
  const tab = await reFrame().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const tb = d.querySelector('.tab')
    const r = tb.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(tab.x, tab.y)
  L('已点撕开，开始等打字动画结束')

  // 每 2 秒试一次返回，记录什么时候生效
  const state = () => reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return { gone: true }
    const d = fr.contentDocument
    return {
      readOn: d.querySelector('#read') ? d.querySelector('#read').classList.contains('on') : false,
      bar: (d.querySelector('#bar') || {}).innerText || '',
      bodyLen: (() => { const b = d.querySelector('.paper .body'); return b ? (b.textContent || '').length : 0 })(),
      bodyFull: (() => { const b = d.querySelector('.paper .body'); return b ? (b.textContent || '').length : 0 })()
    }
  })

  const back = await reFrame().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const b = d.querySelector('#back')
    const r = b.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })

  for (let i = 1; i <= 20; i++) {
    await sleep(2000)
    const st = await state()
    L('  t=' + (i * 2) + 's  正文字数=' + st.bodyLen + '  bar=' + JSON.stringify(st.bar.replace(/\n/g, '/')) + '  readOn=' + st.readOn)
    if (st.bar && /收起/.test(st.bar)) {
      L('  → 打字完成，bar 出现了「收起」。现在点返回')
      await tap(back.x, back.y)
      await sleep(3500)
      const after = await state()
      L('  返回后: readOn=' + after.readOn)
      L('  ' + (after.readOn ? '❌ 返回仍然无效' : '✅ 返回生效'))
      break
    }
  }

  L('\n重载事件: ' + (events.join(' | ') || '(无)'))
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
