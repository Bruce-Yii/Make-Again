const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  const logs = []
  page.on('pageerror', e => logs.push('ERR: ' + String(e).slice(0,200)))
  page.on('console', m => { if (m.type()==='error') logs.push('C: ' + m.text().slice(0,150)) })
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(6000)
  const info = await page.evaluate(() => ({
    bodyLen: document.body.innerHTML.length,
    text: document.body.innerText.trim().slice(0,100),
    hasPhone: !!document.querySelector('#phone, .ma-phone'),
    scripts: document.querySelectorAll('script').length
  }))
  console.log(JSON.stringify(info, null, 2))
  console.log('\n日志:')
  logs.slice(0,6).forEach(l => console.log('  ' + l))
  await browser.close()
})()
