const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
           '--use-file-for-fake-audio-capture=D:\\12412\\作品库\\Make Again\\工具\\speech.wav']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!frame) { console.log('没有 iframe'); await browser.close(); return }

  // 1) 欢迎页截图，看有没有多余标点
  await frame.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => (e.innerText || '').includes('开始')); if (b) b.click() })
  await sleep(6000)
  await page.screenshot({ path: path.join(OUT, 'w1-欢迎页.png') })
  const welcomeText = await frame.evaluate(() => {
    const el = document.querySelector('.ob-lines')
    if (!el) return 'no .ob-lines'
    const t = el.innerText
    return JSON.stringify(t) + ' | children=' + el.children.length
  })
  log.push('欢迎页文本: ' + welcomeText)

  // 2) 走到访谈页
  for (const [label, wait] of [['嗯，我在', 2500], ['M', 3000], ['我准备好了', 3000]]) {
    await frame.evaluate((w) => {
      const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
      if (all.length) all[all.length - 1].click()
    }, label)
    await sleep(wait)
  }
  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(300)
  const clickT = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (all.length) { all[all.length - 1].click(); return true } return false
  }, w)
  await clickT('好了'); await sleep(4000)
  await clickT('一段感情'); await sleep(700); await clickT('下一步'); await sleep(3000)
  await clickT('嗯，谢谢你'); await sleep(2500)
  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('阿远'); await sleep(300); await clickT('下一步'); await sleep(3000)
  await clickT('好，我们约定'); await sleep(2500)
  await clickT('不用了，直接开始'); await sleep(3000)
  await clickT('我准备好了'); await sleep(5000)
  await clickT('说话回答'); await sleep(1500)

  // 3) 测试：按住后手指向上滑出圆圈但不松手
  const box = await frame.evaluate(() => {
    const el = document.querySelector('.ob-mic')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }
  })
  log.push('麦克风按钮: ' + JSON.stringify(box))
  if (box) {
    await page.touchscreen.touchStart(box.x, box.y)
    await sleep(600)
    const t0 = await frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 100))
    log.push('按下 0.6s: ' + t0)

    // 小幅移动（手抖）—— 不应中断
    await page.touchscreen.touchMove(box.x + 15, box.y + 10)
    await sleep(400)
    const t1 = await frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 100))
    log.push('手抖 +15,+10: ' + t1)

    // 大幅上滑，滑出按钮 —— 应变成取消态但录音继续
    await page.touchscreen.touchMove(box.x, box.y - 160)
    await sleep(600)
    const t2 = await frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 120))
    log.push('上滑 160px: ' + t2)
    await page.screenshot({ path: path.join(OUT, 'w2-上滑取消态.png') })

    // 挪回来 —— 应恢复
    await page.touchscreen.touchMove(box.x, box.y)
    await sleep(500)
    const t3 = await frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 120))
    log.push('挪回来: ' + t3)

    // 松手 —— 应发送
    await page.touchscreen.touchEnd()
    await sleep(10000)
    const t4 = await frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 200))
    log.push('松手后: ' + t4)
    await page.screenshot({ path: path.join(OUT, 'w3-松手后.png') })
  }

  fs.writeFileSync(path.join(OUT, 'gesture.log'), log.join('\n'), 'utf8')
  console.log(log.join('\n'))
  await browser.close()
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
