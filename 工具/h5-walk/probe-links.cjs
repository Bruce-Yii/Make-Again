const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 1200 })
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(3000)
  await page.evaluate(async () => { for (let i = 0; i < 8; i++) { window.scrollBy(0, window.innerHeight); await new Promise(r => setTimeout(r, 400)) } })
  await sleep(1500)
  const out = await page.evaluate(() => {
    const links = [...document.querySelectorAll('a')].map(a => (a.href || '') + ' :: ' + (a.innerText || '').trim().slice(0, 30))
    const yuque = [...document.querySelectorAll('*')].filter(el => (el.outerHTML || '').includes('yuque')).slice(0, 5).map(el => el.outerHTML.slice(0, 300))
    return { links: [...new Set(links)].slice(0, 50), yuque }
  })
  console.log(JSON.stringify(out, null, 2))
  await browser.close()
})()
