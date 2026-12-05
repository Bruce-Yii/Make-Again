const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,120)))
  await page.goto(process.argv[3], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(3000)
  await page.screenshot({ path: OUT + '/m1-回忆页.png' })
  console.log('=== 回忆页 ===')
  console.log((await page.evaluate(() => document.getElementById('content').innerText.replace(/\n{2,}/g,'\n').trim())).slice(0,300))

  // 点「做成纪念礼物」
  await page.evaluate(() => document.getElementById('giftBtn').click())
  await sleep(6000)
  await page.screenshot({ path: OUT + '/m2-收藏.png' })
  const fr = page.frames().find(f => f.url().includes('收藏-融合版'))
  if (fr) {
    console.log('\n=== 收藏页 ===')
    console.log((await fr.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim())).slice(0,200))
  } else {
    console.log('\n收藏 iframe 未加载')
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
