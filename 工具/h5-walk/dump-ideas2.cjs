const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  let token = null
  page.on('request', req => { const h = req.headers(); if (h.authorization && h.authorization.startsWith('Bearer ')) token = h.authorization.slice(7) })
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(5000)
  const data = await page.evaluate(async (t) => {
    const H = { accept: 'application/json', authorization: 'Bearer ' + t }
    const home = await (await fetch('https://appio.alipay.com/open/contest/homepageIdeas', { headers: H })).json()
    const pages = []
    for (const sort of ['hot', 'new']) {
      for (let p = 1; p <= 5; p++) {
        const r = await fetch(`https://appio.alipay.com/open/contest/ideas?page=${p}&pageSize=50&sort=${sort}`, { headers: H })
        if (r.status !== 200) break
        const j = await r.json()
        const items = (j.data && j.data.items) || []
        pages.push(...items)
        if (items.length < 50) break
      }
    }
    return { home: (home.data || []), pages }
  }, token)
  const map = new Map()
  for (const it of [...data.home, ...data.pages]) if (it && it.content) map.set(it.id || it.content, it)
  const all = [...map.values()]
  fs.writeFileSync(OUT + '/ideas-merged.json', JSON.stringify(all, null, 1), 'utf8')
  console.log('homepage=' + data.home.length + ' paged=' + data.pages.length + ' 去重后=' + all.length)
  await browser.close()
})()
