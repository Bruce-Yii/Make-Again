const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('file:///' + process.argv[2].replace(/\\/g,'/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(3000)
  const OUT = process.argv[3]

  // 点开始
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => (x.innerText||'').includes('开始')); if (b) b.click() })
  await sleep(4000)
  console.log('点开始后:\n' + await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,300)))
  await page.screenshot({ path: OUT + '/本-1开始.png' })

  // 继续走
  for (const label of ['嗯，我在','M','我准备好了']) {
    await page.evaluate((l) => {
      const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim().includes(l) && e.getBoundingClientRect().width > 10)
      if (els.length) els[els.length-1].click()
    }, label)
    await sleep(3500)
    console.log(`\n点「${label}」:\n` + await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,250)))
    await page.screenshot({ path: OUT + `/本-${label}.png` })
  }
  await browser.close()
})()
