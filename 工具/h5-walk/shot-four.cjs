const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto(process.argv[3], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)
  const fr = page.frames().find(f => f.url() === 'about:srcdoc')

  // 用 API 直接切到每一类
  for (const [i, k] of [['1','letters'],['2','items'],['3','photos'],['4','memories']]) {
    await fr.evaluate((kind) => {
      if (window.maFolders && window.maFolders.showKind) window.maFolders.showKind(kind)
    }, k)
    await sleep(2500)
    await page.screenshot({ path: `${OUT}/f${i}-${k}.png` })
    const t = await fr.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,120))
    console.log(`\n=== ${k} ===\n${t}`)
  }
  await browser.close()
})()
