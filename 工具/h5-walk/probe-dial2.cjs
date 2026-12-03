const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(12000)
  const pwd = await page.$('input[type=password]'); await pwd.type('makeagain'); await page.click('button[type=submit]')
  await sleep(12000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  await frame.evaluate(() => window.maNative.wx.makePhoneCall({ phoneNumber: '4001619995' }))
  await sleep(2500)
  const tip = await frame.evaluate(() => {
    const el = document.getElementById('ma-dial-tip')
    return el ? el.innerText.replace(/\n+/g, ' | ') : 'none'
  })
  console.log('兜底卡片: ' + tip)
  await page.screenshot({ path: OUT + '/dial-fallback.png' })
  // 点复制
  await frame.evaluate(() => {
    const el = document.getElementById('ma-dial-tip')
    const btn = el && [...el.querySelectorAll('button')].find(b => b.textContent.includes('复制'))
    if (btn) btn.click()
  })
  await sleep(600)
  console.log('复制后: ' + await frame.evaluate(() => document.getElementById('ma-dial-tip')?.innerText.replace(/\n+/g, ' | ')))
  await browser.close()
})()
