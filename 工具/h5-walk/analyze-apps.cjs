const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

const APPS = [
  ['信箱', 'z3\\Make-Again-信箱.html'],
  ['照片墙', 'z1\\照片墙\\Make-Again-照片墙.html'],
  ['时光相册', 'z2\\Make-Again-时光相册与时光小屋\\Make-Again-时光相册.html'],
  ['时光小屋', 'z2\\Make-Again-时光相册与时光小屋\\Make-Again-时光小屋.html']
]

;(async () => {
  const base = process.argv[2]
  const out = process.argv[3]
  fs.mkdirSync(out, { recursive: true })
  const log = []
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--allow-file-access-from-files']
  })

  for (const [name, rel] of APPS) {
    const page = await browser.newPage()
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    const errs = []
    page.on('pageerror', e => errs.push(String(e).slice(0, 150)))
    try {
      await page.goto('file:///' + path.join(base, rel).replace(/\\/g, '/'), { waitUntil: 'load', timeout: 60000 })
      await sleep(5000)

      // 分析页面结构
      const info = await page.evaluate(() => {
        const clickable = [...document.querySelectorAll('button, [onclick], [role=button], a, [class*=btn], [class*=btn]')]
          .filter(el => { const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20 })
          .map(el => (el.innerText || el.getAttribute('aria-label') || el.className || '').trim().slice(0, 24))
          .filter(Boolean)
        const canvases = document.querySelectorAll('canvas').length
        const imgs = document.querySelectorAll('img').length
        const svgs = document.querySelectorAll('svg').length
        const has3d = typeof window.THREE !== 'undefined'
        return {
          title: document.title,
          text: document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 500),
          clickable: [...new Set(clickable)].slice(0, 15),
          canvases, imgs, svgs, has3d
        }
      })

      log.push(`\n\n########## ${name} ##########`)
      log.push(`title: ${info.title}`)
      log.push(`canvas=${info.canvases} img=${info.imgs} svg=${info.svgs} THREE=${info.has3d}`)
      log.push(`可点元素: ${info.clickable.join(' | ')}`)
      log.push(`文案:\n${info.text}`)
      log.push(`错误: ${errs.length ? errs.join(' || ') : '无'}`)

      await page.screenshot({ path: path.join(out, `${name}-首屏.png`) })

      // 尝试点第一个主按钮，看进入下一屏
      const first = await page.evaluate(() => {
        const els = [...document.querySelectorAll('button, [class*=btn], [onclick]')]
          .filter(el => { const r = el.getBoundingClientRect(); return r.width > 60 && r.height > 30 })
        if (!els.length) return null
        const label = (els[0].innerText || '').trim().slice(0, 20)
        els[0].click()
        return label || '[icon]'
      })
      if (first) {
        await sleep(3500)
        await page.screenshot({ path: path.join(out, `${name}-点击后.png`) })
        const after = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 400))
        log.push(`点击「${first}」后:\n${after}`)
      }

      console.log(`${name}: OK (canvas=${info.canvases}, 3D=${info.has3d}, 错误=${errs.length})`)
    } catch (e) {
      console.log(`${name}: FAILED ${e.message.slice(0, 80)}`)
      log.push(`\n\n########## ${name} FAILED: ${e.message}`)
    }
    await page.close()
  }

  fs.writeFileSync(path.join(out, 'analysis.log'), log.join('\n'), 'utf8')
  await browser.close()
})()
