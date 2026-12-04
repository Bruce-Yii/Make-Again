const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,140)))
  await page.goto('file:///' + process.argv[3].replace(/\\/g,'/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(4000)
  await page.screenshot({ path: OUT + '/c1-收藏主界面.png' })
  const info = await page.evaluate(() => ({
    title: document.title,
    text: document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,500),
    clickable: [...document.querySelectorAll('button, [class*=btn], [data-key]')].map(e => (e.innerText||e.className||'').trim().slice(0,20)).filter(Boolean).slice(0,15)
  }))
  console.log('title: ' + info.title)
  console.log('可点: ' + JSON.stringify(info.clickable))
  console.log('\n文案:\n' + info.text)
  console.log('\n错误: ' + (errs.length ? errs.join(' || ') : '无'))
  await browser.close()
})()
