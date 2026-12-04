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
  page.on('pageerror', e => errs.push(String(e).slice(0,150)))
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0,100)) })
  await page.goto('file:///' + process.argv[3].replace(/\\/g,'/'), { waitUntil: 'load', timeout: 90000 })
  await sleep(3000)
  await page.screenshot({ path: OUT + '/p1-收藏.png' })
  console.log('收藏页: ' + await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,200)))

  for (const [key, name] of [['mail','信箱'],['wall','照片墙'],['album','时光相册']]) {
    await page.evaluate((k) => { const el = document.querySelector(`.peg[data-go="${k}"]`); if (el) el.click() }, key)
    await sleep(4000)
    await page.screenshot({ path: OUT + `/p2-${key}.png` })
    const t = await page.evaluate(() => {
      const v = document.querySelector('.view.on')
      return v ? v.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,250) : 'none'
    })
    console.log(`\n=== ${name} ===\n${t}`)
    await page.evaluate(() => { const b = document.querySelector('[data-back]'); if (b) b.click() })
    await sleep(1500)
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,5).join(' || ') : '无'))
  await browser.close()
})()
