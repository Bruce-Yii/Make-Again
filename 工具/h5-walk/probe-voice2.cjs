const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=D:\\12412\\作品库\\Make Again\\工具\\speech.wav'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  page.on('console', m => console.log('CONSOLE', m.type(), m.text().slice(0, 160)))
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(12000)
  const pwd = await page.$('input[type=password]'); await pwd.type('makeagain'); await page.click('button[type=submit]')
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  const click = (w) => frame.evaluate((w) => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
    if (!all.length) return false; all[all.length-1].click(); return true }, w)
  await click('开始'); await sleep(5000); await click('嗯，我在'); await sleep(2500); await click('M'); await sleep(3000); await click('我准备好了'); await sleep(3000)
  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('小满'); await sleep(300); await click('好了'); await sleep(4000)
  await click('一段感情'); await sleep(700); await click('下一步'); await sleep(3000)
  await click('嗯，谢谢你'); await sleep(2500)
  await frame.evaluate(() => { const el=[...document.querySelectorAll('input')].find(e=>e.getBoundingClientRect().width>8); if(el){el.focus();el.click()} })
  await page.keyboard.type('阿远'); await sleep(300); await click('下一步'); await sleep(3000)
  await click('好，我们约定'); await sleep(2500); await click('不用了，直接开始'); await sleep(3000); await click('我准备好了'); await sleep(5000)
  await click('说话回答'); await sleep(1200)

  console.log('MEDIA:', await frame.evaluate(() => ({
    mediaDevices: typeof navigator.mediaDevices,
    gum: typeof navigator.mediaDevices?.getUserMedia,
    audioCtx: typeof (window.AudioContext || window.webkitAudioContext),
    mic: !!document.querySelector('.ob-mic')
  })))
  const gumTest = await frame.evaluate(async () => {
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); return 'ok' }
    catch (e) { return 'fail: ' + e.name + ' ' + e.message }
  })
  console.log('GUM:', gumTest)

  // 手动派发 pointerdown / pointerup
  await frame.evaluate(() => {
    const el = document.querySelector('.ob-mic')
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }))
  })
  await sleep(1500)
  console.log('按下后文案:', await frame.evaluate(() => document.querySelector('.ob-mic')?.innerText + ' / ' + document.querySelector('.ob-side')?.innerText))
  await sleep(2000)
  await frame.evaluate(() => {
    const el = document.querySelector('.ob-mic')
    el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 10, clientY: 10 }))
  })
  await sleep(6000)
  console.log('松开后:', await frame.evaluate(() => document.body.innerText.replace(/\n+/g,' | ').slice(0,200)))
  await browser.close()
})()

