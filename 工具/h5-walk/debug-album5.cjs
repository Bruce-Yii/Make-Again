const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,150)))
  await page.goto('http://127.0.0.1:5174/%E5%AE%8C%E6%95%B4%E7%89%88.html', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(4000)
  await page.evaluate(() => {
    window.maNative.wx.navigateTo({ url: '/pages/album/album' })
  })
  await sleep(8000)
  const info = await page.evaluate(() => {
    const pkg = document.querySelector('.pkg')
    const frame = document.querySelector('[data-pkg="album"] iframe')
    return {
      hasPkg: !!pkg,
      kicker: pkg ? pkg.querySelector('.pkg-kicker')?.innerText : '',
      hasFrame: !!frame,
      frameText: frame && frame.contentDocument ? frame.contentDocument.body.innerText.slice(0,120).replace(/\n/g,' ') : '(空)'
    }
  })
  console.log(JSON.stringify(info, null, 2))
  await page.screenshot({ path: 'D:\\12412\\作品库\\Make Again\\截图实测\\线上验证\\album-direct.png' })
  console.log('错误: ' + (errs.length ? errs.slice(0,2).join(' || ') : '无'))
  await browser.close()
})()
