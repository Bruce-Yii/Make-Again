const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2] || 'https://b1sdclst20lx.app.qmuse.pub'
const OUT = process.argv[3] || 'D:\\12412\\AppData\\Local\\Temp\\ma-live-check4'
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
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)) })

  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(16000)

  const frame = page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!frame) { L('no srcdoc'); await browser.close(); return }

  const clickT = async (w) =>
    frame.evaluate((w) => {
      const els = [...document.querySelectorAll('*')].filter(
        (el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8
      )
      if (els.length) { els[els.length - 1].click(); return true }
      return false
    }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await frame.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3200)
  await clickT('以后慢慢聊'); await sleep(1500)
  await clickT('先进去'); await sleep(5000)
  await clickT('收藏'); await sleep(7000)

  // 收藏 iframe 的状态 + 首页文件夹位置
  const info = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    const car = d.querySelector('#carousel')
    const kids = [...car.children].map((c) => {
      const r = c.getBoundingClientRect()
      return { cls: c.className, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    })
    return {
      mode: w.maFolders ? w.maFolders.mode : 'no maFolders',
      phone: { w: d.querySelector('#phone').clientWidth, h: d.querySelector('#phone').clientHeight },
      carouselKids: kids
    }
  })
  L('--- 收藏首页状态 --- ' + JSON.stringify(info))
  await shot('01-home')

  // 真实鼠标点中心文件夹（首页态的文件夹在 carousel 里）
  const cx = 195, cy = 500
  await page.mouse.click(cx, cy)
  await sleep(3500)
  await shot('02-clicked-folder')

  const opened = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    const cards = [...d.querySelectorAll('.card')]
    const vis = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
    return {
      mode: w.maFolders ? w.maFolders.mode : '?',
      visCards: vis.length,
      rects: vis.slice(0, 8).map((c) => {
        const r = c.getBoundingClientRect()
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
      })
    }
  })
  L('--- 点文件夹后 --- ' + JSON.stringify(opened))

  // 真实鼠标点第一张可见卡片
  if (opened.visCards > 0) {
    const t = opened.rects.find((r) => r.y > 60 && r.y < 700) || opened.rects[0]
    await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
    await sleep(10000)
    await shot('03-card-click')

    const pkg = await frame.evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return { found: false, hasLayer: !!document.querySelector('#maPkgBack') }
      const d = fr.contentDocument
      return {
        found: true,
        title: (document.querySelector('#maPkgTitle') || {}).textContent,
        rect: (() => { const r = fr.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } })(),
        text: d && d.body ? d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 400) : '(no doc)',
        imgs: d ? d.querySelectorAll('img').length : -1,
        canvases: d ? d.querySelectorAll('canvas').length : -1,
        scripts: d ? d.querySelectorAll('script').length : -1
      }
    })
    L('--- 打开的包 --- ' + JSON.stringify(pkg))

    // 返回
    const back = await frame.evaluate(() => {
      const b = document.querySelector('#maPkgBack')
      if (!b) return false
      const r = b.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    })
    L('--- 返回按钮 --- ' + JSON.stringify(back))
    if (back) {
      await page.mouse.click(back.x + back.w / 2, back.y + back.h / 2)
      await sleep(2500)
      await shot('04-back')
    }

    // 第二类：照片
    const state2 = await frame.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const w = f.contentWindow
      return { mode: w.maFolders ? w.maFolders.mode : '?' }
    })
    L('--- 返回后状态 --- ' + JSON.stringify(state2))
  }

  L('--- ERRORS ---')
  L(errors.slice(0, 15).join('\n') || '(none)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
