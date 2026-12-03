const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  const text = () => frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 240))
  const click = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (!all.length) return false
    all[all.length - 1].click(); return true
  }, w)
  console.log('T0: ' + await text())
  const steps = [['开始', 3000], ['嗯，我在', 2500], ['M', 2500], ['我准备好了', 3000]]
  for (const [label, wait] of steps) {
    const ok = await click(label)
    await sleep(wait)
    console.log(`click ${label}=${ok} :: ` + await text())
  }
  await page.screenshot({ path: OUT + '/demo-1.png' })
  const typed = await frame.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8)
    if (!el) return false
    el.focus(); el.click(); return true
  })
  if (typed) { await page.keyboard.type('小满', { delay: 40 }); await sleep(300) }
  console.log('typed=' + typed)
  console.log('after type: ' + await text())
  await click('好了'); await sleep(3000)
  console.log('after 好了: ' + await text())
  await page.screenshot({ path: OUT + '/demo-2.png' })
  await browser.close()
})()

