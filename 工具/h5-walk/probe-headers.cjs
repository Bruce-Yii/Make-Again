const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  page.on('request', req => {
    const u = req.url()
    if (u.includes('/rest/v1/') || u.includes('/open/contest')) {
      console.log('\n' + req.method() + ' ' + u.slice(0, 110))
      console.log('HEADERS ' + JSON.stringify(req.headers()))
    }
  })
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(4000)
  await page.evaluate(async () => { for (let i=0;i<4;i++){ window.scrollBy(0, 800); await new Promise(r=>setTimeout(r,400)) } })
  await sleep(2500)
  await browser.close()
})()
