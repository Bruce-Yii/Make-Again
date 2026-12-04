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
  page.on('pageerror', e => errs.push(String(e).slice(0,150)))
  await page.goto(process.argv[3], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(6000)
  await page.screenshot({ path: OUT + '/u1.png' })

  // 点收藏
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)
  await page.screenshot({ path: OUT + '/u2-收藏.png' })

  const fr = page.frames().find(f => f.url() === 'about:srcdoc')
  if (fr) {
    const t = await fr.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim())
    console.log('=== 收藏页内容 ===')
    console.log(t.slice(0, 500))
  } else {
    console.log('no iframe')
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
