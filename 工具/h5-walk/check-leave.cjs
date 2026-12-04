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
  const check = async (label) => {
    const s = await page.evaluate(() => {
      const el = [...document.querySelectorAll('*')].find(e => (e.innerText||'').trim() === '以后慢慢聊')
      if (!el) return { has: false }
      const r = el.getBoundingClientRect()
      return { has: true, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }
    })
    console.log(`${label}: ${s.has ? '有 (x=' + s.x + ',y=' + s.y + ',' + s.w + 'x' + s.h + ')' : '没有'}`)
    return s.has
  }

  await clickT('开始'); await sleep(3000)
  await check('开场白')
  await clickT('嗯，我在'); await sleep(3000)
  await check('主创的信')
  await clickT('M'); await sleep(3000)
  await clickT('我准备好了'); await sleep(3500)
  await check('建档-称呼')
  await page.screenshot({ path: OUT + '/p1-称呼.png' })

  await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小满'); await sleep(300)
  await clickT('好了'); await sleep(3500)
  await check('选想念谁')
  await page.screenshot({ path: OUT + '/p2-想念谁.png' })

  await clickT('一段感情'); await sleep(800); await clickT('下一步'); await sleep(3500)
  await check('安慰')
  await clickT('嗯，谢谢你'); await sleep(3000)
  await check('填名字')
  await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小远'); await sleep(300); await clickT('下一步'); await sleep(3500)
  await check('三个约定')
  await clickT('好，我们约定'); await sleep(3000)
  await check('呼吸')
  await clickT('不用了，直接开始'); await sleep(3000)
  await check('访谈前')
  await page.screenshot({ path: OUT + '/p3-访谈前.png' })

  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
