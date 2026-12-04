const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  const all = []
  page.on('console', m => all.push(m.type() + ': ' + m.text().slice(0,200)))
  page.on('pageerror', e => all.push('PAGEERR: ' + String(e).slice(0,250)))
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(3000)
  const clickT = (w) => page.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length-1].click(); return true }
    return false
  }, w)
  for (const s of ['开始','嗯，我在','M','我准备好了']) { await clickT(s); await sleep(2200) }
  await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小满'); await sleep(300)
  await clickT('好了'); await sleep(2500)
  await clickT('一段感情'); await sleep(600); await clickT('下一步'); await sleep(2500)
  await clickT('嗯，谢谢你'); await sleep(2200)
  await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('阿远'); await sleep(300); await clickT('下一步'); await sleep(2500)
  await clickT('好，我们约定'); await sleep(2200)
  await clickT('不用了，直接开始'); await sleep(2500)
  await clickT('现在不想聊，直接开始'); await sleep(1200)
  await page.evaluate(() => { const b=[...document.querySelectorAll('button')].find(e=>(e.innerText||'').trim()==='直接开始'); if(b)b.click() })
  await sleep(3500)
  await page.evaluate(() => { const b=document.querySelector('.tb-collect'); if(b)b.click() })
  await sleep(3000)
  all.length = 0
  await page.evaluate(() => { const el=document.querySelector('[data-key="memories"]'); if(el)el.click() })
  await sleep(6000)
  console.log('点击后的日志:')
  all.slice(0,10).forEach(l => console.log('  ' + l))
  console.log('\n页面: ' + await page.evaluate(() => [...document.querySelectorAll('.ma-native-page')].map(p => p.dataset.route).join(' | ')))
  await browser.close()
})()
