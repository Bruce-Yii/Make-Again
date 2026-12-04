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
  const t0 = Date.now()
  await page.goto(process.argv[3], { waitUntil: 'networkidle2', timeout: 120000 })
  console.log('加载: ' + (Date.now()-t0) + 'ms')
  await sleep(3000)

  const clickT = (w) => page.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (all.length) { all[all.length-1].click(); return true }
    return false
  }, w)
  const txt = () => page.evaluate(() => {
    const p = document.querySelector('#phone') || document.body
    return p.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,200)
  })

  // 走到主界面
  for (const s of ['开始','嗯，我在','M','我准备好了']) { await clickT(s); await sleep(2500) }
  await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小满'); await sleep(300)
  await clickT('好了'); await sleep(3000)
  await clickT('一段感情'); await sleep(700); await clickT('下一步'); await sleep(3000)
  await clickT('嗯，谢谢你'); await sleep(2500)
  await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('阿远'); await sleep(300); await clickT('下一步'); await sleep(3000)
  await clickT('好，我们约定'); await sleep(2500)
  await clickT('不用了，直接开始'); await sleep(3000)
  await clickT('现在不想聊，直接开始'); await sleep(1500)
  await page.evaluate(() => { const b=[...document.querySelectorAll('button')].find(e=>(e.innerText||'').trim()==='直接开始'); if(b)b.click() })
  await sleep(4000)
  console.log('主界面: ' + (await txt()).slice(0,100))

  // 进收藏
  await page.evaluate(() => { const t=[...document.querySelectorAll('*')].find(e=>(e.innerText||'').trim()==='收藏' && e.getBoundingClientRect().width<80); if(t)t.click() })
  await sleep(2500)
  await page.screenshot({ path: OUT + '/p1-收藏.png' })
  console.log('\n收藏:\n' + await txt())

  // 点三个挂件
  for (const [key,name] of [['letters','信箱'],['photos','照片墙'],['memories','时光相册']]) {
    await page.evaluate((k) => { const el=document.querySelector(`[data-key="${k}"]`); if(el)el.click() }, key)
    await sleep(6000)
    await page.screenshot({ path: OUT + `/p2-${key}.png` })
    const t = await txt()
    console.log(`\n=== ${name} ===\n${t}`)
    // 返回
    await page.evaluate(() => { const b=[...document.querySelectorAll('*')].find(e=>(e.innerText||'').trim().includes('‹ 收藏')); if(b)b.click() })
    await sleep(2000)
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
