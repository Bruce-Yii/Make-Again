const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--use-fake-ui-for-media-stream'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  // 读实际生效的 serif 字体
  const info = await frame.evaluate(() => {
    const el = document.querySelector('.ma-phone')
    const cs = el ? getComputedStyle(el) : null
    const line = document.querySelector('.ob-line-big')
    return {
      phoneSerif: cs ? cs.getPropertyValue('--ma-serif').trim().slice(0, 80) : 'no .ma-phone',
      lineFont: line ? getComputedStyle(line).fontFamily.slice(0, 80) : 'no line',
      lineText: line ? line.innerText : ''
    }
  })
  console.log(JSON.stringify(info, null, 2))
  await browser.close()
})()
