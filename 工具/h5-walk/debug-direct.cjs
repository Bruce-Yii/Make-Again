const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('http://127.0.0.1:5174/%E5%AE%8C%E6%95%B4%E7%89%88.html', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(4000)
  // 直接调 wx.navigateTo 到 album
  const r = await page.evaluate(() => {
    return new Promise(res => {
      try {
        const wx = window.maNative?.wx
        if (!wx) return res('no wx')
        wx.navigateTo({
          url: '/pages/album/album',
          success: () => res('ok'),
          fail: e => res('fail: ' + JSON.stringify(e))
        })
      } catch (e) { res('throw: ' + e.message) }
    })
  })
  console.log('navigateTo album: ' + r)
  await sleep(3000)
  console.log('页面: ' + await page.evaluate(() => [...document.querySelectorAll('.ma-native-page')].map(p=>p.dataset.route).join('|')))
  await browser.close()
})()
