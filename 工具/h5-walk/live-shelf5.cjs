const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2] || 'https://b1sdclst20lx.app.qmuse.pub'
const OUT = process.argv[3] || 'D:\\12412\\AppData\\Local\\Temp\\ma-live-check6'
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
  await page.mouse.click(195, 500)
  await sleep(5000)

  // 直接读 shelf 里的 W / H
  const dims = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    // W/H 是 script 顶层 let，不在 window 上；用布局反推
    const phone = d.querySelector('#phone')
    const inner = d.querySelector('.page .inner')
    const card = d.querySelector('.page .card')
    return {
      innerWidth: w.innerWidth,
      innerHeight: w.innerHeight,
      phoneClient: { w: phone.clientWidth, h: phone.clientHeight },
      phoneStyle: { w: phone.style.width, h: phone.style.height, cls: phone.className },
      innerStyleHeight: inner.style.height,
      innerRect: (() => { const r = inner.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } })(),
      cardStyle: card ? { w: card.style.width, h: card.style.height, transform: card.style.transform } : null
    }
  })
  L('--- DIMS --- ' + JSON.stringify(dims, null, 1))

  // 强制触发 resize，看 layoutCards 会不会跑
  const after = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    // 切回 home 再回 open，触发 resize 路径
    w.dispatchEvent(new w.Event('resize'))
    return { mode: w.maFolders.mode }
  })
  L('--- after resize event --- ' + JSON.stringify(after))
  await sleep(1500)

  // 手动调用 maFolders 的接口
  const viaApi = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    w.maFolders.openKind('letters')
    return { mode: w.maFolders.mode }
  })
  L('--- openKind(letters) --- ' + JSON.stringify(viaApi))
  await sleep(4000)
  const check = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const inner = d.querySelector('.page .inner')
    const cards = [...d.querySelectorAll('.page .card')].slice(0, 3).map((c) => {
      const r = c.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), styleW: c.style.width, styleH: c.style.height }
    })
    return { mode: f.contentWindow.maFolders.mode, innerH: inner.style.height, innerRectH: Math.round(inner.getBoundingClientRect().height), cards }
  })
  L('--- CHECK --- ' + JSON.stringify(check, null, 1))
  await page.screenshot({ path: path.join(OUT, '01-after-openkind.png') })

  L('--- ERRORS ---')
  L(errors.slice(0, 15).join('\n') || '(none)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
