const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-letter-exit'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errs = []
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 140)))

  let navOk = false
  for (let a = 1; a <= 4 && !navOk; a++) {
    try { await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 }); navOk = true }
    catch (e) { await sleep(5000) }
  }
  if (!navOk) { L('打不开'); await browser.close(); return }
  let found = false
  for (let i = 0; i < 60 && !found; i++) { await sleep(1000); found = !!page.frames().find((f) => f.url() === 'about:srcdoc') }
  if (!found) { L('NO SRCDOC'); await browser.close(); return }
  await sleep(3000)
  const fr = () => page.frames().find((f) => f.url() === 'about:srcdoc')

  const txt = async () => (await fr().evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim()))
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })
  const cdp = await page.createCDPSession()
  const tap = async (x, y, hold = 80) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(hold)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const clickT = async (w) => fr().evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const typeInto = async (s) => {
    await fr().evaluate(() => {
      const el = [...document.querySelectorAll('input, textarea')].find((e) => e.getBoundingClientRect().width > 8)
      if (el) { el.focus(); el.click() }
    })
    await page.keyboard.type(s, { delay: 35 })
  }

  await clickT('开始'); await sleep(2800)
  await clickT('嗯，我在'); await sleep(2800)
  const envl = await fr().evaluate(() => {
    const el = document.querySelector('.ml-envelope, .al-env, [class*=envelope]')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (envl) { await tap(envl.x, envl.y); await sleep(3500) }
  await clickT('我准备好了'); await sleep(3000)
  await typeInto('小满'); await sleep(500)
  await clickT('好了'); await sleep(3500)
  await clickT('一只宠物'); await sleep(900)
  await clickT('下一步'); await sleep(3200)
  await clickT('嗯，谢谢你'); await sleep(2800)
  await typeInto('饭团'); await sleep(500)
  await clickT('下一步'); await sleep(3200)
  await clickT('好，我们约定'); await sleep(2800)
  await clickT('不用了'); await sleep(3000)
  await clickT('以后慢慢聊'); await sleep(1800)
  await clickT('先进去'); await sleep(5500)
  await clickT('回忆'); await sleep(4500)

  const env = await fr().evaluate(() => {
    const el = document.querySelector('.mp-env')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  L('=== 点回忆页信封 ===')
  await tap(env.x, env.y); await sleep(3500)
  const s1 = await fr().evaluate(() => {
    const ov = document.querySelector('.letter-overlay')
    return {
      overlay: !!ov,
      overlayRect: ov ? (() => { const r = ov.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), z: getComputedStyle(ov).zIndex, pos: getComputedStyle(ov).position } })() : null,
      topbar: !!document.querySelector('.topbar'),
      text: document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 120)
    }
  })
  L(JSON.stringify(s1, null, 1))
  await shot('01-overlay')

  L('\n=== 拆信封 ===')
  const env2 = await fr().evaluate(() => {
    const el = document.querySelector('.al-env-wrap, .ml-envelope')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  L('信封: ' + JSON.stringify(env2))
  if (env2) { await tap(env2.x, env2.y); await sleep(5000) }
  const s2 = await fr().evaluate(() => {
    const paper = document.querySelector('.al-paper, .letter-paper')
    const btn = [...document.querySelectorAll('.al-btn, button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 12 })
    return {
      paper: !!paper,
      paperText: paper ? (paper.innerText || '').slice(0, 100).replace(/\n/g, '|') : null,
      btns: btn.map((e) => { const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim(), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
    }
  })
  L(JSON.stringify(s2, null, 1))
  await shot('02-paper')

  L('\n=== 点「收好这封信」 ===')
  const back = s2.btns.find((b) => /收好这封信/.test(b.text))
  L('按钮: ' + JSON.stringify(back))
  if (back) {
    await tap(back.x, back.y); await sleep(4000)
    const s3 = await fr().evaluate(() => ({
      overlay: !!document.querySelector('.letter-overlay'),
      topbar: !!document.querySelector('.topbar'),
      text: document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 150)
    }))
    L(JSON.stringify(s3, null, 1))
    await shot('03-after-back')
    L('  回到聊天页: ' + (/陪伴/.test(s3.text) && /回忆/.test(s3.text)))
  }

  L('\n=== 错误 ===')
  L(errs.slice(0, 8).join('\n') || '(无)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
