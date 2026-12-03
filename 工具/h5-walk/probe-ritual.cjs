const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2]
const OUT = process.argv[3]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const logFile = path.join(OUT, 'ritual.log')
  fs.writeFileSync(logFile, '')
  const log = (s) => fs.appendFileSync(logFile, s + '\n')

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  page.on('pageerror', (e) => log('PAGE-ERR: ' + String(e).slice(0, 300)))
  page.on('response', async (r) => {
    const u = r.url()
    if (u.includes(':8000') && r.request().method() !== 'OPTIONS') log(`API ${r.status()} ${r.request().method()} ${u.replace('http://127.0.0.1:8000', '')}`)
  })

  const text = () => page.evaluate(() => (document.querySelector('#phone')?.innerText || '').replace(/\n{2,}/g, '\n').trim())
  const shot = async (name) => {
    await page.screenshot({ path: path.join(OUT, name + '.png') })
    const t = await text()
    log(`\n===== ${name} =====\n` + t.slice(0, 500))
    return t
  }
  const clickText = (want) => page.evaluate((w) => {
    const all = [...document.querySelectorAll('#phone *')].filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 8 && r.height > 8 && (el.innerText || '').trim().includes(w)
    })
    if (!all.length) return false
    all[all.length - 1].click()
    return (all[all.length - 1].innerText || '').trim().slice(0, 20)
  }, want)
  const clickPrimary = () => page.evaluate(() => {
    const els = [...document.querySelectorAll('#phone button')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 40 && r.height > 28 })
      .filter((el) => !el.hasAttribute('disabled'))
    if (!els.length) return null
    const el = els.map((e) => ({ e, r: e.getBoundingClientRect() })).sort((a, b) => b.r.top - a.r.top || b.r.width * b.r.height - a.r.width * a.r.height)[0].e
    const label = (el.innerText || '').trim().slice(0, 24)
    el.click()
    return label || '[icon]'
  })

  await page.goto(URL, { waitUntil: 'load', timeout: 30000 })
  await sleep(1500)
  await page.evaluate(() => { const el = [...document.querySelectorAll('#phone button')].find((e) => (e.innerText || '').includes('微信登录')); el && el.click() })
  await sleep(4500)
  await page.evaluate(() => window.maNative.wx.navigateTo({ url: '/pages/farewell/farewell' }))
  await sleep(4000)
  await shot('r0-选择')

  const picked = await clickText('一段已经结束的感情')
  log('\n选kind: ' + JSON.stringify(picked))
  await sleep(3500)
  await shot('r1-intro')

  for (let i = 0; i < 20; i++) {
    const t = await text()
    if (/归档完成|档案库|已经收进档案/.test(t)) { log('\n>>> 已归档'); break }
    const label = await clickPrimary()
    log(`\n第${i}步 点击=${JSON.stringify(label)}`)
    if (!label) break
    await sleep(3000)
    await shot(`r2-${String(i).padStart(2, '0')}`)
  }
  await shot('r9-结束')
  await browser.close()
  console.log('done')
})().catch((e) => { console.error('FAILED', e); process.exit(1) })

