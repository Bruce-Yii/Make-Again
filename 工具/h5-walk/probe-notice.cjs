const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 1200 })
  page.on('dialog', async (d) => { log.push('DIALOG: ' + d.message()); await d.dismiss() })

  const dump = async (tag) => {
    const text = await page.evaluate(() => document.body.innerText.replace(/\n{3,}/g, '\n\n').trim())
    log.push(`\n\n===== ${tag} =====\n` + text.slice(0, 4000))
    await page.screenshot({ path: path.join(OUT, tag + '.png') })
  }

  await page.goto('https://emerge.alipay.com/', { waitUntil: 'networkidle2', timeout: 45000 })
  await sleep(3000)
  await dump('notice-before')

  // 点击重要通知里的公告标题
  const clicked = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('*')].filter((el) => el.children.length === 0 && (el.innerText || '').includes('上传方式更新公告'))
    if (!nodes.length) return false
    const el = nodes[nodes.length - 1]
    el.click(); return true
  })
  log.push('\nclick notice: ' + clicked)
  await sleep(2500)
  await dump('notice-after')

  // 新开标签看看是不是跳走了
  const pages = await browser.pages()
  log.push('\nopen tabs: ' + pages.length + ' urls: ' + pages.map((p) => p.url()).join(' , '))

  for (const [tag, url] of [['works-hash', 'https://emerge.alipay.com/#/works'], ['ideas', 'https://emerge.alipay.com/ideas']]) {
    const p2 = await browser.newPage()
    await p2.setViewport({ width: 1440, height: 1400 })
    try {
      await p2.goto(url, { waitUntil: 'networkidle2', timeout: 45000 })
      await sleep(4000)
      const text = await p2.evaluate(() => document.body.innerText.replace(/\n{3,}/g, '\n\n').trim())
      log.push(`\n\n===== ${tag} (${url}) =====\n` + text.slice(0, 3000))
      await p2.screenshot({ path: path.join(OUT, tag + '.png') })
    } catch (e) { log.push(`\n${tag} failed: ${e.message}`) }
    await p2.close()
  }

  fs.writeFileSync(path.join(OUT, 'notice.txt'), log.join('\n'), 'utf8')
  await browser.close()
  console.log('done')
})()
