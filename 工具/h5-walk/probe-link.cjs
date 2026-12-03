const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2]
const WANT = process.argv[3] || '详细比赛细则'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 1200 })
  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(3000)
  const before = new Set((await browser.pages()).map((p) => p.url()))

  const info = await page.evaluate((want) => {
    const nodes = [...document.querySelectorAll('*')].filter((el) => el.children.length === 0 && (el.innerText || '').includes(want))
    if (!nodes.length) {
      const links = [...document.querySelectorAll('a')].map((a) => a.href + ' | ' + a.innerText.trim()).slice(0, 40)
      return { found: false, links }
    }
    const el = nodes[nodes.length - 1]
    el.click()
    return { found: true, text: el.innerText, tag: el.tagName, href: el.closest('a')?.href || '' }
  }, WANT)

  await sleep(3500)
  const after = (await browser.pages()).map((p) => p.url())
  fs.writeFileSync(path.join(OUT, 'links.txt'), JSON.stringify({ info, before: [...before], after }, null, 2), 'utf8')
  console.log(JSON.stringify({ found: info.found, href: info.href, after }, null, 2))
  await browser.close()
})()
