const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-perf'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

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

  // ===== 收藏页：iframe 创建耗时 + 卡片封面状态 =====
  L('=== 收藏页加载计时 ===')
  const t0 = Date.now()
  await clickT('收藏')
  let frameAt = null, cardsAt = null, imgsAt = null
  let lastState = null
  for (let i = 0; i < 120; i++) {
    await sleep(150)
    const s = await fr().evaluate(() => {
      const host = document.querySelector('[data-pkg="shelf"]')
      if (!host) return { host: false }
      const f = host.querySelector('iframe')
      if (!f) return { host: true, frame: false }
      const d = f.contentDocument
      const cards = d.querySelectorAll('.card')
      const imgs = [...d.querySelectorAll('.card img')]
      return {
        host: true, frame: true,
        mode: f.contentWindow.maFolders ? f.contentWindow.maFolders.mode : '?',
        cards: cards.length,
        imgs: imgs.length,
        decoded: imgs.filter((im) => im.complete && im.naturalWidth > 0).length,
        visCards: [...cards].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 }).length
      }
    })
    const el = Date.now() - t0
    lastState = s
    if (s.frame && frameAt === null) { frameAt = el; L('  iframe 创建: ' + el + 'ms') }
    if (s.frame && s.cards > 0 && cardsAt === null) { cardsAt = el; L('  卡片 DOM: ' + el + 'ms（' + s.cards + ' 张）') }
    if (s.frame && s.imgs > 0 && s.decoded === s.imgs && imgsAt === null) { imgsAt = el; L('  图片全部解码: ' + el + 'ms（' + s.decoded + '/' + s.imgs + '）'); break }
    if (i % 10 === 0) L('  t=' + el + 'ms ' + JSON.stringify(s))
  }
  L('  最终: ' + JSON.stringify(lastState))
  await shot('01-shelf')

  // 卡片封面细节
  L('\n=== 卡片封面细节 ===')
  const cards = await fr().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    if (!f) return null
    const d = f.contentDocument
    const imgs = [...d.querySelectorAll('.card img')]
    return {
      total: imgs.length,
      sample: imgs.slice(0, 10).map((im) => {
        const r = im.getBoundingClientRect()
        const clip = im.closest('.cclip')
        return {
          natural: im.naturalWidth + 'x' + im.naturalHeight,
          display: Math.round(r.width) + 'x' + Math.round(r.height),
          upscale: (im.naturalWidth / Math.max(1, r.width)).toFixed(2) + 'x',
          complete: im.complete,
          srcLen: (im.src || '').length,
          srcHead: (im.src || '').slice(0, 30),
          clipBg: clip ? getComputedStyle(clip).backgroundColor : null,
          imgOpacity: getComputedStyle(im).opacity
        }
      })
    }
  })
  L(JSON.stringify(cards, null, 1))
  await shot('02-cards')

  // ===== 物品文件夹：白板现象 =====
  L('\n=== 物品文件夹 ===')
  for (let g = 0; g < 8; g++) {
    const now = await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      if (!f) return -1
      const d = f.contentDocument
      const folds = [...d.querySelectorAll('#carousel .fold')]
      if (!folds.length) return -1
      let best = 0, bd = Infinity
      folds.forEach((el, k) => { const r = el.getBoundingClientRect(); const dx = Math.abs(r.x + r.width / 2 - 195); if (dx < bd) { bd = dx; best = k } })
      return best
    })
    if (now === 1 || now < 0) break
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 500, id: 1 }] })
    await sleep(40)
    for (let k = 1; k <= 14; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300 - 180 * (k / 14), y: 500, id: 1 }] }); await sleep(20) }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await sleep(1600)
  }
  await page.mouse.click(195, 500)
  await sleep(6000)
  const items = await fr().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    if (!f) return null
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    if (!cur) return null
    const cs = [...cur.querySelectorAll('.card')]
    return {
      page: (cur.querySelector('.ptitle') || {}).textContent,
      count: cs.length,
      detail: cs.map((c) => {
        const r = c.getBoundingClientRect()
        const im = c.querySelector('img')
        const clip = c.querySelector('.cclip')
        const csh = c.querySelector('.csh')
        return {
          pos: Math.round(r.x) + ',' + Math.round(r.y),
          size: Math.round(r.width) + 'x' + Math.round(r.height),
          imgNatural: im ? im.naturalWidth + 'x' + im.naturalHeight : 'no img',
          imgDecoded: im ? (im.complete && im.naturalWidth > 0) : false,
          imgDisplay: im ? Math.round(im.getBoundingClientRect().width) + 'x' + Math.round(im.getBoundingClientRect().height) : null,
          clipBg: clip ? getComputedStyle(clip).backgroundColor : null,
          cshBg: csh ? getComputedStyle(csh).backgroundColor : null,
          cardBg: getComputedStyle(c).backgroundColor,
          srcHead: im ? (im.src || '').slice(0, 34) : null
        }
      })
    }
  })
  L(JSON.stringify(items, null, 1))
  await shot('03-items')

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
