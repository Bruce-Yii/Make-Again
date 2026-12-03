const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(5000)
  const store = await page.evaluate(() => {
    const ls = {}
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = String(localStorage.getItem(k)).slice(0, 120) }
    const jwtLike = Object.entries(ls).filter(([k, v]) => v.startsWith('eyJ'))
    return { ls, jwtKeys: jwtLike.map(([k]) => k), cookie: document.cookie.slice(0, 200) }
  })
  console.log('localStorage keys: ' + Object.keys(store.ls).join(' | '))
  console.log('jwt keys: ' + store.jwtKeys.join(','))
  // 用页面上下文直接打接口
  const probe = await page.evaluate(async () => {
    const urls = [
      '/open/contest/homepageIdeas',
      '/rest/v1/announcements?select=*&limit=1',
      '/rest/v1/ideas?select=*&limit=2'
    ]
    const out = []
    for (const u of urls) {
      try {
        const r = await fetch(u, { headers: { accept: 'application/json' } })
        const txt = await r.text()
        out.push({ u, status: r.status, body: txt.slice(0, 200) })
      } catch (e) { out.push({ u, error: String(e).slice(0, 100) }) }
    }
    return out
  })
  console.log(JSON.stringify(probe, null, 2))
  await browser.close()
})()
