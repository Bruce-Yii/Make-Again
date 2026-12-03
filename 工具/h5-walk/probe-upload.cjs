const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=D:\\12412\\作品库\\Make Again\\工具\\speech.wav'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  const net = []
  page.on('response', r => { if (r.url().includes('edsionc')) net.push(r.status() + ' ' + r.request().method() + ' ' + r.url().replace('https://makeagain.edsionc.top','')) })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  // 先点开始完成注册
  await frame.evaluate(() => { const b=[...document.querySelectorAll('button')].find(e=>(e.innerText||'').includes('开始')); if(b) b.click() })
  await sleep(6000)
  const out = await frame.evaluate(async () => {
    const wx = window.maNative.wx
    const auth = wx.getStorageSync('ma_auth') || {}
    const base = 'https://makeagain.edsionc.top/api'
    const rec = wx.getRecorderManager()
    const blobUrl = await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('timeout')), 12000)
      rec.onStop(r => { clearTimeout(t); resolve(r.tempFilePath) })
      rec.onError(e => { clearTimeout(t); reject(new Error(JSON.stringify(e))) })
      rec.onStart(() => setTimeout(() => rec.stop(), 2500))
      rec.start({ duration: 60000 })
    })
    const res = await new Promise((resolve) => {
      wx.uploadFile({
        url: base + '/speech/recognize',
        filePath: blobUrl,
        name: 'file',
        header: { Authorization: 'Bearer ' + auth.token },
        success: (r) => resolve({ status: r.statusCode, data: String(r.data).slice(0, 160) }),
        fail: (e) => resolve({ status: 0, data: JSON.stringify(e) })
      })
    })
    return res
  })
  console.log('上传识别: ' + JSON.stringify(out))
  console.log('网络: ' + net.slice(-4).join(' | '))
  await browser.close()
})()
