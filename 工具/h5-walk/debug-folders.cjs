const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,150)))
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)

  const fr = page.frames().find(f => f.url() === 'about:srcdoc')
  const info = await fr.evaluate(() => {
    // 直接看 folders 变量
    const f = (typeof folders !== 'undefined') ? folders : null
    return {
      folderCount: f ? f.length : -1,
      folders: f ? f.map(x => ({ key: x.key, name: x.name, count: x.photos.length })) : [],
      foldEls: document.querySelectorAll('.fold').length,
      phoneText: document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,300)
    }
  })
  console.log(JSON.stringify(info, null, 2))
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
