const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 1400 })
  await page.goto(process.argv[3], { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(4000)
  const text = await page.evaluate(() => document.body.innerText.replace(/\n{3,}/g, '\n\n').trim())
  fs.writeFileSync(path.join(OUT, process.argv[4] || 'doc.txt'), text, 'utf8')
  await page.screenshot({ path: path.join(OUT, (process.argv[4] || 'doc') + '.png'), fullPage: true })
  console.log('chars', text.length)
  await browser.close()
})()
