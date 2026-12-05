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
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)
  const fr = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!fr) { console.log('no frame'); await browser.close(); return }

  // 展开信件
  await fr.evaluate(() => window.maFolders && window.maFolders.openKind('letters'))
  await sleep(4000)
  await page.screenshot({ path: OUT + '/p1-展开.png' })

  // 点第一张卡
  const r = await fr.evaluate(() => {
    const f = folders.find(x => x.key === 'letters')
    if (!f) return 'no folder'
    const cards = [...f.pg.cards.values()]
    const c = cards.find(x => x.ph.pkg)
    if (!c) return 'no pkg card'
    c.el.click()
    return { title: c.ph.title, pkg: c.ph.pkg }
  })
  console.log('点卡片: ' + JSON.stringify(r))
  await sleep(8000)
  await page.screenshot({ path: OUT + '/p2-信箱.png' })

  // 检查层
  const layer = await page.evaluate(() => {
    const l = document.getElementById('maPkgLayer')
    if (!l) return null
    const f = l.querySelector('#maPkgFrame')
    return { display: l.style.display, title: l.querySelector('#maPkgTitle')?.textContent, src: f?.src }
  })
  console.log('全屏层: ' + JSON.stringify(layer))

  // 看 iframe 里
  const frames = page.frames().map(f => f.url().slice(-25))
  console.log('frames: ' + frames.join(' | '))
  const pkgFrame = page.frames().find(f => f.url().includes('pkg-mailbox'))
  if (pkgFrame) {
    const t = await pkgFrame.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,120))
    console.log('\n信箱内容: ' + t)
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
