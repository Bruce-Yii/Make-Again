const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-freeze-check'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files']
  })

  // 用本地冻结点成品文件跑一遍，确认它是不是真的能提交
  const file = 'D:\\12412\\作品库\\_newrepo\\Make-Again-2026\\回滚版本\\01-可提交版-无三个包\\Make-Again-H5.html'
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
  const bad = []
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 100)) })

  await page.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 60000 })
  await sleep(2500)
  L('TITLE: ' + (await page.title()))
  const txt = async (n = 300) =>
    (await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim())).slice(0, n)
  const clickT = async (w) =>
    page.evaluate((w) => {
      const els = [...document.querySelectorAll('*')].filter(
        (el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8
      )
      if (els.length) { els[els.length - 1].click(); return true }
      return false
    }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })

  L('--- 落地页 ---')
  L(await txt())
  await shot('01-landing')

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2500) }
  L('--- 建档 ---')
  L(await txt())
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3000)
  L('--- 想念谁 ---')
  L(await txt())

  // 冻结点里没有「以后慢慢聊」，看访谈前那一屏有没有跳过
  await clickT('一段感情'); await sleep(800); await clickT('下一步'); await sleep(3000)
  await clickT('嗯，谢谢你'); await sleep(2500)
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('阿远'); await sleep(400); await clickT('下一步'); await sleep(3000)
  await clickT('好，我们约定'); await sleep(2500)
  await clickT('不用了，直接开始'); await sleep(3000)
  L('--- 访谈前 ---')
  L(await txt(500))
  await shot('02-before-interview')

  // 顶栏页签
  const tabs = await page.evaluate(() =>
    [...document.querySelectorAll('*')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20 && (el.innerText || '').trim().length < 8 })
      .map((el) => (el.innerText || '').trim())
      .filter((t) => /陪伴|回忆|收藏/.test(t))
  )
  L('--- 顶栏页签 --- ' + JSON.stringify(tabs))

  L('--- ERRORS ---')
  L(errors.slice(0, 10).join('\n') || '(none)')
  L('--- HTTP >= 400 ---')
  L(bad.slice(0, 10).join('\n') || '(none)')

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
