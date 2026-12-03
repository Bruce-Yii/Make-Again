const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const HTML = process.argv[2]
const OUT = process.argv[3]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function snap(page, tag) {
  const info = await page.evaluate(() => {
    const text = (document.querySelector('#phone')?.innerText || document.body.innerText || '').replace(/\n{2,}/g, '\n').trim()
    const ctas = [...document.querySelectorAll('#phone button, #phone [data-ma-tap]')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
      .map((el) => (el.innerText || '[icon]').trim().replace(/\s+/g, ' ').slice(0, 30))
    return { text: text.slice(0, 1600), ctas }
  })
  fs.appendFileSync(path.join(OUT, 'walk4.log'), `\n===== ${tag} =====\n${info.text}\n-- CTAs: ${info.ctas.join(' | ')}\n`)
  await page.screenshot({ path: path.join(OUT, tag + '.png') })
  return info
}

const waitText = (page, t, ms = 8000) =>
  page.waitForFunction((t) => (document.querySelector('#phone')?.innerText || '').includes(t), { timeout: ms }, t).catch(() => null)

async function clickText(page, want) {
  const ok = await page.evaluate((w) => {
    const els = [...document.querySelectorAll('#phone button, #phone [data-ma-tap]')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 })
    const el = els.find((e) => (e.innerText || '').includes(w))
    if (!el) return false
    el.click()
    return true
  }, want)
  return ok
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  fs.writeFileSync(path.join(OUT, 'walk4.log'), '')
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--allow-file-access-from-files', '--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  page.on('pageerror', (e) => fs.appendFileSync(path.join(OUT, 'walk4.log'), `PAGE-ERR: ${String(e).slice(0, 200)}\n`))
  await page.goto('file:///' + HTML.replace(/\\/g, '/'), { waitUntil: 'load' })
  await sleep(1200)

  const log = (s) => fs.appendFileSync(path.join(OUT, 'walk4.log'), s + '\n')

  log('click 微信登录: ' + await clickText(page, '微信登录'))
  await waitText(page, '嗯，我在')
  log('click 嗯我在: ' + await clickText(page, '嗯，我在'))
  await waitText(page, '轻点信封')
  log('click 信封: ' + await clickText(page, 'M'))
  await waitText(page, '我准备好了')
  log('click 我准备好了: ' + await clickText(page, '我准备好了'))
  await waitText(page, '让我认识一下你')
  await snap(page, '30-profile')

  const typed = await page.evaluate(() => {
    const el = [...document.querySelectorAll('#phone input')].find((e) => e.getBoundingClientRect().width > 4)
    if (!el) return false
    el.focus(); el.click()
    return true
  })
  log('focus input: ' + typed)
  await page.keyboard.type('小满', { delay: 60 })
  await sleep(500)
  await snap(page, '31-typed-name')
  log('click 好了: ' + await clickText(page, '好了'))
  await sleep(3000)
  await snap(page, '32-after-profile')

  for (const [i, msg] of ['我最近总是睡不着，一闭眼就想起他。', '回家看到空着的沙发就很难受。'].entries()) {
    await waitText(page, '发送', 6000)
    const okInput = await page.evaluate(() => {
      const el = [...document.querySelectorAll('#phone textarea, #phone input')].filter((e) => e.getBoundingClientRect().width > 40)
      const box = el[el.length - 1]
      if (!box) return false
      box.focus()
      return true
    })
    await page.keyboard.type(msg, { delay: 25 })
    await sleep(400)
    log(`msg${i} click 发送: ` + await clickText(page, '发送'))
    await sleep(5000)
    await snap(page, `4${i}-after-send`)
  }
  await browser.close()
  console.log('done')
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
