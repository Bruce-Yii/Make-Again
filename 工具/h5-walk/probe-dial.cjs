const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--use-fake-ui-for-media-stream'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(12000)
  const pwd = await page.$('input[type=password]'); await pwd.type('makeagain'); await page.click('button[type=submit]')
  await sleep(12000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  const info = await frame.evaluate(() => {
    const fn = window.maNative.wx.makePhoneCall
    let threw = null
    try { fn({ phoneNumber: '4001619995' }) } catch (e) { threw = String(e).slice(0, 80) }
    return { source: String(fn).slice(0, 120), threw }
  })
  console.log(JSON.stringify(info, null, 2))
  await browser.close()
})()
