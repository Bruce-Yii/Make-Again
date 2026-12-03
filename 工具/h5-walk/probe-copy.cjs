const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const fs = require('fs')
;(async () => {
  const OUT = process.argv[3]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto(process.argv[2], { waitUntil: 'load' })
  await sleep(1500)
  await page.screenshot({ path: OUT + '/c1-login.png' })
  const t1 = await page.evaluate(() => document.querySelector('#phone').innerText.replace(/\n+/g, ' | '))
  const click = (w) => page.evaluate((w) => {
    const all = [...document.querySelectorAll('#phone *')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (!all.length) return false
    all[all.length - 1].click(); return true
  }, w)
  await click('开始'); await sleep(4000)
  await click('嗯，我在'); await sleep(2500)
  await click('M'); await sleep(2500)
  await click('我准备好了'); await sleep(3000)
  await page.screenshot({ path: OUT + '/c2-profile.png' })
  const t2 = await page.evaluate(() => document.querySelector('#phone').innerText.replace(/\n+/g, ' | '))
  console.log('LOGIN: ' + t1.slice(0, 120))
  console.log('PROFILE: ' + t2.slice(0, 200))
  await browser.close()
})()
