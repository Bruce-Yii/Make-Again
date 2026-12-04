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
  page.on('pageerror', e => errs.push(String(e).slice(0,100)))
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 90000 })
  // 等 iframe 出现内容
  let frame = null
  for (let i = 0; i < 8; i++) {
    await sleep(4000)
    frame = page.frames().find(f => f.url() === 'about:srcdoc')
    if (frame) {
      const t = await frame.evaluate(() => document.body.innerText.trim())
      if (t.length > 10) break
    }
  }
  if (!frame) { console.log('no frame'); await browser.close(); return }

  const clickT = (w) => frame.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length-1].click(); return true }
    return false
  }, w)
  const txt = () => frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,160))

  for (const s of ['开始','嗯，我在','M','我准备好了']) { await clickT(s); await sleep(3000) }
  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(4000)
  await clickT('一段感情'); await sleep(900); await clickT('下一步'); await sleep(3500)
  await clickT('嗯，谢谢你'); await sleep(3000)
  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('阿远'); await sleep(400); await clickT('下一步'); await sleep(3500)
  await clickT('好，我们约定'); await sleep(3000)
  await clickT('不用了，直接开始'); await sleep(3500)
  await clickT('现在不想聊，直接开始'); await sleep(1800)
  await frame.evaluate(() => { const b=[...document.querySelectorAll('button')].find(e=>(e.innerText||'').trim()==='直接开始'); if(b)b.click() })
  await sleep(5000)

  const c = await frame.evaluate(() => { const b=document.querySelector('.tb-collect'); if(b){b.click();return true} return false })
  console.log('点收藏: ' + c)
  await sleep(4500)
  await page.screenshot({ path: OUT + '/L1-收藏.png' })
  console.log('\n收藏页:\n' + await txt())

  for (const [k,n] of [['letters','信箱'],['photos','照片墙'],['memories','时光相册']]) {
    await frame.evaluate((k) => { const el=document.querySelector(`[data-key="${k}"]`); if(el)el.click() }, k)
    await sleep(9000)
    await page.screenshot({ path: OUT + `/L2-${k}.png` })
    console.log(`\n=== ${n} ===\n` + await txt())
    await frame.evaluate(() => { const b=document.querySelector('.pkg-back'); if(b)b.click() })
    await sleep(3000)
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
