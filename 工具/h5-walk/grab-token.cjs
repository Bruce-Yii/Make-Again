const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  let token = null
  page.on('request', req => {
    const h = req.headers()
    if (h.authorization && h.authorization.startsWith('Bearer ')) token = h.authorization.slice(7)
  })
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(6000)
  console.log('BROWSER_TOKEN ' + token)
  if (token) {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
    console.log('PAYLOAD ' + JSON.stringify(payload))
  }
  await browser.close()
})()
