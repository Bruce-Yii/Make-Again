const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

;(async () => {
  const OUT = process.argv[2]
  const IMG = process.argv[3]
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  // 1) 暗色模式
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }])
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(12000)
  const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  log.push('暗色模式下 body 背景: ' + darkBg)
  await page.screenshot({ path: path.join(OUT, 't1-暗色.png') })

  // 解锁
  const pwd = await page.$('input[type=password]')
  await pwd.type('makeagain', { delay: 15 })
  await page.click('button[type=submit]')
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!frame) { console.log('没有 iframe'); await browser.close(); return }
  const click = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (!all.length) return false
    all[all.length - 1].click(); return true
  }, w)

  // 走到建档页
  await click('开始'); await sleep(5000)
  await click('嗯，我在'); await sleep(2500)
  await click('M'); await sleep(3000)
  await click('我准备好了'); await sleep(3000)

  // 2) 头像：拦截文件选择框，喂一张图
  const [chooser] = await Promise.all([
    page.waitForFileChooser({ timeout: 15000 }).catch(() => null),
    page.evaluate(() => {
      const els = [...document.querySelectorAll('*')]
      return true
    }).then(() => frame.evaluate(() => {
      const btn = document.querySelector('button[open-type="chooseAvatar"]')
      if (btn) btn.click()
      return !!btn
    }))
  ])
  log.push('文件选择框: ' + (chooser ? '已弹出' : '没弹出'))
  if (chooser) {
    await chooser.accept([IMG])
    await sleep(2500)
  }
  const avatarSrc = await frame.evaluate(() => {
    const img = document.querySelector('.ob-avatar img, image, .avatar')
    const nodes = [...document.querySelectorAll('*')].filter(el => (el.getAttribute && (el.getAttribute('src') || '')).startsWith && (el.getAttribute('src') || '').startsWith('data:image'))
    return nodes.length ? nodes[0].getAttribute('src').slice(0, 40) : (img ? 'found-no-data' : 'none')
  })
  log.push('头像 src: ' + avatarSrc)
  await page.screenshot({ path: path.join(OUT, 't2-头像.png') })

  // 3) 音频播放器：造一个 blob 播一下
  const audio = await frame.evaluate(async () => {
    const ctx = window.maNative.wx.createInnerAudioContext()
    const rate = 16000, n = rate * 0.5
    const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf)
    const s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)) }
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt ')
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
    s(36, 'data'); v.setUint32(40, n * 2, true)
    const url = URL.createObjectURL(new Blob([v], { type: 'audio/wav' }))
    ctx.src = url
    const played = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve('unknown'), 3000)
      ctx.onPlay(() => { clearTimeout(timer); resolve('playing') })
      ctx.onError(() => { clearTimeout(timer); resolve('error') })
      ctx.play()
    })
    ctx.destroy()
    return played
  })
  log.push('音频播放: ' + audio)

  // 4) 拨号：确认点击后走的是 tel:
  const dial = await frame.evaluate(() => {
    let called = null
    const original = window.maNative.wx.makePhoneCall
    window.maNative.wx.makePhoneCall = (opts) => { called = opts.phoneNumber; return original(opts) }
    const btn = [...document.querySelectorAll('*')].find(el => (el.innerText || '').includes('心理援助热线') && el.getBoundingClientRect().width > 8)
    return { hasButton: !!btn }
  })
  log.push('危机卡片按钮（当前页面不一定有）: ' + JSON.stringify(dial))

  fs.writeFileSync(path.join(OUT, 'extra.log'), log.join('\n'), 'utf8')
  console.log(log.join('\n'))
  await browser.close()
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
