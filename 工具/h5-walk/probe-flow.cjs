const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const URL = process.argv[2]
const OUT = process.argv[3]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const logFile = path.join(OUT, 'flow.log')
  fs.writeFileSync(logFile, '')
  const log = (s) => fs.appendFileSync(logFile, s + '\n')

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  page.on('pageerror', (e) => log('PAGE-ERR: ' + String(e).slice(0, 300)))
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('favicon')) log('CONSOLE-ERR: ' + m.text().slice(0, 300)) })
  page.on('response', async (r) => {
    const u = r.url()
    if (u.includes(':8000') && r.request().method() !== 'OPTIONS') log(`API ${r.status()} ${r.request().method()} ${u.replace('http://127.0.0.1:8000', '')}`)
  })

  const text = () => page.evaluate(() => (document.querySelector('#phone')?.innerText || '').replace(/\n{2,}/g, '\n').trim())
  const shot = async (name) => { await page.screenshot({ path: path.join(OUT, name + '.png') }); log(`\n===== ${name} =====\n` + (await text()).slice(0, 700)) }
  const click = async (want) => page.evaluate((w) => {
    const els = [...document.querySelectorAll('#phone button, #phone [data-ma-tap]')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
    const el = els.find((e) => (e.innerText || '').includes(w))
    if (!el) return false
    el.click(); return true
  }, want)
  const waitText = (t, ms = 10000) => page.waitForFunction((t) => (document.querySelector('#phone')?.innerText || '').includes(t), { timeout: ms }, t).catch(() => null)

  await page.goto(URL, { waitUntil: 'load', timeout: 30000 })
  await sleep(1500)
  await click('微信登录')
  await waitText('嗯，我在')
  await sleep(1200)
  await shot('s1-开场')
  await click('嗯，我在')
  await waitText('轻点信封')
  await sleep(800)
  await click('M')
  await waitText('我准备好了', 15000)
  await sleep(800)
  await shot('s2-主创信')
  await click('我准备好了')
  await waitText('让我认识一下你', 15000)
  await sleep(1000)
  await shot('s3-建档')

  // 填名字
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('#phone input')].find((e) => e.getBoundingClientRect().width > 4)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('小满', { delay: 40 })
  await sleep(400)
  await click('好了')
  await sleep(4000)
  await shot('s4-想念谁')

  // 走完建档问答，进入聊天
  for (let i = 0; i < 12; i++) {
    const t = await text()
    if (t.includes('发送')) break
    const options = await page.evaluate(() => [...document.querySelectorAll('#phone [data-ma-tap], #phone button')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 40 && r.height > 30 })
      .map((el) => (el.innerText || '').trim().slice(0, 20)))
    log(`\nstep ${i} options: ${options.join(' / ')}`)
    const advanced = await click('下一步') || await click('跳过') || await click(options[0] || '')
    if (!advanced) break
    await sleep(2500)
    await shot(`s5-${i}`)
  }

  // 发一条消息
  await page.evaluate(() => {
    const boxes = [...document.querySelectorAll('#phone textarea, #phone input')].filter((e) => e.getBoundingClientRect().width > 40)
    const box = boxes[boxes.length - 1]
    if (box) { box.focus(); box.click() }
  })
  await page.keyboard.type('我最近总是睡不着，一闭眼就想起他。', { delay: 20 })
  await sleep(500)
  log('\nclick 发送: ' + (await click('发送')))
  await sleep(8000)
  await shot('s6-聊天')
  await browser.close()
  console.log('done')
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
