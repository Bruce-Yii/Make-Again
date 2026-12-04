const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

const BASE = 'http://127.0.0.1:5174'
const APPS = [
  ['信箱', '/信箱.html'],
  ['照片墙', '/照片墙.html'],
  ['时光相册', '/时光相册.html'],
  ['时光小屋', '/时光小屋.html']
]

;(async () => {
  const out = process.argv[2]
  fs.mkdirSync(out, { recursive: true })
  const log = []
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox']
  })

  for (const [name, p] of APPS) {
    const page = await browser.newPage()
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    const errs = [], fails = []
    page.on('pageerror', e => errs.push(String(e).slice(0, 120)))
    page.on('requestfailed', r => fails.push(r.url().slice(0, 60) + ' ' + ((r.failure() || {}).errorText || '')))
    const t0 = Date.now()
    try {
      await page.goto(BASE + encodeURI(p), { waitUntil: 'networkidle2', timeout: 90000 })
      const load = Date.now() - t0
      await sleep(3000)
      await page.screenshot({ path: path.join(out, `${name}-1首屏.png`) })

      const info = await page.evaluate(() => ({
        title: document.title,
        text: document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 200),
        fontLoaded: document.fonts ? [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).slice(0, 6) : []
      }))

      // 尝试主交互：点画面中央
      const vw = 390, vh = 844
      await page.mouse.click(vw / 2, vh / 2)
      await sleep(3000)
      await page.screenshot({ path: path.join(out, `${name}-2点击后.png`) })
      const after = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 300))

      log.push(`\n\n===== ${name} =====`)
      log.push(`加载耗时: ${load}ms`)
      log.push(`字体已加载: ${info.fontLoaded.join(', ') || '无（全部降级）'}`)
      log.push(`请求失败: ${fails.length ? fails.slice(0, 4).join(' | ') : '无'}`)
      log.push(`JS 错误: ${errs.length ? errs.join(' | ') : '无'}`)
      log.push(`首屏文案:\n${info.text}`)
      log.push(`点击中央后:\n${after}`)

      console.log(`${name}: ${load}ms  字体=${info.fontLoaded.length}  失败=${fails.length}  错误=${errs.length}`)
    } catch (e) {
      console.log(`${name}: FAILED ${e.message.slice(0, 70)}`)
      log.push(`\n\n===== ${name} FAILED: ${e.message}`)
    }
    await page.close()
  }

  fs.writeFileSync(path.join(out, 'local-test.log'), log.join('\n'), 'utf8')
  await browser.close()
})()
