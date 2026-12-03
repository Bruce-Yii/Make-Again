const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const lines = []
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(12000)
  await page.screenshot({ path: path.join(OUT, 'v1-密码页.png') })
  const input = await page.$('input[type=password]')
  await input.type('makeagain', { delay: 20 })
  await page.click('button[type=submit]')
  await sleep(13000)

  // 浮标是否还在
  const pill = await page.evaluate(() => {
    const el = document.querySelector('.muse-pill-wrapper')
    return el ? { display: getComputedStyle(el).display, opacity: getComputedStyle(el).opacity } : null
  })
  lines.push('浮标: ' + JSON.stringify(pill))

  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  const click = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (!all.length) return false
    all[all.length - 1].click(); return true
  }, w)
  const text = () => frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 200))

  await click('开始'); await sleep(5000)
  await click('嗯，我在'); await sleep(2500)
  await click('M'); await sleep(3000)
  await click('我准备好了'); await sleep(3000)
  await page.screenshot({ path: path.join(OUT, 'v2-建档.png') })
  lines.push('建档页: ' + await text())
  const voiceVisible = await frame.evaluate(() => document.body.innerText.includes('说话回答') || document.body.innerText.includes('按住说话'))
  lines.push('引导页还有语音入口: ' + voiceVisible)
  const fileBtn = await frame.evaluate(() => !!document.querySelector('button[open-type="chooseAvatar"]'))
  lines.push('头像按钮存在: ' + fileBtn)

  await browser.close()
  fs.writeFileSync(path.join(OUT, 'verify.log'), lines.join('\n'), 'utf8')
  console.log(lines.join('\n'))
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
