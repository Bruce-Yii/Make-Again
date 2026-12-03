const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  let token = null
  page.on('request', req => { const h = req.headers(); if (h.authorization && h.authorization.startsWith('Bearer ')) token = h.authorization.slice(7) })
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(6000)
  const paths = [
    '/open/contest/homepageIdeas',
    '/open/contest/works', '/open/contest/works/list', '/open/contest/awards', '/open/contest/config',
    '/open/contest/detail', '/open/contest/tracks', '/open/contest/timeline', '/open/contest/info',
    '/open/works', '/open/awards', '/open/contest', '/open/config',
    '/rest/v1/ideas?select=*&status=eq.approved&limit=3',
    '/rest/v1/ideas?select=*&limit=3&order=likes.desc',
    '/rest/v1/awards?select=*&limit=3'
  ]
  const out = await page.evaluate(async ([t, list]) => {
    const res = []
    for (const p of list) {
      try {
        const r = await fetch('https://appio.alipay.com' + p, { headers: { accept: 'application/json', authorization: 'Bearer ' + t } })
        const txt = await r.text()
        res.push({ p, status: r.status, body: txt.slice(0, 180) })
      } catch (e) { res.push({ p, status: -1, body: String(e).slice(0, 90) }) }
    }
    return res
  }, [token, paths])
  for (const r of out) console.log(`${String(r.status).padEnd(4)} ${r.p.padEnd(46)} ${r.body.replace(/\s+/g,' ')}`)
  await browser.close()
})()
