const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  const reqs = []
  page.on('requestfailed', r => reqs.push('FAIL ' + r.url().slice(0,80)))
  page.on('response', r => { if (r.status() >= 400) reqs.push(r.status() + ' ' + r.url().slice(0,80)) })
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(3000)
  const clickT = (w) => page.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (all.length) { all[all.length-1].click(); return true }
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
  // 点记忆球，捕获错误
  const err = await page.evaluate(() => {
    try {
      const el = document.querySelector('[data-key="memories"]')
      if (!el) return 'no memories peg'
      el.click()
      return 'clicked'
    } catch (e) { return 'throw: ' + e.message }
  })
  console.log('点记忆球: ' + err)
  await sleep(5000)
  console.log('页面: ' + await page.evaluate(() => [...document.querySelectorAll('.ma-native-page')].map(p => p.dataset.route).join(' | ')))
  console.log('\n失败的请求:')
  reqs.slice(0,6).forEach(r => console.log('  ' + r))
  await browser.close()
})()
