const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(6000)
  await page.screenshot({ path: process.argv[3] })
  const d = await page.evaluate(() => {
    const p = document.querySelector('#phone') || document.querySelector('.ma-phone')
    if (!p) return 'no phone'
    const r = p.getBoundingClientRect()
    const cs = getComputedStyle(p)
    return {
      rect: { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top) },
      display: cs.display, visibility: cs.visibility, opacity: cs.opacity,
      childCount: p.children.length,
      firstChild: p.children[0] ? p.children[0].className : 'none',
      innerTextLen: p.innerText.length
    }
  })
  console.log(JSON.stringify(d, null, 2))
  await browser.close()
})()
