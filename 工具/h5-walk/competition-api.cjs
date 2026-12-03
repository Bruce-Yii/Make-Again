const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 1200 })
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36')

  const hits = []
  page.on('response', async (res) => {
    const url = res.url()
    const ct = (res.headers()['content-type'] || '').toLowerCase()
    if (!/json|javascript/.test(ct) && !/api|data|query|list/.test(url)) return
    if (url.endsWith('.js') || url.endsWith('.css') || url.includes('gw.alipayobjects.com')) return
    let body = ''
    try { body = await res.text() } catch (_) {}
    hits.push({ url, status: res.status(), method: res.request().method(), ct, size: body.length, body: body.slice(0, 4000) })
  })

  const pages = ['https://emerge.alipay.com/', 'https://emerge.alipay.com/works', 'https://emerge.alipay.com/ideas']
  for (const url of pages) {
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 })
      await sleep(3000)
      await page.evaluate(async () => { for (let i = 0; i < 5; i++) { window.scrollBy(0, window.innerHeight); await new Promise(r => setTimeout(r, 400)) } })
      await sleep(2000)
    } catch (e) { hits.push({ url, error: e.message }) }
  }

  fs.writeFileSync(path.join(OUT, 'api-hits.json'), JSON.stringify(hits, null, 2), 'utf8')
  console.log('捕获 ' + hits.length + ' 条')
  const uniq = [...new Set(hits.map(h => (h.method || '') + ' ' + (h.url || '').split('?')[0]))]
  console.log(uniq.slice(0, 40).join('\n'))
  await browser.close()
})()
