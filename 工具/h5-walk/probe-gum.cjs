const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  let gumCalls = 0
  page.on('console', m => { if (/getUserMedia|prewarm/i.test(m.text())) console.log('LOG: ' + m.text().slice(0,120)) })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  // 统计 getUserMedia 调用次数
  await frame.evaluate(() => {
    window.__gumCount = 0
    const orig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = (...a) => { window.__gumCount++; return orig(...a) }
  })
  // 模拟第一次点击（触发 armOnFirstGesture）
  await frame.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(e => (e.innerText || '').includes('开始'))
    if (b) b.click()
  })
  await sleep(4000)
  const c1 = await frame.evaluate(() => window.__gumCount)
  console.log('第一次点击后 getUserMedia 次数: ' + c1)
  await sleep(3000)
  const c2 = await frame.evaluate(() => window.__gumCount)
  console.log('再等 3 秒后: ' + c2 + '（不应再增加）')
  await browser.close()
})()
