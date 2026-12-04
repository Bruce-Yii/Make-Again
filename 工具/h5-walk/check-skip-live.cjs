const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0, 120)))
  // 关键：干净的浏览器上下文，没有旧 localStorage
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })

  let frame = null
  for (let i = 0; i < 40; i++) {
    await sleep(3000)
    frame = page.frames().find(f => f.url() === 'about:srcdoc')
    if (!frame) continue
    const t = await frame.evaluate(() => document.body.innerText.trim()).catch(() => '')
    if (t.includes('Make Again') || t.includes('开始')) break
    frame = null
  }
  if (!frame) { console.log('no frame'); await browser.close(); return }

  const clickT = (w) => frame.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const txt = () => frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 300))

  await clickT('开始'); await sleep(3000)
  await clickT('嗯，我在'); await sleep(3000)
  await clickT('M'); await sleep(3000)
  await clickT('我准备好了'); await sleep(4000)
  console.log('=== 建档第一屏 ===\n' + await txt())
  await page.screenshot({ path: OUT + '/s1.png' })

  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('测试' + Date.now() % 10000); await sleep(400)
  await clickT('好了'); await sleep(4000)
  console.log('\n=== 选想念谁 ===\n' + await txt())

  await clickT('一段感情'); await sleep(1000)
  await clickT('下一步'); await sleep(4000)
  console.log('\n=== 安慰 ===\n' + await txt())

  await clickT('嗯，谢谢你'); await sleep(3500)
  console.log('\n=== 填 TA 名字 ===\n' + await txt())

  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小远'); await sleep(400)
  await clickT('下一步'); await sleep(4000)
  console.log('\n=== 三个约定 ===\n' + await txt())

  await clickT('好，我们约定'); await sleep(3500)
  console.log('\n=== 呼吸 ===\n' + await txt())

  await clickT('不用了，直接开始'); await sleep(4000)
  const intro = await txt()
  console.log('\n=== 访谈前那一屏 ===\n' + intro)
  await page.screenshot({ path: OUT + '/s2-intro.png' })

  const hasSkip = await frame.evaluate(() => {
    const el = [...document.querySelectorAll('*')].find(e => (e.innerText || '').trim() === '现在不想聊，直接开始')
    return el ? { found: true, w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height), color: getComputedStyle(el).color, opacity: getComputedStyle(el).opacity } : { found: false }
  })
  console.log('\n跳过入口: ' + JSON.stringify(hasSkip))
  console.log('错误: ' + (errs.length ? errs.slice(0, 3).join(' || ') : '无'))
  await browser.close()
})()
