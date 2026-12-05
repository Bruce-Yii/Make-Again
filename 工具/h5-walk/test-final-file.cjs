const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  const errs = []
  const fails = []
  page.on('pageerror', e => errs.push(String(e).slice(0,120)))
  page.on('requestfailed', r => fails.push(r.url().slice(0,60)))
  const t0 = Date.now()
  await page.goto(process.argv[3], { waitUntil: 'load', timeout: 60000 })
  console.log('加载: ' + (Date.now()-t0) + 'ms')
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)
  await page.screenshot({ path: OUT + '/f1-收藏.png' })

  const fr = page.frames().find(f => f.url() === 'about:srcdoc')
  console.log('收藏页: ' + (await fr.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim())).slice(0,120))

  // 四类逐个打开
  for (const [k, n] of [['letters','信件'],['items','物品'],['photos','照片'],['memories','记忆']]) {
    await fr.evaluate((kind) => window.maFolders && window.maFolders.openKind(kind), k)
    await sleep(3000)
    await page.screenshot({ path: `${OUT}/f-${k}.png` })
    const t = await fr.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,80))
    console.log(`${n}: ${t.replace(/\n/g,' / ')}`)
  }

  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  console.log('失败请求: ' + (fails.length ? fails.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
