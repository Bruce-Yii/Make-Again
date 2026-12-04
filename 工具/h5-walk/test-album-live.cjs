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
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  let frame = null
  for (let i = 0; i < 10; i++) {
    await sleep(4000)
    frame = page.frames().find(f => f.url() === 'about:srcdoc')
    if (frame) { const t = await frame.evaluate(() => document.body.innerText.trim()); if (t.length > 10) break }
  }
  const clickT = (w) => frame.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length-1].click(); return true }
    return false
  }, w)
  for (const s of ['开始','嗯，我在','M','我准备好了']) { await clickT(s); await sleep(3000) }
  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(4000)
  await clickT('一段感情'); await sleep(900); await clickT('下一步'); await sleep(3500)
  await clickT('嗯，谢谢你'); await sleep(3000)
  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('阿远'); await sleep(400); await clickT('下一步'); await sleep(3500)
  await clickT('好，我们约定'); await sleep(3000)
  await clickT('不用了，直接开始'); await sleep(3500)
  await clickT('现在不想聊，直接开始'); await sleep(1800)
  await frame.evaluate(() => { const b=[...document.querySelectorAll('button')].find(e=>(e.innerText||'').trim()==='直接开始'); if(b)b.click() })
  await sleep(5000)
  await frame.evaluate(() => { const b=document.querySelector('.tb-collect'); if(b)b.click() })
  await sleep(4000)

  // 时光相册：等更久
  await frame.evaluate(() => { const el=document.querySelector('[data-key="memories"]'); if(el)el.click() })
  for (let i = 1; i <= 6; i++) {
    await sleep(5000)
    const t = await frame.evaluate(() => {
      const p = document.querySelector('.pkg-kicker')
      return p ? p.innerText + ' | ' + (document.body.innerText.slice(0,60).replace(/\n/g,' ')) : '(no pkg)'
    })
    console.log(`${i*5}s: ${t}`)
    if (t.includes('时 光 相 册')) {
      await page.screenshot({ path: OUT + '/album-ok.png' })
      console.log('✅ 时光相册打开了')
      break
    }
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
