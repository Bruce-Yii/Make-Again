const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2] || 'https://b1sdclst20lx.app.qmuse.pub'
const OUT = process.argv[3] || 'D:\\12412\\AppData\\Local\\Temp\\ma-live-check5'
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

  const deep = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const w = f.contentWindow
    const d = f.contentDocument
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } }
    const cs = (el) => { if (!el) return null; const s = w.getComputedStyle(el); return { display: s.display, visibility: s.visibility, opacity: s.opacity, w: el.offsetWidth, h: el.offsetHeight, transform: s.transform.slice(0, 60) } }

    const pagesEl = d.querySelector('#pages')
    const pages = [...d.querySelectorAll('.page')]
    const out = {
      mode: w.maFolders ? w.maFolders.mode : '?',
      pagesEl: { rect: rect(pagesEl), style: cs(pagesEl) },
      pages: pages.map((p) => ({
        rect: rect(p),
        style: cs(p),
        clip: { rect: rect(p.querySelector('.clip')), style: cs(p.querySelector('.clip')) },
        scroller: { rect: rect(p.querySelector('.scroller')), style: cs(p.querySelector('.scroller')) },
        inner: { rect: rect(p.querySelector('.inner')), style: cs(p.querySelector('.inner')), html: (p.querySelector('.inner').innerHTML || '').length },
        cardCount: p.querySelectorAll('.card').length,
        firstCard: (() => { const c = p.querySelector('.card'); return c ? { rect: rect(c), style: cs(c) } : null })()
      }))
    }
    return out
  })
  L('--- 展开后深度检查 ---')
  L(JSON.stringify(deep, null, 1))

  L('--- ERRORS ---')
  L(errors.slice(0, 15).join('\n') || '(none)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
