const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  let token = null
  page.on('request', req => { const h = req.headers(); if (h.authorization && h.authorization.startsWith('Bearer ')) token = h.authorization.slice(7) })
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(6000)
  const out = await page.evaluate(async (t) => {
    const base = 'https://appio.alipay.com'
    const urls = [
      '/rest/v1/announcements?select=*&limit=1',
      '/rest/v1/ideas?select=*&limit=2',
      '/rest/v1/works?select=*&limit=2',
      '/open/contest/homepageIdeas'
    ]
    const res = []
    for (const u of urls) {
      try {
        const r = await fetch(base + u, { headers: { accept: 'application/json', authorization: 'Bearer ' + t } })
        const txt = await r.text()
        res.push({ u, status: r.status, body: txt.slice(0, 220) })
      } catch (e) { res.push({ u, error: String(e).slice(0, 120) }) }
    }
    return res
  }, token)
  console.log(JSON.stringify(out, null, 2))
  await browser.close()
})()
