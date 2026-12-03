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
  await sleep(6000)
  const spec = await page.evaluate(async (t) => {
    const r = await fetch('https://appio.alipay.com/rest/v1/', { headers: { accept: 'application/json', authorization: 'Bearer ' + t } })
    const txt = await r.text()
    return { status: r.status, body: txt.slice(0, 300), len: txt.length }
  }, token)
  console.log('spec status=' + spec.status + ' len=' + spec.len)
  console.log(spec.body)
  // 保存完整 spec
  const full = await page.evaluate(async (t) => {
    const r = await fetch('https://appio.alipay.com/rest/v1/', { headers: { accept: 'application/json', authorization: 'Bearer ' + t } })
    return await r.text()
  }, token)
  fs.writeFileSync(OUT + '/openapi.json', full, 'utf8')
  try {
    const j = JSON.parse(full)
    console.log('TABLES: ' + Object.keys(j.definitions || {}).sort().join(', '))
  } catch (e) { console.log('非 JSON') }
  await browser.close()
})()
