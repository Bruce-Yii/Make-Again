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
  await page.goto('http://127.0.0.1:5174/' + encodeURI('原型.html'), { waitUntil: 'networkidle2', timeout: 90000 })
  await sleep(2500)
  await page.screenshot({ path: OUT + '/q1-收藏.png' })
  console.log('收藏: ' + await page.evaluate(() => document.getElementById('content').innerText.replace(/\n{2,}/g,'\n').trim().slice(0,150)))

  for (const [k, n] of [['mail','信箱'],['wall','照片墙'],['album','时光相册']]) {
    await page.evaluate((k) => { document.querySelector(`.peg[data-go="${k}"]`).click() }, k)
    await sleep(5000)
    await page.screenshot({ path: OUT + `/q2-${k}.png` })
    const info = await page.evaluate(() => {
      const f = document.querySelector('.page.on .pkg-frame')
      return { on: document.querySelector('.page.on').id, src: f ? (f.src || '').split('/').pop() : '' }
    })
    console.log(`\n${n}: ${JSON.stringify(info)}`)
    await page.evaluate(() => { document.querySelector('.page.on [data-back]').click() })
    await sleep(1200)
  }
  console.log('\n错误: ' + (errs.length ? errs.join(' || ') : '无'))
  await browser.close()
})()
