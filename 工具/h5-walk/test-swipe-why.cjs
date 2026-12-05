const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-swipe-why'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const events = []
  page.on('framedetached', (f) => events.push('DETACHED ' + (f.url() || '').slice(0, 40)))
  page.on('console', (m) => { if (/QMuse|Bridge|Block/i.test(m.text())) events.push('CONSOLE ' + m.text().slice(0, 150)) })

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(22000)
  const reFrame = () => page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!reFrame()) { L('no srcdoc'); await browser.close(); return }

  const clickT = async (w) => reFrame().evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const cdp = await page.createCDPSession()
  async function tap(x, y, holdMs = 80) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(holdMs)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  async function swipe(x1, y1, x2, y2, steps = 16, stepMs = 25) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] })
    for (let i = 1; i <= steps; i++) {
      const p = i / steps
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * p, y: y1 + (y2 - y1) * p, id: 1 }] })
      await sleep(stepMs)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await reFrame().evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(8000)

  // 实验 1：聊天页里横向滑（不在包里），看会不会触发卸载
  L('=== 实验 1：聊天页横向滑动 300px ===')
  events.length = 0
  await swipe(300, 500, 100, 500)
  await sleep(2500)
  L('  事件: ' + (events.join(' | ') || '(无)'))
  L('  srcdoc 还在: ' + (reFrame() ? '是' : '否'))

  // 实验 2：收藏页里横向滑（切换文件夹用的手势）
  L('\n=== 实验 2：收藏页横向滑动 ===')
  if (reFrame()) {
    events.length = 0
    await swipe(300, 500, 100, 500)
    await sleep(2500)
    L('  事件: ' + (events.join(' | ') || '(无)'))
    L('  srcdoc 还在: ' + (reFrame() ? '是' : '否'))
  }

  // 实验 3：纵向滑动（滚动）
  L('\n=== 实验 3：纵向滑动 300px ===')
  if (reFrame()) {
    events.length = 0
    await swipe(195, 600, 195, 300)
    await sleep(2500)
    L('  事件: ' + (events.join(' | ') || '(无)'))
    L('  srcdoc 还在: ' + (reFrame() ? '是' : '否'))
  }

  // 实验 4：短距离横滑 60px
  L('\n=== 实验 4：短距离横滑 60px ===')
  if (reFrame()) {
    events.length = 0
    await swipe(250, 500, 190, 500, 8, 25)
    await sleep(2500)
    L('  事件: ' + (events.join(' | ') || '(无)'))
    L('  srcdoc 还在: ' + (reFrame() ? '是' : '否'))
  }

  // 实验 5：慢速横滑（每步间隔 80ms）
  L('\n=== 实验 5：慢速横滑 300px（每步 80ms） ===')
  if (reFrame()) {
    events.length = 0
    await swipe(300, 500, 100, 500, 12, 80)
    await sleep(2500)
    L('  事件: ' + (events.join(' | ') || '(无)'))
    L('  srcdoc 还在: ' + (reFrame() ? '是' : '否'))
  }

  await page.screenshot({ path: path.join(OUT, '01.png') })
  L('\n=== 全部事件 ===')
  L(events.join('\n') || '(无)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
