const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const api = []
  page.on('response', async (r) => {
    const u = r.url()
    if (u.includes('edsionc')) api.push(r.status() + ' ' + r.request().method() + ' ' + u.replace('https://makeagain.edsionc.top', ''))
  })
  page.on('requestfailed', (r) => { if (r.url().includes('edsionc')) api.push('FAIL ' + r.url().slice(0, 80)) })

  await page.goto('https://b1sdclst20lx.app.qmuse.pub/?api=https://makeagain.edsionc.top/api', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(14000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  if (!frame) { console.log('没有 iframe'); await browser.close(); return }
  const text = () => frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 300))
  const shot = async (n) => { await page.screenshot({ path: path.join(OUT, n + '.png') }); log.push(n + ': ' + await text()) }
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
    if (ok) await page.keyboard.type(v, { delay: 20 })
    return ok
  }

  log.push('T0: ' + await text())
  await click('开始'); await sleep(6000)
  await shot('r1-开始后')
  for (const [label, wait] of [['嗯，我在', 2500], ['M', 3000], ['我准备好了', 3000]]) { await click(label); await sleep(wait) }
  await type('小满'); await sleep(300); await click('好了'); await sleep(4000)
  await shot('r2-建档')
  await click('一段感情'); await sleep(700); await click('下一步'); await sleep(3500)
  await click('嗯，谢谢你'); await sleep(2500)
  await type('阿远'); await sleep(300); await click('下一步'); await sleep(3500)
  await shot('r3-约定')
  await click('好，我们约定'); await sleep(2500)
  await click('不用了，直接开始'); await sleep(3000)
  await click('我准备好了'); await sleep(6000)
  await shot('r4-访谈')

  // 打字回答一轮，看回复是不是真模型
  await click('打字回答'); await sleep(1200)
  await type('我们在一起两年半，上个月分的手，他搬走那天把阳台的薄荷留给我了。')
  await sleep(400)
  const sent = await frame.evaluate(() => {
    const b = document.querySelector('.ob-send')
    if (!b || b.hasAttribute('disabled')) return false
    b.click(); return true
  })
  log.push('发送: ' + sent)
  await sleep(12000)
  await shot('r5-第一轮回复')
  fs.writeFileSync(path.join(OUT, 'real.log'), log.join('\n') + '\n\nAPI:\n' + api.slice(0, 20).join('\n'), 'utf8')
  await browser.close()
  console.log('done')
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
