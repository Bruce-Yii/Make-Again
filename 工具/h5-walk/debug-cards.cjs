const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 90000 })
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)
  const fr = page.frames().find(f => f.url() === 'about:srcdoc')
  await fr.evaluate(() => window.maFolders && window.maFolders.openKind('letters'))
  await sleep(4000)

  const info = await fr.evaluate(() => {
    const all = []
    document.querySelectorAll('*').forEach(el => {
      const r = el.getBoundingClientRect()
      if (r.width > 30 && r.height > 30 && el.className && typeof el.className === 'string') {
        all.push({ cls: el.className, w: Math.round(r.width), h: Math.round(r.height) })
      }
    })
    return [...new Map(all.map(a => [a.cls, a])).values()].slice(0, 20)
  })
  console.log('=== 可见元素（宽高 > 30）===')
  info.forEach(i => console.log(`  .${i.cls}  ${i.w}x${i.h}`))
  await browser.close()
})()
