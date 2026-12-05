const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,200)))
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 90000 })
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)
  const fr = page.frames().find(f => f.url() === 'about:srcdoc')

  const r = await fr.evaluate(() => {
    const out = {}
    out.hasMkCover = typeof mkCover === 'function'
    out.folderCount = typeof folders !== 'undefined' ? folders.length : -1
    if (typeof folders !== 'undefined' && folders[0]) {
      out.firstKey = folders[0].key
      out.firstPhotos = folders[0].photos.length
      out.firstHasSrc = folders[0].photos[1] ? !!folders[0].photos[1].src : 'no item 1'
      out.srcSample = folders[0].photos[1] ? String(folders[0].photos[1].src).slice(0,40) : ''
    }
    out.cardEls = document.querySelectorAll('.card').length
    out.pageEls = document.querySelectorAll('.page').length
    return out
  })
  console.log(JSON.stringify(r, null, 2))
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
