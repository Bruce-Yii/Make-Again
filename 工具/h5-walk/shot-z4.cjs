const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  await page.goto('file:///' + process.argv[3].replace(/\\/g,'/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(6000)
  await page.screenshot({ path: OUT + '/z4-1.png' })
  console.log('首屏: ' + await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,200)))

  // 找收藏入口
  const found = await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) { els[els.length-1].click(); return true }
    return false
  })
  console.log('\n点收藏: ' + found)
  await sleep(5000)
  await page.screenshot({ path: OUT + '/z4-2-收藏.png' })
  console.log('收藏页: ' + await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,400)))

  // 看 iframe 里
  const fr = page.frames().find(f => f.url() === 'about:srcdoc')
  if (fr) {
    console.log('\n=== iframe 内容 ===')
    console.log(await fr.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,400)))
    await page.screenshot({ path: OUT + '/z4-3-iframe.png' })
  }
  await browser.close()
})()
