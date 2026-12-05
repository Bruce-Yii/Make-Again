const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-chip-test'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const api = []
  page.on('response', async (r) => {
    const u = r.url()
    if (u.includes('makeagain.edsionc.top') && /interview|chat|message|send/.test(u)) {
      let body = ''
      try { body = (await r.text()).slice(0, 300) } catch (_) {}
      api.push(r.status() + ' ' + u.replace('https://makeagain.edsionc.top', '') + ' → ' + body)
    }
  })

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
  await clickT('我准备好了'); await sleep(4000)

  L('=== 访谈屏 ===')
  L((await txt()).slice(0, 200).replace(/\n/g, ' | '))

  // 读源码里的 bubble 绑定
  const bind = await fr().evaluate(() => {
    const b = document.querySelector('.ob-bubble')
    if (!b) return 'no bubble'
    return {
      cls: b.className,
      tag: b.tagName,
      data: Object.keys(b.dataset),
      attrs: [...b.attributes].map((a) => a.name + '=' + a.value.slice(0, 30)),
      outer: b.outerHTML.slice(0, 200)
    }
  })
  L('\nbubble 元素: ' + JSON.stringify(bind, null, 1))

  // 点第一个 bubble，看接口有没有发
  api.length = 0
  const b1 = await fr().evaluate(() => {
    const b = document.querySelector('.ob-bubble')
    if (!b) return null
    const r = b.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), text: (b.innerText || '').trim() }
  })
  L('\n点 bubble: ' + JSON.stringify(b1))
  await shot('01-before-chip')
  if (b1) {
    await tap(b1.x, b1.y)
    await sleep(1500)
    await shot('02-1s-after')
    const t1 = await txt()
    L('  1.5 秒后屏: ' + t1.slice(0, 160).replace(/\n/g, ' | '))
    L('  接口: ' + (api.join('\n         ') || '(无)'))
    await sleep(12000)
    const t2 = await txt()
    L('  13 秒后屏: ' + t2.slice(0, 220).replace(/\n/g, ' | '))
    L('  接口: ' + (api.join('\n         ') || '(无)'))
    await shot('03-13s-after')
    L('\n  点的是: ' + b1.text)
    L('  屏里有没有这句话: ' + t2.includes(b1.text.slice(0, 6)))
  }

  // 对比：打字发送
  L('\n=== 对比：打字发送 ===')
  api.length = 0
  await fr().evaluate(() => {
    const list = [...document.querySelectorAll('textarea, input')].filter((e) => e.getBoundingClientRect().width > 40)
    const box = list[list.length - 1]
    if (box) { box.focus(); box.click() }
  })
  await page.keyboard.type('它特别爱晒太阳。', { delay: 30 })
  await sleep(600)
  const send = await fr().evaluate(() => {
    const el = document.querySelector('.ob-send')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (send) {
    await tap(send.x, send.y)
    await sleep(13000)
    const t3 = await txt()
    L('  屏: ' + t3.slice(0, 220).replace(/\n/g, ' | '))
    L('  接口: ' + (api.join('\n         ') || '(无)'))
    L('  屏里有「它特别爱晒太阳」: ' + t3.includes('它特别爱晒太阳'))
  }
  await shot('04-after-type')

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
