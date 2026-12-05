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
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)) })
  const failed = []
  page.on('requestfailed', (r) => failed.push(r.url().slice(0, 120) + ' ' + (r.failure() && r.failure().errorText)))
  const bad = []
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 120)) })

  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 90000 })
  await sleep(2500)

  L('TITLE: ' + (await page.title()))

  // 外层 shell 里是 iframe（srcDoc）。找出来。
  const frames = page.frames()
  L('FRAMES: ' + frames.length)
  let app = null
  for (const f of frames) {
    const t = await f.evaluate(() => document.title + '|' + (document.body ? document.body.innerText.slice(0, 60) : '')).catch(() => '')
    L('  frame: ' + f.url().slice(0, 60) + ' => ' + t.replace(/\n/g, ' '))
    if (t && /Make Again|开始|登录/.test(t) && f !== page.mainFrame()) app = f
  }
  if (!app) app = page.mainFrame()

  const text = await app.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim())
  L('--- BODY TEXT (first 800) ---')
  L(text.slice(0, 800))
  await page.screenshot({ path: path.join(OUT, '01-landing.png') })

  // 找可点的按钮
  const btns = await app.evaluate(() =>
    [...document.querySelectorAll('button, [data-ma-tap], .btn')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
      .map((el) => (el.innerText || '[icon]').trim().replace(/\s+/g, ' ').slice(0, 24))
  )
  L('--- BUTTONS ---')
  L(btns.join(' | '))

  L('--- ERRORS ---')
  L(errors.join('\n') || '(none)')
  L('--- FAILED REQUESTS ---')
  L(failed.join('\n') || '(none)')
  L('--- HTTP >= 400 ---')
  L(bad.join('\n') || '(none)')

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
