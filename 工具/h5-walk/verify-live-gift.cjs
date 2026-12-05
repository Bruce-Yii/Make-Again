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
    if (t.includes('Make Again') || t.includes('开始') || t.includes('陪伴')) break
    frame = null
  }
  if (!frame) { console.log('no frame'); await browser.close(); return }

  const clickT = (w) => frame.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter(el => (el.innerText||'').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length-1].click(); return true }
    return false
  }, w)
  const txt = () => frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,200))

  for (const s of ['开始','嗯，我在','M','我准备好了']) { await clickT(s); await sleep(3000) }
  let t = await txt()
  if (!t.includes('陪伴') && !t.includes('以后慢慢聊')) {
    await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
    await page.keyboard.type('测试' + (Date.now()%1000)); await sleep(400)
    await clickT('好了'); await sleep(3500)
    await clickT('一段感情'); await sleep(900); await clickT('下一步'); await sleep(3500)
    await clickT('嗯，谢谢你'); await sleep(3000)
    await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
    await page.keyboard.type('小远'); await sleep(400); await clickT('下一步'); await sleep(3500)
    await clickT('好，我们约定'); await sleep(3000)
    await clickT('不用了，直接开始'); await sleep(3500)
  }
  t = await txt()
  if (t.includes('以后慢慢聊')) {
    await clickT('以后慢慢聊'); await sleep(2000)
    await frame.evaluate(() => { const b=[...document.querySelectorAll('button')].find(e=>(e.innerText||'').trim()==='先进去'); if(b)b.click() })
    await sleep(5000)
  }
  console.log('=== 聊天页 ===\n' + (await txt()).slice(0,60))

  // 顶栏有没有文件夹图标
  const hasFolder = await frame.evaluate(() => !!document.querySelector('.tb-collect'))
  console.log('文件夹图标: ' + (hasFolder ? '还有（不对）' : '已去掉 ✅'))

  // 切到回忆
  await clickT('回忆'); await sleep(4000)
  console.log('\n=== 回忆页 ===\n' + (await txt()).slice(0,100))
  await page.screenshot({ path: OUT + '/l1-回忆.png' })

  // 找「做成纪念礼物」
  const gift = await frame.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim().includes('做成纪念礼物'))
    if (!els.length) return { found: false }
    const el = els[els.length-1]
    const r = el.getBoundingClientRect()
    return { found: true, y: Math.round(r.top), h: Math.round(r.height), inView: r.top >= 0 && r.bottom <= window.innerHeight }
  })
  console.log('\n做成纪念礼物: ' + JSON.stringify(gift))

  if (gift.found) {
    await frame.evaluate(() => {
      const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim().includes('做成纪念礼物'))
      if (els.length) els[els.length-1].click()
    })
    await sleep(6000)
    await page.screenshot({ path: OUT + '/l2-收藏.png' })
    const shelf = await frame.evaluate(() => {
      const p = [...document.querySelectorAll('.ma-native-page')].find(x => !x.hidden)
      return p ? p.dataset.route : 'none'
    })
    console.log('跳转到: ' + shelf)
    console.log('收藏页内容: ' + (await txt()).slice(0,100))
  }

  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
