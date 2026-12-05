const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  page.on('pageerror', e => console.log('ERR: ' + String(e).slice(0,200)))
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(3000)
  await page.evaluate(() => document.getElementById('giftBtn').click())
  await sleep(6000)
  const info = await page.evaluate(() => {
    const shelf = document.getElementById('shelf')
    const frame = document.getElementById('shelfFrame')
    return {
      shelfOn: shelf ? shelf.className : 'none',
      frameSrc: frame ? frame.src : 'none',
      frameSrcAttr: frame ? frame.getAttribute('src') : 'none'
    }
  })
  console.log(JSON.stringify(info, null, 2))
  console.log('frames: ' + page.frames().map(f => f.url().slice(-40)).join(' | '))
  await browser.close()
})()
