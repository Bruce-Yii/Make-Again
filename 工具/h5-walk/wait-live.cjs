const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 90000 })
  for (let i = 1; i <= 6; i++) {
    await sleep(10000)
    const frame = page.frames().find(f => f.url() === 'about:srcdoc')
    const t = frame ? await frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,120)) : '(无 iframe)'
    console.log(`${i*10}s: ${t || '(空)'}`)
    if (t && t.length > 5) break
  }
  await browser.close()
})()
