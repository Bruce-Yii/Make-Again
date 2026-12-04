const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

const DIR = process.argv[2]
const OUT = process.argv[3]

const APPS = [
  ['01-本项目', '01-本项目-Make-Again.html'],
  ['02-旧项目', '02-旧项目-MVP.html']
]

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--allow-file-access-from-files']
  })

  for (const [name, file] of APPS) {
    const page = await browser.newPage()
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    const errs = []
    page.on('pageerror', e => errs.push(String(e).slice(0, 140)))
    const t0 = Date.now()
    try {
      await page.goto('file:///' + path.join(DIR, file).replace(/\\/g, '/'), { waitUntil: 'load', timeout: 90000 })
      const load = Date.now() - t0
      await sleep(4000)
      await page.screenshot({ path: path.join(OUT, `${name}-首屏.png`) })
      const info = await page.evaluate(() => ({
        title: document.title,
        text: document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 400),
        buttons: [...document.querySelectorAll('button')].map(b => (b.innerText || '').trim()).filter(Boolean).slice(0, 12),
        iframes: document.querySelectorAll('iframe').length
      }))
      log.push(`\n\n===== ${name} (${file}) =====`)
      log.push(`加载: ${load}ms   错误: ${errs.length ? errs.slice(0,3).join(' || ') : '无'}`)
      log.push(`title: ${info.title}`)
      log.push(`iframe: ${info.iframes}`)
      log.push(`按钮: ${info.buttons.join(' | ')}`)
      log.push(`文案:\n${info.text}`)
      console.log(`${name}: ${load}ms  错误=${errs.length}  iframe=${info.iframes}`)
    } catch (e) {
      console.log(`${name}: FAILED ${e.message.slice(0, 70)}`)
      log.push(`\n\n===== ${name} FAILED: ${e.message}`)
    }
    await page.close()
  }

  fs.writeFileSync(path.join(OUT, 'verify.log'), log.join('\n'), 'utf8')
  await browser.close()
})()
