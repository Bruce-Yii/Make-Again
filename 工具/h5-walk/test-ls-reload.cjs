const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-ls-test'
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
  page.on('console', (m) => { if (/QMuse|Bridge|Block/i.test(m.text())) events.push('CONSOLE ' + m.text().slice(0, 140)) })

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(22000)
  const reFrame = () => page.frames().find((f) => f.url() === 'about:srcdoc')
  let frame = reFrame()
  if (!frame) { L('no srcdoc'); await browser.close(); return }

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

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await reFrame().evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(8000)
  await page.mouse.click(195, 500)
  await sleep(4500)
  const cards = await reFrame().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    return [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 }).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })
  })
  const t = cards[1] || cards[0]
  await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
  await sleep(9000)

  // 实验：在包 iframe 里直接调 localStorage.setItem，看会不会触发卸载
  L('=== 实验 A：包内 localStorage.setItem ===')
  events.length = 0
  const r1 = await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const w = fr.contentWindow
    try {
      w.localStorage.setItem('__probe_a', '1')
      return 'setItem 成功；同一个存储对象? ' + (w.localStorage === window.localStorage)
    } catch (e) { return 'ERR ' + e.message }
  })
  L('  ' + r1)
  await sleep(2500)
  L('  事件: ' + (events.join(' | ') || '(无)'))
  L('  srcdoc 还在: ' + (reFrame() ? '是' : '否'))

  // 实验 B：包内 localStorage.getItem
  L('\n=== 实验 B：包内 localStorage.getItem ===')
  events.length = 0
  const r2 = await reFrame() ? await reFrame().evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return '包已不在'
    try { return 'getItem: ' + fr.contentWindow.localStorage.getItem('__probe_a') } catch (e) { return 'ERR ' + e.message }
  }) : 'srcdoc 已不在'
  L('  ' + r2)
  await sleep(2000)
  L('  事件: ' + (events.join(' | ') || '(无)'))

  // 实验 C：外层 window.localStorage.setItem（对照组）
  L('\n=== 实验 C：外层 localStorage.setItem（对照组） ===')
  events.length = 0
  if (reFrame()) {
    const r3 = await reFrame().evaluate(() => {
      try { window.localStorage.setItem('__probe_c', '1'); return 'ok' } catch (e) { return 'ERR ' + e.message }
    })
    L('  ' + r3)
    await sleep(2500)
    L('  事件: ' + (events.join(' | ') || '(无)'))
    L('  srcdoc 还在: ' + (reFrame() ? '是' : '否'))
  }

  // 实验 D：再开一次包，做完整撕封条，看在哪一步卸载
  L('\n=== 实验 D：完整撕封条，逐步观察 ===')
  events.length = 0
  if (reFrame()) {
    const mbox = await reFrame().evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return null
      const r = fr.contentDocument.querySelector('#mbox').getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    if (mbox) {
      await tap(mbox.x, mbox.y)
      await sleep(3500)
      const letter = await reFrame().evaluate(() => {
        const fr = document.querySelector('#maPkgFrame')
        if (!fr) return null
        const cur = fr.contentDocument.querySelector('#pile .it.cur')
        if (!cur) return null
        const r = cur.getBoundingClientRect()
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
      })
      if (letter) {
        await tap(letter.x, letter.y)
        await sleep(2500)
        L('  撕封条前事件: ' + (events.join(' | ') || '(无)'))
        // 在包内找撕拉条并用 click（它有 7 秒自动撕开兜底）
        const stripInfo = await reFrame().evaluate(() => {
          const fr = document.querySelector('#maPkgFrame')
          if (!fr) return null
          const d = fr.contentDocument
          const s = d.querySelector('.strip')
          const tab = d.querySelector('.tab')
          if (!s) return null
          const r = s.getBoundingClientRect()
          return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), hasTab: !!tab }
        })
        L('  撕拉条: ' + JSON.stringify(stripInfo))
        events.length = 0
        if (stripInfo) {
          await tap(stripInfo.x, stripInfo.y)
          await sleep(500)
          L('  点撕拉条 0.5s: ' + (events.join(' | ') || '(无)'))
          await sleep(2500)
          L('  点撕拉条 3s: ' + (events.join(' | ') || '(无)'))
          L('  srcdoc 还在: ' + (reFrame() ? '是' : '否'))
          if (reFrame()) {
            const st = await reFrame().evaluate(() => {
              const fr = document.querySelector('#maPkgFrame')
              if (!fr) return { gone: true }
              const d = fr.contentDocument
              return { paper: !!d.querySelector('#read .paper'), bar: (d.querySelector('#bar') || {}).innerText || '' }
            })
            L('  包状态: ' + JSON.stringify(st))
          }
        }
      }
    }
  }

  await page.screenshot({ path: path.join(OUT, '01-final.png') })
  L('\n=== 全部事件 ===')
  L(events.join('\n') || '(无)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
