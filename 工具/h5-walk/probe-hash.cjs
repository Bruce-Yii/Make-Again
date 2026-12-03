const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 1200 })
  const hits = []
  page.on('response', async res => {
    const u = res.url()
    if (u.includes('appio.alipay.com') && !u.includes('/token/')) {
      let body = ''
      try { body = await res.text() } catch (_) {}
      hits.push({ u: u.replace('https://appio.alipay.com',''), status: res.status(), body: body.slice(0, 120) })
    }
  })
  for (const hash of ['#/works', '#/awards', '#/ideas']) {
    await page.goto('https://emerge.alipay.com/' + hash, { waitUntil: 'networkidle2', timeout: 45000 })
    await sleep(4000)
    await page.evaluate(async () => { for (let i=0;i<4;i++){ window.scrollBy(0,900); await new Promise(r=>setTimeout(r,400)) } })
    await sleep(2000)
  }
  const uniq = []
  const seen = new Set()
  for (const h of hits) { const k = h.u.split('?')[0] + h.status; if (!seen.has(k)) { seen.add(k); uniq.push(h) } }
  for (const h of uniq) console.log(`${h.status} ${h.u.slice(0,90).padEnd(90)} ${h.body.replace(/\s+/g,' ').slice(0,80)}`)
  await browser.close()
})()
