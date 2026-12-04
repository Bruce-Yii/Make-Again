const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(12000)
  const top = await page.evaluate(() => document.body.innerText.replace(/\n+/g,' | ').slice(0,300))
  console.log('外层页面: ' + top)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (frame) {
    const inner = await frame.evaluate(() => ({
      text: document.body.innerText.replace(/\n+/g,' | ').slice(0,300),
      lang: document.documentElement.lang,
      title: document.title
    }))
    console.log('iframe 内容: ' + JSON.stringify(inner))
  } else {
    console.log('没有 iframe —— 页面可能没渲染出来')
    const frames = page.frames().map(f => f.url().slice(0,60))
    console.log('frames: ' + frames.join(' | '))
  }
  await browser.close()
})()
