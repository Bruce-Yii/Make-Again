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
  for (let i = 0; i < 30; i++) {
    await sleep(3000)
    frame = page.frames().find(f => f.url() === 'about:srcdoc')
    if (!frame) continue
    const t = await frame.evaluate(() => document.body.innerText.trim()).catch(() => '')
    if (t.includes('Make Again') || t.includes('开始')) break
    frame = null
  }
  if (!frame) { console.log('no frame'); await browser.close(); return }

  const clickT = (w) => frame.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length-1].click(); return true }
    return false
  }, w)
  const txt = () => frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,180))
  const shot = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png` }) }

  console.log('=== 1. 首屏 ===\n' + await txt()); await shot('f1-登录')

  await clickT('开始'); await sleep(3000)
  console.log('\n=== 2. 开场 ===\n' + await txt()); await shot('f2-开场')

  await clickT('嗯，我在'); await sleep(3000)
  console.log('\n=== 3. 主创信 ===\n' + await txt()); await shot('f3-信')

  await clickT('M'); await sleep(3000)
  await clickT('我准备好了'); await sleep(3500)
  console.log('\n=== 4. 建档 ===\n' + await txt()); await shot('f4-建档')

  // 填名字
  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('验证' + (Date.now()%1000)); await sleep(400)
  await clickT('好了'); await sleep(3500)
  console.log('\n=== 5. 想念谁 ===\n' + await txt()); await shot('f5-想念谁')

  await clickT('一段感情'); await sleep(900); await clickT('下一步'); await sleep(3500)
  console.log('\n=== 6. 安慰 ===\n' + await txt())
  await clickT('嗯，谢谢你'); await sleep(3000)

  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小远'); await sleep(400); await clickT('下一步'); await sleep(3500)
  console.log('\n=== 7. 三约定 ===\n' + await txt()); await shot('f7-约定')

  await clickT('好，我们约定'); await sleep(3000)
  await clickT('不用了，直接开始'); await sleep(3500)
  const intro = await txt()
  console.log('\n=== 8. 访谈前 ===\n' + intro); await shot('f8-访谈前')

  // 点跳过
  if (intro.includes('现在不想聊')) {
    await clickT('现在不想聊'); await sleep(2000)
    console.log('\n=== 9. 确认弹窗 ===\n' + await txt()); await shot('f9-弹窗')
    await frame.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(e => (e.innerText||'').trim() === '直接开始')
      if (b) b.click()
    })
    await sleep(5000)
    console.log('\n=== 10. 进入聊天 ===\n' + await txt()); await shot('f10-聊天')
  }

  // 检查有没有收藏按钮
  const hasCollect = await frame.evaluate(() => !!document.querySelector('.tb-collect'))
  console.log('\n收藏按钮: ' + (hasCollect ? '有' : '没有（符合预期）'))

  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
