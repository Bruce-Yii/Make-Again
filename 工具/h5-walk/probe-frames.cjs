const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(6000)
  const frames = page.frames()
  for (const f of frames) {
    try {
      const t = await f.evaluate(() => (document.body ? document.body.innerText : '').replace(/\n+/g, ' | ').slice(0, 200))
      console.log('FRAME ' + f.url().slice(0, 60) + ' :: ' + t)
    } catch (e) { console.log('FRAME ' + f.url().slice(0, 60) + ' :: <无法读取>') }
  }
  await page.screenshot({ path: OUT + '/live-2.png' })
  await browser.close()
})()
