const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-whiteboard'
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

  // ===== A. 收藏页白屏/卡顿：计时 + 卡片图片状态 =====
  L('=== A. 收藏页加载计时 ===')
  const t0 = Date.now()
  await clickT('收藏')
  // 每 200ms 采样一次，看什么时候出现内容
  let firstContent = null
  for (let i = 0; i < 60; i++) {
    await sleep(200)
    const s = await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      if (!f) return { hasFrame: false }
      const d = f.contentDocument
      const cards = d.querySelectorAll('.card')
      const imgs = [...d.querySelectorAll('.card img')]
      return {
        hasFrame: true,
        mode: f.contentWindow.maFolders ? f.contentWindow.maFolders.mode : '?',
        cards: cards.length,
        imgs: imgs.length,
        loaded: imgs.filter((im) => im.complete && im.naturalWidth > 0).length,
        broken: imgs.filter((im) => im.complete && im.naturalWidth === 0).length,
        visCards: [...cards].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 }).length
      }
    })
    const el = Date.now() - t0
    if (i % 5 === 0 || (s.hasFrame && s.visCards > 0 && firstContent === null)) {
      L('  t=' + el + 'ms ' + JSON.stringify(s))
    }
    if (s.hasFrame && s.visCards > 0 && firstContent === null) { firstContent = el; break }
  }
  L('  → 卡片可见耗时: ' + firstContent + 'ms')
  await shot('01-shelf-loaded')

  // ===== B. 卡片图片：尺寸和是否真的解码出来 =====
  L('\n=== B. 卡片图片状态 ===')
  const imgInfo = await fr().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const imgs = [...d.querySelectorAll('.card img')]
    return {
      count: imgs.length,
      sample: imgs.slice(0, 8).map((im) => {
        const r = im.getBoundingClientRect()
        return {
          natural: im.naturalWidth + 'x' + im.naturalHeight,
          display: Math.round(r.width) + 'x' + Math.round(r.height),
          complete: im.complete,
          srcHead: (im.src || '').slice(0, 40),
          srcLen: (im.src || '').length,
          opacity: getComputedStyle(im).opacity,
          visibility: getComputedStyle(im).visibility,
          objectFit: getComputedStyle(im).objectFit
        }
      })
    }
  })
  L(JSON.stringify(imgInfo, null, 1))
  await shot('02-cards')

  // ===== C. 物品文件夹：白板现象 =====
  L('\n=== C. 物品文件夹展开 ===')
  // 滑到物品
  for (let g = 0; g < 8; g++) {
    const now = await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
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
  await sleep(5000)
  const items = await fr().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    if (!cur) return null
    const cards = [...cur.querySelectorAll('.card')]
    return {
      page: (cur.querySelector('.ptitle') || {}).textContent,
      cards: cards.length,
      detail: cards.slice(0, 7).map((c) => {
        const r = c.getBoundingClientRect()
        const im = c.querySelector('img')
        const clip = c.querySelector('.cclip')
        return {
          pos: Math.round(r.x) + ',' + Math.round(r.y),
          size: Math.round(r.width) + 'x' + Math.round(r.height),
          hasImg: !!im,
          imgNatural: im ? im.naturalWidth + 'x' + im.naturalHeight : null,
          imgComplete: im ? im.complete : null,
          imgOpacity: im ? getComputedStyle(im).opacity : null,
          clipBg: clip ? getComputedStyle(clip).backgroundColor : null,
          imgFilter: im ? getComputedStyle(im).filter : null,
          srcLen: im ? (im.src || '').length : 0
        }
      })
    }
  })
  L(JSON.stringify(items, null, 1))
  await shot('03-items-open')

  // ===== D. 信箱模糊：canvas 分辨率 vs 显示尺寸 =====
  L('\n=== D. 信箱 canvas 分辨率 ===')
  const cards2 = await fr().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    const vis = [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 })
    return vis.slice(0, 3).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
  })
  if (cards2.length) {
    // 切回信件文件夹
    await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      if (f.contentWindow.maFolders.mode === 'open') f.contentWindow.maFolders.toBoard()
    })
    await sleep(2500)
    for (let g = 0; g < 8; g++) {
      const now = await fr().evaluate(() => {
        const f = document.querySelector('[data-pkg="shelf"] iframe')
        const d = f.contentDocument
        const folds = [...d.querySelectorAll('#carousel .fold')]
        if (!folds.length) return -1
        let best = 0, bd = Infinity
        folds.forEach((el, k) => { const r = el.getBoundingClientRect(); const dx = Math.abs(r.x + r.width / 2 - 195); if (dx < bd) { bd = dx; best = k } })
        return best
      })
      if (now === 0 || now < 0) break
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 500, id: 1 }] })
      await sleep(40)
      for (let k = 1; k <= 14; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 120 + 180 * (k / 14), y: 500, id: 1 }] }); await sleep(20) }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await sleep(1600)
    }
    await page.mouse.click(195, 500)
    await sleep(5000)
    const lc = await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
      const cur = pages[0]
      const vis = [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 })
      return vis.slice(1, 3).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
    })
    if (lc.length) {
      await tap(lc[0].x, lc[0].y)
      await sleep(10000)
      const mb = await fr().evaluate(() => {
        const p = document.querySelector('#maPkgFrame')
        if (!p) return null
        const d = p.contentDocument
        const w = p.contentWindow
        const app = d.querySelector('#app')
        const canvases = [...d.querySelectorAll('canvas')]
        return {
          iframeSize: Math.round(p.getBoundingClientRect().width) + 'x' + Math.round(p.getBoundingClientRect().height),
          appSize: app ? app.clientWidth + 'x' + app.clientHeight : null,
          appStyle: app ? { w: app.style.width, h: app.style.height } : null,
          canvases: canvases.map((c) => {
            const r = c.getBoundingClientRect()
            return {
              w: c.width, h: c.height,
              display: Math.round(r.width) + 'x' + Math.round(r.height),
              ratio: (c.width / Math.max(1, r.width)).toFixed(2),
              cls: c.className || c.id
            }
          }),
          imgs: [...d.querySelectorAll('img')].slice(0, 6).map((im) => {
            const r = im.getBoundingClientRect()
            return { natural: im.naturalWidth + 'x' + im.naturalHeight, display: Math.round(r.width) + 'x' + Math.round(r.height), ratio: (im.naturalWidth / Math.max(1, r.width)).toFixed(2) }
          }),
          dpr: w.devicePixelRatio
        }
      })
      L(JSON.stringify(mb, null, 1))
      await shot('04-mailbox')
    }
  }

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
