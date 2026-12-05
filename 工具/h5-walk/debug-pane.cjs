const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,200)))
  await page.goto(process.argv[2], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(4000)
  const clickT = (w) => page.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length-1].click(); return true }
    return false
  }, w)
  for (const s of ['开始','嗯，我在','M','我准备好了']) { await clickT(s); await sleep(2500) }
  let t = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,150))
  if (!t.includes('陪伴')) {
    await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
    await page.keyboard.type('测试' + (Date.now()%1000)); await sleep(400)
    await clickT('好了'); await sleep(3000)
    await clickT('一段感情'); await sleep(800); await clickT('下一步'); await sleep(3000)
    await clickT('嗯，谢谢你'); await sleep(2500)
    await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
    await page.keyboard.type('小远'); await sleep(400); await clickT('下一步'); await sleep(3000)
    await clickT('好，我们约定'); await sleep(2500)
    await clickT('不用了，直接开始'); await sleep(3000)
  }
  t = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,150))
  if (t.includes('以后慢慢聊')) {
    await clickT('以后慢慢聊'); await sleep(1500)
    await page.evaluate(() => { const b=[...document.querySelectorAll('button')].find(e=>(e.innerText||'').trim()==='先进去'); if(b)b.click() })
    await sleep(4000)
  }
  await clickT('收藏'); await sleep(6000)

  const info = await page.evaluate(() => {
    const host = document.querySelector('[data-pkg="shelf"]')
    const pane = document.querySelector('.pane-collection')
    const panel = document.querySelector('.sp')
    const frame = host ? host.querySelector('iframe') : null
    return {
      hasPane: !!pane,
      hasPanel: !!panel,
      hasHost: !!host,
      hostSize: host ? { w: Math.round(host.getBoundingClientRect().width), h: Math.round(host.getBoundingClientRect().height) } : null,
      hasFrame: !!frame,
      frameDocLen: frame && frame.contentDocument ? frame.contentDocument.body.innerHTML.length : 0,
      frameText: frame && frame.contentDocument ? frame.contentDocument.body.innerText.slice(0,80) : ''
    }
  })
  console.log(JSON.stringify(info, null, 2))
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
