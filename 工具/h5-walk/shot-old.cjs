const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  await page.goto('file:///' + process.argv[2].replace(/\\/g,'/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(5000)
  await page.screenshot({ path: process.argv[3] + '/old-1.png' })
  const t = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,600))
  console.log('首屏:\n' + t)
  // 找 tab 切换
  const tabs = await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => ['首页','聊天','收藏','我的'].includes((e.innerText||'').trim()))
    return els.map(e => e.innerText.trim())
  })
  console.log('\ntab: ' + JSON.stringify(tabs))
  for (const tab of ['收藏','我的','聊天']) {
    await page.evaluate((t) => {
      const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === t && e.children.length === 0)
      if (els.length) els[els.length-1].click()
    }, tab)
    await sleep(2500)
    await page.screenshot({ path: process.argv[3] + `/old-${tab}.png` })
    const txt = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,500))
    console.log(`\n=== ${tab} ===\n${txt}`)
  }
  await browser.close()
})()
