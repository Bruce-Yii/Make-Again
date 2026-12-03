const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(5000)
  const top = await page.evaluate(() => ({ demo: localStorage.getItem('ma_demo'), api: localStorage.getItem('ma_api_base'), keys: Object.keys(localStorage).slice(0, 10) }))
  console.log('TOP localStorage: ' + JSON.stringify(top))
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  const inFrame = await frame.evaluate(() => {
    let keys = []
    try { keys = Object.keys(localStorage).slice(0, 10) } catch (e) { keys = ['ERR ' + e.message] }
    return { demo: (() => { try { return localStorage.getItem('ma_demo') } catch (e) { return 'ERR' } })(), keys, hasWx: typeof window.maNative !== 'undefined' }
  })
  console.log('FRAME: ' + JSON.stringify(inFrame))
  await browser.close()
})()
