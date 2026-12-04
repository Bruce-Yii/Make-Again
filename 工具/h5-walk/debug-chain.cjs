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

  const chain = await page.evaluate(() => {
    const peg = document.querySelector('[data-key="memories"]')
    const out = []
    let el = peg
    while (el && el !== document.body) {
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      out.push({
        tag: el.tagName,
        cls: (el.className || '').slice(0, 40),
        w: Math.round(r.width), h: Math.round(r.height),
        display: cs.display, flex: cs.flexWrap, position: cs.position,
        overflow: cs.overflow
      })
      el = el.parentElement
    }
    return out
  })
  console.log(JSON.stringify(chain, null, 2))
  await browser.close()
})()
