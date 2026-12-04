const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  await page.goto('file:///' + process.argv[2].replace(/\\/g,'/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(4000)
  // 先登录
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(e => (e.innerText||'').includes('微信登录'))
    if (b) b.click()
  })
  await sleep(4000)
  await page.screenshot({ path: process.argv[3] + '/old-2登录后.png' })
  console.log('登录后:\n' + await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,400)))
  // 逐一点 tab
  for (const tab of ['首页','聊天','收藏','我的']) {
    await page.evaluate((t) => {
      const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === t && e.children.length === 0)
      if (els.length) els[els.length-1].click()
    }, tab)
    await sleep(2500)
    await page.screenshot({ path: process.argv[3] + `/old-tab-${tab}.png` })
    console.log(`\n=== ${tab} ===\n` + await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,600)))
  }
  await browser.close()
})()
