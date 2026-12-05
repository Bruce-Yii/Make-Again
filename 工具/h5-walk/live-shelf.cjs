const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2] || 'https://b1sdclst20lx.app.qmuse.pub'
const OUT = process.argv[3] || 'D:\\12412\\AppData\\Local\\Temp\\ma-live-check2'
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
  const bad = []
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 110)) })

  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(16000)

  const frame = page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!frame) { L('no srcdoc frame'); await browser.close(); return }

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
  L('--- 收藏页已打开 ---')
  await shot('01-shelf')

  // 辅助：进入 shelf iframe 的 document
  const shelfDoc = () =>
    frame.evaluate(() => {
      const host = document.querySelector('[data-pkg="shelf"]')
      const f = host && host.querySelector('iframe')
      return f ? f.contentDocument : null
    })

  // 1) 列出所有 page（四个文件夹）
  const pages = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    return {
      pageCount: d.querySelectorAll('.page').length,
      titles: [...d.querySelectorAll('.ptitle')].map((t) => t.textContent),
      cardCount: d.querySelectorAll('.card').length,
      cardVisible: [...d.querySelectorAll('.card')].filter((c) => {
        const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4
      }).length,
      frontRects: [...d.querySelectorAll('.page .front')].map((p) => {
        const r = p.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
      })
    }
  })
  L('--- PAGES --- ' + JSON.stringify(pages))

  // 2) 用真实鼠标点第一个文件夹的 front
  const fr = pages.frontRects[0]
  if (fr) {
    await page.mouse.click(fr.x + fr.w / 2, fr.y + fr.h / 2)
    await sleep(3000)
    L('--- 真实点击第一个文件夹 (x=' + (fr.x + fr.w / 2) + ', y=' + (fr.y + fr.h / 2) + ') ---')
    await shot('02-folder-open')
  }

  const afterOpen = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const cards = [...d.querySelectorAll('.card')]
    return {
      cardCount: cards.length,
      visible: cards.filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 }).length,
      firstRects: cards.slice(0, 6).map((c) => {
        const r = c.getBoundingClientRect()
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), hasImg: !!c.querySelector('img') }
      }),
      text: d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 300)
    }
  })
  L('--- AFTER OPEN --- ' + JSON.stringify(afterOpen))

  // 3) 真实点击第一张可见卡片
  const target = afterOpen.firstRects.find((r) => r.w > 20 && r.h > 20 && r.y > 0 && r.y < 844)
  if (target) {
    await page.mouse.click(target.x + target.w / 2, target.y + target.h / 2)
    await sleep(9000)
    L('--- 真实点击卡片 (x=' + (target.x + target.w / 2) + ', y=' + (target.y + target.h / 2) + ') ---')
    await shot('03-card-click')
  } else {
    L('--- 没有可点的可见卡片 ---')
  }

  const pkgLayer = await frame.evaluate(() => {
    const layer = [...document.querySelectorAll('div')].find((d) => d.querySelector && d.querySelector('#maPkgFrame'))
    const fr2 = document.querySelector('#maPkgFrame')
    if (!fr2) return { found: false, bodyHas: document.body.innerHTML.includes('maPkgFrame') }
    const d = fr2.contentDocument
    return {
      found: true,
      title: (document.querySelector('#maPkgTitle') || {}).textContent,
      rect: (() => { const r = fr2.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } })(),
      text: d && d.body ? d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 500) : '(no doc)',
      imgs: d ? d.querySelectorAll('img').length : -1,
      canvases: d ? d.querySelectorAll('canvas').length : -1,
      scripts: d ? d.querySelectorAll('script').length : -1
    }
  })
  L('--- PKG LAYER --- ' + JSON.stringify(pkgLayer))
  await shot('04-pkg')

  // 4) 返回
  const back = await frame.evaluate(() => {
    const b = document.querySelector('#maPkgBack')
    if (b) { b.click(); return true }
    return false
  })
  L('--- 点返回: ' + back)
  await sleep(2500)
  await shot('05-back')

  // 5) 切到第二个文件夹（左右滑动 / 点第二个 front）
  const pages2 = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    return [...d.querySelectorAll('.page .front')].map((p) => {
      const r = p.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    })
  })
  L('--- FRONT RECTS NOW --- ' + JSON.stringify(pages2))

  L('--- ERRORS ---')
  L(errors.slice(0, 12).join('\n') || '(none)')
  L('--- HTTP >= 400 ---')
  L(bad.slice(0, 12).join('\n') || '(none)')

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
