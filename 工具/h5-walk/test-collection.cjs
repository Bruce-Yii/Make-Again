const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,120)))
  await page.goto('http://127.0.0.1:5174/' + encodeURI('收藏.html'), { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(2500)
  await page.screenshot({ path: OUT + '/收藏-洞洞板.png' })
  console.log('洞洞板:\n' + await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,300)))

  // 逐个点挂件
  const targets = ['mailbox','wall','album','items']
  const names = ['信封→信箱','拍立得→照片墙','记忆球→时光相册','物品→时光小屋']
  for (let i = 0; i < targets.length; i++) {
    await page.evaluate((t) => {
      const el = document.querySelector(`.peg[data-target="${t}"]`)
      if (el) el.click()
    }, targets[i])
    await sleep(4500)
    await page.screenshot({ path: OUT + `/收藏-${i+1}-${targets[i]}.png` })
    const title = await page.evaluate(() => {
      const t = document.getElementById('layerTitle')
      const f = document.getElementById('layerFrame')
      return { title: t ? t.textContent : '', src: f ? f.src.split('/').pop() : '' }
    })
    console.log(`\n${names[i]}: ${JSON.stringify(title)}`)
    // 返回
    await page.evaluate(() => { const b = document.getElementById('backBtn'); if (b) b.click() })
    await sleep(1200)
  }
  console.log('\nJS 错误: ' + (errs.length ? errs.join(' | ') : '无'))
  await browser.close()
})()
