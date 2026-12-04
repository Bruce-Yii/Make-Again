const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox', '--use-fake-ui-for-media-stream'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!frame) { console.log('没有 iframe'); await browser.close(); return }

  // 走到建档完成一半（有 nickname，没 subject），制造 resume 屏
  await frame.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => (e.innerText || '').includes('开始')); if (b) b.click() })
  await sleep(5000)
  for (const [label, wait] of [['嗯，我在', 2500], ['M', 3000], ['我准备好了', 3000]]) {
    await frame.evaluate((w) => {
      const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes(w) && el.getBoundingClientRect().width > 8)
      if (all.length) all[all.length - 1].click()
    }, label)
    await sleep(wait)
  }
  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(300)
  await frame.evaluate(() => {
    const all = [...document.querySelectorAll('*')].filter(el => (el.innerText || '').includes('好了') && el.getBoundingClientRect().width > 8)
    if (all.length) all[all.length - 1].click()
  })
  await sleep(4000)

  // 刷新页面，触发 resume 屏
  await page.reload({ waitUntil: 'networkidle2' })
  await sleep(14000)
  const f2 = page.frames().find(f => f.url() === 'about:srcdoc')
  const text = await f2.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 200))
  console.log('resume 屏文本: ' + text)
  await page.screenshot({ path: path.join(OUT, 'resume.png') })

  // 精确检查每行文本的字符
  const lines = await f2.evaluate(() => {
    const els = [...document.querySelectorAll('.ob-line')]
    return els.map(el => ({ text: el.innerText, chars: [...el.innerText].map(c => c + '(' + c.codePointAt(0).toString(16) + ')').join(' ') }))
  })
  console.log('各行字符:')
  lines.forEach((l, i) => console.log(`  [${i}] ${JSON.stringify(l.text)}`))
  await browser.close()
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
