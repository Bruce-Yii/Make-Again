const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  const text = () => frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 200))
  const click = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (!all.length) return false
    all[all.length - 1].click(); return true
  }, w)
  // 直接进告别仪式
  await frame.evaluate(() => window.maNative.wx.navigateTo({ url: '/pages/farewell/farewell' }))
  await sleep(4000)
  console.log('F1: ' + await text())
  await page.screenshot({ path: OUT + '/demo-farewell-1.png' })
  await click('一段已经结束的感情'); await sleep(3000)
  console.log('F2: ' + await text())
  await page.screenshot({ path: OUT + '/demo-farewell-2.png' })
  await click('好，我们开始'); await sleep(3500)
  console.log('F3: ' + await text())
  await page.screenshot({ path: OUT + '/demo-farewell-3.png' })
  await browser.close()
})()
