const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2]
const OUT = process.argv[3]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const logFile = path.join(OUT, 'h5.log')
  fs.writeFileSync(logFile, '')
  const log = (s) => fs.appendFileSync(logFile, s + '\n')

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  page.on('pageerror', (e) => log('PAGE-ERR: ' + String(e).slice(0, 300)))
  page.on('console', (m) => { if (m.type() === 'error') log('CONSOLE-ERR: ' + m.text().slice(0, 300)) })
  page.on('requestfailed', (r) => log('REQ-FAIL: ' + r.method() + ' ' + r.url() + ' ' + (r.failure() || {}).errorText))
  page.on('response', async (r) => {
    if (r.url().includes(':8000')) log(`API ${r.status()} ${r.request().method()} ${r.url()}`)
  })

  await page.goto(URL, { waitUntil: 'load', timeout: 30000 })
  await sleep(1500)
  await page.screenshot({ path: path.join(OUT, 'h5-01.png') })
  log('entry: ' + (await page.evaluate(() => (document.querySelector('#phone')?.innerText || '').slice(0, 120).replace(/\n/g, ' | '))))

  const clicked = await page.evaluate(() => {
    const el = [...document.querySelectorAll('#phone button')].find((e) => (e.innerText || '').includes('微信登录'))
    if (!el) return false
    el.click(); return true
  })
  log('click 微信登录: ' + clicked)
  await sleep(6000)
  await page.screenshot({ path: path.join(OUT, 'h5-02.png') })
  log('after login: ' + (await page.evaluate(() => (document.querySelector('#phone')?.innerText || '').slice(0, 200).replace(/\n/g, ' | '))))
  log('token: ' + (await page.evaluate(() => localStorage.getItem('preview_ma_auth'))))
  await browser.close()
  console.log('done')
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
