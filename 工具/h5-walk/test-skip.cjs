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
  await sleep(3000)

  const clickT = (w) => page.evaluate((w) => {
    const all = [...document.querySelectorAll('#phone *, body *')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (all.length) { all[all.length-1].click(); return true }
    return false
  }, w)
  const txt = () => page.evaluate(() => {
    const p = document.querySelector('#phone') || document.body
    return p.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,260)
  })

  // 走到访谈 intro 屏
  for (const s of ['开始','嗯，我在','M','我准备好了']) { await clickT(s); await sleep(2800) }
  // 填名字
  await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小满'); await sleep(300)
  await clickT('好了'); await sleep(3500)
  await clickT('一段感情'); await sleep(700); await clickT('下一步'); await sleep(3000)
  await clickT('嗯，谢谢你'); await sleep(2500)
  await page.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('阿远'); await sleep(300); await clickT('下一步'); await sleep(3000)
  await clickT('好，我们约定'); await sleep(2500)
  await clickT('不用了，直接开始'); await sleep(3000)
  await sleep(2000)
  console.log('访谈前:\n' + await txt())
  await page.screenshot({ path: OUT + '/skip-1-intro.png' })

  // 检查跳过入口是否存在
  const hasSkip = await page.evaluate(() => {
    const el = [...document.querySelectorAll('*')].find(e => (e.innerText||'').trim() === '现在不想聊，直接开始')
    return !!el
  })
  console.log('\n跳过入口存在: ' + hasSkip)

  if (hasSkip) {
    await clickT('现在不想聊，直接开始')
    await sleep(1500)
    console.log('\n确认弹窗:\n' + await txt())
    await page.screenshot({ path: OUT + '/skip-2-modal.png' })
    // 确认
    await page.evaluate(() => {
      const btns = [...document.querySelectorAll('button, [class*=modal] *')]
      const b = btns.find(e => (e.innerText||'').trim() === '直接开始')
      if (b) b.click()
    })
    await sleep(3500)
    console.log('\n确认后:\n' + await txt())
    await page.screenshot({ path: OUT + '/skip-3-after.png' })
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
