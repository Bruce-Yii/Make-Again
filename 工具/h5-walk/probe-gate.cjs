const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(12000)
  const t1 = await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 120))
  console.log('GATE: ' + t1)
  await page.screenshot({ path: OUT + '/gate.png' })
  // 错误密码
  const input = await page.$('input[type=password]')
  if (input) { await input.type('wrong', { delay: 30 }); await page.click('button[type=submit]'); await sleep(800) }
  console.log('WRONG: ' + await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 120)))
  // 正确密码
  await page.evaluate(() => { const el = document.querySelector('input[type=password]'); if (el) { el.value = ''; el.focus() } })
  if (input) { await input.type('makeagain', { delay: 30 }); await page.click('button[type=submit]') }
  await sleep(13000)
  const frames = page.frames().map(f => f.url().slice(0, 30))
  console.log('FRAMES: ' + frames.join(' | '))
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (frame) console.log('IN APP: ' + await frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 120)))
  await page.screenshot({ path: OUT + '/unlocked.png' })
  await browser.close()
})()
