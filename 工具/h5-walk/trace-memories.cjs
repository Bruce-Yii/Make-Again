const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-memories'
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
  L('=== 回忆页初始 ===')
  const t0 = await txt()
  L(t0.slice(0, 300).replace(/\n/g, ' | '))
  await shot('01-memories')

  // 列出所有 mp-sec 区块
  const secs = await fr().evaluate(() => {
    const els = [...document.querySelectorAll('.mp-sec')]
    return els.map((e) => {
      const h = e.querySelector('.mp-h')
      const r = e.getBoundingClientRect()
      return { title: h ? h.textContent.trim() : '', count: (e.querySelector('.mp-count') || {}).textContent || '', y: Math.round(r.y), h: Math.round(r.height) }
    })
  })
  L('\n区块: ' + JSON.stringify(secs, null, 1))

  // 信封元素
  const envs = await fr().evaluate(() => {
    const els = [...document.querySelectorAll('.mp-env')]
    return els.map((e) => {
      const r = e.getBoundingClientRect()
      const t = e.querySelector('.mp-env-title')
      return { title: t ? t.textContent.trim() : '', x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) }
    })
  })
  L('\n信封: ' + JSON.stringify(envs, null, 1))

  if (envs.length) {
    L('\n=== 点第一个信封 ===')
    await tap(envs[0].x, envs[0].y)
    await sleep(3500)
    const t1 = await txt()
    L('屏: ' + t1.slice(0, 400).replace(/\n/g, ' | '))
    await shot('02-letter-open')

    // 读信层的 DOM
    const layer = await fr().evaluate(() => {
      const paper = document.querySelector('.mp-paper')
      const sheet = document.querySelector('.mp-sheet')
      const out = {}
      out.mpPaper = paper ? { w: Math.round(paper.getBoundingClientRect().width), h: Math.round(paper.getBoundingClientRect().height), text: (paper.innerText || '').slice(0, 120).replace(/\n/g, '|') } : null
      out.mpSheet = sheet ? { cls: sheet.className, w: Math.round(sheet.getBoundingClientRect().width) } : null
      // 所有可见的顶层块
      out.tops = [...document.querySelectorAll('.mp > *, .memories > *, body > *')].slice(0, 12).map((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { tag: e.tagName, cls: e.className, w: Math.round(r.width), h: Math.round(r.height), disp: s.display, vis: s.visibility } })
      // 找「不再收到 TA 的信」和「举报」
      out.actions = [...document.querySelectorAll('.mp-action, [class*=mp-action]')].map((e) => { const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim(), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
      // 找信纸上的引用/关键词
      out.quote = (() => { const q = document.querySelector('.mp-paper [class*=quote], .mp-quote'); return q ? q.textContent.trim().slice(0, 80) : null })()
      out.keywords = [...document.querySelectorAll('.mp-paper [class*=keyword], .mp-keyword')].map((e) => e.textContent.trim())
      return out
    })
    L('\n读信层 DOM: ' + JSON.stringify(layer, null, 1))

    // 关闭方式：源码 memories-panel 的 reading 状态
    L('\n=== 找关闭方式 ===')
    const closers = await fr().evaluate(() => {
      const els = [...document.querySelectorAll('*')].filter((e) => {
        const t = (e.innerText || '').trim()
        const r = e.getBoundingClientRect()
        return r.width > 8 && r.height > 8 && r.y < 200 && /关闭|收起|×|✕|返回|‹/.test(t) && t.length < 8
      })
      return els.map((e) => { const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim(), cls: e.className, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
    })
    L('顶部的关闭类元素: ' + JSON.stringify(closers))

    // 点 mp-paper 之外的遮罩
    const dim = await fr().evaluate(() => {
      const el = document.querySelector('.mp-sheet, [class*=scrim], [class*=dim], [class*=mask]')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { cls: el.className, x: Math.round(r.x + 10), y: Math.round(r.y + 10), w: Math.round(r.width) }
    })
    L('遮罩: ' + JSON.stringify(dim))
    if (dim) {
      await tap(dim.x, dim.y)
      await sleep(2500)
      const t2 = await txt()
      L('点遮罩后屏: ' + t2.slice(0, 150).replace(/\n/g, ' | '))
      await shot('03-after-dim')
    }

    // 直接切页签看能不能离开
    L('\n=== 切「陪伴」页签 ===')
    await fr().evaluate(() => {
      const el = [...document.querySelectorAll('.tb-seg-item, [class*=tb-seg]')].find((e) => /陪伴/.test((e.innerText || '').trim()))
      if (el) el.click()
    })
    await sleep(3000)
    const t3 = await txt()
    L('屏: ' + t3.slice(0, 150).replace(/\n/g, ' | '))
    await shot('04-after-switch')

    // 切收藏
    L('\n=== 切「收藏」页签 ===')
    await clickT('收藏'); await sleep(9000)
    const shelf = await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      if (!f) return null
      const d = f.contentDocument
      return { mode: f.contentWindow.maFolders ? f.contentWindow.maFolders.mode : '?', titles: [...d.querySelectorAll('.ptitle')].map((t) => t.textContent) }
    })
    L('收藏页: ' + JSON.stringify(shelf))
    await shot('05-shelf')
  }

  L('\n=== 页面错误 ===')
  L(errs.slice(0, 8).join('\n') || '(无)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
