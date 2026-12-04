const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('file:///' + process.argv[2].replace(/\\/g,'/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(3000)

  // 找工具栏的按钮，逐个点
  const tools = await page.evaluate(() => [...document.querySelectorAll('button')].map(b => (b.innerText||'').trim()).filter(Boolean))
  console.log('工具栏按钮: ' + JSON.stringify(tools))

  for (const label of ['聊天页','直接拆信','重播开场']) {
    await page.evaluate((l) => {
      const b = [...document.querySelectorAll('button')].find(x => (x.innerText||'').trim() === l)
      if (b) b.click()
    }, label)
    await sleep(3500)
    const t = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,350))
    console.log(`\n=== 点「${label}」===\n${t}`)
    await page.screenshot({ path: process.argv[3] + `/旧-${label}.png` })
  }
  await browser.close()
})()
