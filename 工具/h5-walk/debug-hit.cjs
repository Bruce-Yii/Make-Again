const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  await page.goto('http://127.0.0.1:5174/%E5%AE%8C%E6%95%B4%E7%89%88.html', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(4000)
  const clickT = (w) => page.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length-1].click(); return true }
    return false
  }, w)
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
  await page.evaluate(() => { document.querySelector('.tb-collect').click() })
  await sleep(3000)

  // 看记忆球在屏幕什么位置、被谁盖住
  const info = await page.evaluate(() => {
    const peg = document.querySelector('[data-key="memories"]')
    if (!peg) return 'no peg'
    const r = peg.getBoundingClientRect()
    const cx = r.left + r.width/2, cy = r.top + r.height/2
    const top = document.elementFromPoint(cx, cy)
    return {
      pegRect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
      center: { x: Math.round(cx), y: Math.round(cy) },
      topEl: top ? (top.tagName + '.' + top.className + ' | ma-tap=' + top.getAttribute('data-ma-tap')) : 'null',
      isInsidePeg: top ? peg.contains(top) : false,
      viewport: { w: window.innerWidth, h: window.innerHeight }
    }
  })
  console.log(JSON.stringify(info, null, 2))
  await browser.close()
})()
