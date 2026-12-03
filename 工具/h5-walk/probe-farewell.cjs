const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2]
const OUT = process.argv[3]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const logFile = path.join(OUT, 'farewell.log')
  fs.writeFileSync(logFile, '')
  const log = (s) => fs.appendFileSync(logFile, s + '\n')

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  page.on('pageerror', (e) => log('PAGE-ERR: ' + String(e).slice(0, 300)))
  page.on('response', async (r) => {
    const u = r.url()
    if (u.includes(':8000') && r.request().method() !== 'OPTIONS') log(`API ${r.status()} ${r.request().method()} ${u.replace('http://127.0.0.1:8000', '')}`)
  })

  const text = () => page.evaluate(() => (document.querySelector('#phone')?.innerText || '').replace(/\n{2,}/g, '\n').trim())
  const shot = async (name) => {
    await page.screenshot({ path: path.join(OUT, name + '.png') })
    const t = await text()
    log(`\n===== ${name} =====\n` + t.slice(0, 600))
    return t
  }
  const clickText = (want) => page.evaluate((w) => {
    const all = [...document.querySelectorAll('#phone *')].filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 8 && r.height > 8 && (el.innerText || '').trim().includes(w)
    })
    if (!all.length) return false
    all[all.length - 1].click()
    return (all[all.length - 1].innerText || '').trim().slice(0, 24)
  }, want)
  const clickBiggest = () => page.evaluate(() => {
    const els = [...document.querySelectorAll('#phone button, #phone [data-ma-tap], #phone .farewell-hold, #phone [class*="cta"]')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 40 && r.height > 28 && r.top > 0 })
    if (!els.length) return null
    const el = els.map((e) => ({ e, r: e.getBoundingClientRect() })).sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0].e
    const label = (el.innerText || '').trim().slice(0, 24)
    el.click()
    return label || '[icon]'
  })
  const typeInto = async (value) => {
    const ok = await page.evaluate(() => {
      const el = document.querySelector('#phone textarea[aria-label="聊天文字输入"]')
        || [...document.querySelectorAll('#phone textarea, #phone input')].filter((e) => e.getBoundingClientRect().width > 40).pop()
      if (!el) return false
      el.focus(); el.click(); return true
    })
    if (ok) await page.keyboard.type(value, { delay: 15 })
    return ok
  }
  const send = () => page.evaluate(() => {
    const el = document.querySelector('#phone button[aria-label="发送文字"]') || document.querySelector('#phone .ob-send')
    if (!el) return false
    if (el.hasAttribute('disabled')) return 'disabled'
    el.click(); return true
  })

  await page.goto(URL, { waitUntil: 'load', timeout: 30000 })
  await sleep(1500)

  // 1) 走到访谈
  await clickText('微信登录'); await sleep(4000)
  await clickText('嗯，我在'); await sleep(2500)
  await clickText('M'); await sleep(2500)
  await clickText('我准备好了'); await sleep(3000)
  await typeInto('小满'); await sleep(300)
  await clickText('好了'); await sleep(3500)
  await clickText('一段感情'); await sleep(700); await clickText('下一步'); await sleep(3000)
  await clickText('嗯，谢谢你'); await sleep(2500)
  await typeInto('阿远'); await sleep(300); await clickText('下一步'); await sleep(3000)
  await clickText('好，我们约定'); await sleep(2500)
  await clickText('不用了，直接开始'); await sleep(3000)
  await clickText('我准备好了'); await sleep(4000)
  await shot('f1-访谈开始')

  // 2) 答完 7 个问题
  const answers = ['在一起两年半，上个月分的手。', '晚上一个人待着的时候最难受。', '他搬走那天把阳台的薄荷留给我了。', '我还会下意识买两人份的菜。', '有时候觉得是自己不够好。', '想把和他有关的东西处理掉一部分。', '谢谢你听我说这些。']
  for (const [i, a] of answers.entries()) {
    let typed = await typeInto(a)
    if (!typed) { await clickText('打字回答'); await sleep(700); typed = await typeInto(a) }
    if (!typed) { log(`\n第${i}轮无输入框`); break }
    await sleep(300)
    log(`\n第${i}轮发送=${JSON.stringify(await send())}`)
    await sleep(6000)
    await shot(`f2-第${i}轮`)
  }
  await shot('f3-访谈后')

  // 3) 去「我的」
  const tab = await clickText('我的')
  log('\n点击我的: ' + JSON.stringify(tab))
  await sleep(3000)
  await shot('f4-我的')

  // 4) 长按 5 秒进入告别仪式
  const holdBox = await page.evaluate(() => {
    const el = document.querySelector('#phone .farewell-hold')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  })
  log('\nfarewell-hold: ' + JSON.stringify(holdBox))
  if (holdBox) {
    await page.mouse.move(holdBox.x, holdBox.y)
    await page.mouse.down()
    await sleep(5600)
    await shot('f5-长按中')
    await page.mouse.up()
    await sleep(2500)
    await shot('f6-仪式入口')
  }

  // 5) 走完仪式
  for (let i = 0; i < 16; i++) {
    const t = await text()
    if (/档案|归档完成|保存好了|已经收好/.test(t)) { log('\n>>> 到达归档'); break }
    const label = await clickBiggest()
    log(`\n仪式第${i}步 点击=${JSON.stringify(label)}`)
    if (!label) { log('无可点元素'); break }
    await sleep(2800)
    await shot(`g${String(i).padStart(2, '0')}`)
  }
  await shot('f9-仪式结束')
  await browser.close()
  console.log('done')
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
