const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  const fails = []
  page.on('response', r => { if (r.status() >= 400) fails.push(r.status() + ' ' + r.url().slice(0, 100)) })
  page.on('requestfailed', r => fails.push('FAIL ' + r.url().slice(0, 100)))
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(12000)
  console.log('frames: ' + page.frames().map(f => f.url().slice(0, 40)).join(' | '))
  console.log('fails: ' + (fails.slice(0, 6).join(' || ') || 'none'))
  const body = await page.evaluate(() => document.body.innerText.slice(0, 100))
  console.log('top text: ' + body.replace(/\n+/g, ' | '))
  await page.screenshot({ path: OUT + '/live-4.png' })
  await browser.close()
})()
