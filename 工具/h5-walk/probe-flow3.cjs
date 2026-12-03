const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2]
const OUT = process.argv[3]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const logFile = path.join(OUT, 'flow2.log')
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
  const shot = async (name) => { await page.screenshot({ path: path.join(OUT, name + '.png') }); log(`\n===== ${name} =====\n` + (await text()).slice(0, 500)) }

  // 点最内层含该文字、且可点的元素（runtime 从 click 冒泡到最近 bindtap）
  const clickText = (want) => page.evaluate((w) => {
    const all = [...document.querySelectorAll('#phone *')].filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 8 && r.height > 8 && (el.innerText || '').includes(w)
    })
    if (!all.length) return false
    const el = all[all.length - 1] // 最内层
    el.click()
    return (el.innerText || '').slice(0, 30)
  }, want)

  const typeInto = async (value) => {
    const ok = await page.evaluate(() => {
      const el = document.querySelector('#phone textarea[aria-label="聊天文字输入"]')
        || [...document.querySelectorAll('#phone input, #phone textarea')].find((e) => e.getBoundingClientRect().width > 8)
      if (!el) return false
      el.focus(); el.click(); return true
    })
    if (ok) await page.keyboard.type(value, { delay: 25 })
    return ok
  }

  // 发送键只有图标，靠 aria-label 定位
  const send = () => page.evaluate(() => {
    const el = document.querySelector('#phone button[aria-label="发送文字"]')
      || document.querySelector('#phone .ob-send')
    if (!el) return false
    if (el.hasAttribute('disabled')) return 'disabled'
    el.click(); return true
  })

  await page.goto(URL, { waitUntil: 'load', timeout: 30000 })
  await sleep(1500)
  await clickText('微信登录'); await sleep(4000)
  await clickText('嗯，我在'); await sleep(2500)
  await clickText('M'); await sleep(2500)
  await clickText('我准备好了'); await sleep(3000)
  await typeInto('小满'); await sleep(400)
  await clickText('好了'); await sleep(3500)
  await shot('t1-想念谁')

  for (let i = 0; i < 14; i++) {
    const t = await text()
    if (t.includes('发送')) { log('\n>>> 进入聊天'); break }
    if (/写下|名字|称呼/.test(t) && !/你在想念谁/.test(t)) { await typeInto('阿远'); await sleep(400) }
    let did = await clickText('一段感情')
    if (did) { await sleep(700); did = (await clickText('下一步')) || did }
    if (!did) did = await clickText('我准备好了') || await clickText('下一步') || await clickText('不用了，直接开始') || await clickText('好，我们约定') || await clickText('嗯，谢谢你') || await clickText('嗯，好多了') || await clickText('跳过')
    log(`step ${i}: ${did ? 'clicked ' + JSON.stringify(did) : 'nothing clickable'}`)
    await sleep(2600)
    await shot(`t2-${i}`)
  }

  // 访谈式聊天：每轮说一句，看 AI 回复
  const answers = [
    '我们在一起两年半，上个月分的手。',
    '最难受的是晚上一个人待着的时候。',
    '他搬走那天，把阳台上的薄荷留给我了。',
    '我现在还会下意识买两人份的菜。',
    '有时候觉得自己是不是不够好。',
    '我想把和他有关的东西处理掉一部分。',
    '谢谢你听我说这些。'
  ]
  for (const [i, answer] of answers.entries()) {
    let typed = await typeInto(answer)
    if (!typed) {
      await clickText('打字回答')
      await sleep(800)
      typed = await typeInto(answer)
    }
    if (!typed) { log(`\n第 ${i} 轮没有输入框`); break }
    await sleep(400)
    const sent = await send()
    log(`\n第 ${i} 轮 发送=${JSON.stringify(sent)}`)
    await sleep(7000)
    await shot(`t4-第${i}轮`)
    const t = await text()
    if (t.includes('信') && t.includes('写')) { log('\n>>> 可能已进入写信环节'); break }
  }
  await browser.close()
  console.log('done')
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
