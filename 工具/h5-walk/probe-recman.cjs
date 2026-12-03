const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=D:\\12412\\作品库\\Make Again\\工具\\speech.wav'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(13000)
  console.log('无密码门: ' + await page.evaluate(() => !document.querySelector('input[type=password]')))
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!frame) { console.log('没有 iframe'); await browser.close(); return }
  const result = await frame.evaluate(async () => {
    const wx = window.maNative.wx
    const rec = wx.getRecorderManager()
    return await new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ ok: false, reason: 'timeout' }), 12000)
      rec.onStop((r) => { clearTimeout(timer); resolve({ ok: true, path: String(r.tempFilePath).slice(0, 24), duration: r.duration }) })
      rec.onError((e) => { clearTimeout(timer); resolve({ ok: false, reason: JSON.stringify(e) }) })
      rec.onStart(() => setTimeout(() => rec.stop(), 2200))
      rec.start({ duration: 60000, format: 'mp3' })
    })
  })
  console.log('录音管理器: ' + JSON.stringify(result))
  await browser.close()
})()
