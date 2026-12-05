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
  await sleep(3000)
  await page.screenshot({ path: OUT + '/c1-回忆页.png' })

  // 用真实鼠标点击（不是 JS click）
  const r = await page.evaluate(() => {
    const g = document.getElementById('giftBtn').getBoundingClientRect()
    return { x: g.left + g.width/2, y: g.top + g.height/2 }
  })
  console.log('点击位置: ' + JSON.stringify(r))
  await page.mouse.click(r.x, r.y)
  await sleep(7000)
  await page.screenshot({ path: OUT + '/c2-收藏.png' })

  const st = await page.evaluate(() => {
    const s = document.getElementById('shelf')
    return { on: s ? s.className : 'none', display: s ? getComputedStyle(s).display : 'none' }
  })
  console.log('收藏层: ' + JSON.stringify(st))

  // 检查四类
  const frames = page.frames()
  const inner = frames.find(f => f.url() === 'about:srcdoc')
  if (inner) {
    const t = await inner.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,150))
    console.log('\n=== 四类 ===\n' + t)
  }

  // 再点返回
  await page.evaluate(() => document.getElementById('shelfBack').click())
  await sleep(2000)
  const back = await page.evaluate(() => document.getElementById('shelf').className)
  console.log('\n返回后收藏层: ' + back)

  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
