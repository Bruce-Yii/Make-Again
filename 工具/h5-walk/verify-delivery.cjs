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
  for (let i = 0; i < 40; i++) {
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

  // 走流程，每步都检查是否到了访谈前或主界面
  const steps = ['开始','嗯，我在','M','我准备好了']
  for (const s of steps) {
    await clickT(s); await sleep(3000)
    const t = await txt()
    if (t.includes('以后慢慢聊') || t.includes('陪伴') && t.includes('回忆')) break
  }

  // 如果卡在建档，继续走
  let t = await txt()
  if (!t.includes('陪伴') && !t.includes('以后慢慢聊')) {
    await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
    await page.keyboard.type('小满' + (Date.now()%1000)); await sleep(400)
    await clickT('好了'); await sleep(3500)
    t = await txt()
  }
  if (t.includes('想念谁') || t.includes('分手')) {
    await clickT('一段感情'); await sleep(900); await clickT('下一步'); await sleep(3500)
    await clickT('嗯，谢谢你'); await sleep(3000)
    await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
    await page.keyboard.type('小远'); await sleep(400); await clickT('下一步'); await sleep(3500)
    await clickT('好，我们约定'); await sleep(3000)
    await clickT('不用了，直接开始'); await sleep(3500)
  }

  t = await txt()
  console.log('=== 当前屏 ===\n' + t)
  await page.screenshot({ path: OUT + '/v1-当前.png' })

  // 点「以后慢慢聊」
  if (t.includes('以后慢慢聊')) {
    const c = await frame.evaluate(() => {
      const el = [...document.querySelectorAll('*')].find(e => (e.innerText||'').trim() === '以后慢慢聊')
      if (el) { el.click(); return true }
      return false
    })
    console.log('\n点「以后慢慢聊」: ' + c)
    await sleep(2000)
    await page.screenshot({ path: OUT + '/v2-弹窗.png' })
    await frame.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(e => (e.innerText||'').trim() === '先进去')
      if (b) b.click()
    })
    await sleep(5000)
    console.log('\n=== 进入后 ===\n' + (await txt()).slice(0,120))
    await page.screenshot({ path: OUT + '/v3-进入.png' })
  }

  // 进收藏
  const got = await frame.evaluate(() => { const b=document.querySelector('.tb-collect'); if(b){b.click();return true} return false })
  console.log('\n点收藏: ' + got)
  await sleep(4000)
  await page.screenshot({ path: OUT + '/v4-收藏.png' })
  console.log('收藏页: ' + (await txt()).replace(/\n/g,' / '))

  // 三个包
  for (const [k,n] of [['letters','信箱'],['photos','照片墙'],['memories','时光相册']]) {
    await frame.evaluate((k) => {
      const pg = [...document.querySelectorAll('.ma-native-page')].find(p => !p.hidden && p.dataset.route === 'pages/collection/collection')
      if (!pg) return
      const peg = pg.querySelector(`.peg[data-key="${k}"]`)
      if (peg) peg.click()
    }, k)
    let ok = false
    for (let i = 0; i < 8; i++) {
      await sleep(2500)
      const st = await frame.evaluate(() => {
        const pkg = document.querySelector('.pkg')
        const fr = document.querySelector('[data-pkg] iframe')
        return { kicker: pkg ? (pkg.querySelector('.pkg-kicker')?.innerText||'') : '', inner: fr && fr.contentDocument ? fr.contentDocument.body.innerText.slice(0,50).replace(/\n/g,' ') : '' }
      })
      if (st.kicker && st.inner) { console.log(`\n=== ${n} ✅ ===\n  ${st.kicker} | ${st.inner}`); await page.screenshot({ path: `${OUT}/v5-${k}.png` }); ok = true; break }
    }
    if (!ok) console.log(`\n=== ${n} ❌ ===`)
    await frame.evaluate(() => { const b=document.querySelector('.pkg-back'); if(b)b.click() })
    await sleep(2500)
  }
  console.log('\n错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
