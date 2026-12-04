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
  await page.goto(process.argv[3], { waitUntil: 'networkidle2', timeout: 90000 })
  await sleep(2500)

  const shot = async (tag) => {
    await page.screenshot({ path: OUT + `/f-${tag}.png` })
    const t = await page.evaluate(() => {
      const p = document.querySelector('.page.on')
      return { on: p ? p.id : 'none', text: p ? p.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,180) : '' }
    })
    console.log(`\n=== ${tag} (${t.on}) ===\n${t.text}`)
    return t
  }
  await shot('1首页')

  // 逐个 tab
  for (const [tab, name] of [['chat','聊天'],['board','收藏'],['me','我的']]) {
    await page.evaluate((t) => { document.querySelector(`.tab[data-tab="${t}"]`).click() }, tab)
    await sleep(2000)
    await shot('2' + name)
  }

  // 回收藏，点三个挂件
  await page.evaluate(() => { document.querySelector('.tab[data-tab="board"]').click() })
  await sleep(1500)
  for (const [go, name] of [['mail','信箱'],['wall','照片墙'],['album','时光相册'],['items','物品']]) {
    await page.evaluate((g) => { document.querySelector(`.peg[data-go="${g}"]`).click() }, go)
    await sleep(5000)
    await shot('3' + name)
    await page.evaluate(() => { document.querySelector('.page.on [data-back]').click() })
    await sleep(1200)
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
