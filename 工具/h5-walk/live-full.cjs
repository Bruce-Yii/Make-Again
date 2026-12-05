const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2] || 'https://b1sdclst20lx.app.qmuse.pub'
const OUT = process.argv[3] || 'D:\\12412\\AppData\\Local\\Temp\\ma-live-check'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 160)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 160)) })
  const bad = []
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 110)) })

  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(16000)

  L('TITLE: ' + (await page.title()))
  const frame = page.frames().find((f) => f.url() === 'about:srcdoc')
  L('srcdoc frame: ' + (frame ? 'yes' : 'NO'))
  if (!frame) {
    L('frames: ' + page.frames().map((f) => f.url().slice(0, 60)).join(' | '))
    fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
    await browser.close()
    return
  }

  const txt = async (n = 400) =>
    (await frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim())).slice(0, n)

  const clickT = async (w) =>
    frame.evaluate((w) => {
      const els = [...document.querySelectorAll('*')].filter(
        (el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8
      )
      if (els.length) { els[els.length - 1].click(); return true }
      return false
    }, w)

  const shot = async (name) => page.screenshot({ path: path.join(OUT, name + '.png') })

  L('--- LANDING ---')
  L(await txt())
  await shot('01-landing')

  // 走流程：开始 → 嗯，我在 → 信封 → 我准备好了 → 称呼
  const steps = ['开始', '嗯，我在', 'M', '我准备好了']
  for (const s of steps) { await clickT(s); await sleep(2800) }
  L('--- AFTER 4 CLICKS ---')
  L(await txt())

  // 填称呼
  await frame.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  L('--- AFTER NAME ---')
  L(await txt())

  // 想念谁
  await clickT('一段感情'); await sleep(900); await clickT('下一步'); await sleep(3200)
  await clickT('嗯，谢谢你'); await sleep(2800)
  await frame.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('阿远'); await sleep(400); await clickT('下一步'); await sleep(3200)
  await clickT('好，我们约定'); await sleep(2800)
  L('--- AFTER 约定 ---')
  L(await txt())

  // 找任何「以后慢慢聊」入口
  const leave = await frame.evaluate(() => {
    const html = document.body.innerHTML
    return {
      hasLeaveText: html.includes('以后慢慢聊'),
      hasLeaveClass: html.includes('ob-leave') || html.includes('ma-leave'),
      buttons: [...document.querySelectorAll('button')].map((b) => (b.innerText || '').trim()).filter(Boolean).slice(0, 20)
    }
  })
  L('--- LEAVE ENTRY --- ' + JSON.stringify(leave))

  // 点「以后慢慢聊」
  await clickT('以后慢慢聊'); await sleep(1800)
  L('--- AFTER LEAVE CLICK ---')
  L(await txt(300))
  await shot('02-leave-modal')
  await clickT('先进去'); await sleep(5000)
  L('--- AFTER 先进去 ---')
  L(await txt(500))
  await shot('03-chat')

  // 顶栏页签
  const tabs = await frame.evaluate(() => {
    const els = [...document.querySelectorAll('.tb-tab, .tb-seg button, [data-ma-tap]')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
      .map((el) => (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 12))
    return els
  })
  L('--- TABS --- ' + JSON.stringify(tabs))

  // 切到收藏
  const collectClicked = await frame.evaluate(() => {
    const b = [...document.querySelectorAll('*')].find(
      (el) => (el.innerText || '').trim() === '收藏' && el.getBoundingClientRect().width > 4
    )
    if (b) { b.click(); return true }
    return false
  })
  L('--- CLICK 收藏: ' + collectClicked)
  await sleep(6000)
  L('--- 收藏页 ---')
  L(await txt(600))
  await shot('04-collect')

  // 收藏面板 iframe
  const shelf = page.frames().filter((f) => f !== page.mainFrame() && f.url() !== 'about:srcdoc')
  L('extra frames: ' + shelf.map((f) => f.url().slice(0, 40)).join(' | '))

  // 在 srcdoc frame 里找 shelf iframe
  const inner = await frame.evaluate(() => {
    const ifr = [...document.querySelectorAll('iframe')]
    return ifr.map((i) => ({ title: i.title, src: i.src, w: i.getBoundingClientRect().width, h: i.getBoundingClientRect().height }))
  })
  L('--- INNER IFRAMES --- ' + JSON.stringify(inner))

  // 收藏页的四个文件夹
  const folders = await frame.evaluate(() => {
    const host = document.querySelector('[data-pkg="shelf"]')
    if (!host) return 'no host'
    const f = host.querySelector('iframe')
    if (!f) return 'no iframe in host'
    try {
      return f.contentDocument.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 500)
    } catch (e) { return 'ERR ' + e.message }
  })
  L('--- SHELF CONTENT ---')
  L(String(folders))
  await shot('05-shelf')

  // 展开文件夹 + 点第一张卡片
  const openResult = await frame.evaluate(() => {
    const host = document.querySelector('[data-pkg="shelf"]')
    if (!host) return 'no host'
    const f = host.querySelector('iframe')
    if (!f) return 'no iframe'
    const d = f.contentDocument
    const folder = d.querySelector('.folder, [data-key], .fld')
    if (!folder) return 'no folder el; body=' + d.body.innerText.slice(0, 200)
    folder.click()
    return 'clicked folder: ' + (folder.className || folder.getAttribute('data-key'))
  })
  L('--- OPEN FOLDER: ' + openResult)
  await sleep(2500)
  const cards = await frame.evaluate(() => {
    const host = document.querySelector('[data-pkg="shelf"]')
    const f = host && host.querySelector('iframe')
    if (!f) return 'no iframe'
    const d = f.contentDocument
    const cs = [...d.querySelectorAll('[data-pkg], .card, .card-item')]
    return { count: cs.length, sample: cs.slice(0, 4).map((c) => (c.innerText || '').trim().slice(0, 40) + ' pkg=' + (c.getAttribute('data-pkg') || '')) }
  })
  L('--- CARDS --- ' + JSON.stringify(cards))
  await shot('06-folder-open')

  // 点第一张带 pkg 的卡片
  const clickedCard = await frame.evaluate(() => {
    const host = document.querySelector('[data-pkg="shelf"]')
    const f = host && host.querySelector('iframe')
    if (!f) return 'no iframe'
    const d = f.contentDocument
    const c = [...d.querySelectorAll('[data-pkg]')][0]
    if (!c) return 'no card with data-pkg'
    c.click()
    return 'clicked: ' + (c.innerText || '').trim().slice(0, 30) + ' pkg=' + c.getAttribute('data-pkg')
  })
  L('--- CLICK CARD: ' + clickedCard)
  await sleep(9000)
  const layer = await frame.evaluate(() => {
    const l = document.querySelector('#maPkgFrame')
    if (!l) return 'no pkg layer'
    const d = l.contentDocument
    return {
      title: (document.querySelector('#maPkgTitle') || {}).textContent,
      w: l.getBoundingClientRect().width,
      h: l.getBoundingClientRect().height,
      text: d && d.body ? d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 400) : '(no doc)'
    }
  })
  L('--- PKG LAYER --- ' + JSON.stringify(layer))
  await shot('07-pkg-open')

  L('--- ERRORS ---')
  L(errors.slice(0, 15).join('\n') || '(none)')
  L('--- HTTP >= 400 ---')
  L(bad.slice(0, 15).join('\n') || '(none)')

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
