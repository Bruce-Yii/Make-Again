const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  const url = process.argv[2]
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(3000)
  const OUT = process.argv[3]
  const step = async (label, tag) => {
    await page.evaluate((l) => {
      const els = [...document.querySelectorAll('button, [data-ma-tap]')].filter(e => (e.innerText||'').trim().includes(l) && e.getBoundingClientRect().width > 10)
      if (els.length) els[els.length-1].click()
    }, label)
    await sleep(4000)
    const t = await page.evaluate(() => {
      const p = document.querySelector('#phone') || document.body
      return p.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,280)
    })
    console.log(`\n=== ${tag || label} ===\n${t}`)
    await page.screenshot({ path: OUT + `/n-${tag||label}.png` })
  }
  await step('开始', '开始')
  await step('嗯，我在', '开场')
  await step('M', '信')
  await step('我准备好了', '建档')
  await browser.close()
})()
