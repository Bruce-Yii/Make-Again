const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,200)))
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(3000)

  // 检查「做成纪念礼物」的位置和可点击性
  const info = await page.evaluate(() => {
    const g = document.getElementById('giftBtn')
    if (!g) return { found: false }
    const r = g.getBoundingClientRect()
    const cx = r.left + r.width/2, cy = r.top + r.height/2
    const top = document.elementFromPoint(cx, cy)
    const cs = getComputedStyle(g)
    return {
      found: true,
      rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
      center: { x: Math.round(cx), y: Math.round(cy) },
      inViewport: cy >= 0 && cy <= window.innerHeight,
      viewportH: window.innerHeight,
      topEl: top ? top.tagName + '.' + top.className : 'null',
      isSelf: top === g || g.contains(top),
      pointerEvents: cs.pointerEvents,
      zIndex: cs.zIndex
    }
  })
  console.log(JSON.stringify(info, null, 2))
  console.log('\n错误: ' + (errs.length ? errs.slice(0,2).join(' || ') : '无'))
  await browser.close()
})()
