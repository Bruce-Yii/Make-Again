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
  const txt = () => page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,200))

  // 走到「选想念谁」这一屏，然后点常驻入口
  await clickT('开始'); await sleep(2800)
  await clickT('嗯，我在'); await sleep(2800)
  await clickT('M'); await sleep(2800)
  await clickT('我准备好了'); await sleep(3500)
  await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小满'); await sleep(300)
  await clickT('好了'); await sleep(3500)
  console.log('=== 选想念谁 ===\n' + await txt())

  // 点「以后慢慢聊」
  const clicked = await page.evaluate(() => {
    const el = [...document.querySelectorAll('*')].find(e => (e.innerText||'').trim() === '以后慢慢聊')
    if (el) { el.click(); return true }
    return false
  })
  console.log('\n点「以后慢慢聊」: ' + clicked)
  await sleep(2000)
  console.log('\n=== 弹窗 ===\n' + await txt())
  await page.screenshot({ path: OUT + '/c1-弹窗.png' })

  // 确认
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(e => (e.innerText||'').trim() === '先进去')
    if (b) b.click()
  })
  await sleep(5000)
  console.log('\n=== 确认后 ===\n' + await txt())
  await page.screenshot({ path: OUT + '/c2-进入后.png' })

  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
