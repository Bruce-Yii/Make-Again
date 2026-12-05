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
  if (!fr) { console.log('no frame'); await browser.close(); return }

  // 用 API 打开第一个文件夹
  const opened = await fr.evaluate(() => {
    if (window.maFolders && window.maFolders.openKind) {
      window.maFolders.openKind('letters')
      return 'openKind called'
    }
    return 'no api'
  })
  console.log('打开文件夹: ' + opened)
  await sleep(4000)
  await page.screenshot({ path: OUT + '/t1-展开.png' })

  const mode = await fr.evaluate(() => window.maFolders ? window.maFolders.mode : 'unknown')
  console.log('当前模式: ' + mode)

  // 点第一张卡片
  const r = await fr.evaluate(() => {
    const cards = [...document.querySelectorAll('.card')].filter(e => e.getBoundingClientRect().width > 20)
    if (!cards.length) return 'no card'
    cards[0].click()
    return `clicked (${cards.length} cards)`
  })
  console.log('点卡片: ' + r)
  await sleep(5000)
  await page.screenshot({ path: OUT + '/t2-点开.png' })

  const layer = await page.evaluate(() => {
    const l = document.getElementById('maPkgLayer')
    return l ? { display: l.style.display, title: l.querySelector('#maPkgTitle')?.textContent, src: l.querySelector('#maPkgFrame')?.src } : null
  })
  console.log('\n子界面层: ' + JSON.stringify(layer))
  console.log('错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
