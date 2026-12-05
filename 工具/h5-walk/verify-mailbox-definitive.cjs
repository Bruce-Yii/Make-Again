const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-mailbox-definitive'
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

  const reloads = []
  page.on('framedetached', (f) => { if (f.url() === 'about:srcdoc') reloads.push('SRCDOC-UNLOADED') })
  page.on('console', (m) => { if (/Blocked AlipayJSBridge/.test(m.text())) reloads.push('BRIDGE-BLOCKED') })

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(22000)

  // 每次都重新取 frame，绝不复用旧引用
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

  // 只看包 iframe 里的 #read 状态，用 iframe 自身的 contentDocument（不跨 frame 引用）
  const S = () => F() ? F().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return { noPkgFrame: true }
    const d = fr.contentDocument
    const rd = d.querySelector('#read')
    return {
      readExists: !!rd,
      readOn: rd ? rd.classList.contains('on') : null,
      readClass: rd ? rd.className : null,
      paper: !!d.querySelector('.paper'),
      bodyLen: (() => { const b = d.querySelector('.paper .body'); return b ? (b.textContent || '').length : -1 })(),
      bar: (d.querySelector('#bar') || {}).innerText || '',
      tip: (() => { const x = d.querySelector('.tip'); return x ? x.textContent : '' })(),
      stackOn: (() => { const s = d.querySelector('#stack'); return s ? s.classList.contains('on') : null })(),
      flip: (d.querySelector('#flipN') || {}).textContent || ''
    }
  }) : { outerGone: true }

  L('=== 层 1：进信箱 ===')
  let s = await S()
  check('信箱加载', !s.noPkgFrame, JSON.stringify(s))
  await shot('01-mailbox')

  const mbox = await F().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#mbox').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(mbox.x, mbox.y)
  await sleep(3500)
  s = await S()
  L('\n=== 层 2：点邮筒 ===')
  check('开门进信封堆', s.stackOn, 'flip=' + s.flip)
  await shot('02-stack')

  L('\n=== 上滑翻信 ===')
  const f0 = s.flip
  await touchDrag(195, 520, 195, 300, 20, 20)
  await sleep(2200)
  s = await S()
  check('上滑能翻信', s.flip !== f0, f0 + ' → ' + s.flip)
  check('翻信不重载', reloads.length === 0, reloads.join('|') || '无')
  await shot('03-flipped')

  L('\n=== 层 3：点信 ===')
  const letter = await F().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const cur = d.querySelector('#pile .it.cur')
    const r = cur.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(letter.x, letter.y)
  await sleep(2500)
  s = await S()
  check('信飞出来', s.readOn, 'readOn=' + s.readOn + ' tip=' + s.tip)
  check('提示是「轻点撕开」', /轻\s*点/.test(s.tip), 'tip=' + s.tip)
  await shot('04-tear-wait')

  L('\n=== 撕拉条拖拽（之前必崩） ===')
  const strip = await F().evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const st = d.querySelector('.strip')
    if (!st) return null
    const r = st.getBoundingClientRect()
    return { x: Math.round(r.x + 10), y: Math.round(r.y + r.height / 2), w: Math.round(r.width) }
  })
  reloads.length = 0
  if (strip) {
    await touchDrag(strip.x, strip.y, strip.x + strip.w - 15, strip.y)
    await sleep(3000)
    check('拖拽不重载', reloads.length === 0, reloads.join('|') || '无')
  }
  await shot('05-after-drag')

  L('\n=== 点一下撕开 ===')
  const tab = await F() ? await F().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const d = fr.contentDocument
    const tb = d.querySelector('.tab')
    if (!tb) return null
    const r = tb.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  }) : null
  reloads.length = 0
  if (tab) {
    await tap(tab.x, tab.y)
    // 等打字动画结束。setBar 是在 typeIn 之后调的，但 busy 要等整封信打完才释放；
    // bar 一出现就点会撞上 if(busy) return。
    let ok = false
    for (let i = 1; i <= 20; i++) {
      await sleep(2000)
      s = await S()
      if (i % 3 === 0) L('  t=' + (i * 2) + 's readOn=' + s.readOn + ' paper=' + s.paper + ' 字数=' + s.bodyLen + ' bar=' + JSON.stringify(s.bar.replace(/\n/g, '/')))
      if (s.bar && /收起/.test(s.bar)) { ok = true; break }
    }
    check('信纸展开 + bar 出现「收起/回信」', ok, 'bar=' + s.bar.replace(/\n/g, '/') + ' 字数=' + s.bodyLen)
    check('撕开全程不重载', reloads.length === 0, reloads.join('|') || '无')
    // busy 锁要等 typeIn 完全跑完（56 字约 16 秒）才释放，多等一会
    await sleep(6000)
  }
  await shot('06-paper')

  L('\n=== 点「收起」 ===')
  const closeBtn = await F() ? await F().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const d = fr.contentDocument
    const b = [...d.querySelectorAll('#bar .pill, #bar button')].find((x) => /收起/.test(x.textContent || ''))
    if (!b) return null
    const r = b.getBoundingClientRect()
    // 命中测试：确认没被信封堆挡住
    const at = d.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    return {
      x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), text: b.textContent,
      hitOk: at === b || b.contains(at),
      hit: at ? (at.id || at.className || at.tagName) : null
    }
  }) : null
  L('  收起按钮: ' + JSON.stringify(closeBtn))
  if (closeBtn) {
    check('「收起」没被遮挡', closeBtn.hitOk, '命中 ' + closeBtn.hit)
    await tap(closeBtn.x, closeBtn.y)
    // 收起动画（hideRead 的 paper 淡出 280ms + RBG 340ms + renderPile）要 2 秒多
    await sleep(6000)
    s = await S()
    check('点「收起」回到信封堆', !s.readOn && s.stackOn, 'readOn=' + s.readOn + ' stackOn=' + s.stackOn)
  }
  await shot('07-closed')

  L('\n=== 顶栏返回 ===')
  const back = await F() ? await F().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const d = fr.contentDocument
    const b = d.querySelector('#back')
    if (!b || b.classList.contains('hide')) return { hidden: true }
    const r = b.getBoundingClientRect()
    const at = d.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    return {
      x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2),
      hitOk: at === b || b.contains(at),
      hit: at ? (at.id || at.className || at.tagName) : null
    }
  }) : null
  L('  返回按钮: ' + JSON.stringify(back))
  if (back && !back.hidden) {
    check('「返回」没被遮挡', back.hitOk, '命中 ' + back.hit)
    await tap(back.x, back.y)
    // closeStack：信封飞回邮筒 + 关门，要 3 秒多
    await sleep(7000)
    s = await S()
    check('顶栏返回回邮筒', !s.stackOn, 'stackOn=' + s.stackOn)
  }
  await shot('08-home')

  L('\n=== 外层返回 ===')
  const outer = await F() ? await F().evaluate(() => {
    const b = document.querySelector('#maPkgBack')
    if (!b) return null
    const r = b.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  }) : null
  if (outer) {
    await tap(outer.x, outer.y)
    await sleep(2500)
    const st = await F().evaluate(() => {
      const l = document.querySelector('#maPkgLayer')
      return { hidden: l ? l.style.display === 'none' : true }
    })
    check('回到收藏页', st.hidden)
  }
  await shot('09-shelf')

  L('\n=== 重载/拦截事件（全流程） ===')
  L(reloads.join('\n') || '(无)')
  L('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
