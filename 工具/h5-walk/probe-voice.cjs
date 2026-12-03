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
    args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const net = []
  page.on('response', async (r) => {
    const u = r.url()
    if (u.includes('edsionc')) net.push(r.status() + ' ' + r.request().method() + ' ' + u.replace('https://makeagain.edsionc.top', ''))
  })
  page.on('pageerror', e => log.push('PAGE-ERR ' + String(e).slice(0, 200)))

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(12000)
  const pwd = await page.$('input[type=password]')
  await pwd.type('makeagain', { delay: 15 })
  await page.click('button[type=submit]')
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!frame) { console.log('没有 iframe'); await browser.close(); return }

  const text = () => frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 220))
  const click = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (!all.length) return false
    all[all.length - 1].click(); return true
  }, w)
  const type = async (v) => {
    const ok = await frame.evaluate(() => {
      const el = [...document.querySelectorAll('input, textarea')].filter(e => e.getBoundingClientRect().width > 8).pop()
      if (!el) return false
      el.focus(); el.click(); return true
    })
    if (ok) await page.keyboard.type(v, { delay: 15 })
    return ok
  }

  // 走到访谈页
  await click('开始'); await sleep(5000)
  await click('嗯，我在'); await sleep(2500)
  await click('M'); await sleep(3000)
  await click('我准备好了'); await sleep(3000)
  await type('小满'); await sleep(300); await click('好了'); await sleep(4000)
  await click('一段感情'); await sleep(700); await click('下一步'); await sleep(3000)
  await click('嗯，谢谢你'); await sleep(2500)
  await type('阿远'); await sleep(300); await click('下一步'); await sleep(3000)
  await click('好，我们约定'); await sleep(2500)
  await click('不用了，直接开始'); await sleep(3000)
  await click('我准备好了'); await sleep(5000)
  log.push('访谈页: ' + await text())

  // 切到语音
  log.push('切语音: ' + await click('说话回答'))
  await sleep(1500)
  await page.screenshot({ path: path.join(OUT, 'voice-1-语音模式.png') })
  log.push('语音模式: ' + await text())

  // 按住 3 秒
  const box = await frame.evaluate(() => {
    const el = document.querySelector('.ob-mic')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  })
  log.push('麦克风按钮: ' + JSON.stringify(box))
  if (box) {
    await page.mouse.move(box.x, box.y)
    await page.mouse.down()
    await sleep(3200)
    await page.mouse.up()
    await sleep(12000)
  }
  await page.screenshot({ path: path.join(OUT, 'voice-2-录音后.png') })
  log.push('录音后: ' + await text())
  log.push('网络:\n' + net.slice(-12).join('\n'))
  fs.writeFileSync(path.join(OUT, 'voice.log'), log.join('\n'), 'utf8')
  console.log(log.join('\n'))
  await browser.close()
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
