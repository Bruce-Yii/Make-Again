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
  await page.goto('http://127.0.0.1:5174/%E5%AE%8C%E6%95%B4%E7%89%88.html', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(4000)
  const clickT = (w) => page.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length-1].click(); return true }
    return false
  }, w)
  const has = async (label) => {
    const s = await page.evaluate(() => {
      const el = [...document.querySelectorAll('*')].find(e => (e.innerText||'').trim() === '以后慢慢聊')
      return !!el
    })
    console.log(`  ${label}: ${s ? '有' : '没有'}`)
    return s
  }

  await clickT('开始'); await sleep(2800)
  await has('开场白')
  await clickT('嗯，我在'); await sleep(2800)
  await has('主创的信')
  await clickT('M'); await sleep(2800)
  await clickT('我准备好了'); await sleep(3500)
  const profileHas = await has('建档-填称呼')
  await page.screenshot({ path: OUT + '/q1-称呼.png' })

  if (profileHas) {
    // 直接点常驻入口，不填名字
    await page.evaluate(() => {
      const el = [...document.querySelectorAll('*')].find(e => (e.innerText||'').trim() === '以后慢慢聊')
      if (el) el.click()
    })
    await sleep(2000)
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(e => (e.innerText||'').trim() === '先进去')
      if (b) b.click()
    })
    await sleep(5000)
    const t = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,150))
    console.log('\n=== 不填名字直接进 ===\n' + t)
    await page.screenshot({ path: OUT + '/q2-直接进.png' })
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
