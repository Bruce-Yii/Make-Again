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
  const fr = page.frames().find(f => f.url() === 'about:srcdoc')

  // 打开信件文件夹
  await fr.evaluate(() => window.maFolders && window.maFolders.openKind('letters'))
  await sleep(4000)
  await page.screenshot({ path: OUT + '/x1-展开.png' })

  // 直接调 openDetail 触发（绕过点击，先验证逻辑）
  const r = await fr.evaluate(() => {
    const f = folders.find(x => x.key === 'letters')
    if (!f || !f.pg) return 'no folder'
    const cards = [...f.pg.cards.values()]
    if (!cards.length) return 'no cards in pg'
    const c = cards.find(x => x.ph.pkg)
    if (!c) return 'no pkg card'
    return { title: c.ph.title, pkg: c.ph.pkg, idx: c.ph.idx }
  })
  console.log('找到带 pkg 的卡片: ' + JSON.stringify(r))

  // 真实点击第一张卡
  await fr.evaluate(() => {
    const f = folders.find(x => x.key === 'letters')
    const cards = [...f.pg.cards.values()]
    const c = cards.find(x => x.ph.pkg)
    if (c && c.el) c.el.click()
  })
  await sleep(5000)
  await page.screenshot({ path: OUT + '/x2-点开.png' })

  const layer = await page.evaluate(() => {
    const l = document.getElementById('maPkgLayer')
    if (!l) return null
    return { display: l.style.display, title: l.querySelector('#maPkgTitle')?.textContent, src: l.querySelector('#maPkgFrame')?.src }
  })
  console.log('子界面层: ' + JSON.stringify(layer))
  console.log('错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
