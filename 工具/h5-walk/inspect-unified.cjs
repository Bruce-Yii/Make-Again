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
  await page.goto(process.argv[3], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)

  const fr = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!fr) { console.log('no iframe'); await browser.close(); return }

  // 四类的完整信息
  const info = await fr.evaluate(() => {
    const out = []
    document.querySelectorAll('.fold').forEach(el => {
      const r = el.getBoundingClientRect()
      if (r.width > 20) out.push({ text: el.innerText.replace(/\n/g,' '), w: Math.round(r.width) })
    })
    return out
  })
  console.log('=== 四类文件夹 ===')
  info.forEach(i => console.log(`  ${i.text}`))
  await page.screenshot({ path: OUT + '/u-all.png' })

  // 左右滑动看每一类
  for (let i = 0; i < 4; i++) {
    await fr.evaluate(() => {
      const el = document.querySelector('#phone') || document.body
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    })
    await page.keyboard.press('ArrowRight')
    await sleep(2000)
    const t = await fr.evaluate(() => {
      const f = [...document.querySelectorAll('.fold')].find(e => e.getBoundingClientRect().width > 100)
      return f ? f.innerText.replace(/\n/g,' ') : ''
    })
    console.log(`  第 ${i+2} 屏: ${t}`)
    await page.screenshot({ path: `${OUT}/u-${i+2}.png` })
  }

  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
