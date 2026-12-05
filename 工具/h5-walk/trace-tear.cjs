const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-mailbox-tear'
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
  const cdp = await page.createCDPSession()
  async function tap(x, y, holdMs = 80) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(holdMs)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  async function swipe(x1, y1, x2, y2, steps = 16, stepMs = 22) {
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
    return {
      readOn: d.querySelector('#read') ? d.querySelector('#read').classList.contains('on') : false,
      read: vis('#read'), stack: vis('#stack'),
      bar: (() => { const b = d.querySelector('#bar'); return b ? b.innerText.replace(/\s+/g, ' ').trim().slice(0, 50) : '' })(),
      paper: !!d.querySelector('#read .paper'),
      tip: (() => { const t = [...d.querySelectorAll('#read *')].find((el) => /撕\s*开/.test(el.textContent || '') && el.children.length === 0); return t ? t.textContent.trim() : '' })(),
      fly: (() => { const f = d.querySelector('.fly'); if (!f) return null; const r = f.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })(),
      strip: (() => { const s = d.querySelector('.strip, .tear, [class*=strip]'); if (!s) return null; const r = s.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), cls: s.className } })(),
      runningAnims: d.getAnimations ? d.getAnimations().filter((a) => a.playState === 'running').length : -1
    }
  })

  const mbox = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#mbox').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(mbox.x, mbox.y)
  await sleep(3500)

  const letter = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const cur = d.querySelector('#pile .it.cur')
    const r = cur.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(letter.x, letter.y)
  await sleep(2500)

  L('=== 点信后（等撕封条） ===')
  const s1 = await state()
  L(JSON.stringify(s1, null, 1))
  check('信飞出来了', !!s1.fly, s1.fly ? JSON.stringify(s1.fly) : '')
  check('提示撕封条', /撕\s*开/.test(s1.tip) || !!s1.strip, 'tip=' + s1.tip + ' strip=' + JSON.stringify(s1.strip))
  await shot('01-tear-wait')

  // 找撕拉条，拖拽
  L('\n=== 拖拽撕封条 ===')
  const strip = s1.strip
  if (strip) {
    // 从左往右拖
    await swipe(strip.x + 10, strip.y + strip.h / 2, strip.x + strip.w - 5, strip.y + strip.h / 2, 24, 25)
    await sleep(3500)
  } else {
    L('找不到撕拉条，尝试在信封上横拖')
    const f = s1.fly
    await swipe(f.x + 20, f.y + f.h * 0.35, f.x + f.w - 20, f.y + f.h * 0.35, 24, 25)
    await sleep(3500)
  }
  const s2 = await state()
  L(JSON.stringify(s2, null, 1))
  check('信纸展开', s2.paper, 'paper=' + s2.paper + ' bar=' + s2.bar)
  await shot('02-paper')

  // 现在点返回
  L('\n=== 读完点返回 ===')
  await sleep(2500)
  const back = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#back').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(back.x, back.y)
  await sleep(3500)
  const s3 = await state()
  L(JSON.stringify(s3, null, 1))
  check('返回生效（读信层收起）', !s3.readOn, 'readOn=' + s3.readOn + ' stack=' + s3.stack)
  await shot('03-back')

  // 再点返回回到邮筒
  L('\n=== 再点返回 ===')
  const back2 = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const b = d.querySelector('#back')
    if (b.classList.contains('hide')) return null
    const r = b.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (back2) {
    await tap(back2.x, back2.y)
    await sleep(4000)
    const s4 = await state()
    L(JSON.stringify(s4, null, 1))
    check('回到邮筒首页', s4.stack === 'hidden', 'stack=' + s4.stack + ' read=' + s4.read)
    await shot('04-home')
  }

  L('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
