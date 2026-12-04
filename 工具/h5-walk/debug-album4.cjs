const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  const all = []
  page.on('console', m => all.push(m.type() + ': ' + m.text().slice(0,250)))
  page.on('pageerror', e => all.push('ERR: ' + String(e).slice(0,400)))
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
  await page.evaluate(() => { const b=document.querySelector('.tb-collect'); if(b)b.click() })
  await sleep(3000)

  // 先试信箱（应该成功）
  all.length = 0
  await page.evaluate(() => { document.querySelector('[data-key="letters"]').click() })
  await sleep(4000)
  console.log('信箱: ' + await page.evaluate(() => [...document.querySelectorAll('.ma-native-page')].map(p=>p.dataset.route).join('|')))
  console.log('日志: ' + (all.length ? all.slice(0,3).join(' || ') : '无'))

  // 返回再试相册
  await page.evaluate(() => { const b=document.querySelector('.pkg-back'); if(b)b.click() })
  await sleep(2500)
  all.length = 0
  await page.evaluate(() => { document.querySelector('[data-key="memories"]').click() })
  await sleep(8000)
  console.log('\n相册: ' + await page.evaluate(() => [...document.querySelectorAll('.ma-native-page')].map(p=>p.dataset.route).join('|')))
  console.log('日志: ' + (all.length ? all.slice(0,5).join(' || ') : '无'))
  await browser.close()
})()
