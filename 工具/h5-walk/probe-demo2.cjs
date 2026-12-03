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
  await page.goto('https://b1sdclst20lp.app.qmuse.pub'.replace('p', 'x'), { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {})
  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(13000)
  const frame = page.frames().find(f => f.url() === 'about:srcdoc')
  const text = () => frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 260))
  const shot = async (name) => { await page.screenshot({ path: path.join(OUT, name + '.png') }); log.push(name + ': ' + (await text())) }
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

  for (const [label, wait] of [['开始', 3000], ['嗯，我在', 2500], ['M', 2500], ['我准备好了', 3000]]) { await click(label); await sleep(wait) }
  await type('小满'); await sleep(300); await click('好了'); await sleep(3000)
  await shot('d1-想念谁')
  await click('一段感情'); await sleep(700); await click('下一步'); await sleep(3000)
  await shot('d2-安慰')
  await click('嗯，谢谢你'); await sleep(2500)
  await type('阿远'); await sleep(300); await click('下一步'); await sleep(3000)
  await shot('d3-约定')
  await click('好，我们约定'); await sleep(2500)
  await click('不用了，直接开始'); await sleep(3000)
  await click('我准备好了'); await sleep(4000)
  await shot('d4-访谈')

  // 本地脚本问答
  for (let i = 0; i < 3; i++) {
    await type('晚上一个人待着的时候最难受。'); await sleep(300)
    await frame.evaluate(() => { const b = document.querySelector('.ob-send'); if (b && !b.hasAttribute('disabled')) b.click() })
    await sleep(3500)
    await shot('d5-第' + i + '轮')
  }
  log.push('FINAL: ' + await text())
  fs.writeFileSync(path.join(OUT, 'demo.log'), log.join('\n'), 'utf8')
  await browser.close()
  console.log('done')
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
