const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2]
const OUT = process.argv[3]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const logFile = path.join(OUT, 'direct.log')
  fs.writeFileSync(logFile, '')
  const log = (s) => fs.appendFileSync(logFile, s + '\n')

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  page.on('pageerror', (e) => log('PAGE-ERR: ' + String(e).slice(0, 300)))
  page.on('console', (m) => { if (m.type() === 'error') log('CONSOLE-ERR: ' + m.text().slice(0, 200)) })
  page.on('response', async (r) => {
    const u = r.url()
    if (u.includes(':8000') && r.request().method() !== 'OPTIONS') log(`API ${r.status()} ${r.request().method()} ${u.replace('http://127.0.0.1:8000', '')}`)
  })

  await page.goto(URL, { waitUntil: 'load', timeout: 30000 })
  await sleep(1500)
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('#phone button')].find((e) => (e.innerText || '').includes('微信登录'))
    el && el.click()
  })
  await sleep(4500)

  const go = await page.evaluate(() => {
    if (!window.maNative || !window.maNative.wx) return 'no maNative'
    window.maNative.wx.navigateTo({ url: '/pages/farewell/farewell' })
    return 'navigated'
  })
  log('navigate: ' + go)
  await sleep(5000)
  const t = await page.evaluate(() => (document.querySelector('#phone')?.innerText || '').replace(/\n{2,}/g, '\n').trim())
  log('\n===== farewell page =====\n' + t.slice(0, 800))
  await page.screenshot({ path: path.join(OUT, 'direct-farewell.png') })

  // 看看页面上的按钮
  const buttons = await page.evaluate(() => [...document.querySelectorAll('#phone button, #phone [data-ma-tap]')]
    .map((e) => (e.innerText || '[icon]').trim().slice(0, 20)).filter(Boolean).slice(0, 20))
  log('\nbuttons: ' + buttons.join(' | '))
  await browser.close()
  console.log('done')
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
