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
  await page.goto(process.argv[3], { waitUntil: 'networkidle2', timeout: 90000 })
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)
  await page.screenshot({ path: OUT + '/s1-收藏.png' })

  const fr = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!fr) { console.log('no frame'); await browser.close(); return }
  console.log('=== 收藏页 ===')
  console.log((await fr.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim())).slice(0,200))

  // 点第一类文件夹展开
  await fr.evaluate(() => {
    const fold = document.querySelector('.fold')
    if (fold) fold.click()
  })
  await sleep(3000)
  await page.screenshot({ path: OUT + '/s2-展开.png' })

  // 点第一张卡片
  const clicked = await fr.evaluate(() => {
    const cards = [...document.querySelectorAll('.page, .card, [class*="card"]')].filter(e => e.getBoundingClientRect().width > 30)
    if (cards.length) { cards[0].click(); return cards.length + ' cards, clicked first' }
    return 'no card'
  })
  console.log('\n点卡片: ' + clicked)
  await sleep(4000)
  await page.screenshot({ path: OUT + '/s3-点开.png' })

  // 检查有没有弹出子界面层
  const hasLayer = await page.evaluate(() => {
    const l = document.getElementById('maPkgLayer')
    return l ? { display: l.style.display, title: l.querySelector('#maPkgTitle')?.textContent, src: l.querySelector('#maPkgFrame')?.src } : null
  })
  console.log('\n子界面层: ' + JSON.stringify(hasLayer))

  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
