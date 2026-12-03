const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const net = []
  page.on('response', r => { if (r.url().includes('edsionc')) net.push(r.status() + ' ' + r.request().method() + ' ' + r.url().slice(0, 80)) })
  page.on('requestfailed', r => { if (r.url().includes('edsionc')) net.push('FAILED ' + r.url().slice(0, 80) + ' ' + ((r.failure() || {}).errorText || '')) })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(5000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  const clicked = await frame.evaluate(() => {
    const el = [...document.querySelectorAll('button')].find(e => (e.innerText || '').includes('开始'))
    if (!el) return false
    el.click(); return true
  })
  console.log('click 开始: ' + clicked)
  await sleep(6000)
  const t = await frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 300))
  console.log('FRAME TEXT: ' + t)
  await page.screenshot({ path: OUT + '/live-3.png' })
  console.log('NET: ' + (net.slice(0, 8).join(' || ') || 'none'))
  await browser.close()
})()

