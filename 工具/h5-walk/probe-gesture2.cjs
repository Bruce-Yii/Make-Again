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

  const clickT = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (all.length) { all[all.length - 1].click(); return true } return false
  }, w)

  await frame.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => (e.innerText || '').includes('开始')); if (b) b.click() })
  await sleep(5000)
  for (const [label, wait] of [['嗯，我在', 2500], ['M', 3000], ['我准备好了', 3000]]) { await clickT(label); await sleep(wait) }
  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(300)
  await clickT('好了'); await sleep(4000)
  await clickT('一段感情'); await sleep(700); await clickT('下一步'); await sleep(3000)
  await clickT('嗯，谢谢你'); await sleep(2500)
  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('阿远'); await sleep(300); await clickT('下一步'); await sleep(3000)
  await clickT('好，我们约定'); await sleep(2500)
  await clickT('不用了，直接开始'); await sleep(3000)
  await clickT('我准备好了'); await sleep(5000)
  await clickT('说话回答'); await sleep(1500)

  const box = await frame.evaluate(() => {
    const el = document.querySelector('.ob-mic')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  })
  log.push('按钮中心: ' + JSON.stringify(box))

  const state = () => frame.evaluate(() => {
    const hint = document.querySelector('.ob-stage .ob-muted')
    const mic = document.querySelector('.ob-mic')
    return {
      hint: hint ? hint.innerText : '',
      classes: mic ? mic.className : '',
      text: document.body.innerText.replace(/\n+/g, ' | ').slice(-60)
    }
  })

  // 用 pointer 事件（runtime 监听的是 pointerdown/pointermove/pointerup）
  const fire = (type, x, y) => frame.evaluate(([type, x, y]) => {
    const el = document.querySelector('.ob-mic')
    el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', isPrimary: true }))
  }, [type, x, y])

  await fire('pointerdown', box.x, box.y)
  await sleep(900)
  log.push('按下后: ' + JSON.stringify(await state()))
  await page.screenshot({ path: path.join(OUT, 'g1-按下.png') })

  // 手抖：小幅移动
  await fire('pointermove', box.x + 12, box.y + 8)
  await sleep(400)
  log.push('手抖+12,+8: ' + JSON.stringify(await state()))

  // 大幅上滑 160px（远超按钮半径）
  await fire('pointermove', box.x, box.y - 160)
  await sleep(500)
  log.push('上滑160: ' + JSON.stringify(await state()))
  await page.screenshot({ path: path.join(OUT, 'g2-取消态.png') })

  // 挪回
  await fire('pointermove', box.x, box.y)
  await sleep(500)
  log.push('挪回: ' + JSON.stringify(await state()))

  // 松手发送
  await fire('pointerup', box.x, box.y)
  await sleep(11000)
  log.push('松手后: ' + JSON.stringify(await state()))
  await page.screenshot({ path: path.join(OUT, 'g3-松手后.png') })

  fs.writeFileSync(path.join(OUT, 'gesture2.log'), log.join('\n'), 'utf8')
  console.log(log.join('\n'))
  await browser.close()
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
