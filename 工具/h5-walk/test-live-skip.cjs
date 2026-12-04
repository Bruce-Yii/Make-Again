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
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(14000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!frame) { console.log('no iframe'); await browser.close(); return }

  const clickT = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (all.length) { all[all.length-1].click(); return true }
    return false
  }, w)
  const txt = () => frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,240))

  for (const s of ['开始','嗯，我在','M','我准备好了']) { await clickT(s); await sleep(3000) }
  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小满'); await sleep(300)
  await clickT('好了'); await sleep(4000)
  await clickT('一段感情'); await sleep(800); await clickT('下一步'); await sleep(3500)
  await clickT('嗯，谢谢你'); await sleep(3000)
  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('阿远'); await sleep(300); await clickT('下一步'); await sleep(3500)
  await clickT('好，我们约定'); await sleep(3000)
  await clickT('不用了，直接开始'); await sleep(3500)
  await sleep(2000)

  console.log('=== 访谈前 ===\n' + await txt())
  await page.screenshot({ path: OUT + '/live-1-intro.png' })

  const hasSkip = await frame.evaluate(() => {
    const el = [...document.querySelectorAll('*')].find(e => (e.innerText||'').trim() === '现在不想聊，直接开始')
    return !!el
  })
  console.log('\n跳过入口: ' + (hasSkip ? '有' : '没有'))

  if (hasSkip) {
    await clickT('现在不想聊，直接开始')
    await sleep(2000)
    console.log('\n=== 弹窗 ===\n' + await txt())
    await page.screenshot({ path: OUT + '/live-2-modal.png' })
    const clicked = await frame.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(e => (e.innerText||'').trim() === '直接开始')
      if (b) { b.click(); return true }
      return false
    })
    console.log('点了直接开始: ' + clicked)
    await sleep(5000)
    console.log('\n=== 确认后 ===\n' + await txt())
    await page.screenshot({ path: OUT + '/live-3-after.png' })
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
