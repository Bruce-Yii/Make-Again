const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const pages = [
  ['home', 'https://emerge.alipay.com/'],
  ['works', 'https://emerge.alipay.com/works'],
  ['ideas', 'https://emerge.alipay.com/ideas'],
  ['awards', 'https://emerge.alipay.com/awards']
]

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 1600, deviceScaleFactor: 1 })
  for (const [name, url] of pages) {
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 })
      await sleep(3500)
      // 触发懒加载
      await page.evaluate(async () => {
        for (let i = 0; i < 6; i++) { window.scrollBy(0, window.innerHeight); await new Promise((r) => setTimeout(r, 500)) }
        window.scrollTo(0, 0)
      })
      await sleep(2000)
      const text = await page.evaluate(() => document.body.innerText.replace(/\n{3,}/g, '\n\n').trim())
      await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: false })
      log.push(`\n\n########## ${name} (${url}) ##########\n` + text.slice(0, 6000))
      console.log(name, 'ok', text.length)
    } catch (e) {
      log.push(`\n\n########## ${name} FAILED: ${e.message}`)
      console.log(name, 'failed', e.message)
    }
  }
  fs.writeFileSync(path.join(OUT, 'pages.txt'), log.join('\n'), 'utf8')
  await browser.close()
})()
