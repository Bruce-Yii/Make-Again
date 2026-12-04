const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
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
  // 点记忆球
  await page.evaluate(() => { const el=document.querySelector('[data-key="memories"]'); if(el)el.click() })
  await sleep(5000)
  // 检查 DOM
  const info = await page.evaluate(() => {
    const apps = [...document.querySelectorAll('#app')]
    const hosts = [...document.querySelectorAll('[data-pkg]')]
    return {
      appCount: apps.length,
      appIds: apps.map(a => ({ id: a.id, cls: a.className, children: a.children.length, html: a.innerHTML.slice(0,80) })),
      hosts: hosts.map(h => ({ pkg: h.dataset.pkg, id: h.id, children: h.children.length })),
      shelf: !!document.querySelector('#shelf'),
      edBtn: !!document.querySelector('#edBtn')
    }
  })
  console.log(JSON.stringify(info, null, 2))
  await browser.close()
})()
