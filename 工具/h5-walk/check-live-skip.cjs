const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(14000)
  const frames = page.frames().map(f => f.url().slice(0,50))
  console.log('frames: ' + frames.join(' | '))
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (frame) {
    const t = await frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,200))
    console.log('内容: ' + t)
    // 检查跳过入口是否在 DOM 里
    const hasSkip = await frame.evaluate(() => {
      const html = document.body.innerHTML
      return { obSkip: html.includes('ob-skip'), skipInterview: html.includes('skipInterview'), text: html.includes('现在不想聊') }
    })
    console.log('跳过相关: ' + JSON.stringify(hasSkip))
  }
  await browser.close()
})()
