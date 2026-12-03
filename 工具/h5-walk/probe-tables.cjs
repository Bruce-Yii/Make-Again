const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  let token = null
  page.on('request', req => { const h = req.headers(); if (h.authorization && h.authorization.startsWith('Bearer ')) token = h.authorization.slice(7) })
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(6000)
  const tables = ['contest','contests','contest_config','contest_info','contest_rule','contest_rules','contest_track','contest_tracks','tracks','track','awards','award','contest_awards','works','work','contest_works','submissions','submission','signups','registrations','entries','ideas','contest_ideas','banners','faqs','schedule','timeline','judges','criteria','evaluation_criteria','quarters','seasons','notice','notices','config','configs','work_materials','work_signups']
  const rows = await page.evaluate(async ([t, list]) => {
    const out = []
    for (const name of list) {
      try {
        const r = await fetch(`https://appio.alipay.com/rest/v1/${name}?select=*&limit=1`, { headers: { accept: 'application/json', authorization: 'Bearer ' + t } })
        const txt = await r.text()
        out.push({ name, status: r.status, body: txt.slice(0, 160) })
      } catch (e) { out.push({ name, status: -1, body: String(e).slice(0, 80) }) }
    }
    return out
  }, [token, tables])
  for (const r of rows) console.log(`${String(r.status).padEnd(4)} ${r.name.padEnd(20)} ${r.body.replace(/\s+/g, ' ')}`)
  await browser.close()
})()
