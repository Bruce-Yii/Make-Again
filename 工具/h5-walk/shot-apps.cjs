const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

const APPS = [
  ['照片墙', 'z1\\照片墙\\Make-Again-照片墙.html'],
  ['时光相册', 'z2\\Make-Again-时光相册与时光小屋\\Make-Again-时光相册.html'],
  ['时光小屋', 'z2\\Make-Again-时光相册与时光小屋\\Make-Again-时光小屋.html'],
  ['信箱', 'z3\\Make-Again-信箱.html']
]

;(async () => {
  const base = process.argv[2]
  const out = process.argv[3]
  fs.mkdirSync(out, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] })
  for (const [name, rel] of APPS) {
    const page = await browser.newPage()
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    const errs = []
    page.on('pageerror', e => errs.push(String(e).slice(0, 100)))
    try {
      await page.goto('file:///' + path.join(base, rel).replace(/\\/g, '/'), { waitUntil: 'load', timeout: 60000 })
      await sleep(5000)
      await page.screenshot({ path: path.join(out, `${name}-首屏.png`) })
      const text = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim())
      fs.appendFileSync(path.join(out, 'apps.log'), `\n\n===== ${name} =====\n${text.slice(0, 800)}\n`)
      console.log(`${name}: OK  错误=${errs.length ? errs.join('|') : '无'}`)
    } catch (e) {
      console.log(`${name}: FAILED ${e.message.slice(0, 80)}`)
    }
    await page.close()
  }
  await browser.close()
})()
