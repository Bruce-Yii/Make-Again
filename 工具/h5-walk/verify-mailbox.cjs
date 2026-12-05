const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-mailbox-final'
const URL = process.argv[3] || 'https://b1sdclst20lx.app.qmuse.pub'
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

  const events = []
  page.on('framedetached', (f) => events.push('DETACHED ' + (f.url() || '').slice(0, 40)))
  page.on('console', (m) => { if (/QMuse|Bridge|Block/i.test(m.text())) events.push('CONSOLE ' + m.text().slice(0, 160)) })

  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 })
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

  const state = () => reFrame() ? reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return { gone: true }
    const d = fr.contentDocument
    const w = fr.contentWindow
    const vis = (sel) => { const el = d.querySelector(sel); if (!el) return 'missing'; const s = w.getComputedStyle(el); return (s.display === 'none' || s.visibility === 'hidden' || el.offsetWidth === 0) ? 'hidden' : 'visible' }
    return {
      home: vis('#home'), stack: vis('#stack'),
      readOn: d.querySelector('#read') ? d.querySelector('#read').classList.contains('on') : false,
      paper: !!d.querySelector('#read .paper'),
      flip: (d.querySelector('#flipN') || {}).textContent || '',
      bar: (d.querySelector('#bar') || {}).innerText || '',
      tip: (() => { const x = [...d.querySelectorAll('#read *')].find((el) => /撕/.test(el.textContent || '') && el.children.length === 0); return x ? x.textContent.trim() : '' })()
    }
  }) : { gone: true, outerGone: true }

  // 层 1：进信箱
  L('=== 层 1：进信箱 ===')
  let s = await state()
  check('停在邮筒首页', s.home === 'visible' && s.stack === 'hidden')
  await shot('01-home')

  // 层 2：点邮筒
  const mbox = await reFrame().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#mbox').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(mbox.x, mbox.y)
  await sleep(3500)
  s = await state()
  L('\n=== 层 2：点邮筒 ===')
  check('开门进信封堆', s.stack === 'visible', 'flip=' + s.flip)
  await shot('02-stack')

  // 关键 A：上滑翻信必须还能用
  L('\n=== 上滑翻信（不能被误伤） ===')
  const before = s.flip
  await touchDrag(195, 520, 195, 300, 20, 20)
  await sleep(2200)
  s = await state()
  check('上滑能翻信', s.flip !== before, before + ' → ' + s.flip)
  check('翻信没触发重载', events.length === 0, events.join(' | ') || '无事件')
  await shot('03-flipped')

  // 层 3：点信
  L('\n=== 层 3：点信 ===')
  const letter = await reFrame().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const cur = d.querySelector('#pile .it.cur')
    const r = cur.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(letter.x, letter.y)
  await sleep(2500)
  s = await state()
  check('信飞出来等撕封条', s.readOn, 'tip=' + s.tip)
  check('提示改成「轻点撕开」', /轻\s*点/.test(s.tip), 'tip=' + s.tip)
  await shot('04-tear-wait')

  // 关键 B：撕拉条上拖拽不能重载
  L('\n=== 撕拉条拖拽（之前必崩） ===')
  const strip = await reFrame().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const st = d.querySelector('.strip')
    if (!st) return null
    const r = st.getBoundingClientRect()
    return { x: Math.round(r.x + 10), y: Math.round(r.y + r.height / 2), w: Math.round(r.width) }
  })
  events.length = 0
  if (strip) {
    await touchDrag(strip.x, strip.y, strip.x + strip.w - 15, strip.y)
    await sleep(4000)
    check('拖拽不触发重载', events.length === 0 && !!reFrame(), events.join(' | ') || '无事件')
  }
  await shot('05-after-drag')

  // 关键 C：点一下能撕开
  L('\n=== 点一下撕开 ===')
  const tab = await reFrame() ? await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const d = fr.contentDocument
    const tb = d.querySelector('.tab')
    if (!tb) return null
    const r = tb.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  }) : null
  if (tab) {
    events.length = 0
    await tap(tab.x, tab.y)
    await sleep(6000)
    s = await state()
    check('点一下撕开信纸', s.paper, 'paper=' + s.paper + ' bar=' + s.bar.replace(/\n/g, '/'))
    check('撕开不触发重载', events.length === 0 && !!reFrame(), events.join(' | ') || '无事件')
  }
  await shot('06-paper')

  // 层 4：读信后返回
  L('\n=== 读信后返回 ===')
  await sleep(2000)
  const back = await reFrame() ? await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const b = fr.contentDocument.querySelector('#back')
    if (!b || b.classList.contains('hide')) return { hidden: true }
    const r = b.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  }) : null
  if (back && !back.hidden) {
    await tap(back.x, back.y)
    await sleep(3500)
    s = await state()
    check('返回生效（读信层收起）', !s.readOn, 'readOn=' + s.readOn + ' stack=' + s.stack)
  }
  await shot('07-back')

  // 外层返回
  L('\n=== 外层返回 ===')
  const outer = await reFrame() ? await reFrame().evaluate(() => {
    const b = document.querySelector('#maPkgBack')
    if (!b) return null
    const r = b.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  }) : null
  if (outer) {
    await tap(outer.x, outer.y)
    await sleep(2500)
    const st = await reFrame().evaluate(() => {
      const l = document.querySelector('#maPkgLayer')
      return { hidden: l ? l.style.display === 'none' : true }
    })
    check('回到收藏页', st.hidden)
  }
  await shot('08-shelf')

  L('\n=== 全部重载/拦截事件 ===')
  L(events.join('\n') || '(无)')
  L('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
